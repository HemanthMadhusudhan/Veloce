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
    tagline: "1 surprise European club jersey from our 26/27 & fan collection",
    price: 799,
    compareAt: 1999,
    badge: "Best Seller",
    description:
      "Receive 1 curated match-grade football jersey from top European clubs (La Liga, Premier League, Serie A, Bundesliga & more). Tell us clubs to avoid before checkout.",
    highlights: [
      "1 surprise match-grade club jersey",
      "Exclude up to 2 rival clubs",
      "Free express shipping across India & COD",
    ],
    image: "/products/uniform/fc-barcelona-home-26-27-player-version-0.webp",
    sizes: ["S", "M", "L", "XL", "XXL"],
  },
  {
    id: "mystery-box-retro",
    slug: "mystery-box-retro",
    name: "Retro Icon Mystery Box",
    tagline: "1 classic vintage-era club or World Cup shirt",
    price: 899,
    compareAt: 2299,
    badge: "Limited",
    description:
      "Unbox an iconic 90s or 2000s heritage football jersey — styled for matchdays and streetwear alike.",
    highlights: [
      "1 handpicked retro or classic national shirt",
      "Relaxed streetwear drape",
      "5% extra OFF on prepaid UPI / cards",
    ],
    image: "/products/uniform/a-c-milan-home-26-27-player-version-0.webp",
    sizes: ["S", "M", "L", "XL", "XXL"],
  },
  {
    id: "mystery-box-duo",
    slug: "mystery-box-duo",
    name: "2-Jersey Matchday Bundle",
    tagline: "2 different curated jerseys at ₹749.50 each",
    price: 1499,
    compareAt: 3998,
    badge: "Best Value",
    description:
      "Double the drop — get 2 completely different match-grade jerseys in your size (guaranteed no duplicates).",
    highlights: [
      "2 different jerseys (worth ₹1,798+ individually)",
      "Guaranteed zero duplicate kits",
      "Optional avoid-club preferences",
    ],
    image: "/runway/hero-duo.webp",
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
