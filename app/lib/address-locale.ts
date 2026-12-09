import type { Locale } from '@/app/i18n/settings';

/** Map app locale → BCP-47 tag for libaddressinput layouts / region trees. */
export function toAddressLocale(locale: Locale | string): string {
  switch (locale) {
    case 'zh-hans':
      return 'zh-CN';
    case 'zh-hant':
      return 'zh-HK';
    case 'ru':
      return 'ru';
    case 'en':
    default:
      return 'en';
  }
}
