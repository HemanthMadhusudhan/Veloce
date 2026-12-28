import { useEffect, useState } from "react";
import type { Product } from "./catalog";

const EXCLUDED_CATEGORIES = new Set(["f1", "basketball", "accessories"]);

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Fast deterministic PRNG (Mulberry32)
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle<T>(arr: T[], seed: number): T[] {
  const out = arr.slice();
  const rand = mulberry32(seed);
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function normTeam(p: Product): string {
  return (p.team || "").trim().toLowerCase() || (p.name || "").split(/\s+/).slice(0, 2).join(" ").toLowerCase();
}

/**
 * Generates a fresh random seed on the client per mount/context change while staying
 * deterministic during SSR (zero hydration warnings).
 */
export function useRecommendationSeed(contextKey: string): number {
  const [seed, setSeed] = useState<number>(() => hashString(contextKey || "veloce"));

  useEffect(() => {
    const fresh = (Math.floor(Math.random() * 0xffffffff) ^ hashString(contextKey || "veloce")) >>> 0;
    setSeed(fresh);
  }, [contextKey]);

  return seed;
}

export function pickRelatedProducts(
  products: Product[],
  options: {
    count?: number;
    excludeIds?: Iterable<string>;
    preferCategories?: string[];
    excludeTeams?: string[];
    showCricket?: boolean;
    seed?: number;
    mixCategories?: boolean;
  } = {},
): Product[] {
  const count = options.count ?? 4;
  const excludeSet = new Set(options.excludeIds ?? []);
  const preferCats = new Set((options.preferCategories ?? []).map((c) => c.toLowerCase()));
  const avoidTeams = new Set((options.excludeTeams ?? []).map((t) => t.trim().toLowerCase()).filter(Boolean));
  const showCricket = options.showCricket ?? true;
  const seed = options.seed ?? 1337;

  // Base eligible pool
  const eligible = products.filter((p) => {
    if (excludeSet.has(p.id)) return false;
    const cat = (p.category || "").toLowerCase();
    if (EXCLUDED_CATEGORIES.has(cat)) return false;
    if (!showCricket && cat === "cricket") return false;
    return true;
  });

  // Prefer in-stock kits when enough are available
  const inStock = eligible.filter((p) => {
    if (p.stockBySize && Object.keys(p.stockBySize).length > 0) {
      return Object.values(p.stockBySize).some((v) => Number(v) > 0);
    }
    return Number(p.stock ?? 1) > 0;
  });
  const pool = inStock.length >= count ? inStock : eligible;

  // Split by category affinity & shuffle each bucket independently
  const primary = preferCats.size
    ? seededShuffle(
        pool.filter((p) => preferCats.has((p.category || "").toLowerCase())),
        seed,
      )
    : [];
  const secondary = preferCats.size
    ? seededShuffle(
        pool.filter((p) => !preferCats.has((p.category || "").toLowerCase())),
        (seed ^ 0x9e3779b9) >>> 0,
      )
    : seededShuffle(pool, seed);

  // Interleave primary and secondary when mixCategories is requested (e.g. Cart cross-sell)
  const ordered: Product[] = options.mixCategories && primary.length && secondary.length
    ? (() => {
        const out: Product[] = [];
        let i = 0;
        let j = 0;
        while (i < primary.length || j < secondary.length) {
          if (i < primary.length) out.push(primary[i++]);
          if (i < primary.length) out.push(primary[i++]);
          if (j < secondary.length) out.push(secondary[j++]);
        }
        return out;
      })()
    : [...primary, ...secondary];

  const picked: Product[] = [];
  const pickedIds = new Set<string>();
  const usedTeams = new Set<string>();

  // Pass 1: strictly 1 product per team/club, skipping avoided teams (e.g., same club as viewed item)
  for (const p of ordered) {
    if (picked.length >= count) break;
    const t = normTeam(p);
    if (avoidTeams.has(t) || usedTeams.has(t)) continue;
    usedTeams.add(t);
    pickedIds.add(p.id);
    picked.push(p);
  }

  // Pass 2: allow avoided teams if needed, still 1 per team
  if (picked.length < count) {
    for (const p of ordered) {
      if (picked.length >= count) break;
      if (pickedIds.has(p.id)) continue;
      const t = normTeam(p);
      if (usedTeams.has(t)) continue;
      usedTeams.add(t);
      pickedIds.add(p.id);
      picked.push(p);
    }
  }

  // Pass 3: fill any remaining slots from shuffled pool
  if (picked.length < count) {
    for (const p of ordered) {
      if (picked.length >= count) break;
      if (pickedIds.has(p.id)) continue;
      pickedIds.add(p.id);
      picked.push(p);
    }
  }

  return picked;
}
