import rawCollections from "./seo-collections.json";
import type { Product } from "./catalog";

export type SeoCollection = {
  slug: string;
  teamName: string;
  matchNames: string[];
  group: "club" | "national" | "cricket";
  defaultCategory: "football" | "worldcup" | "cricket";
  h1: string;
  title: string;
  description: string;
  intro: string;
};

export const SEO_COLLECTIONS: SeoCollection[] = rawCollections as SeoCollection[];

export function getSeoCollection(slug: string): SeoCollection | undefined {
  const key = slug.trim().toLowerCase();
  return SEO_COLLECTIONS.find((c) => c.slug === key);
}

export function matchesSeoCollection(product: Pick<Product, "team" | "name" | "category">, collection: SeoCollection): boolean {
  if (collection.group === "cricket" && product.category !== "cricket") return false;
  if (collection.group !== "cricket" && product.category === "cricket") return false;
  const prodTeam = String(product.team || "").trim().toLowerCase();
  const prodName = String(product.name || "").trim().toLowerCase();
  return collection.matchNames.some((alias) => {
    const a = alias.trim().toLowerCase();
    return prodTeam === a || prodTeam.includes(a) || (a.length >= 4 && prodName.includes(a));
  });
}
