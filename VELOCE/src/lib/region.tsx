import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { setActiveCurrency, INTL_SHIPPING_INR_BASE, type CurrencyCode } from "./format";
import { applyPageTranslation } from "./translate";

export type RegionCode = "IN" | "US" | "GB" | "EU" | "AE" | "AU" | "CA" | "WORLD";

export type LanguageOption = {
  code: string;
  label: string;
  native: string;
  group: "indian" | "world";
  dir?: "rtl";
};

export type LangCode = string;

export type RegionConfig = {
  code: RegionCode;
  label: string;
  currency: CurrencyCode;
  symbol: string;
  locale: string;
  rateFromINR: number;
  decimals: number;
  priceMultiplier: number; // 1 for India, 2 (2x) for all other countries
  shippingINR: number; // 0 for India (free), INTL_SHIPPING_INR_BASE ($2 USD) for all other countries
  defaultLang: LangCode;
  showCricket: boolean;
  flag: string;
  dialCode: string;
  phonePlaceholder: string;
  streetPlaceholder: string;
  cityPlaceholder: string;
  statePlaceholder: string;
  shippingNote: string;
};

export const REGIONS: Record<RegionCode, RegionConfig> = {
  IN: {
    code: "IN",
    label: "India",
    currency: "INR",
    symbol: "₹",
    locale: "en-IN",
    rateFromINR: 1,
    decimals: 0,
    priceMultiplier: 1,
    shippingINR: 0,
    defaultLang: "en",
    showCricket: true,
    flag: "IN",
    dialCode: "+91",
    phonePlaceholder: "10-digit mobile number",
    streetPlaceholder: "Flat 402, Building A",
    cityPlaceholder: "e.g. Bengaluru / Mumbai",
    statePlaceholder: "e.g. Karnataka",
    shippingNote: "COD & Free Express Delivery across India (4–5 days)",
  },
  US: {
    code: "US",
    label: "United States",
    currency: "USD",
    symbol: "$",
    locale: "en-US",
    rateFromINR: 0.012,
    decimals: 2,
    priceMultiplier: 2,
    shippingINR: INTL_SHIPPING_INR_BASE,
    defaultLang: "en",
    showCricket: false,
    flag: "US",
    dialCode: "+1",
    phonePlaceholder: "(555) 123-4567",
    streetPlaceholder: "e.g. 350 Fifth Avenue",
    cityPlaceholder: "e.g. Los Angeles / New York",
    statePlaceholder: "e.g. California / NY",
    shippingNote: "$2.00 Worldwide Tracked Shipping (9–15 days)",
  },
  GB: {
    code: "GB",
    label: "United Kingdom",
    currency: "GBP",
    symbol: "£",
    locale: "en-GB",
    rateFromINR: 0.0095,
    decimals: 2,
    priceMultiplier: 2,
    shippingINR: INTL_SHIPPING_INR_BASE,
    defaultLang: "en",
    showCricket: false,
    flag: "GB",
    dialCode: "+44",
    phonePlaceholder: "7700 900077",
    streetPlaceholder: "e.g. 221B Baker Street",
    cityPlaceholder: "e.g. London / Manchester",
    statePlaceholder: "e.g. Greater London",
    shippingNote: "£1.58 Tracked Shipping (9–15 days)",
  },
  EU: {
    code: "EU",
    label: "Europe",
    currency: "EUR",
    symbol: "€",
    locale: "de-DE",
    rateFromINR: 0.011,
    decimals: 2,
    priceMultiplier: 2,
    shippingINR: INTL_SHIPPING_INR_BASE,
    defaultLang: "en",
    showCricket: false,
    flag: "EU",
    dialCode: "+",
    phonePlaceholder: "+49 170 1234567",
    streetPlaceholder: "e.g. Rue de Rivoli 12",
    cityPlaceholder: "e.g. Paris / Berlin / Madrid",
    statePlaceholder: "e.g. Île-de-France / Bavaria",
    shippingNote: "€1.83 Tracked EU Delivery (9–15 days)",
  },
  AE: {
    code: "AE",
    label: "UAE",
    currency: "AED",
    symbol: "AED",
    locale: "en-AE",
    rateFromINR: 0.044,
    decimals: 2,
    priceMultiplier: 2,
    shippingINR: INTL_SHIPPING_INR_BASE,
    defaultLang: "ar",
    showCricket: false,
    flag: "AE",
    dialCode: "+971",
    phonePlaceholder: "50 123 4567",
    streetPlaceholder: "e.g. Al Barsha 1, Villa 12",
    cityPlaceholder: "e.g. Dubai / Abu Dhabi",
    statePlaceholder: "e.g. Dubai",
    shippingNote: "AED 7.33 Express Gulf Delivery (9–15 days)",
  },
  AU: {
    code: "AU",
    label: "Australia",
    currency: "AUD",
    symbol: "A$",
    locale: "en-AU",
    rateFromINR: 0.0185,
    decimals: 2,
    priceMultiplier: 2,
    shippingINR: INTL_SHIPPING_INR_BASE,
    defaultLang: "en",
    showCricket: false,
    flag: "AU",
    dialCode: "+61",
    phonePlaceholder: "412 345 678",
    streetPlaceholder: "e.g. 120 George Street",
    cityPlaceholder: "e.g. Sydney / Melbourne",
    statePlaceholder: "e.g. NSW / VIC",
    shippingNote: "A$3.08 Tracked Shipping (9–15 days)",
  },
  CA: {
    code: "CA",
    label: "Canada",
    currency: "CAD",
    symbol: "C$",
    locale: "en-CA",
    rateFromINR: 0.0165,
    decimals: 2,
    priceMultiplier: 2,
    shippingINR: INTL_SHIPPING_INR_BASE,
    defaultLang: "en",
    showCricket: false,
    flag: "CA",
    dialCode: "+1",
    phonePlaceholder: "(416) 555-0199",
    streetPlaceholder: "e.g. 100 King Street West",
    cityPlaceholder: "e.g. Toronto / Vancouver",
    statePlaceholder: "e.g. Ontario / BC",
    shippingNote: "C$2.75 Tracked Shipping (9–15 days)",
  },
  WORLD: {
    code: "WORLD",
    label: "International",
    currency: "USD",
    symbol: "$",
    locale: "en-US",
    rateFromINR: 0.012,
    decimals: 2,
    priceMultiplier: 2,
    shippingINR: INTL_SHIPPING_INR_BASE,
    defaultLang: "en",
    showCricket: false,
    flag: "GL",
    dialCode: "+",
    phonePlaceholder: "+XX XXXXXXXXXX",
    streetPlaceholder: "Street address & building number",
    cityPlaceholder: "Your city",
    statePlaceholder: "State / Province / Region",
    shippingNote: "$2.00 Worldwide Tracked Shipping (9–15 days)",
  },
};

// 65 languages: 16 Indian languages + 49 worldwide languages (Google Translate–compatible codes)
export const LANGUAGES: LanguageOption[] = [
  // Major Indian Languages
  { code: "en", label: "English", native: "English", group: "indian" },
  { code: "hi", label: "Hindi", native: "हिन्दी", group: "indian" },
  { code: "kn", label: "Kannada", native: "ಕನ್ನಡ", group: "indian" },
  { code: "te", label: "Telugu", native: "తెలుగు", group: "indian" },
  { code: "ta", label: "Tamil", native: "தமிழ்", group: "indian" },
  { code: "ml", label: "Malayalam", native: "മലയാളം", group: "indian" },
  { code: "mr", label: "Marathi", native: "मराठी", group: "indian" },
  { code: "bn", label: "Bengali", native: "বাংলা", group: "indian" },
  { code: "gu", label: "Gujarati", native: "ગુજરાતી", group: "indian" },
  { code: "pa", label: "Punjabi", native: "ਪੰਜਾਬੀ", group: "indian" },
  { code: "or", label: "Odia", native: "ଓଡ଼ିଆ", group: "indian" },
  { code: "as", label: "Assamese", native: "অসমীয়া", group: "indian" },
  { code: "ur", label: "Urdu", native: "اردو", group: "indian", dir: "rtl" },
  { code: "mai", label: "Maithili", native: "मैथिली", group: "indian" },
  { code: "sa", label: "Sanskrit", native: "संस्कृतम्", group: "indian" },
  { code: "sd", label: "Sindhi", native: "سنڌي", group: "indian", dir: "rtl" },

  // Worldwide Languages
  { code: "es", label: "Spanish", native: "Español", group: "world" },
  { code: "fr", label: "French", native: "Français", group: "world" },
  { code: "de", label: "German", native: "Deutsch", group: "world" },
  { code: "pt", label: "Portuguese", native: "Português", group: "world" },
  { code: "it", label: "Italian", native: "Italiano", group: "world" },
  { code: "nl", label: "Dutch", native: "Nederlands", group: "world" },
  { code: "ru", label: "Russian", native: "Русский", group: "world" },
  { code: "ar", label: "Arabic", native: "العربية", group: "world", dir: "rtl" },
  { code: "zh-CN", label: "Chinese (Simplified)", native: "简体中文", group: "world" },
  { code: "zh-TW", label: "Chinese (Traditional)", native: "繁體中文", group: "world" },
  { code: "ja", label: "Japanese", native: "日本語", group: "world" },
  { code: "ko", label: "Korean", native: "한국어", group: "world" },
  { code: "tr", label: "Turkish", native: "Türkçe", group: "world" },
  { code: "pl", label: "Polish", native: "Polski", group: "world" },
  { code: "uk", label: "Ukrainian", native: "Українська", group: "world" },
  { code: "vi", label: "Vietnamese", native: "Tiếng Việt", group: "world" },
  { code: "th", label: "Thai", native: "ไทย", group: "world" },
  { code: "id", label: "Indonesian", native: "Bahasa Indonesia", group: "world" },
  { code: "ms", label: "Malay", native: "Bahasa Melayu", group: "world" },
  { code: "tl", label: "Filipino", native: "Filipino", group: "world" },
  { code: "fa", label: "Persian", native: "فارسی", group: "world", dir: "rtl" },
  { code: "he", label: "Hebrew", native: "עברית", group: "world", dir: "rtl" },
  { code: "sv", label: "Swedish", native: "Svenska", group: "world" },
  { code: "no", label: "Norwegian", native: "Norsk", group: "world" },
  { code: "da", label: "Danish", native: "Dansk", group: "world" },
  { code: "fi", label: "Finnish", native: "Suomi", group: "world" },
  { code: "el", label: "Greek", native: "Ελληνικά", group: "world" },
  { code: "cs", label: "Czech", native: "Čeština", group: "world" },
  { code: "hu", label: "Hungarian", native: "Magyar", group: "world" },
  { code: "ro", label: "Romanian", native: "Română", group: "world" },
  { code: "bg", label: "Bulgarian", native: "Български", group: "world" },
  { code: "hr", label: "Croatian", native: "Hrvatski", group: "world" },
  { code: "sr", label: "Serbian", native: "Српски", group: "world" },
  { code: "sk", label: "Slovak", native: "Slovenčina", group: "world" },
  { code: "sl", label: "Slovenian", native: "Slovenščina", group: "world" },
  { code: "lt", label: "Lithuanian", native: "Lietuvių", group: "world" },
  { code: "lv", label: "Latvian", native: "Latviešu", group: "world" },
  { code: "et", label: "Estonian", native: "Eesti", group: "world" },
  { code: "sw", label: "Swahili", native: "Kiswahili", group: "world" },
  { code: "am", label: "Amharic", native: "አማርኛ", group: "world" },
  { code: "ne", label: "Nepali", native: "नेपाली", group: "world" },
  { code: "si", label: "Sinhala", native: "සිංහල", group: "world" },
  { code: "my", label: "Burmese", native: "မြန်မာ", group: "world" },
  { code: "km", label: "Khmer", native: "ខ្មែរ", group: "world" },
  { code: "kk", label: "Kazakh", native: "Қазақ", group: "world" },
  { code: "uz", label: "Uzbek", native: "Oʻzbek", group: "world" },
  { code: "af", label: "Afrikaans", native: "Afrikaans", group: "world" },
  { code: "ca", label: "Catalan", native: "Català", group: "world" },
  { code: "is", label: "Icelandic", native: "Íslenska", group: "world" },
  { code: "ga", label: "Irish", native: "Gaeilge", group: "world" },
  { code: "eu", label: "Basque", native: "Euskara", group: "world" },
  { code: "sq", label: "Albanian", native: "Shqip", group: "world" },
  { code: "mk", label: "Macedonian", native: "Македонски", group: "world" },
  { code: "ka", label: "Georgian", native: "ქართული", group: "world" },
];

const LANG_BY_CODE = new Map(LANGUAGES.map((l) => [l.code, l]));
const ALL_LANG_CODES = LANGUAGES.map((l) => l.code);

type TranslationKey =
  | "nav.shop"
  | "nav.newSeason"
  | "nav.football"
  | "nav.cricket"
  | "nav.worldCup"
  | "nav.playerVersion"
  | "nav.customised"
  | "hero.shopDrop"
  | "hero.runway"
  | "hero.shopAll"
  | "hero.customKits"
  | "hero.headline1"
  | "hero.headline2"
  | "runway.football"
  | "runway.cricket"
  | "runway.shopAll"
  | "runway.selectSize"
  | "runway.addLook"
  | "drop.shopAll"
  | "trust.qualityTitle"
  | "trust.qualitySub"
  | "trust.shippingTitleIN"
  | "trust.shippingSubIN"
  | "trust.shippingTitleIntl"
  | "trust.shippingSubIntl"
  | "trust.exchangeTitle"
  | "trust.exchangeSub"
  | "region.title"
  | "region.country"
  | "region.language"
  | "region.done"
  | "cricket.indiaOnlyTitle"
  | "cricket.indiaOnlyBody"
  | "cricket.browseFootball";

const DICT: Record<string, Partial<Record<TranslationKey, string>>> = {
  en: {
    "nav.shop": "Shop",
    "nav.newSeason": "26/27",
    "nav.football": "Football",
    "nav.cricket": "Cricket",
    "nav.worldCup": "World Cup",
    "nav.playerVersion": "Player Version",
    "nav.customised": "Customised",
    "hero.shopDrop": "Shop Drop",
    "hero.runway": "Runway",
    "hero.shopAll": "Shop All",
    "hero.customKits": "Custom Kits",
    "hero.headline1": "OWN THE",
    "hero.headline2": "PITCH.",
    "runway.football": "FOOTBALL RUNWAY",
    "runway.cricket": "CRICKET RUNWAY",
    "runway.shopAll": "Shop All",
    "runway.selectSize": "Select Size",
    "runway.addLook": "Add Look",
    "drop.shopAll": "Shop All",
    "trust.qualityTitle": "Match-Grade Quality",
    "trust.qualitySub": "Breathable engineered weave",
    "trust.shippingTitleIN": "COD & Free Express Delivery",
    "trust.shippingSubIN": "Ships across India (4–5 days)",
    "trust.shippingTitleIntl": "Worldwide Tracked Shipping",
    "trust.shippingSubIntl": "Ships globally (9–15 days)",
    "trust.exchangeTitle": "7-Day Easy Exchange",
    "trust.exchangeSub": "Hassle-free size swaps",
    "region.title": "Select Language",
    "region.country": "Location",
    "region.language": "Language",
    "region.done": "Apply Language",
    "cricket.indiaOnlyTitle": "Cricket Kits Are Available in India Only",
    "cricket.indiaOnlyBody":
      "Based on your location outside India, explore our worldwide collection of match-grade Football and World Cup kits.",
    "cricket.browseFootball": "Explore Football Kits",
  },
  hi: {
    "nav.shop": "शॉप",
    "nav.newSeason": "26/27",
    "nav.football": "फ़ुटबॉल",
    "nav.cricket": "क्रिकेट",
    "nav.worldCup": "वर्ल्ड कप",
    "nav.playerVersion": "प्लेयर वर्ज़न",
    "nav.customised": "कस्टमाइज़्ड",
    "hero.shopDrop": "कलेक्शन देखें",
    "hero.runway": "रनवे",
    "runway.football": "फ़ुटबॉल रनवे",
    "runway.cricket": "क्रिकेट रनवे",
    "runway.shopAll": "सभी देखें",
    "runway.selectSize": "साइज़ चुनें",
    "runway.addLook": "लुक जोड़ें",
    "drop.shopAll": "सभी देखें",
    "region.title": "भाषा चुनें",
    "region.language": "भाषा",
    "region.done": "भाषा लागू करें",
  },
  kn: {
    "nav.shop": "ಶಾಪ್",
    "nav.newSeason": "26/27",
    "nav.football": "ಫುಟ್‌ಬಾಲ್",
    "nav.cricket": "ಕ್ರಿಕೆಟ್",
    "nav.worldCup": "ವರ್ಲ್ಡ್ ಕಪ್",
    "nav.playerVersion": "ಪ್ಲೇಯರ್ ವರ್ಷನ್",
    "nav.customised": "ಕಸ್ಟಮೈಸ್ಡ್",
    "hero.shopDrop": "ಕಲೆಕ್ಷನ್ ನೋಡಿ",
    "hero.runway": "ರನ್‌ವೇ",
    "runway.football": "ಫುಟ್‌ಬಾಲ್ ರನ್‌ವೇ",
    "runway.cricket": "ಕ್ರಿಕೆಟ್ ರನ್‌ವೇ",
    "runway.shopAll": "ಎಲ್ಲಾ ನೋಡಿ",
    "runway.selectSize": "ಸೈಜ್ ಆಯ್ಕೆಮಾಡಿ",
    "runway.addLook": "ಲುಕ್ ಸೇರಿಸಿ",
    "drop.shopAll": "ಎಲ್ಲಾ ನೋಡಿ",
    "region.title": "ಭಾಷೆ ಆಯ್ಕೆಮಾಡಿ",
    "region.language": "ಭಾಷೆ",
    "region.done": "ಭಾಷೆ ಅನ್ವಯಿಸಿ",
  },
  te: {
    "nav.shop": "షాప్",
    "nav.newSeason": "26/27",
    "nav.football": "ఫుట్‌బాల్",
    "nav.cricket": "క్రికెట్",
    "nav.worldCup": "వరల్డ్ కప్",
    "nav.playerVersion": "ప్లేయర్ వెర్షన్",
    "nav.customised": "కస్టమైజ్డ్",
    "hero.shopDrop": "కలెక్షన్ చూడండి",
    "hero.runway": "రన్‌వే",
    "runway.football": "ఫుట్‌బాల్ రన్‌వే",
    "runway.cricket": "క్రికెట్ రన్‌వే",
    "runway.shopAll": "అన్నీ చూడండి",
    "runway.selectSize": "సైజ్ ఎంచుకోండి",
    "runway.addLook": "లుక్ జోడించండి",
    "drop.shopAll": "అన్నీ చూడండి",
    "region.title": "భాష ఎంచుకోండి",
    "region.language": "భాష",
    "region.done": "భాషను వర్తింపజేయండి",
  },
  ta: {
    "nav.shop": "ஷாப்",
    "nav.newSeason": "26/27",
    "nav.football": "கால்பந்து",
    "nav.cricket": "கிரிக்கெட்",
    "nav.worldCup": "உலகக் கோப்பை",
    "nav.playerVersion": "பிளேயர் வெர்ஷன்",
    "nav.customised": "கஸ்டமைஸ்டு",
    "hero.shopDrop": "கலெக்ஷன் பார்க்க",
    "hero.runway": "ரன்வே",
    "runway.football": "கால்பந்து ரன்வே",
    "runway.cricket": "கிரிக்கெட் ரன்வே",
    "runway.shopAll": "அனைத்தும்",
    "runway.selectSize": "அளவை தேர்வு செய்க",
    "runway.addLook": "லுக் சேர்க்க",
    "drop.shopAll": "அனைத்தும்",
    "region.title": "மொழியைத் தேர்ந்தெடுக்கவும்",
    "region.language": "மொழி",
    "region.done": "மொழியைப் பயன்படுத்து",
  },
  ml: {
    "nav.shop": "ഷോപ്പ്",
    "nav.newSeason": "26/27",
    "nav.football": "ഫുട്ബോൾ",
    "nav.cricket": "ക്രിക്കറ്റ്",
    "nav.worldCup": "വേൾഡ് കപ്പ്",
    "nav.playerVersion": "പ്ലെയർ വേർഷൻ",
    "nav.customised": "കസ്റ്റമൈസ്ഡ്",
    "hero.shopDrop": "കലക്ഷൻ കാണുക",
    "hero.runway": "റൺവേ",
    "runway.football": "ഫുട്ബോൾ റൺവേ",
    "runway.cricket": "ക്രിക്കറ്റ് റൺവേ",
    "runway.shopAll": "എല്ലാം കാണുക",
    "runway.selectSize": "സൈസ് തിരഞ്ഞെടുക്കുക",
    "runway.addLook": "ലുക്ക് ചേർക്കുക",
    "drop.shopAll": "എല്ലാം കാണുക",
    "region.title": "ഭാഷ തിരഞ്ഞെടുക്കുക",
    "region.language": "ഭാഷ",
    "region.done": "ഭാഷ പ്രയോഗിക്കുക",
  },
  es: {
    "nav.shop": "Tienda",
    "nav.newSeason": "26/27",
    "nav.football": "Fútbol",
    "nav.cricket": "Cricket",
    "nav.worldCup": "Mundial",
    "nav.playerVersion": "Versión Jugador",
    "nav.customised": "Personalizado",
    "hero.shopDrop": "Ver Colección",
    "hero.runway": "Pasarela",
    "hero.headline1": "DOMINA",
    "hero.headline2": "EL CAMPO.",
    "runway.football": "PASARELA FÚTBOL",
    "runway.cricket": "PASARELA CRICKET",
    "runway.shopAll": "Ver Todo",
    "runway.selectSize": "Elige Talla",
    "runway.addLook": "Añadir Look",
    "drop.shopAll": "Ver Todo",
    "trust.qualityTitle": "Calidad Match-Grade",
    "trust.qualitySub": "Tejido técnico transpirable",
    "trust.shippingTitleIN": "Contra reembolso y envío gratis",
    "trust.shippingSubIN": "Envíos en India",
    "trust.shippingTitleIntl": "Envío mundial con seguimiento",
    "trust.shippingSubIntl": "9–15 días a todo el mundo",
    "trust.exchangeTitle": "Cambio fácil en 7 días",
    "trust.exchangeSub": "Cambios de talla sin complicaciones",
    "region.title": "Seleccionar Idioma",
    "region.language": "Idioma",
    "region.done": "Aplicar Idioma",
    "cricket.indiaOnlyTitle": "Las equipaciones de Cricket solo están disponibles en India",
    "cricket.indiaOnlyBody":
      "Según tu ubicación fuera de India, explora nuestra colección mundial de camisetas de Fútbol y Mundial.",
    "cricket.browseFootball": "Explorar Fútbol",
  },
  fr: {
    "nav.shop": "Boutique",
    "nav.newSeason": "26/27",
    "nav.football": "Football",
    "nav.cricket": "Cricket",
    "nav.worldCup": "Coupe du Monde",
    "nav.playerVersion": "Version Joueur",
    "nav.customised": "Personnalisé",
    "hero.shopDrop": "Voir la Drop",
    "hero.runway": "Défilé",
    "hero.headline1": "MAÎTRISE",
    "hero.headline2": "LE TERRAIN.",
    "runway.football": "DÉFILÉ FOOTBALL",
    "runway.cricket": "DÉFILÉ CRICKET",
    "runway.shopAll": "Tout Voir",
    "runway.selectSize": "Choisir la Taille",
    "runway.addLook": "Ajouter le Look",
    "drop.shopAll": "Tout Voir",
    "trust.qualityTitle": "Qualité Match-Grade",
    "trust.qualitySub": "Tissu respirant haute précision",
    "trust.shippingTitleIN": "Paiement à la livraison",
    "trust.shippingSubIN": "Livraison en Inde",
    "trust.shippingTitleIntl": "Livraison mondiale suivie",
    "trust.shippingSubIntl": "9–15 jours dans le monde",
    "trust.exchangeTitle": "Échange facile sous 7 jours",
    "trust.exchangeSub": "Changement de taille simple",
    "region.title": "Choisir la Langue",
    "region.language": "Langue",
    "region.done": "Appliquer",
    "cricket.indiaOnlyTitle": "Maillots de Cricket réservés à l'Inde",
    "cricket.indiaOnlyBody":
      "Selon votre localisation hors de l'Inde, découvrez notre collection mondiale de maillots de Football.",
    "cricket.browseFootball": "Voir le Football",
  },
  de: {
    "nav.shop": "Shop",
    "nav.newSeason": "26/27",
    "nav.football": "Fußball",
    "nav.cricket": "Cricket",
    "nav.worldCup": "WM",
    "nav.playerVersion": "Spielerversion",
    "nav.customised": "Personalisiert",
    "hero.shopDrop": "Kollektion",
    "hero.runway": "Runway",
    "hero.headline1": "BEHERRSCHE",
    "hero.headline2": "DEN PLATZ.",
    "runway.football": "FUSSBALL RUNWAY",
    "runway.cricket": "CRICKET RUNWAY",
    "runway.shopAll": "Alle ansehen",
    "runway.selectSize": "Größe wählen",
    "runway.addLook": "In den Warenkorb",
    "drop.shopAll": "Alle ansehen",
    "trust.qualityTitle": "Match-Grade Qualität",
    "trust.qualitySub": "Atmungsaktives Gewebe",
    "trust.shippingTitleIN": "Nachnahme & Expressversand",
    "trust.shippingSubIN": "Versand in Indien",
    "trust.shippingTitleIntl": "Weltweiter Versand mit Tracking",
    "trust.shippingSubIntl": "9–15 Tage weltweit",
    "trust.exchangeTitle": "7 Tage Umtausch",
    "trust.exchangeSub": "Einfacher Größenwechsel",
    "region.title": "Sprache wählen",
    "region.language": "Sprache",
    "region.done": "Sprache anwenden",
    "cricket.indiaOnlyTitle": "Cricket-Trikots nur in Indien verfügbar",
    "cricket.indiaOnlyBody":
      "Basierend auf deinem Standort außerhalb Indiens entdecke unsere Fußball- und WM-Trikots.",
    "cricket.browseFootball": "Fußball entdecken",
  },
  pt: {
    "nav.shop": "Loja",
    "nav.newSeason": "26/27",
    "nav.football": "Futebol",
    "nav.cricket": "Críquete",
    "nav.worldCup": "Copa",
    "nav.playerVersion": "Versão Jogador",
    "nav.customised": "Personalizado",
    "hero.shopDrop": "Ver Coleção",
    "hero.runway": "Passarela",
    "hero.headline1": "DOMINE",
    "hero.headline2": "O CAMPO.",
    "runway.football": "PASSARELA FUTEBOL",
    "runway.cricket": "PASSARELA CRÍQUETE",
    "runway.shopAll": "Ver Tudo",
    "runway.selectSize": "Escolha o Tamanho",
    "runway.addLook": "Adicionar Look",
    "drop.shopAll": "Ver Tudo",
    "trust.qualityTitle": "Qualidade Match-Grade",
    "trust.qualitySub": "Tecido respirável premium",
    "trust.shippingTitleIN": "Entrega grátis na Índia",
    "trust.shippingSubIN": "Pagamento na entrega",
    "trust.shippingTitleIntl": "Envio internacional rastreado",
    "trust.shippingSubIntl": "9–15 dias para todo o mundo",
    "trust.exchangeTitle": "Troca fácil em 7 dias",
    "trust.exchangeSub": "Trocas de tamanho simples",
    "region.title": "Selecionar Idioma",
    "region.language": "Idioma",
    "region.done": "Aplicar Idioma",
    "cricket.indiaOnlyTitle": "Camisas de Críquete disponíveis apenas na Índia",
    "cricket.indiaOnlyBody":
      "De acordo com sua localização fora da Índia, explore nossa coleção mundial de camisas de Futebol.",
    "cricket.browseFootball": "Explorar Futebol",
  },
  ar: {
    "nav.shop": "المتجر",
    "nav.newSeason": "26/27",
    "nav.football": "كرة القدم",
    "nav.cricket": "كريكت",
    "nav.worldCup": "كأس العالم",
    "nav.playerVersion": "نسخة اللاعب",
    "nav.customised": "تخصيص",
    "hero.shopDrop": "تسوّق الآن",
    "hero.runway": "العرض",
    "hero.headline1": "امتلك",
    "hero.headline2": "الملعب.",
    "runway.football": "عرض كرة القدم",
    "runway.cricket": "عرض الكريكت",
    "runway.shopAll": "عرض الكل",
    "runway.selectSize": "اختر المقاس",
    "runway.addLook": "أضف الإطلالة",
    "drop.shopAll": "عرض الكل",
    "trust.qualityTitle": "جودة ماتش جريد",
    "trust.qualitySub": "نسيج رياضي مسامي",
    "trust.shippingTitleIN": "الدفع عند الاستلام في الهند",
    "trust.shippingSubIN": "شحن سريع داخل الهند",
    "trust.shippingTitleIntl": "شحن عالمي مع تتبع",
    "trust.shippingSubIntl": "9–15 يومًا عالميًا",
    "trust.exchangeTitle": "استبدال سهل خلال 7 أيام",
    "trust.exchangeSub": "تبديل المقاسات بسهولة",
    "region.title": "اختر اللغة",
    "region.language": "اللغة",
    "region.done": "تطبيق اللغة",
    "cricket.indiaOnlyTitle": "قمصان الكريكت متوفرة في الهند فقط",
    "cricket.indiaOnlyBody":
      "بحسب موقعك خارج الهند، تصفّح مجموعتنا العالمية من قمصان كرة القدم وكأس العالم.",
    "cricket.browseFootball": "تصفّح كرة القدم",
  },
};

const EU_COUNTRIES = new Set([
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR",
  "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK",
  "SI", "ES", "SE",
]);

const COUNTRY_DEFAULT_LANG: Record<string, string> = {
  ES: "es", MX: "es", AR: "es", CO: "es", CL: "es", PE: "es", EC: "es", UY: "es", VE: "es",
  FR: "fr", BE: "fr", SN: "fr", CI: "fr", CM: "fr",
  DE: "de", AT: "de", CH: "de",
  BR: "pt", PT: "pt", AO: "pt",
  IT: "it",
  NL: "nl",
  RU: "ru", BY: "ru",
  SA: "ar", AE: "ar", EG: "ar", QA: "ar", KW: "ar", OM: "ar", BH: "ar", JO: "ar", MA: "ar", DZ: "ar", TN: "ar", IQ: "ar",
  CN: "zh-CN",
  TW: "zh-TW", HK: "zh-TW",
  JP: "ja",
  KR: "ko",
  TR: "tr",
  PL: "pl",
  UA: "uk",
  VN: "vi",
  TH: "th",
  ID: "id",
  MY: "ms",
  PH: "tl",
  IR: "fa",
  IL: "he",
  SE: "sv",
  NO: "no",
  DK: "da",
  FI: "fi",
  GR: "el",
  CZ: "cs",
  HU: "hu",
  RO: "ro",
  BG: "bg",
  HR: "hr",
  RS: "sr",
  SK: "sk",
  SI: "sl",
  LT: "lt",
  LV: "lv",
  EE: "et",
  KE: "sw", TZ: "sw",
  ET: "am",
  NP: "ne",
  LK: "si",
  MM: "my",
  KH: "km",
  KZ: "kk",
  UZ: "uz",
  ZA: "af",
  IS: "is",
  PK: "ur",
  BD: "bn",
};

function mapCountryToRegion(countryCode: string | null | undefined): RegionCode {
  const cc = (countryCode || "").toUpperCase().trim();
  if (cc === "IN") return "IN";
  if (cc === "US") return "US";
  if (cc === "GB" || cc === "UK") return "GB";
  if (cc === "AE" || cc === "SA" || cc === "QA" || cc === "KW" || cc === "BH" || cc === "OM") return "AE";
  if (cc === "AU" || cc === "NZ") return "AU";
  if (cc === "CA") return "CA";
  if (EU_COUNTRIES.has(cc) || cc === "EU") return "EU";
  return "WORLD";
}

function matchSupportedLang(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const clean = raw.trim().replace("_", "-");
  if (LANG_BY_CODE.has(clean)) return clean;
  const lower = clean.toLowerCase();
  if (lower.startsWith("zh-hant") || lower === "zh-tw" || lower === "zh-hk") return "zh-TW";
  if (lower.startsWith("zh")) return "zh-CN";
  const base = lower.split("-")[0];
  if (base === "nb" || base === "nn") return "no";
  if (base === "fil") return "tl";
  if (LANG_BY_CODE.has(base)) return base;
  return null;
}

// Strict location-locked detection — NO manual override, NO query-param override (Nike/Puma style)
function detectInitialRegion(): RegionCode {
  if (typeof window === "undefined") return "IN";

  // Remove any legacy saved manual region override
  try {
    localStorage.removeItem("veloce_region_v1");
  } catch { }

  // Fast local timezone heuristic while IP geo request resolves
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    if (tz === "Asia/Kolkata" || tz === "Asia/Calcutta") return "IN";
    if (tz.startsWith("America/")) {
      if (tz.includes("Toronto") || tz.includes("Vancouver") || tz.includes("Montreal")) return "CA";
      return "US";
    }
    if (tz === "Europe/London") return "GB";
    if (tz.startsWith("Europe/")) return "EU";
    if (tz === "Asia/Dubai" || tz === "Asia/Riyadh" || tz === "Asia/Qatar") return "AE";
    if (tz.startsWith("Australia/") || tz.startsWith("Pacific/Auckland")) return "AU";
  } catch { }

  try {
    const navLang = (navigator.language || "").toLowerCase();
    if (navLang.endsWith("-in") || navLang === "hi") return "IN";
    if (navLang.endsWith("-gb")) return "GB";
    if (navLang.endsWith("-us")) return "US";
    if (navLang.endsWith("-au")) return "AU";
    if (navLang.endsWith("-ca")) return "CA";
  } catch { }

  return "WORLD";
}

function detectInitialLang(): LangCode {
  if (typeof window === "undefined") return "en";
  try {
    const saved = localStorage.getItem("veloce_lang_v1");
    if (saved && LANG_BY_CODE.has(saved)) return saved;
  } catch { }
  try {
    const prefs = navigator.languages?.length ? navigator.languages : [navigator.language];
    for (const p of prefs) {
      const matched = matchSupportedLang(p);
      if (matched) return matched;
    }
  } catch { }
  return "en";
}

type RegionCtx = {
  region: RegionConfig;
  regionCode: RegionCode;
  lang: LangCode;
  langOption: LanguageOption;
  showCricket: boolean;
  isIndia: boolean;
  regionModalOpen: boolean;
  openRegionModal: () => void;
  closeRegionModal: () => void;
  setLang: (code: LangCode) => void;
  t: (key: TranslationKey) => string;
  version: number;
};

const RegionContext = createContext<RegionCtx | null>(null);

export function RegionProvider({ children }: { children: ReactNode }) {
  const [regionCode, setRegionCode] = useState<RegionCode>("IN");
  const [lang, setLangState] = useState<LangCode>("en");
  const [version, setVersion] = useState(0);
  const [regionModalOpen, setRegionModalOpen] = useState(false);

  // Hydrate initial location-locked region & language on client
  useEffect(() => {
    const initialRegion = detectInitialRegion();
    const initialLang = detectInitialLang();
    const cfg = REGIONS[initialRegion];
    setActiveCurrency({
      code: cfg.currency,
      locale: cfg.locale,
      rateFromINR: cfg.rateFromINR,
      decimals: cfg.decimals,
      priceMultiplier: cfg.priceMultiplier,
    });
    setRegionCode(initialRegion);
    setLangState(initialLang);
    setVersion((v) => v + 1);

    const hasSavedLang = (() => {
      try {
        return Boolean(localStorage.getItem("veloce_lang_v1"));
      } catch {
        return false;
      }
    })();

    const applyDetectedLocation = (countryCode: string) => {
      const cc = (countryCode || "").toUpperCase().trim();
      const detected = mapCountryToRegion(cc);
      const nextCfg = REGIONS[detected];
      setActiveCurrency({
        code: nextCfg.currency,
        locale: nextCfg.locale,
        rateFromINR: nextCfg.rateFromINR,
        decimals: nextCfg.decimals,
        priceMultiplier: nextCfg.priceMultiplier,
      });
      setRegionCode(detected);

      // Auto-switch language from detected country when user has not explicitly picked one
      if (!hasSavedLang) {
        const geoLang = COUNTRY_DEFAULT_LANG[cc];
        if (geoLang && LANG_BY_CODE.has(geoLang)) {
          setLangState(geoLang);
        }
      }
      setVersion((v) => v + 1);
    };

    // Real IP geolocation (Cloudflare edge trace -> ipapi.co fallback)
    fetch("/cdn-cgi/trace", { cache: "no-store" })
      .then((r) => (r.ok ? r.text() : ""))
      .then((txt) => {
        const m = txt.match(/^loc=([A-Z]{2})/m);
        if (m) {
          applyDetectedLocation(m[1]);
          return;
        }
        return fetch("https://ipapi.co/json/", { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : null))
          .then((geo) => {
            if (geo?.country_code) applyDetectedLocation(String(geo.country_code));
          });
      })
      .catch(() => {
        fetch("https://ipapi.co/json/", { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : null))
          .then((geo) => {
            if (geo?.country_code) applyDetectedLocation(String(geo.country_code));
          })
          .catch(() => { });
      });
  }, []);

  // Keep <html lang>, dir, and full-page translation synced
  useEffect(() => {
    if (typeof document === "undefined") return;
    const opt = LANG_BY_CODE.get(lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = opt?.dir === "rtl" ? "rtl" : "ltr";
    applyPageTranslation(lang, ALL_LANG_CODES);
  }, [lang]);

  const setLang = useCallback((code: LangCode) => {
    if (!LANG_BY_CODE.has(code)) return;
    const prev = lang;
    setLangState(code);
    try {
      localStorage.setItem("veloce_lang_v1", code);
    } catch { }
    setVersion((v) => v + 1);
    if (code === "en" && prev !== "en") {
      applyPageTranslation("en", ALL_LANG_CODES, { reloadOnReset: true });
    } else {
      applyPageTranslation(code, ALL_LANG_CODES);
    }
  }, [lang]);

  const t = useCallback(
    (key: TranslationKey): string => DICT[lang]?.[key] ?? DICT.en[key] ?? key,
    [lang],
  );

  const region = REGIONS[regionCode];
  const langOption = LANG_BY_CODE.get(lang) ?? LANGUAGES[0];

  // Sync global currency immediately during render so child formatINR() calls always see the active region
  if (typeof window !== "undefined") {
    setActiveCurrency({
      code: region.currency,
      locale: region.locale,
      rateFromINR: region.rateFromINR,
      decimals: region.decimals,
      priceMultiplier: region.priceMultiplier,
    });
  }

  const value = useMemo<RegionCtx>(
    () => ({
      region,
      regionCode,
      lang,
      langOption,
      showCricket: region.showCricket,
      isIndia: regionCode === "IN",
      regionModalOpen,
      openRegionModal: () => setRegionModalOpen(true),
      closeRegionModal: () => setRegionModalOpen(false),
      setLang,
      t,
      version,
    }),
    [region, regionCode, lang, langOption, regionModalOpen, setLang, t, version],
  );

  return <RegionContext.Provider value={value}>{children}</RegionContext.Provider>;
}

export function useRegion(): RegionCtx {
  const ctx = useContext(RegionContext);
  if (!ctx) {
    return {
      region: REGIONS.IN,
      regionCode: "IN",
      lang: "en",
      langOption: LANGUAGES[0],
      showCricket: true,
      isIndia: true,
      regionModalOpen: false,
      openRegionModal: () => { },
      closeRegionModal: () => { },
      setLang: () => { },
      t: (k) => DICT.en[k] ?? k,
      version: 0,
    };
  }
  return ctx;
}
