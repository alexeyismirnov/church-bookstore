import countries from './countries.json';

export const SHIPPING_COUNTRY_STORAGE_KEY = 'shipping_country';
export const DEFAULT_SHIPPING_COUNTRY = 'HK';

const COUNTRY_CODES = new Set(countries.map((c) => c.code.toUpperCase()));

function isKnownCountry(code: string): boolean {
  return COUNTRY_CODES.has(code.toUpperCase());
}

/** Last country the user picked on the shipping form (browser-local). */
export function getPreferredShippingCountry(): string {
  if (typeof window === 'undefined') return DEFAULT_SHIPPING_COUNTRY;
  try {
    const saved = window.localStorage.getItem(SHIPPING_COUNTRY_STORAGE_KEY);
    if (saved && isKnownCountry(saved)) {
      return saved.toUpperCase();
    }
  } catch {
    // ignore quota / private mode
  }
  return DEFAULT_SHIPPING_COUNTRY;
}

export function setPreferredShippingCountry(countryCode: string): void {
  const code = (countryCode || '').trim().toUpperCase();
  if (!code || !isKnownCountry(code)) return;
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SHIPPING_COUNTRY_STORAGE_KEY, code);
  } catch {
    // ignore quota / private mode
  }
}

/** Resolve initial country: explicit address > saved preference > HK. */
export function resolveInitialShippingCountry(
  initialCountry?: string | null
): string {
  const fromInitial = (initialCountry || '').trim().toUpperCase();
  if (fromInitial && isKnownCountry(fromInitial)) {
    return fromInitial;
  }
  return getPreferredShippingCountry();
}
