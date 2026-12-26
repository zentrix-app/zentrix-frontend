import { KycIdType, type KycFormValues } from './types';

export const KYC_MIN_AGE_YEARS = 18;
export const KYC_PHOTO_TYPES: readonly string[] = ['image/jpeg', 'image/png'];
export const KYC_MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const KYC_TEXT_MAX_LENGTH = { fullName: 200, idNumber: 40 } as const;
// Same rule as compliance-svc, which upper-cases the number first
export const KYC_ID_NUMBER = /^[A-Z0-9][A-Z0-9 ./-]{2,38}[A-Z0-9]$/i;
export const KYC_ID_TYPES: readonly KycIdType[] = Object.values(KycIdType);

export const EMPTY_KYC_FORM: KycFormValues = {
  fullName: '',
  birthDate: '',
  country: 'VN',
  idType: KycIdType.NATIONAL_ID,
  idNumber: '',
  idFront: null,
  idBack: null,
  selfie: null
};

// ISO 3166-1 alpha-2; names come from Intl.DisplayNames in the viewer's language
export const COUNTRY_CODES: readonly string[] = (
  'AD AE AF AG AI AL AM AO AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BW BY BZ ' +
  'CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR ' +
  'GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GT GU GW GY HK HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP ' +
  'KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ ' +
  'NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW ' +
  'SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ ' +
  'UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'
).split(' ');
