import type { AddressData, AddressField } from '@piplup/libaddressinput';
import { createAddressData } from '@piplup/libaddressinput';
import type { ShippingAddress } from '@/app/types';

/** Contact fields owned by ShippingForm (not part of libaddressinput AddressData). */
export type ShippingContactFields = Pick<
  ShippingAddress,
  'first_name' | 'last_name' | 'phone_number' | 'notes'
>;

const ADAPTIVE_FIELDS: AddressField[] = [
  'STREET_ADDRESS',
  'DEPENDENT_LOCALITY',
  'LOCALITY',
  'ADMIN_AREA',
  'POSTAL_CODE',
  'SORTING_CODE',
];

/** Fields we render from libaddressinput (exclude name/org/country). */
export function isAdaptiveAddressField(field: AddressField | string): boolean {
  return ADAPTIVE_FIELDS.includes(field as AddressField);
}

/**
 * Map libaddressinput AddressData → Oscar ShippingAddress location slots.
 * Clears slots that are empty so country switches do not leak stale values.
 */
export function toOscarShippingAddress(
  contact: ShippingContactFields,
  address: AddressData
): ShippingAddress {
  const lines = (address.addressLine ?? []).map((l) => l.trim()).filter(Boolean);
  const line1 = lines[0] ?? '';
  const line2 = lines.slice(1).join(', ');

  const postal = address.postalCode?.trim() ?? '';
  const sorting = address.sortingCode?.trim() ?? '';
  const postcode = [postal, sorting].filter(Boolean).join(' ');

  return {
    first_name: contact.first_name,
    last_name: contact.last_name,
    phone_number: contact.phone_number,
    notes: contact.notes ?? '',
    country: (address.regionCode || '').toUpperCase(),
    line1,
    line2,
    line3: address.dependentLocality?.trim() ?? '',
    line4: address.locality?.trim() ?? '',
    state: address.administrativeArea?.trim() ?? '',
    postcode,
  };
}

/** Reverse map Oscar → AddressData for edit / return-from-payment hydration. */
export function fromOscarShippingAddress(addr: ShippingAddress): AddressData {
  const data = createAddressData((addr.country || 'HK').toUpperCase());
  const line1 = addr.line1?.trim() ?? '';
  const line2 = addr.line2?.trim() ?? '';
  data.addressLine = [line1, line2].filter((l) => l.length > 0);
  if (data.addressLine.length === 0) {
    data.addressLine = undefined;
  }
  data.dependentLocality = addr.line3?.trim() || undefined;
  data.locality = addr.line4?.trim() || undefined;
  data.administrativeArea = addr.state?.trim() || undefined;
  data.postalCode = addr.postcode?.trim() || undefined;
  return data;
}

export function emptyShippingContact(): ShippingContactFields {
  return {
    first_name: '',
    last_name: '',
    phone_number: '',
    notes: '',
  };
}

export function contactFromShippingAddress(
  addr?: ShippingAddress
): ShippingContactFields {
  if (!addr) return emptyShippingContact();
  return {
    first_name: addr.first_name ?? '',
    last_name: addr.last_name ?? '',
    phone_number: addr.phone_number ?? '',
    notes: addr.notes ?? '',
  };
}
