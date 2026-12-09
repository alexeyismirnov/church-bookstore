'use client';

import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import type { AddressData, AddressField } from '@piplup/libaddressinput';
import {
  createAddressData,
  getProblemErrorMessage,
  isFieldEmpty,
} from '@piplup/libaddressinput';
import { createValidator } from '@piplup/libaddressinput-react';
import { ShippingAddress, ShippingMethod } from '@/app/types';
import { CountryAutocomplete } from './CountryAutocomplete';
import { AdaptiveAddressFields } from './AdaptiveAddressFields';
import { getShippingMethods } from '@/app/lib/api';
import { addressSupplier } from '@/app/lib/address-supplier';
import { getAddressMessages } from '@/app/lib/address-messages';
import {
  contactFromShippingAddress,
  fromOscarShippingAddress,
  toOscarShippingAddress,
  type ShippingContactFields,
} from '@/app/lib/oscar-address-map';
import { getPhonePlaceholder } from '@/app/lib/phone-placeholder';
import {
  DEFAULT_SHIPPING_COUNTRY,
  getPreferredShippingCountry,
  resolveInitialShippingCountry,
  setPreferredShippingCountry,
} from '@/app/lib/shipping-country-preference';
import { useLanguage, useTranslations } from '../../i18n/LanguageContext';

// Re-export ShippingAddress for use by CheckoutForm
export type { ShippingAddress };

interface ShippingFormProps {
  onComplete: (address: ShippingAddress) => void;
  initialData?: ShippingAddress;
  onShippingMethodsChange?: (methods: ShippingMethod[]) => void;
  onSelectedMethodChange?: (method: ShippingMethod | null) => void;
  selectedShippingMethod?: ShippingMethod | null;
  currency?: string;
  /** When true, keep existing shipping method if re-fetch fails (e.g. Edit from payment). */
  isReturningFromPayment?: boolean;
}

const validateAddress = createValidator(addressSupplier);

export function ShippingForm({
  onComplete,
  initialData,
  onShippingMethodsChange,
  onSelectedMethodChange,
  selectedShippingMethod,
  currency,
  isReturningFromPayment = false,
}: ShippingFormProps) {
  const t = useTranslations();
  const tCheckout = useTranslations('checkout');
  const { locale } = useLanguage();

  const [contact, setContact] = useState<ShippingContactFields>(() =>
    contactFromShippingAddress(initialData)
  );
  // SSR-safe default; preferred country is applied after mount (see effect below).
  const [country, setCountry] = useState(() =>
    (initialData?.country || DEFAULT_SHIPPING_COUNTRY).toUpperCase()
  );
  const [addressData, setAddressData] = useState<AddressData>(() => {
    if (initialData) return fromOscarShippingAddress(initialData);
    return createAddressData(DEFAULT_SHIPPING_COUNTRY);
  });

  const [contactErrors, setContactErrors] = useState<
    Partial<Record<keyof ShippingContactFields | 'country', string>>
  >({});
  const [addressErrors, setAddressErrors] = useState<
    Partial<Record<AddressField, string>>
  >({});
  const [isLoadingShippingMethods, setIsLoadingShippingMethods] = useState(false);
  const [shippingMethods, setShippingMethods] = useState<ShippingMethod[]>([]);
  const [shippingError, setShippingError] = useState<string | null>(null);

  const prevCurrencyRef = useRef(currency);

  // Restore last-selected country from localStorage when starting a fresh form.
  useEffect(() => {
    if (initialData?.country) return;
    const preferred = getPreferredShippingCountry();
    setCountry(preferred);
    setAddressData((prev) => {
      if (prev.regionCode === preferred) return prev;
      const next = createAddressData(preferred);
      next.addressLine = prev.addressLine;
      return next;
    });
  }, [initialData?.country]);

  // Sync when parent passes new initialData (edit from payment)
  useEffect(() => {
    if (!initialData) return;
    setContact(contactFromShippingAddress(initialData));
    const nextCountry = resolveInitialShippingCountry(initialData.country);
    setCountry(nextCountry);
    setPreferredShippingCountry(nextCountry);
    setAddressData(fromOscarShippingAddress(initialData));
  }, [initialData]);

  const handleCountryChange = useCallback((code: string) => {
    const next = code.toUpperCase();
    setCountry(next);
    setPreferredShippingCountry(next);
    setAddressData((prev) => {
      const nextData = createAddressData(next);
      // Keep street lines across country switch; clear region-specific slots
      nextData.addressLine = prev.addressLine;
      return nextData;
    });
    if (contactErrors.country) {
      setContactErrors((prev) => ({ ...prev, country: undefined }));
    }
    setAddressErrors({});
  }, [contactErrors.country]);

  const address = useMemo(
    () =>
      toOscarShippingAddress(contact, {
        ...addressData,
        regionCode: country,
      }),
    [contact, addressData, country]
  );

  const isAddressIncomplete =
    !address.country ||
    !address.first_name.trim() ||
    !address.last_name.trim() ||
    !address.line1.trim();

  // Fetch shipping methods when address or currency changes
  useEffect(() => {
    let didCancel = false;

    const fetchShippingMethods = async () => {
      const currencyChanged = prevCurrencyRef.current !== currency;
      prevCurrencyRef.current = currency;

      if (!address.country) return;

      const hasRequiredFields =
        address.country &&
        address.first_name.trim() &&
        address.last_name.trim() &&
        address.line1.trim();

      if (!hasRequiredFields) {
        if (didCancel) return;
        setShippingMethods([]);
        onShippingMethodsChange?.([]);
        onSelectedMethodChange?.(null);
        return;
      }

      if (!didCancel) {
        setIsLoadingShippingMethods(true);
        setShippingError(null);
      }

      try {
        const methods = await getShippingMethods(address, { currency });

        if (didCancel) return;

        setShippingMethods(methods);
        onShippingMethodsChange?.(methods);

        if (methods.length > 0 && onSelectedMethodChange) {
          const isSelectedAvailable =
            selectedShippingMethod &&
            methods.some((m) => m.code === selectedShippingMethod.code);

          if (currencyChanged || !isSelectedAvailable) {
            onSelectedMethodChange(methods[0]);
          }
        } else if (methods.length === 0 && onSelectedMethodChange) {
          onSelectedMethodChange(null);
        }
      } catch (err) {
        if (didCancel) return;

        console.error('Failed to fetch shipping methods:', err);

        const canKeepExistingSelection =
          isReturningFromPayment && !!selectedShippingMethod;

        if (!canKeepExistingSelection) {
          setShippingError(tCheckout('shippingSection.unableToLoad'));
          setShippingMethods([]);
          onShippingMethodsChange?.([]);
          onSelectedMethodChange?.(null);
        }
      } finally {
        if (!didCancel) {
          setIsLoadingShippingMethods(false);
        }
      }
    };

    fetchShippingMethods();

    return () => {
      didCancel = true;
    };
  }, [
    address.country,
    address.first_name,
    address.last_name,
    address.line1,
    address.line2,
    address.line3,
    address.line4,
    address.state,
    address.postcode,
    currency,
    isReturningFromPayment,
  ]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleContactChange = (
    field: keyof ShippingContactFields,
    value: string
  ) => {
    setContact((prev) => ({ ...prev, [field]: value }));
    if (contactErrors[field]) {
      setContactErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const validate = async (): Promise<boolean> => {
    const nextContactErrors: Partial<
      Record<keyof ShippingContactFields | 'country', string>
    > = {};

    if (!contact.first_name.trim()) {
      nextContactErrors.first_name = tCheckout('validation.firstNameRequired');
    }
    if (!contact.last_name.trim()) {
      nextContactErrors.last_name = tCheckout('validation.lastNameRequired');
    }
    if (!country.trim()) {
      nextContactErrors.country = tCheckout('validation.countryRequired');
    }
    if (!contact.phone_number?.trim()) {
      nextContactErrors.phone_number = tCheckout('validation.phoneRequired');
    }

    const payload: AddressData = { ...addressData, regionCode: country };
    const messages = getAddressMessages(locale);

    // Ensure region rules are loaded before validate
    if (
      typeof addressSupplier.loadRules === 'function' &&
      !addressSupplier.isLoaded?.(country)
    ) {
      await addressSupplier.loadRules(country);
    }

    const problems = await validateAddress(payload);
    const nextAddressErrors: Partial<Record<AddressField, string>> = {};

    for (const problem of problems) {
      if (!problem.field || nextAddressErrors[problem.field]) continue;
      nextAddressErrors[problem.field] = getProblemErrorMessage(
        problem,
        messages
      );
    }

    // Street required fallback if validator omitted empty street
    if (isFieldEmpty(payload, 'STREET_ADDRESS') && !nextAddressErrors.STREET_ADDRESS) {
      nextAddressErrors.STREET_ADDRESS = tCheckout('validation.streetRequired');
    }

    setContactErrors(nextContactErrors);
    setAddressErrors(nextAddressErrors);

    return (
      Object.keys(nextContactErrors).length === 0 &&
      Object.keys(nextAddressErrors).length === 0
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await validate()) {
      setPreferredShippingCountry(country);
      onComplete({
        ...address,
        phone_number: contact.phone_number.trim(),
      });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <h2 className="text-xl font-semibold text-gray-900">
        {tCheckout('shippingSection.address')}
      </h2>

      {/* Name Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="first_name"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            {t('checkout.firstName')} <span className="text-red-500">*</span>
          </label>
          <input
            id="first_name"
            type="text"
            value={contact.first_name}
            onChange={(e) => handleContactChange('first_name', e.target.value)}
            required
            placeholder={tCheckout('placeholders.firstName')}
            autoComplete="given-name"
            className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-burgundy focus:border-burgundy transition-colors ${
              contactErrors.first_name ? 'border-red-500' : 'border-gray-300'
            }`}
          />
          {contactErrors.first_name && (
            <p className="mt-1 text-sm text-red-500">{contactErrors.first_name}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="last_name"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            {t('checkout.lastName')} <span className="text-red-500">*</span>
          </label>
          <input
            id="last_name"
            type="text"
            value={contact.last_name}
            onChange={(e) => handleContactChange('last_name', e.target.value)}
            required
            placeholder={tCheckout('placeholders.lastName')}
            autoComplete="family-name"
            className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-burgundy focus:border-burgundy transition-colors ${
              contactErrors.last_name ? 'border-red-500' : 'border-gray-300'
            }`}
          />
          {contactErrors.last_name && (
            <p className="mt-1 text-sm text-red-500">{contactErrors.last_name}</p>
          )}
        </div>
      </div>

      {/* Country first — drives adaptive field layout */}
      <CountryAutocomplete
        value={country}
        onChange={handleCountryChange}
        error={contactErrors.country}
      />

      <AdaptiveAddressFields
        country={country}
        value={addressData}
        onChange={(next) => {
          setAddressData({ ...next, regionCode: country });
          setAddressErrors({});
        }}
        locale={locale}
        errors={addressErrors}
      />

      {/* Phone Number */}
      <div>
        <label
          htmlFor="phone_number"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          {tCheckout('shippingSection.phone')}{' '}
          <span className="text-red-500">*</span>
        </label>
        <input
          id="phone_number"
          type="tel"
          value={contact.phone_number}
          onChange={(e) => handleContactChange('phone_number', e.target.value)}
          required
          placeholder={getPhonePlaceholder(country)}
          autoComplete="tel"
          className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-burgundy focus:border-burgundy transition-colors ${
            contactErrors.phone_number ? 'border-red-500' : 'border-gray-300'
          }`}
        />
        {contactErrors.phone_number && (
          <p className="mt-1 text-sm text-red-500">{contactErrors.phone_number}</p>
        )}
      </div>

      {/* Delivery Instructions */}
      <div>
        <label
          htmlFor="notes"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          {tCheckout('shippingSection.deliveryInstructions')}
        </label>
        <textarea
          id="notes"
          value={contact.notes}
          onChange={(e) => handleContactChange('notes', e.target.value)}
          placeholder={tCheckout('placeholders.deliveryInstructions')}
          rows={3}
          className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-burgundy focus:border-burgundy transition-colors resize-none"
        />
      </div>

      {isLoadingShippingMethods && (
        <div className="flex items-center justify-center py-4">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-burgundy" />
          <span className="ml-2 text-gray-600">
            {tCheckout('shippingSection.loadingOptions')}
          </span>
        </div>
      )}
      {shippingError && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
          {shippingError}
        </div>
      )}
      {!isLoadingShippingMethods &&
        !shippingError &&
        !isAddressIncomplete &&
        shippingMethods.length === 0 &&
        !(isReturningFromPayment && selectedShippingMethod) && (
          <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg text-yellow-800">
            {tCheckout('shippingSection.noMethods')}
          </div>
        )}

      <button
        type="submit"
        disabled={
          (shippingMethods.length === 0 &&
            !(isReturningFromPayment && selectedShippingMethod)) ||
          isLoadingShippingMethods
        }
        className={`w-full py-3 text-base font-medium rounded-lg transition-colors ${
          (shippingMethods.length === 0 &&
            !(isReturningFromPayment && selectedShippingMethod)) ||
          isLoadingShippingMethods
            ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
            : 'bg-burgundy text-white hover:bg-burgundy-dark'
        }`}
      >
        {isLoadingShippingMethods
          ? t('common.loading')
          : tCheckout('shippingSection.continueToPayment')}
      </button>
    </form>
  );
}
