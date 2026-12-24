// Every country with its currency, and every language the app can switch to. Shared by the page and the server.
const BY_CURRENCY = 'EUR:AD AT AX BE BG BL CY DE EE ES FI FR GF GP GR HR IE IT LT LU LV MC ME MF MQ MT NL PM PT RE SI SK SM VA XK YT|USD:AS BQ EC FM GU IO MH MP PR PW SV TC TL UM US VG VI ZW|GBP:GB GG IM JE|INR:IN|AED:AE|AFN:AF|XCD:AG AI DM GD KN LC MS VC|ALL:AL|AMD:AM|AOA:AO|ARS:AR|AUD:AU CC CX HM KI NF NR TV|AWG:AW|AZN:AZ|BAM:BA|BBD:BB|BDT:BD|XOF:BF BJ CI GW ML NE SN TG|BHD:BH|BIF:BI|BMD:BM|BND:BN|BOB:BO|BRL:BR|BSD:BS|BTN:BT|NOK:BV NO SJ|BWP:BW|BYN:BY|BZD:BZ|CAD:CA|CDF:CD|XAF:CF CG CM GA GQ TD|CHF:CH LI|NZD:CK NU NZ PN TK|CLP:CL|CNY:CN|COP:CO|CRC:CR|CUP:CU|CVE:CV|XCG:CW SX|CZK:CZ|DJF:DJ|DKK:DK FO GL|DOP:DO|DZD:DZ|EGP:EG|MAD:EH MA|ERN:ER|ETB:ET|FJD:FJ|FKP:FK GS|GEL:GE|GHS:GH|GIP:GI|GMD:GM|GNF:GN|GTQ:GT|GYD:GY|HKD:HK|HNL:HN|HTG:HT|HUF:HU|IDR:ID|ILS:IL PS|IQD:IQ|IRR:IR|ISK:IS|JMD:JM|JOD:JO|JPY:JP|KES:KE|KGS:KG|KHR:KH|KMF:KM|KPW:KP|KRW:KR|KWD:KW|KYD:KY|KZT:KZ|LAK:LA|LBP:LB|LKR:LK|LRD:LR|LSL:LS|LYD:LY|MDL:MD|MGA:MG|MKD:MK|MMK:MM|MNT:MN|MOP:MO|MRU:MR|MUR:MU|MVR:MV|MWK:MW|MXN:MX|MYR:MY|MZN:MZ|NAD:NA|XPF:NC PF WF|NGN:NG|NIO:NI|NPR:NP|OMR:OM|PAB:PA|PEN:PE|PGK:PG|PHP:PH|PKR:PK|PLN:PL|PYG:PY|QAR:QA|RON:RO|RSD:RS|RUB:RU|RWF:RW|SAR:SA|SBD:SB|SCR:SC|SDG:SD|SEK:SE|SGD:SG|SHP:SH|SLE:SL|SOS:SO|SRD:SR|SSP:SS|STN:ST|SYP:SY|SZL:SZ|THB:TH|TJS:TJ|TMT:TM|TND:TN|TOP:TO|TRY:TR|TTD:TT|TWD:TW|TZS:TZ|UAH:UA|UGX:UG|UYU:UY|UZS:UZ|VES:VE|VND:VN|VUV:VU|WST:WS|YER:YE|ZAR:ZA|ZMW:ZM';
const CURRENCY = Object.fromEntries(BY_CURRENCY.split('|').flatMap((g) => { const [c, list] = g.split(':'); return list.split(' ').map((k) => [k, c]); }));
export const ALL_COUNTRIES = Object.keys(CURRENCY).sort();
export const currencyOf = (country) => CURRENCY[country] || 'USD';
const regions = new Intl.DisplayNames('en', { type: 'region' });
export const countryName = (c) => (CURRENCY[c] ? regions.of(c) : 'Another country');

// Sarvam's own languages first, then the rest of the world.
export const INDIAN = 'hi bn ta te mr gu kn ml pa od ur as ne kok mai sa sd ks doi brx mni sat'.split(' ');
export const LANGUAGES = ['en', ...INDIAN, ...'es pt fr de it nl pl ro cs sk hu el bg hr sr bs sl uk ru sv da no fi is et lv lt ga cy ca eu gl mt sq mk tr az kk ky uz tk ka hy he ar fa ps ku si dv my th lo km vi id ms fil jv ja ko zh zh-TW mn sw am so ha yo ig zu xh af rw'.split(' ')];
const OWN = { od: 'ଓଡ଼ିଆ', kok: 'कोंकणी', mai: 'मैथिली', sa: 'संस्कृतम्', ks: 'کٲشُر', doi: 'डोगरी', brx: 'बड़ो', mni: 'মৈতৈলোন্', sat: 'ᱥᱟᱱᱛᱟᱲᱤ', dv: 'ދިވެހި', 'zh-TW': '繁體中文', fil: 'Filipino' };
const intl = (code) => (code === 'od' ? 'or' : code);
const english = new Intl.DisplayNames('en', { type: 'language' });
export const languageName = (code) => (code === 'zh' ? 'Simplified Chinese' : code === 'zh-TW' ? 'Traditional Chinese' : english.of(intl(code)));
export function ownName(code) {
  if (OWN[code]) return OWN[code];
  try { const n = new Intl.DisplayNames(intl(code), { type: 'language' }).of(intl(code)); return n === intl(code) ? languageName(code) : n[0].toLocaleUpperCase(intl(code)) + n.slice(1); } catch { return languageName(code); }
}
export const isRtl = (code) => ['ar', 'ur', 'he', 'fa', 'ps', 'ku', 'sd', 'ks', 'dv'].includes(code);
/** The language most people speak in a country, if the app has it. */
export function usualLanguage(country) {
  try {
    const m = new Intl.Locale(`und-${country}`).maximize(), l = m.language === 'nb' || m.language === 'nn' ? 'no' : m.language === 'zh' && m.script === 'Hant' ? 'zh-TW' : m.language === 'or' ? 'od' : m.language;
    return LANGUAGES.includes(l) ? l : 'en';
  } catch { return 'en'; }
}
