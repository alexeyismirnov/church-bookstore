import { en as enMessages } from '@piplup/libaddressinput/messages/en';
import type { Locale } from '@/app/i18n/settings';

type MessagePack = Record<string, string>;

/** Traditional Chinese labels/messages for libaddressinput field labelIds. */
const zhHant: MessagePack = {
  ...enMessages,
  COUNTRY_OR_REGION_LABEL: '國家／地區',
  LOCALITY_LABEL: '城市',
  POST_TOWN: '郵政市鎮',
  SUBURB: '郊區',
  TOWNLAND: '鎮區',
  VILLAGE_TOWNSHIP: '鄉村／鄉鎮',
  ADDRESS_LINE_1_LABEL: '街道地址',
  EIR_CODE_LABEL: 'Eircode',
  PIN_CODE_LABEL: '郵政編碼',
  POSTAL_CODE_LABEL: '郵遞區號',
  ZIP_CODE_LABEL: '郵遞區號',
  AREA: '地區',
  COUNTY: '縣',
  DEPARTMENT: '省',
  DISTRICT: '區',
  DO_SI: '道／市',
  EMIRATE: '酋長國',
  ISLAND: '島',
  OBLAST: '州',
  PARISH: '教區',
  PREFECTURE: '都道府縣',
  PROVINCE: '省',
  STATE: '州',
  ORGANIZATION_LABEL: '機構',
  RECIPIENT_LABEL: '姓名',
  NEIGHBORHOOD: '鄰里',
  MISSING_REQUIRED_FIELD: '此欄位不能留空。',
  UNKNOWN_VALUE: '$1 不是此欄位的有效值。',
  UNRECOGNIZED_FORMAT_POSTAL_CODE: '郵遞區號格式無法識別。',
  UNRECOGNIZED_FORMAT_ZIP: '郵遞區號格式無法識別。',
  MISMATCHING_VALUE_POSTAL_CODE: '此郵遞區號似乎與此地址的其他部分不符。',
  MISMATCHING_VALUE_ZIP: '此郵遞區號似乎與此地址的其他部分不符。',
};

/** Simplified Chinese labels/messages. */
const zhHans: MessagePack = {
  ...enMessages,
  COUNTRY_OR_REGION_LABEL: '国家/地区',
  LOCALITY_LABEL: '城市',
  POST_TOWN: '邮政市镇',
  SUBURB: '郊区',
  TOWNLAND: '镇区',
  VILLAGE_TOWNSHIP: '乡村/乡镇',
  ADDRESS_LINE_1_LABEL: '街道地址',
  EIR_CODE_LABEL: 'Eircode',
  PIN_CODE_LABEL: '邮政编码',
  POSTAL_CODE_LABEL: '邮政编码',
  ZIP_CODE_LABEL: '邮政编码',
  AREA: '地区',
  COUNTY: '县',
  DEPARTMENT: '省',
  DISTRICT: '区',
  DO_SI: '道/市',
  EMIRATE: '酋长国',
  ISLAND: '岛',
  OBLAST: '州',
  PARISH: '教区',
  PREFECTURE: '都道府县',
  PROVINCE: '省',
  STATE: '州',
  ORGANIZATION_LABEL: '机构',
  RECIPIENT_LABEL: '姓名',
  NEIGHBORHOOD: '邻里',
  MISSING_REQUIRED_FIELD: '此字段不能留空。',
  UNKNOWN_VALUE: '$1 不是此字段的有效值。',
  UNRECOGNIZED_FORMAT_POSTAL_CODE: '邮政编码格式无法识别。',
  UNRECOGNIZED_FORMAT_ZIP: '邮政编码格式无法识别。',
  MISMATCHING_VALUE_POSTAL_CODE: '此邮政编码似乎与此地址的其他部分不符。',
  MISMATCHING_VALUE_ZIP: '此邮政编码似乎与此地址的其他部分不符。',
};

/** Russian labels/messages. */
const ru: MessagePack = {
  ...enMessages,
  COUNTRY_OR_REGION_LABEL: 'Страна / регион',
  LOCALITY_LABEL: 'Город',
  POST_TOWN: 'Почтовый город',
  SUBURB: 'Пригород',
  TOWNLAND: 'Таунленд',
  VILLAGE_TOWNSHIP: 'Деревня / посёлок',
  ADDRESS_LINE_1_LABEL: 'Адрес',
  EIR_CODE_LABEL: 'Eircode',
  PIN_CODE_LABEL: 'Индекс',
  POSTAL_CODE_LABEL: 'Почтовый индекс',
  ZIP_CODE_LABEL: 'Почтовый индекс',
  AREA: 'Район',
  COUNTY: 'Округ',
  DEPARTMENT: 'Департамент',
  DISTRICT: 'Район',
  DO_SI: 'До/Си',
  EMIRATE: 'Эмират',
  ISLAND: 'Остров',
  OBLAST: 'Область',
  PARISH: 'Приход',
  PREFECTURE: 'Префектура',
  PROVINCE: 'Провинция',
  STATE: 'Штат',
  ORGANIZATION_LABEL: 'Организация',
  RECIPIENT_LABEL: 'Имя',
  NEIGHBORHOOD: 'Микрорайон',
  MISSING_REQUIRED_FIELD: 'Это поле обязательно.',
  UNKNOWN_VALUE: '$1 не распознано как допустимое значение для этого поля.',
  UNRECOGNIZED_FORMAT_POSTAL_CODE: 'Формат почтового индекса не распознан.',
  UNRECOGNIZED_FORMAT_ZIP: 'Формат почтового индекса не распознан.',
  MISMATCHING_VALUE_POSTAL_CODE:
    'Этот почтовый индекс, похоже, не соответствует остальной части адреса.',
  MISMATCHING_VALUE_ZIP:
    'Этот почтовый индекс, похоже, не соответствует остальной части адреса.',
};

const PACKS: Record<Locale, MessagePack> = {
  en: enMessages,
  'zh-hant': zhHant,
  'zh-hans': zhHans,
  ru,
};

export function getAddressMessages(locale: Locale | string): MessagePack {
  if (locale in PACKS) {
    return PACKS[locale as Locale];
  }
  return enMessages;
}
