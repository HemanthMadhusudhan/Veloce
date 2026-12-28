export type FestivalScope = "india" | "international" | "global";

export type FestivalEffect =
  | "snow"
  | "sparkles"
  | "diyas"
  | "petals"
  | "colors"
  | "stars"
  | "kites"
  | "confetti"
  | "blossoms"
  | "sheen";

export type FestivalThemeTokens = {
  bannerBg: string;
  bannerFg: string;
  accent: string;
  accentSoft: string;
  badgeBg: string;
  badgeFg: string;
  borderAccent: string;
  tintOverlay: string;
  particleColors: string[];
  isDarkHero?: boolean;
  heroBg?: string;
  heroGlow?: string;
  heroSecondaryGlow?: string;
};

export type FestivalDefinition = {
  id: string;
  name: string;
  shortName: string;
  scope: FestivalScope;
  promoCode: string;
  discountPercent: 20 | 25;
  headline: string;
  tagline: string;
  effect: FestivalEffect;
  theme: FestivalThemeTokens;
  priority: number;
};

export type ActiveFestival = FestivalDefinition & {
  startsAt: number;
  endsAt: number;
  isPreview: boolean;
  isGlobalOverride: boolean;
};

export type FestivalGlobalOverride = {
  festivalId: string;
  activatedAt: number;
  expiresAt: number;
};

const DAY_MS = 24 * 60 * 60 * 1000;
const IST_OFFSET = "+05:30";

function istStart(year: number, month1: number, day: number): number {
  const mm = String(month1).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  return new Date(`${year}-${mm}-${dd}T00:00:00${IST_OFFSET}`).getTime();
}

function windowFromStart(year: number, month1: number, day: number): { startsAt: number; endsAt: number } {
  const startsAt = istStart(year, month1, day);
  return { startsAt, endsAt: startsAt + 7 * DAY_MS - 1 };
}

function windowCenteredOn(year: number, month1: number, day: number, daysBefore = 3): { startsAt: number; endsAt: number } {
  const peak = istStart(year, month1, day);
  const startsAt = peak - daysBefore * DAY_MS;
  return { startsAt, endsAt: startsAt + 7 * DAY_MS - 1 };
}

function fourthFridayOfNovember(year: number): number {
  const nov1 = new Date(Date.UTC(year, 10, 1));
  const dow = nov1.getUTCDay(); // 0=Sun..5=Fri..6=Sat
  const firstFriday = 1 + ((5 - dow + 7) % 7);
  return firstFriday + 21;
}

export const FESTIVALS: FestivalDefinition[] = [
  {
    id: "christmas",
    name: "Christmas Snow Fest",
    shortName: "Christmas",
    scope: "global",
    promoCode: "XMAS25",
    discountPercent: 25,
    headline: "Christmas Snow Sale — Flat 25% Off",
    tagline: "7-day festive drop across club, retro & match-grade kits",
    effect: "snow",
    priority: 100,
    theme: {
      bannerBg: "#12352c",
      bannerFg: "#f4f7f5",
      accent: "#a62639",
      accentSoft: "rgba(166, 38, 57, 0.10)",
      badgeBg: "#f4f7f5",
      badgeFg: "#12352c",
      borderAccent: "#1f5a4a",
      tintOverlay: "rgba(218, 234, 246, 0.08)",
      particleColors: ["#8fb0cb", "#b8cfe2", "#ffffff"],
      isDarkHero: true,
      heroBg: "radial-gradient(120% 85% at 55% 15%, #244760 0%, #162e42 42%, #0c1d2b 78%, #091520 100%)",
      heroGlow: "rgba(215, 235, 255, 0.28)",
      heroSecondaryGlow: "rgba(196, 52, 72, 0.22)",
    },
  },
  {
    id: "new-year",
    name: "New Year Drop",
    shortName: "New Year",
    scope: "global",
    promoCode: "NEWYEAR25",
    discountPercent: 25,
    headline: "New Year Celebration — Flat 25% Off",
    tagline: "Kick off the new year in fresh kits · 7-day offer",
    effect: "sparkles",
    priority: 95,
    theme: {
      bannerBg: "#0f141d",
      bannerFg: "#f6f0de",
      accent: "#b88f28",
      accentSoft: "rgba(184, 143, 40, 0.12)",
      badgeBg: "#d4af37",
      badgeFg: "#0f141d",
      borderAccent: "#d4af37",
      tintOverlay: "rgba(212, 175, 55, 0.03)",
      particleColors: ["#b88d1d", "#d4af37", "#9a7414"],
      isDarkHero: true,
      heroBg: "radial-gradient(110% 85% at 55% 20%, #262135 0%, #141724 46%, #0b0e16 82%, #07090e 100%)",
      heroGlow: "rgba(224, 184, 76, 0.30)",
      heroSecondaryGlow: "rgba(255, 240, 195, 0.14)",
    },
  },
  {
    id: "makar-sankranti",
    name: "Makar Sankranti & Pongal",
    shortName: "Sankranti / Pongal",
    scope: "india",
    promoCode: "SANKRANTI20",
    discountPercent: 20,
    headline: "Sankranti & Pongal Sale — Flat 20% Off",
    tagline: "Harvest season jersey drop · valid for 7 days",
    effect: "kites",
    priority: 80,
    theme: {
      bannerBg: "#8a3812",
      bannerFg: "#fff7ea",
      accent: "#c85a17",
      accentSoft: "rgba(200, 90, 23, 0.11)",
      badgeBg: "#f4b942",
      badgeFg: "#3c1a08",
      borderAccent: "#f4b942",
      tintOverlay: "rgba(244, 185, 66, 0.04)",
      particleColors: ["#e07a24", "#f4b942", "#2f6f9f", "#d64541"],
      isDarkHero: false,
      heroBg: "linear-gradient(180deg, #9ec9e6 0%, #e6d8be 44%, #f7d699 76%, #f0b775 100%)",
      heroGlow: "rgba(255, 224, 130, 0.55)",
      heroSecondaryGlow: "rgba(232, 122, 36, 0.24)",
    },
  },
  {
    id: "republic-day",
    name: "Republic Day Sale",
    shortName: "Republic Day",
    scope: "india",
    promoCode: "REPUBLIC20",
    discountPercent: 20,
    headline: "Republic Day Sale — Flat 20% Off",
    tagline: "Celebrate India · 7-day tricolour festive offer",
    effect: "confetti",
    priority: 85,
    theme: {
      bannerBg: "#1b2e4b",
      bannerFg: "#f8f9fa",
      accent: "#d97706",
      accentSoft: "rgba(217, 119, 6, 0.10)",
      badgeBg: "#ff9933",
      badgeFg: "#1b2e4b",
      borderAccent: "#15803d",
      tintOverlay: "rgba(255, 153, 51, 0.03)",
      particleColors: ["#ff9933", "#ffffff", "#138808"],
      isDarkHero: false,
      heroBg: "linear-gradient(160deg, rgba(255,153,51,0.32) 0%, #f5f3ee 48%, rgba(19,136,8,0.28) 100%)",
      heroGlow: "rgba(27, 46, 120, 0.16)",
      heroSecondaryGlow: "rgba(255, 153, 51, 0.22)",
    },
  },
  {
    id: "valentines",
    name: "Valentine's Matchday",
    shortName: "Valentine's",
    scope: "international",
    promoCode: "LOVE20",
    discountPercent: 20,
    headline: "Valentine's Week — Flat 20% Off",
    tagline: "Match kits for two · 7-day seasonal offer",
    effect: "petals",
    priority: 75,
    theme: {
      bannerBg: "#6e1733",
      bannerFg: "#fff1f4",
      accent: "#9e244b",
      accentSoft: "rgba(158, 36, 75, 0.10)",
      badgeBg: "#f9c6d1",
      badgeFg: "#581129",
      borderAccent: "#d97288",
      tintOverlay: "rgba(217, 114, 136, 0.04)",
      particleColors: ["#d95070", "#f0a2b4", "#a81d48"],
      isDarkHero: true,
      heroBg: "radial-gradient(110% 90% at 55% 28%, #6d1d3b 0%, #3d0f22 52%, #220913 100%)",
      heroGlow: "rgba(244, 143, 177, 0.26)",
      heroSecondaryGlow: "rgba(180, 40, 82, 0.28)",
    },
  },
  {
    id: "eid-fitr",
    name: "Eid-ul-Fitr Fest",
    shortName: "Eid-ul-Fitr",
    scope: "global",
    promoCode: "EID25",
    discountPercent: 25,
    headline: "Eid Mubarak Sale — Flat 25% Off",
    tagline: "Festive 7-day edition across all matchday kits",
    effect: "stars",
    priority: 92,
    theme: {
      bannerBg: "#0f3d33",
      bannerFg: "#f7f3e4",
      accent: "#b58d26",
      accentSoft: "rgba(181, 141, 38, 0.11)",
      badgeBg: "#e0be59",
      badgeFg: "#0f3d33",
      borderAccent: "#d4af37",
      tintOverlay: "rgba(15, 61, 51, 0.03)",
      particleColors: ["#f0d27a", "#fff7d9", "#c8a33a"],
      isDarkHero: true,
      heroBg: "radial-gradient(115% 85% at 62% 18%, #1a5c4c 0%, #0e382e 48%, #071f1a 88%)",
      heroGlow: "rgba(232, 198, 98, 0.28)",
      heroSecondaryGlow: "rgba(62, 168, 134, 0.18)",
    },
  },
  {
    id: "holi",
    name: "Holi Color Fest",
    shortName: "Holi",
    scope: "india",
    promoCode: "HOLI25",
    discountPercent: 25,
    headline: "Holi Color Fest — Flat 25% Off",
    tagline: "Splash of matchday colors · 7-day festive offer",
    effect: "colors",
    priority: 90,
    theme: {
      bannerBg: "#7a1d5a",
      bannerFg: "#fff7fb",
      accent: "#c2185b",
      accentSoft: "rgba(194, 24, 91, 0.10)",
      badgeBg: "#ffbe0b",
      badgeFg: "#2b1224",
      borderAccent: "#00a896",
      tintOverlay: "rgba(255, 190, 11, 0.03)",
      particleColors: ["#e63973", "#ff9f1c", "#00a896", "#3a86ff"],
      isDarkHero: false,
      heroBg: "radial-gradient(60% 55% at 22% 35%, rgba(230,57,115,0.28) 0%, transparent 70%), radial-gradient(55% 55% at 82% 28%, rgba(0,168,150,0.26) 0%, transparent 68%), radial-gradient(60% 50% at 65% 82%, rgba(255,190,11,0.32) 0%, transparent 70%), #f6f1ea",
      heroGlow: "rgba(230, 57, 115, 0.22)",
      heroSecondaryGlow: "rgba(0, 168, 150, 0.22)",
    },
  },
  {
    id: "easter",
    name: "Easter Spring Drop",
    shortName: "Easter",
    scope: "international",
    promoCode: "EASTER20",
    discountPercent: 20,
    headline: "Easter Spring Sale — Flat 20% Off",
    tagline: "Fresh spring kits · 7-day limited offer",
    effect: "blossoms",
    priority: 72,
    theme: {
      bannerBg: "#31543d",
      bannerFg: "#f5f8f4",
      accent: "#4a7c59",
      accentSoft: "rgba(74, 124, 89, 0.11)",
      badgeBg: "#e8dff0",
      badgeFg: "#2f243a",
      borderAccent: "#9a7aa8",
      tintOverlay: "rgba(182, 149, 192, 0.04)",
      particleColors: ["#dcc4e8", "#b7d8be", "#f9e3c6"],
      isDarkHero: false,
      heroBg: "radial-gradient(90% 80% at 50% 25%, #f5efe6 0%, #e4eee4 52%, #dce5e0 100%)",
      heroGlow: "rgba(182, 149, 192, 0.28)",
      heroSecondaryGlow: "rgba(116, 174, 132, 0.22)",
    },
  },
  {
    id: "eid-adha",
    name: "Eid-ul-Adha (Bakrid)",
    shortName: "Eid-ul-Adha",
    scope: "global",
    promoCode: "BAKRID20",
    discountPercent: 20,
    headline: "Eid-ul-Adha Sale — Flat 20% Off",
    tagline: "7-day festive offer across football & cricket kits",
    effect: "stars",
    priority: 85,
    theme: {
      bannerBg: "#114454",
      bannerFg: "#f7f3e8",
      accent: "#c09924",
      accentSoft: "rgba(192, 153, 36, 0.11)",
      badgeBg: "#dfb947",
      badgeFg: "#0f333f",
      borderAccent: "#c9a227",
      tintOverlay: "rgba(17, 68, 84, 0.03)",
      particleColors: ["#e7c96a", "#fff7dc", "#8ac4d4"],
      isDarkHero: true,
      heroBg: "radial-gradient(110% 85% at 60% 20%, #1d6478 0%, #103d4c 50%, #082028 92%)",
      heroGlow: "rgba(227, 197, 103, 0.26)",
      heroSecondaryGlow: "rgba(92, 184, 204, 0.18)",
    },
  },
  {
    id: "independence-day",
    name: "Independence Day Sale",
    shortName: "Independence Day",
    scope: "india",
    promoCode: "AZADI25",
    discountPercent: 25,
    headline: "Independence Day Sale — Flat 25% Off",
    tagline: "Freedom week drop · 7-day tricolour offer",
    effect: "confetti",
    priority: 90,
    theme: {
      bannerBg: "#16382b",
      bannerFg: "#f7f7f2",
      accent: "#d97706",
      accentSoft: "rgba(217, 119, 6, 0.10)",
      badgeBg: "#ff9933",
      badgeFg: "#151919",
      borderAccent: "#ff9933",
      tintOverlay: "rgba(22, 101, 52, 0.03)",
      particleColors: ["#ff9933", "#ffffff", "#138808"],
      isDarkHero: false,
      heroBg: "linear-gradient(160deg, rgba(255,153,51,0.34) 0%, #f5f3ee 50%, rgba(19,136,8,0.30) 100%)",
      heroGlow: "rgba(255, 153, 51, 0.24)",
      heroSecondaryGlow: "rgba(19, 136, 8, 0.20)",
    },
  },
  {
    id: "raksha-bandhan",
    name: "Raksha Bandhan Week",
    shortName: "Raksha Bandhan",
    scope: "india",
    promoCode: "RAKHI20",
    discountPercent: 20,
    headline: "Raksha Bandhan — Flat 20% Off",
    tagline: "Gift a matchday kit · 7-day festive offer",
    effect: "petals",
    priority: 82,
    theme: {
      bannerBg: "#7d193d",
      bannerFg: "#fff4eb",
      accent: "#c97a16",
      accentSoft: "rgba(201, 122, 22, 0.11)",
      badgeBg: "#f2b84b",
      badgeFg: "#3b1020",
      borderAccent: "#f2b84b",
      tintOverlay: "rgba(232, 156, 46, 0.04)",
      particleColors: ["#e89c2e", "#e56b6f", "#f4d58d"],
      isDarkHero: true,
      heroBg: "radial-gradient(110% 85% at 55% 24%, #8e2449 0%, #58132c 52%, #2c0815 100%)",
      heroGlow: "rgba(242, 184, 75, 0.28)",
      heroSecondaryGlow: "rgba(229, 107, 111, 0.20)",
    },
  },
  {
    id: "ganesh-chaturthi",
    name: "Ganesh Chaturthi",
    shortName: "Ganesh Chaturthi",
    scope: "india",
    promoCode: "BAPPA25",
    discountPercent: 25,
    headline: "Ganesh Chaturthi — Flat 25% Off",
    tagline: "Ganpati Bappa Morya · 7-day festive drop",
    effect: "petals",
    priority: 94,
    theme: {
      bannerBg: "#7c2313",
      bannerFg: "#fff5e6",
      accent: "#c4451d",
      accentSoft: "rgba(196, 69, 29, 0.11)",
      badgeBg: "#f5b027",
      badgeFg: "#3d1208",
      borderAccent: "#f5b027",
      tintOverlay: "rgba(245, 176, 39, 0.04)",
      particleColors: ["#f59e0b", "#e05a2b", "#facc15"],
      isDarkHero: true,
      heroBg: "radial-gradient(105% 85% at 55% 25%, #9c3416 0%, #611d0f 52%, #330d07 100%)",
      heroGlow: "rgba(245, 176, 39, 0.34)",
      heroSecondaryGlow: "rgba(224, 90, 43, 0.28)",
    },
  },
  {
    id: "onam",
    name: "Onam Harvest Fest",
    shortName: "Onam",
    scope: "india",
    promoCode: "ONAM20",
    discountPercent: 20,
    headline: "Happy Onam — Flat 20% Off",
    tagline: "Kasavu gold festive edit · 7-day offer",
    effect: "petals",
    priority: 83,
    theme: {
      bannerBg: "#2b4d37",
      bannerFg: "#fcf8e8",
      accent: "#a88318",
      accentSoft: "rgba(168, 131, 24, 0.11)",
      badgeBg: "#e3c04f",
      badgeFg: "#243b2a",
      borderAccent: "#d4af37",
      tintOverlay: "rgba(212, 175, 55, 0.04)",
      particleColors: ["#f2c14e", "#e87a1c", "#faf3dd", "#c84b31"],
      isDarkHero: false,
      heroBg: "radial-gradient(95% 80% at 55% 28%, #fcf8ea 0%, #ede3c3 58%, #d7d8be 100%)",
      heroGlow: "rgba(212, 175, 55, 0.30)",
      heroSecondaryGlow: "rgba(43, 77, 55, 0.18)",
    },
  },
  {
    id: "navratri",
    name: "Navratri & Durga Puja",
    shortName: "Navratri / Puja",
    scope: "india",
    promoCode: "NAVRATRI20",
    discountPercent: 20,
    headline: "Navratri & Durga Puja — Flat 20% Off",
    tagline: "Festive 7-day drop across all jerseys",
    effect: "sparkles",
    priority: 86,
    theme: {
      bannerBg: "#69123f",
      bannerFg: "#fff4eb",
      accent: "#c94a16",
      accentSoft: "rgba(201, 74, 22, 0.10)",
      badgeBg: "#f5a623",
      badgeFg: "#360a20",
      borderAccent: "#f5a623",
      tintOverlay: "rgba(245, 166, 35, 0.03)",
      particleColors: ["#f5a623", "#e05a47", "#f7d486"],
      isDarkHero: true,
      heroBg: "radial-gradient(110% 85% at 55% 26%, #881c50 0%, #4e0f30 52%, #240618 100%)",
      heroGlow: "rgba(245, 166, 35, 0.30)",
      heroSecondaryGlow: "rgba(224, 90, 71, 0.24)",
    },
  },
  {
    id: "dussehra",
    name: "Dussehra Victory Sale",
    shortName: "Dussehra",
    scope: "india",
    promoCode: "DUSSEHRA20",
    discountPercent: 20,
    headline: "Dussehra Sale — Flat 20% Off",
    tagline: "Victory week jersey drop · 7 days only",
    effect: "petals",
    priority: 87,
    theme: {
      bannerBg: "#5e1c14",
      bannerFg: "#fff5e4",
      accent: "#c26d15",
      accentSoft: "rgba(194, 109, 21, 0.10)",
      badgeBg: "#f4b942",
      badgeFg: "#3a110b",
      borderAccent: "#d9822b",
      tintOverlay: "rgba(244, 185, 66, 0.03)",
      particleColors: ["#f4b942", "#d95d39", "#fce7b2"],
      isDarkHero: true,
      heroBg: "radial-gradient(110% 85% at 55% 25%, #82301a 0%, #4d1911 54%, #260b07 100%)",
      heroGlow: "rgba(244, 185, 66, 0.30)",
      heroSecondaryGlow: "rgba(217, 93, 57, 0.24)",
    },
  },
  {
    id: "diwali",
    name: "Diwali Festival of Lights",
    shortName: "Diwali",
    scope: "india",
    promoCode: "DIWALI25",
    discountPercent: 25,
    headline: "Diwali Sale — Flat 25% Off",
    tagline: "Festival of Lights · 7-day special across all kits",
    effect: "diyas",
    priority: 100,
    theme: {
      bannerBg: "#1b1734",
      bannerFg: "#fff3d6",
      accent: "#d97706",
      accentSoft: "rgba(217, 119, 6, 0.12)",
      badgeBg: "#f5b027",
      badgeFg: "#1b1734",
      borderAccent: "#f5b027",
      tintOverlay: "rgba(245, 176, 39, 0.03)",
      particleColors: ["#ea580c", "#f59e0b", "#d97706", "#fb923c"],
      isDarkHero: true,
      heroBg: "radial-gradient(110% 85% at 55% 32%, #3a2352 0%, #211738 44%, #100c20 84%, #090714 100%)",
      heroGlow: "rgba(251, 191, 36, 0.34)",
      heroSecondaryGlow: "rgba(249, 115, 22, 0.24)",
    },
  },
  {
    id: "halloween",
    name: "Halloween Night Drop",
    shortName: "Halloween",
    scope: "international",
    promoCode: "SPOOKY20",
    discountPercent: 20,
    headline: "Halloween Drop — Flat 20% Off",
    tagline: "7-day spooky season sale on dark & retro kits",
    effect: "diyas",
    priority: 88,
    theme: {
      bannerBg: "#1c171c",
      bannerFg: "#fff3e6",
      accent: "#d65a12",
      accentSoft: "rgba(214, 90, 18, 0.11)",
      badgeBg: "#ff7b1c",
      badgeFg: "#1c171c",
      borderAccent: "#ff7b1c",
      tintOverlay: "rgba(255, 123, 28, 0.03)",
      particleColors: ["#ff7b1c", "#f4a261", "#9e95a3"],
      isDarkHero: true,
      heroBg: "radial-gradient(100% 85% at 62% 24%, #3c2238 0%, #1d1522 48%, #0e0b11 90%)",
      heroGlow: "rgba(255, 123, 28, 0.30)",
      heroSecondaryGlow: "rgba(244, 162, 97, 0.18)",
    },
  },
  {
    id: "black-friday",
    name: "Black Friday & Cyber Week",
    shortName: "Black Friday",
    scope: "global",
    promoCode: "BLACKFRI25",
    discountPercent: 25,
    headline: "Black Friday Week — Flat 25% Off",
    tagline: "Our biggest drop of the year · 7 days only",
    effect: "sheen",
    priority: 100,
    theme: {
      bannerBg: "#0a0b0c",
      bannerFg: "#f5f6f7",
      accent: "#c9303e",
      accentSoft: "rgba(201, 48, 62, 0.10)",
      badgeBg: "#f5f6f7",
      badgeFg: "#0a0b0c",
      borderAccent: "#e63946",
      tintOverlay: "rgba(10, 11, 12, 0.02)",
      particleColors: ["#e5e7eb", "#9ca3af", "#e63946"],
      isDarkHero: true,
      heroBg: "radial-gradient(105% 85% at 55% 22%, #24262b 0%, #121316 48%, #07080a 92%)",
      heroGlow: "rgba(255, 255, 255, 0.14)",
      heroSecondaryGlow: "rgba(230, 57, 70, 0.20)",
    },
  },
];

const FESTIVAL_BY_ID = new Map(FESTIVALS.map((f) => [f.id, f]));

export function getFestivalById(id?: string | null): FestivalDefinition | undefined {
  if (!id) return undefined;
  return FESTIVAL_BY_ID.get(id);
}

type CalendarWindow = { festivalId: string; startsAt: number; endsAt: number };

// Verified 2027 & 2028 movable lunar festival dates (each strictly 7 days IST)
const MOVABLE_PEAKS: { festivalId: string; year: number; month1: number; day: number; mode: "center" | "start" | "minus2" }[] = [
  // 2027
  { festivalId: "makar-sankranti", year: 2027, month1: 1, day: 15, mode: "center" }, // Jan 12–18
  { festivalId: "eid-fitr", year: 2027, month1: 3, day: 10, mode: "center" },        // Mar 7–13
  { festivalId: "holi", year: 2027, month1: 3, day: 22, mode: "center" },            // Mar 19–25
  { festivalId: "easter", year: 2027, month1: 3, day: 28, mode: "center" },          // Mar 25–31 (Easter after Holi; Holi wins Mar 25, Easter Mar 26–31)
  { festivalId: "eid-adha", year: 2027, month1: 5, day: 17, mode: "center" },        // May 14–20
  { festivalId: "raksha-bandhan", year: 2027, month1: 8, day: 19, mode: "start" },   // Aug 19–25 (right after Independence Day Aug 12–18)
  { festivalId: "ganesh-chaturthi", year: 2027, month1: 9, day: 4, mode: "minus2" }, // Sep 2–8
  { festivalId: "onam", year: 2027, month1: 9, day: 12, mode: "minus2" },            // Sep 10–16
  { festivalId: "navratri", year: 2027, month1: 9, day: 30, mode: "start" },         // Sep 30–Oct 6
  { festivalId: "dussehra", year: 2027, month1: 10, day: 7, mode: "start" },         // Oct 7–13
  { festivalId: "diwali", year: 2027, month1: 10, day: 29, mode: "center" },         // Oct 26–Nov 1
  // 2028
  { festivalId: "makar-sankranti", year: 2028, month1: 1, day: 15, mode: "center" }, // Jan 12–18
  { festivalId: "eid-fitr", year: 2028, month1: 2, day: 27, mode: "center" },        // Feb 24–Mar 1
  { festivalId: "holi", year: 2028, month1: 3, day: 11, mode: "center" },            // Mar 8–14
  { festivalId: "easter", year: 2028, month1: 4, day: 16, mode: "center" },          // Apr 13–19
  { festivalId: "eid-adha", year: 2028, month1: 5, day: 5, mode: "center" },         // May 2–8
  { festivalId: "raksha-bandhan", year: 2028, month1: 8, day: 5, mode: "center" },   // Aug 2–8
  { festivalId: "ganesh-chaturthi", year: 2028, month1: 8, day: 23, mode: "minus2" },// Aug 21–27
  { festivalId: "onam", year: 2028, month1: 9, day: 1, mode: "minus2" },             // Aug 30–Sep 5
  { festivalId: "navratri", year: 2028, month1: 9, day: 19, mode: "start" },         // Sep 19–25
  { festivalId: "dussehra", year: 2028, month1: 9, day: 26, mode: "start" },         // Sep 26–Oct 2
  { festivalId: "diwali", year: 2028, month1: 10, day: 17, mode: "center" },         // Oct 14–20
];

function buildWindowsForYears(baseYear: number): CalendarWindow[] {
  const out: CalendarWindow[] = [];

  for (const year of [baseYear - 1, baseYear, baseYear + 1]) {
    // Christmas: Dec 22–28 (7 days)
    out.push({ festivalId: "christmas", ...windowFromStart(year, 12, 22) });
    // New Year: Dec 29 – Jan 4 (7 days)
    out.push({ festivalId: "new-year", ...windowFromStart(year, 12, 29) });
    // Republic Day: Jan 23–29 (7 days)
    out.push({ festivalId: "republic-day", ...windowFromStart(year, 1, 23) });
    // Valentine's: Feb 10–16 (7 days)
    out.push({ festivalId: "valentines", ...windowFromStart(year, 2, 10) });
    // Independence Day: Aug 12–18 (7 days)
    out.push({ festivalId: "independence-day", ...windowFromStart(year, 8, 12) });
    // Halloween: Oct 25–31 (7 days)
    out.push({ festivalId: "halloween", ...windowFromStart(year, 10, 25) });
    // Black Friday: Thu before 4th Fri of Nov -> next Wed (7 days)
    const bfDay = fourthFridayOfNovember(year);
    out.push({ festivalId: "black-friday", ...windowFromStart(year, 11, bfDay - 1) });
  }

  for (const m of MOVABLE_PEAKS) {
    const win =
      m.mode === "start"
        ? windowFromStart(m.year, m.month1, m.day)
        : m.mode === "minus2"
          ? windowCenteredOn(m.year, m.month1, m.day, 2)
          : windowCenteredOn(m.year, m.month1, m.day, 3);
    out.push({ festivalId: m.festivalId, ...win });
  }

  return out;
}

function matchesScope(scope: FestivalScope, isIndia: boolean): boolean {
  if (scope === "global") return true;
  return scope === "india" ? isIndia : !isIndia;
}

export function resolveScheduledFestival(now = Date.now(), isIndia = true): ActiveFestival | null {
  const year = new Date(now).getUTCFullYear();
  const windows = buildWindowsForYears(year);

  const active = windows
    .filter((w) => now >= w.startsAt && now <= w.endsAt)
    .map((w) => {
      const def = getFestivalById(w.festivalId);
      if (!def) return null;
      return { def, w };
    })
    .filter((x): x is { def: FestivalDefinition; w: CalendarWindow } => x !== null);

  if (active.length === 0) return null;

  // Prefer region-matching festivals first (so Diwali wins in India and Halloween outside India if overlapping), then highest priority
  active.sort((a, b) => {
    const aScope = matchesScope(a.def.scope, isIndia) ? 1 : 0;
    const bScope = matchesScope(b.def.scope, isIndia) ? 1 : 0;
    if (bScope !== aScope) return bScope - aScope;
    return b.def.priority - a.def.priority;
  });

  const best = active[0];
  return {
    ...best.def,
    startsAt: best.w.startsAt,
    endsAt: best.w.endsAt,
    isPreview: false,
    isGlobalOverride: false,
  };
}

export function resolveActiveFestival(
  now = Date.now(),
  isIndia = true,
  override?: FestivalGlobalOverride | null,
  previewFestivalId?: string | null,
): ActiveFestival | null {
  // 1. Private admin preview takes highest visual priority (local only)
  if (previewFestivalId) {
    const def = getFestivalById(previewFestivalId);
    if (def) {
      return {
        ...def,
        startsAt: now,
        endsAt: now + 7 * DAY_MS - 1,
        isPreview: true,
        isGlobalOverride: false,
      };
    }
  }

  // 2. Global admin-activated 7-day override (stored in Supabase site_settings)
  if (override && override.festivalId && now >= override.activatedAt && now <= override.expiresAt) {
    const def = getFestivalById(override.festivalId);
    if (def) {
      return {
        ...def,
        startsAt: override.activatedAt,
        endsAt: override.expiresAt,
        isPreview: false,
        isGlobalOverride: true,
      };
    }
  }

  // 3. Automatic 7-day festival calendar
  return resolveScheduledFestival(now, isIndia);
}

export function findFestivalCoupon(
  code: string,
  now = Date.now(),
  isIndia = true,
  override?: FestivalGlobalOverride | null,
): {
  valid: boolean;
  expiredOrInactive?: boolean;
  festival?: FestivalDefinition;
  discountPercent?: number;
  endsAt?: number;
  code?: string;
} {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return { valid: false };

  const matchDef = FESTIVALS.find((f) => f.promoCode === normalized);
  if (!matchDef) return { valid: false };

  // Only valid during an active global override or the scheduled 7-day window (NOT private preview!)
  const live = resolveActiveFestival(now, isIndia, override, null);
  if (live && live.promoCode === normalized && now >= live.startsAt && now <= live.endsAt) {
    return {
      valid: true,
      festival: live,
      discountPercent: live.discountPercent,
      endsAt: live.endsAt,
      code: live.promoCode,
    };
  }

  return { valid: false, expiredOrInactive: true, festival: matchDef };
}

export function getUpcomingFestivalWindows(now = Date.now()): {
  festival: FestivalDefinition;
  startsAt: number;
  endsAt: number;
  status: "live" | "upcoming";
}[] {
  const year = new Date(now).getUTCFullYear();
  const windows = buildWindowsForYears(year);
  const nextByFestival = new Map<string, { startsAt: number; endsAt: number; status: "live" | "upcoming" }>();

  const sorted = [...windows].sort((a, b) => a.startsAt - b.startsAt);
  for (const w of sorted) {
    if (w.endsAt < now) continue;
    if (nextByFestival.has(w.festivalId)) continue;
    nextByFestival.set(w.festivalId, {
      startsAt: w.startsAt,
      endsAt: w.endsAt,
      status: now >= w.startsAt && now <= w.endsAt ? "live" : "upcoming",
    });
  }

  return Array.from(nextByFestival.entries())
    .map(([id, win]) => {
      const festival = getFestivalById(id);
      if (!festival) return null;
      return { festival, ...win };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort((a, b) => a.startsAt - b.startsAt);
}

export function formatFestivalCountdown(endsAt: number, now = Date.now()): string {
  const diff = Math.max(0, endsAt - now);
  const days = Math.floor(diff / DAY_MS);
  const hours = Math.floor((diff / 3600000) % 24);
  const mins = Math.floor((diff / 60000) % 60);
  if (days > 0) return `${days}d ${hours}h left`;
  if (hours > 0) return `${hours}h ${mins}m left`;
  return `${mins}m left`;
}
