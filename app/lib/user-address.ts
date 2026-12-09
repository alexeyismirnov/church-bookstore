import type { OscarUserAddress, ShippingAddress } from '@/app/types';
import {
  getAuthHeaders,
  getOscarDirectApiBase,
  getStoredToken,
} from '@/app/lib/api';

const PHONE_NOTES_RE = /^Phone:\s*(.+)$/i;

/** Extract ISO country code from a code or Oscar countries URL. */
function normalizeCountryCode(country: string): string {
  const trimmed = country.trim();
  const urlMatch = trimmed.match(/\/countries\/([A-Z]{2})\/?$/i);
  if (urlMatch) return urlMatch[1].toUpperCase();
  return trimmed.toUpperCase();
}

function countryUrl(code: string): string {
  return `${getOscarDirectApiBase()}/countries/${normalizeCountryCode(code)}/`;
}

/** Pull `Phone: …` out of notes into phone_number when the field is empty. */
export function splitPhoneFromNotes(phone: string | undefined, notes: string | undefined): {
  phone_number: string;
  notes: string;
} {
  let phone_number = (phone || '').trim();
  const rawNotes = (notes || '').trim();
  if (phone_number || !rawNotes) {
    return { phone_number, notes: rawNotes };
  }

  const kept: string[] = [];
  for (const line of rawNotes.split(/\r?\n/)) {
    const match = line.trim().match(PHONE_NOTES_RE);
    if (match && !phone_number) {
      phone_number = match[1].trim();
    } else if (line.trim()) {
      kept.push(line.trim());
    }
  }
  return { phone_number, notes: kept.join('\n') };
}

export function oscarUserAddressToShippingAddress(
  row: OscarUserAddress
): ShippingAddress {
  const { phone_number, notes } = splitPhoneFromNotes(
    row.phone_number,
    row.notes
  );
  return {
    first_name: row.first_name || '',
    last_name: row.last_name || '',
    line1: row.line1 || '',
    line2: row.line2 || '',
    line3: row.line3 || '',
    line4: row.line4 || '',
    state: row.state || '',
    postcode: row.postcode || '',
    country: normalizeCountryCode(row.country || ''),
    phone_number,
    notes,
  };
}

function shippingAddressMatchesRow(
  addr: ShippingAddress,
  row: OscarUserAddress
): boolean {
  const mapped = oscarUserAddressToShippingAddress(row);
  return (
    mapped.country === normalizeCountryCode(addr.country) &&
    mapped.line1.trim().toLowerCase() === addr.line1.trim().toLowerCase() &&
    mapped.first_name.trim().toLowerCase() === addr.first_name.trim().toLowerCase() &&
    mapped.last_name.trim().toLowerCase() === addr.last_name.trim().toLowerCase() &&
    (mapped.postcode || '').trim().toLowerCase() ===
      (addr.postcode || '').trim().toLowerCase()
  );
}

function unwrapAddressList(data: unknown): OscarUserAddress[] {
  if (Array.isArray(data)) return data as OscarUserAddress[];
  if (data && typeof data === 'object' && Array.isArray((data as { results?: unknown }).results)) {
    return (data as { results: OscarUserAddress[] }).results;
  }
  return [];
}

function pickDefaultRow(rows: OscarUserAddress[]): OscarUserAddress | null {
  if (rows.length === 0) return null;
  const flagged = rows.find((r) => r.is_default_for_shipping);
  if (flagged) return flagged;
  // Oscar orders by -num_orders_as_shipping_address; keep that if present,
  // otherwise sort client-side as a safety net.
  const sorted = [...rows].sort((a, b) => {
    const orders =
      (b.num_orders_as_shipping_address || 0) -
      (a.num_orders_as_shipping_address || 0);
    if (orders !== 0) return orders;
    const aDate = a.date_created ? Date.parse(a.date_created) : 0;
    const bDate = b.date_created ? Date.parse(b.date_created) : 0;
    return bDate - aDate;
  });
  return sorted[0];
}

const USER_ADDRESSES_URL = '/api/oscar/useraddresses/';

async function listUserAddresses(): Promise<OscarUserAddress[]> {
  if (!getStoredToken()) return [];

  const response = await fetch(USER_ADDRESSES_URL, {
    method: 'GET',
    headers: getAuthHeaders(),
    cache: 'no-store',
  });

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(
      `Failed to list user addresses: ${response.status}${body ? ` ${body.slice(0, 200)}` : ''}`
    );
  }

  const rows = unwrapAddressList(await response.json());
  if (rows.length === 0) {
    console.warn('[user-address] Address book returned no rows for this user');
  }
  return rows;
}

/** Best shipping address from the user's Oscar address book, or null. */
export async function getDefaultShippingAddress(): Promise<ShippingAddress | null> {
  try {
    const rows = await listUserAddresses();
    const best = pickDefaultRow(rows);
    return best ? oscarUserAddressToShippingAddress(best) : null;
  } catch (err) {
    console.error('Failed to load default shipping address:', err);
    return null;
  }
}

async function patchUserAddress(
  id: number,
  body: Record<string, unknown>
): Promise<Response> {
  return fetch(`${USER_ADDRESSES_URL}${id}/`, {
    method: 'PATCH',
    headers: getAuthHeaders(),
    body: JSON.stringify(body),
  });
}

async function postUserAddress(
  body: Record<string, unknown>
): Promise<Response> {
  return fetch(USER_ADDRESSES_URL, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(body),
  });
}

/**
 * After a successful physical order, mark the matching book row as the
 * default shipping address (Oscar already created/updated it by hash).
 * Best-effort — never throw to the caller.
 */
export async function markDefaultShippingAddress(
  addr: ShippingAddress
): Promise<void> {
  if (!getStoredToken()) return;
  if (!addr?.line1?.trim() || !addr.country?.trim()) return;

  try {
    let rows = await listUserAddresses();
    let match =
      rows.find((r) => shippingAddressMatchesRow(addr, r)) ||
      rows.find((r) => r.is_default_for_shipping) ||
      pickDefaultRow(rows);

    const patchBody: Record<string, unknown> = {
      is_default_for_shipping: true,
    };

    // Promote form phone onto the book row when Oscar left it blank / in notes.
    const phone = addr.phone_number?.trim();
    if (phone && match) {
      const existingPhone = (match.phone_number || '').trim();
      if (!existingPhone) {
        patchBody.phone_number = phone;
      }
    }

    if (match?.id != null) {
      let response = await patchUserAddress(match.id, patchBody);
      if (!response.ok && patchBody.phone_number) {
        // PhoneNumberField may reject — retry default flag only.
        delete patchBody.phone_number;
        response = await patchUserAddress(match.id, patchBody);
      }
      if (!response.ok) {
        console.error(
          'Failed to mark default shipping address:',
          response.status,
          await response.text().catch(() => '')
        );
      }
      return;
    }

    // Fallback: Oscar did not create a book row (unexpected) — create one.
    const createBody: Record<string, unknown> = {
      country: countryUrl(addr.country),
      first_name: addr.first_name,
      last_name: addr.last_name,
      line1: addr.line1,
      line2: addr.line2 || '',
      line3: addr.line3 || '',
      line4: addr.line4 || '',
      state: addr.state || '',
      postcode: addr.postcode || '',
      notes: addr.notes || '',
      is_default_for_shipping: true,
    };
    if (phone) createBody.phone_number = phone;

    let created = await postUserAddress(createBody);
    if (!created.ok && createBody.phone_number) {
      delete createBody.phone_number;
      const notes = (addr.notes || '').trim();
      const phoneLine = `Phone: ${phone}`;
      createBody.notes = notes ? `${notes}\n${phoneLine}` : phoneLine;
      created = await postUserAddress(createBody);
    }

    if (!created.ok) {
      // Duplicate hash → mark existing match as default
      if (created.status === 406) {
        rows = await listUserAddresses();
        match = rows.find((r) => shippingAddressMatchesRow(addr, r)) || null;
        if (match?.id != null) {
          await patchUserAddress(match.id, { is_default_for_shipping: true });
        }
      } else {
        console.error(
          'Failed to create default shipping address:',
          created.status,
          await created.text().catch(() => '')
        );
      }
    }
  } catch (err) {
    console.error('markDefaultShippingAddress failed:', err);
  }
}
