import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { SiteChrome } from "@/components/chrome";
import { ProductCard } from "@/components/ProductCard";
import { useCatalog } from "@/lib/catalog-store";
import { useRegion } from "@/lib/region";
import type { Product } from "@/lib/catalog";

export type PriceTier = 799 | 899 | 1399;

const TIER_META: Record<
  PriceTier,
  {
    slug: "/under-799" | "/under-899" | "/under-1399";
    label: string;
    heading: string;
    intro: string;
    seoHeading: string;
    seoBody: string;
  }
> = {
  799: {
    slug: "/under-799",
    label: "Under ₹799",
    heading: "Jerseys Under ₹799",
    intro:
      "Value-packed match-grade football and club jerseys priced at ₹799 and under — breathable athletic fabric, Cash on Delivery, and free express shipping across India.",
    seoHeading: "Match-Grade Football Jerseys Under ₹799 in India",
    seoBody:
      "Our under ₹799 collection highlights our lowest-priced everyday match-grade jerseys with fast dispatch across India.",
  },
  899: {
    slug: "/under-899",
    label: "Under ₹899",
    heading: "Jerseys Under ₹899",
    intro:
      "Explore our complete club, World Cup, retro, and cricket jersey lineup under ₹899 — complete with breathable match-grade fabric, Cash on Delivery, and free express shipping across India.",
    seoHeading: "Affordable Club, World Cup & Retro Jerseys Under ₹899",
    seoBody:
      "Nearly the entire Veloce Wear catalog sits at ₹899 and under, giving supporters crisp crests, match-inspired detailing, and everyday comfort without inflated prices.",
  },
  1399: {
    slug: "/under-1399",
    label: "Under ₹1,399",
    heading: "Jerseys Under ₹1,399",
    intro:
      "Browse every match-grade, player version, retro classic, and special-edition jersey in the Veloce Wear store under ₹1,399 — with free express shipping and COD across India.",
    seoHeading: "All Match-Grade & Special Edition Jerseys Under ₹1,399",
    seoBody:
      "Shop our full range including standard ₹799 and ₹899 kits alongside special-edition releases up to ₹1,399, backed by tracked worldwide delivery and easy exchanges.",
  },
};

export function buildPriceTierHead(maxPrice: PriceTier, products: Product[]) {
  const meta = TIER_META[maxPrice];
  const url = `https://velocewear.shop${meta.slug}`;
  const formattedPrice = `₹${maxPrice.toLocaleString("en-IN")}`;
  const title = `Football Jerseys Under ${formattedPrice} | Veloce Wear`;
  const description = meta.intro;

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://velocewear.shop" },
      { "@type": "ListItem", position: 2, name: `Jerseys ${meta.label}`, item: url },
    ],
  };

  const collectionSchema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `Football Jerseys ${meta.label}`,
    description,
    url,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: products.length,
      itemListElement: products.slice(0, 24).map((p, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        name: p.name,
        url: `https://velocewear.shop/${p.category}/${p.slug}`,
      })),
    },
  };

  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: url },
      { property: "og:image", content: "https://velocewear.shop/og-image.jpg" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: "https://velocewear.shop/og-image.jpg" },
    ],
    scripts: [
      { type: "application/ld+json", children: JSON.stringify(breadcrumbSchema) },
      { type: "application/ld+json", children: JSON.stringify(collectionSchema) },
    ],
  };
}

export function PriceCollectionPage({
  maxPrice,
  initialProducts,
}: {
  maxPrice: PriceTier;
  initialProducts: Product[];
}) {
  const { products } = useCatalog();
  const { showCricket } = useRegion();
  const [sort, setSort] = useState<"price-asc" | "price-desc" | "featured">("price-asc");
  const meta = TIER_META[maxPrice];

  const list = useMemo(() => {
    const source = products.length > 0 ? products : initialProducts;
    const filtered = source.filter(
      (p) => Number(p.price) > 0 && Number(p.price) <= maxPrice && (showCricket || p.category !== "cricket"),
    );
    if (sort === "price-asc") return [...filtered].sort((a, b) => Number(a.price) - Number(b.price));
    if (sort === "price-desc") return [...filtered].sort((a, b) => Number(b.price) - Number(a.price));
    return filtered;
  }, [products, initialProducts, showCricket, sort, maxPrice]);

  return (
    <SiteChrome>
      <main className="w-full bg-[#eceae7] text-[#151919] pt-20 pb-20">
        <div className="border-b border-[#151919]/15 py-8 sm:py-10 bg-[#eceae7]">
          <header className="mx-auto max-w-7xl px-5 sm:px-6 flex flex-col gap-2">
            <nav
              aria-label="Breadcrumb"
              className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#565957] flex items-center gap-2"
            >
              <Link to="/" className="hover:text-[#151919]">Home</Link>
              <span>/</span>
              <span className="text-[#151919]">{meta.label}</span>
            </nav>
            <h1 className="bk text-3xl sm:text-5xl tracking-[-0.03em] text-[#151919] leading-none mt-1">
              {meta.heading}
            </h1>
            <p className="max-w-2xl text-xs sm:text-sm font-medium text-[#565957] leading-relaxed mt-1">
              {meta.intro}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {([799, 899, 1399] as PriceTier[]).map((tier) => {
                const t = TIER_META[tier];
                const active = tier === maxPrice;
                return (
                  <Link
                    key={tier}
                    to={t.slug}
                    className={`border px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition-colors ${
                      active
                        ? "border-[#151919] bg-[#151919] text-[#eceae7]"
                        : "border-[#151919]/30 bg-[#f4f3f1] text-[#151919] hover:border-[#151919]"
                    }`}
                  >
                    {t.label}
                  </Link>
                );
              })}
            </div>
          </header>
        </div>

        <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-border/50 pb-4">
            <span className="font-mono text-xs font-bold uppercase text-[#565957]">
              {list.length} {list.length === 1 ? "jersey" : "jerseys"}
            </span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as "price-asc" | "price-desc" | "featured")}
              aria-label="Sort jerseys"
              className="rounded-none border border-[#151919]/30 bg-[#f4f3f1] px-3 py-2 text-xs font-bold uppercase tracking-wider text-[#151919] outline-none focus:border-[#151919] cursor-pointer"
            >
              <option value="price-asc">Price · Low to High</option>
              <option value="price-desc">Price · High to Low</option>
              <option value="featured">Featured</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {list.map((p) => (
              <ProductCard key={p.id} p={p} />
            ))}
          </div>

          <section className="mt-14 pt-8 border-t border-[#d2cfca] prose prose-sm sm:prose-base max-w-none text-muted-foreground">
            <h2>{meta.seoHeading}</h2>
            <p>
              {meta.seoBody} Compare price tiers across{" "}
              <Link to="/under-799">Under ₹799</Link>,{" "}
              <Link to="/under-899">Under ₹899</Link>, and{" "}
              <Link to="/under-1399">Under ₹1,399</Link>, or explore{" "}
              <Link to="/new-kits">26/27 Season Kits</Link>,{" "}
              <Link to="/player-version">Player Version Jerseys</Link>,{" "}
              <Link to="/shop/retro">Retro Classics</Link>, and all{" "}
              <Link to="/teams">clubs &amp; national teams</Link>.
            </p>
          </section>
        </div>
      </main>
    </SiteChrome>
  );
}
