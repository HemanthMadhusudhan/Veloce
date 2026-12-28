import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteChrome } from "@/components/chrome";
import { ProductCard } from "@/components/ProductCard";
import { useCatalog, getLiveProducts } from "@/lib/catalog-store";
import { useRegion } from "@/lib/region";

export const Route = createFileRoute("/under-699")({
  loader: () => {
    const initialProducts = getLiveProducts().filter((p) => Number(p.price) > 0 && Number(p.price) <= 699);
    return { initialProducts };
  },
  head: ({ loaderData }) => {
    const products = loaderData?.initialProducts ?? [];
    const url = "https://velocewear.shop/under-699";
    const title = "Football Jerseys Under ₹699 — Budget Store | Veloce Wear";
    const description =
      "Shop match-grade football & cricket jerseys under ₹699 starting from ₹599. Free express shipping & COD across India from Veloce Wear.";
    const breadcrumbSchema = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://velocewear.shop" },
        { "@type": "ListItem", position: 2, name: "Jerseys Under ₹699", item: url },
      ],
    };
    const collectionSchema = {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: "Football Jerseys Under ₹699",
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
  },
  component: Under699Page,
});

function Under699Page() {
  const { initialProducts } = Route.useLoaderData();
  const { products } = useCatalog();
  const { showCricket } = useRegion();
  const [sort, setSort] = useState<"price-asc" | "price-desc" | "featured">("price-asc");

  const list = useMemo(() => {
    const source = products.length > 0 ? products : initialProducts;
    const filtered = source.filter(
      (p) => Number(p.price) > 0 && Number(p.price) <= 699 && (showCricket || p.category !== "cricket"),
    );
    if (sort === "price-asc") return [...filtered].sort((a, b) => Number(a.price) - Number(b.price));
    if (sort === "price-desc") return [...filtered].sort((a, b) => Number(b.price) - Number(a.price));
    return filtered;
  }, [products, initialProducts, showCricket, sort]);

  return (
    <SiteChrome>
      <main className="w-full bg-[#eceae7] text-[#151919] pt-20 pb-20">
        <div className="border-b border-[#151919]/15 py-8 sm:py-10 bg-[#eceae7]">
          <header className="mx-auto max-w-7xl px-5 sm:px-6 flex flex-col gap-2">
            <nav aria-label="Breadcrumb" className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#565957] flex items-center gap-2">
              <Link to="/" className="hover:text-[#151919]">Home</Link>
              <span>/</span>
              <span className="text-[#151919]">Under ₹699</span>
            </nav>
            <h1 className="bk text-3xl sm:text-5xl tracking-[-0.03em] text-[#151919] leading-none mt-1">
              Jerseys Under ₹699
            </h1>
            <p className="max-w-2xl text-xs sm:text-sm font-medium text-[#565957] leading-relaxed mt-1">
              Budget-friendly match-grade football, World Cup, and cricket jerseys starting from ₹599 — complete with
              breathable athletic fabric, Cash on Delivery, and free express shipping across India.
            </p>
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
            <h2>Affordable Match-Grade Football Jerseys in India</h2>
            <p>
              Our under ₹699 edit pairs standout club and national team designs with breathable match-grade fabrics at
              accessible everyday pricing. Want the newest season releases? Explore{" "}
              <Link to="/new-kits">26/27 Season Kits</Link>,{" "}
              <Link to="/player-version">Player Version Jerseys</Link>,{" "}
              <Link to="/shop/retro">Retro Classics</Link>, or browse all{" "}
              <Link to="/teams">clubs &amp; national teams</Link>.
            </p>
          </section>
        </div>
      </main>
    </SiteChrome>
  );
}
