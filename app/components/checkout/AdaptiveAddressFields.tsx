'use client';

import { useMemo } from 'react';
import type { AddressData, AddressField } from '@piplup/libaddressinput';
import { getFieldValue } from '@piplup/libaddressinput';
import {
  AddressProvider,
  useAddress,
  useSubRegions,
  type FieldMeta,
} from '@piplup/libaddressinput-react';
import { addressSupplier } from '@/app/lib/address-supplier';
import { toAddressLocale } from '@/app/lib/address-locale';
import { getAddressMessages } from '@/app/lib/address-messages';
import { isAdaptiveAddressField } from '@/app/lib/oscar-address-map';
import type { Locale } from '@/app/i18n/settings';

const INPUT_CLASS =
  'w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-burgundy focus:border-burgundy transition-colors';
const INPUT_ERROR_CLASS =
  'w-full px-4 py-2.5 border border-red-500 rounded-lg focus:ring-2 focus:ring-burgundy focus:border-burgundy transition-colors';

interface AdaptiveAddressFieldsProps {
  country: string;
  value: AddressData;
  onChange: (next: AddressData) => void;
  locale: Locale;
  errors?: Partial<Record<AddressField, string>>;
}

function AdaptiveFieldRow({
  field,
  value,
  onChange,
  error,
  localityOptions,
  dependentLocalityOptions,
}: {
  field: FieldMeta;
  value: AddressData;
  onChange: (next: AddressData) => void;
  error?: string;
  localityOptions: ReturnType<typeof useSubRegions>;
  dependentLocalityOptions: ReturnType<typeof useSubRegions>;
}) {
  const inputClass = error ? INPUT_ERROR_CLASS : INPUT_CLASS;

  const setScalar = (key: keyof AddressData, nextValue: string) => {
    onChange({
      ...value,
      [key]: nextValue || undefined,
      ...(key === 'administrativeArea'
        ? { locality: undefined, dependentLocality: undefined }
        : {}),
      ...(key === 'locality' ? { dependentLocality: undefined } : {}),
    });
  };

  if (field.field === 'STREET_ADDRESS') {
    const lines = value.addressLine ?? ['', ''];
    const line1 = lines[0] ?? '';
    const line2 = lines[1] ?? '';
    return (
      <div className="space-y-4">
        <div>
          <label
            htmlFor="address_line1"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            {field.label}
            {field.required && <span className="text-red-500"> *</span>}
          </label>
          <input
            id="address_line1"
            type="text"
            value={line1}
            autoComplete="address-line1"
            required={field.required}
            onChange={(e) => {
              const next = [e.target.value, line2];
              onChange({
                ...value,
                addressLine: next.some((l) => l.trim()) ? next : undefined,
              });
            }}
            className={inputClass}
          />
          {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
        </div>
        {field.multiline && (
          <div>
            <label htmlFor="address_line2" className="sr-only">
              {field.label} 2
            </label>
            <input
              id="address_line2"
              type="text"
              value={line2}
              autoComplete="address-line2"
              onChange={(e) => {
                const next = [line1, e.target.value];
                onChange({
                  ...value,
                  addressLine: next.some((l) => l.trim()) ? next : undefined,
                });
              }}
              className={INPUT_CLASS}
            />
          </div>
        )}
      </div>
    );
  }

  const isLocalitySelect =
    field.field === 'LOCALITY' && localityOptions.length > 0;
  const isDependentSelect =
    field.field === 'DEPENDENT_LOCALITY' && dependentLocalityOptions.length > 0;
  const useSelect = field.isSelect || isLocalitySelect || isDependentSelect;
  const options = isDependentSelect
    ? dependentLocalityOptions
    : isLocalitySelect
      ? localityOptions
      : field.options;

  if (useSelect && options && options.length > 0) {
    const current = getFieldValue(value, field.field);
    return (
      <div className={field.length === 'short' ? 'min-w-0 flex-1' : ''}>
        <label
          htmlFor={`addr_${field.field}`}
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          {field.label}
          {field.required && <span className="text-red-500"> *</span>}
        </label>
        <select
          id={`addr_${field.field}`}
          value={current}
          autoComplete={field.autoComplete}
          required={field.required}
          onChange={(e) => setScalar(field.key, e.target.value)}
          className={inputClass}
        >
          <option value="">—</option>
          {options.map((opt) => (
            <option key={opt.key} value={opt.key}>
              {opt.label}
            </option>
          ))}
        </select>
        {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
      </div>
    );
  }

  const current = getFieldValue(value, field.field);

  return (
    <div className={field.length === 'short' ? 'min-w-0 flex-1' : ''}>
      <label
        htmlFor={`addr_${field.field}`}
        className="block text-sm font-medium text-gray-700 mb-1"
      >
        {field.label}
        {field.required && <span className="text-red-500"> *</span>}
      </label>
      <input
        id={`addr_${field.field}`}
        type="text"
        value={current}
        autoComplete={field.autoComplete}
        required={field.required}
        onChange={(e) => setScalar(field.key, e.target.value)}
        className={inputClass}
      />
      {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
    </div>
  );
}

function AdaptiveFieldsInner({
  value,
  onChange,
  errors,
  addressState,
}: {
  value: AddressData;
  onChange: (next: AddressData) => void;
  errors?: Partial<Record<AddressField, string>>;
  addressState: ReturnType<typeof useAddress>;
}) {
  const localityOptions = useSubRegions('LOCALITY', {
    state: addressState,
    parentKey: value.administrativeArea || undefined,
  });
  const dependentLocalityOptions = useSubRegions('DEPENDENT_LOCALITY', {
    state: addressState,
    parentKey: value.locality || undefined,
  });

  const visibleRows = useMemo(
    () =>
      addressState.rows
        .map((row) => row.filter((f) => isAdaptiveAddressField(f.field)))
        .filter((row) => row.length > 0),
    [addressState.rows]
  );

  if (addressState.loading && visibleRows.length === 0) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-10 bg-gray-100 rounded-lg" />
        <div className="h-10 bg-gray-100 rounded-lg" />
        <div className="h-10 bg-gray-100 rounded-lg" />
      </div>
    );
  }

  if (addressState.error) {
    return (
      <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
        {addressState.error.message}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {visibleRows.map((row, rowIndex) => (
        <div
          key={row.map((f) => f.field).join('-') || rowIndex}
          className={
            row.length > 1
              ? 'grid grid-cols-1 sm:grid-cols-3 gap-4'
              : undefined
          }
        >
          {row.map((field) => (
            <AdaptiveFieldRow
              key={field.field}
              field={field}
              value={value}
              onChange={onChange}
              error={errors?.[field.field]}
              localityOptions={localityOptions}
              dependentLocalityOptions={dependentLocalityOptions}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export function AdaptiveAddressFields({
  country,
  value,
  onChange,
  locale,
  errors,
}: AdaptiveAddressFieldsProps) {
  const addressLocale = toAddressLocale(locale);
  const messages = useMemo(() => getAddressMessages(locale), [locale]);

  const addressState = useAddress({
    supplier: addressSupplier,
    region: country,
    locale: addressLocale,
    messages,
  });

  return (
    <AddressProvider value={addressState}>
      <AdaptiveFieldsInner
        value={value}
        onChange={onChange}
        errors={errors}
        addressState={addressState}
      />
    </AddressProvider>
  );
}

