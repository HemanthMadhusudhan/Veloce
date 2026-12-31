import type { Product } from "./catalog";

export const REAL_PHOTOS_DRIVE_URL =
  "https://drive.google.com/drive/folders/1-DHd2dGA0P3jR2Nv-d03aKj29cU0vno7?usp=sharing";

export const PATCH_FEE_INR = 99;

export type SleevePatchOption = {
  id: string;
  label: string;
  shortLabel: string;
  feeInr: number;
};

export const SLEEVE_PATCHES: SleevePatchOption[] = [
  { id: "none", label: "No Patch", shortLabel: "None", feeInr: 0 },
  { id: "ucl", label: "UCL Starball Sleeve Patch", shortLabel: "UCL Patch", feeInr: PATCH_FEE_INR },
  { id: "pl", label: "Premier League Sleeve Patch", shortLabel: "PL Patch", feeInr: PATCH_FEE_INR },
  { id: "laliga", label: "La Liga Sleeve Patch", shortLabel: "La Liga Patch", feeInr: PATCH_FEE_INR },
  { id: "seriea", label: "Serie A Sleeve Patch", shortLabel: "Serie A Patch", feeInr: PATCH_FEE_INR },
  { id: "worldcup", label: "World Cup Sleeve Patch", shortLabel: "WC Patch", feeInr: PATCH_FEE_INR },
];

export const VALID_PATCH_LABELS = new Set(
  SLEEVE_PATCHES.filter((p) => p.feeInr > 0).map((p) => p.label),
);

export function getPatchFee(patch?: string | null): number {
  if (!patch) return 0;
  return VALID_PATCH_LABELS.has(patch.trim()) ? PATCH_FEE_INR : 0;
}

export function isFootballCategory(category?: string | null): boolean {
  const c = String(category || "").toLowerCase();
  return c === "football" || c === "worldcup" || c === "retro";
}

export type MysteryBoxDef = {
  id: string;
  slug: string;
  name: string;
  kitCount: number;
  tagline: string;
  price: number;
  compareAt: number;
  badge: string;
  description: string;
  highlights: string[];
  image: string;
  sizes: string[];
};

export const MYSTERY_BOXES: MysteryBoxDef[] = [
  {
    id: "mystery-box-club",
    slug: "mystery-box-club",
    name: "Club Kit Mystery Box",
    kitCount: 1,
    tagline: "1 surprise European club jersey from our 26/27 & fan collection",
    price: 799,
    compareAt: 1999,
    badge: "1 Kit · Starter",
    description:
      "Receive 1 curated match-grade football jersey from top European clubs (La Liga, Premier League, Serie A, Bundesliga & more). Tell us clubs to avoid before checkout.",
    highlights: [
      "1 surprise match-grade club jersey",
      "Exclude up to 2 rival clubs",
      "Free express shipping across India & COD",
    ],
    image: "/mystery-box/club-1.webp",
    sizes: ["S", "M", "L", "XL", "XXL"],
  },
  {
    id: "mystery-box-retro",
    slug: "mystery-box-retro",
    name: "Retro Icon Mystery Box",
    kitCount: 1,
    tagline: "1 classic vintage-era club or World Cup shirt",
    price: 899,
    compareAt: 2299,
    badge: "1 Kit · Retro",
    description:
      "Unbox an iconic 90s or 2000s heritage football jersey — styled for matchdays and streetwear alike.",
    highlights: [
      "1 handpicked retro or classic national shirt",
      "Relaxed streetwear drape",
      "5% extra OFF on prepaid UPI / cards",
    ],
    image: "/mystery-box/retro-1.webp",
    sizes: ["S", "M", "L", "XL", "XXL"],
  },
  {
    id: "mystery-box-duo",
    slug: "mystery-box-duo",
    name: "2-Jersey Matchday Bundle",
    kitCount: 2,
    tagline: "2 different curated jerseys (₹750 each)",
    price: 1499,
    compareAt: 3998,
    badge: "2 Kits · Save 16%",
    description:
      "Double the drop — get 2 completely different match-grade jerseys in your size (guaranteed no duplicates).",
    highlights: [
      "2 different jerseys (worth ₹1,798+ individually)",
      "Guaranteed zero duplicate kits",
      "Optional avoid-club preferences",
    ],
    image: "/mystery-box/bundle-2.webp",
    sizes: ["S", "M", "L", "XL", "XXL"],
  },
  {
    id: "mystery-box-trio",
    slug: "mystery-box-trio",
    name: "3-Jersey Hat-Trick Bundle",
    kitCount: 3,
    tagline: "3 different curated jerseys (₹716 each)",
    price: 2149,
    compareAt: 5997,
    badge: "3 Kits · Popular",
    description:
      "Hat-trick rotation — unbox 3 distinct club, retro, or international football jerseys with zero repeats.",
    highlights: [
      "3 distinct match-grade jerseys",
      "Guaranteed zero duplicates",
      "Free express shipping across India & COD",
    ],
    image: "/mystery-box/bundle-3.webp",
    sizes: ["S", "M", "L", "XL", "XXL"],
  },
  {
    id: "mystery-box-quad",
    slug: "mystery-box-quad",
    name: "4-Jersey Squad Bundle",
    kitCount: 4,
    tagline: "4 different curated jerseys (₹700 each)",
    price: 2799,
    compareAt: 7996,
    badge: "4 Kits · Save 22%",
    description:
      "Built for die-hard collectors or splitting with your 5-a-side crew — 4 unique jerseys in one drop.",
    highlights: [
      "4 unique club & national jerseys",
      "Guaranteed zero duplicates",
      "5% extra OFF on prepaid UPI / cards",
    ],
    image: "/mystery-box/bundle-4.webp",
    sizes: ["S", "M", "L", "XL", "XXL"],
  },
  {
    id: "mystery-box-five",
    slug: "mystery-box-five",
    name: "5-Jersey Starting Five Bundle",
    kitCount: 5,
    tagline: "5 different curated jerseys (₹680 each)",
    price: 3399,
    compareAt: 9995,
    badge: "5 Kits · Best Value",
    description:
      "Our biggest drop — 5 completely different match-grade jerseys at our lowest per-shirt price ever.",
    highlights: [
      "5 unique jerseys (lowest price per kit: ₹680)",
      "Guaranteed zero duplicate designs",
      "Free express shipping across India & COD",
    ],
    image: "/mystery-box/bundle-5.webp",
    sizes: ["S", "M", "L", "XL", "XXL"],
  },
];

export const MYSTERY_BOX_PRICE_MAP: Record<string, number> = Object.fromEntries(
  MYSTERY_BOXES.map((b) => [b.id, b.price]),
);

export function getMysteryBoxAsProduct(id: string): Product | undefined {
  const box = MYSTERY_BOXES.find((b) => b.id === id);
  if (!box) return undefined;
  return {
    id: box.id,
    slug: box.slug,
    name: box.name,
    category: "football",
    team: "Veloce Mystery Box",
    tag: "Mystery Bundle",
    price: box.price,
    compareAt: box.compareAt,
    badge: box.badge,
    colors: ["Surprise Edition"],
    sizes: box.sizes,
    images: [box.image],
    description: box.description,
    material: "Match-grade breathable polyester",
    rating: 0,
    reviews: 0,
    stock: 99,
  };
}
