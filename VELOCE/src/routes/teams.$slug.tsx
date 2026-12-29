import { useMemo, useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { SiteChrome } from "@/components/chrome";
import { ProductCard } from "@/components/ProductCard";
import { NotFoundPage } from "@/components/NotFoundPage";
import { useCatalog, getLiveProducts } from "@/lib/catalog-store";
import {
  SEO_COLLECTIONS,
  getSeoCollection,
  matchesSeoCollection,
} from "@/lib/seo-collections";

export const Route = createFileRoute("/teams/$slug")({
  loader: ({ params }) => {
    const collection = getSeoCollection(params.slug);
    if (!collection) throw notFound();
    const initialProducts = getLiveProducts().filter((p) => matchesSeoCollection(p, collection));
    return { collection, initialProducts };
  },
  head: ({ loaderData }) => {
    const collection = loaderData?.collection;
    const products = loaderData?.initialProducts ?? [];
    if (!collection) {
      return {
        meta: [{ title: "Team Not Found — Veloce Wear" }],
      };
    }
    const url = `https://velocewear.shop/teams/${collection.slug}`;
    const ogImg = products[0]?.images?.[0]
      ? (products[0].images[0].startsWith("http")
          ? products[0].images[0]
          : `https://velocewear.shop${products[0].images[0].startsWith("/") ? "" : "/"}${products[0].images[0]}`)
      : "https://velocewear.shop/og-image.jpg";

    const breadcrumbSchema = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://velocewear.shop" },
        { "@type": "ListItem", position: 2, name: "Teams", item: "https://velocewear.shop/teams" },
        { "@type": "ListItem", position: 3, name: collection.h1, item: url },
      ],
    };

    const collectionSchema = {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: collection.h1,
      description: collection.description,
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
        { title: collection.title },
        { name: "description", content: collection.description },
        { property: "og:title", content: collection.title },
        { property: "og:description", content: collection.description },
        { property: "og:url", content: url },
        { property: "og:image", content: ogImg },
        { name: "twitter:title", content: collection.title },
        { name: "twitter:description", content: collection.description },
        { name: "twitter:image", content: ogImg },
      ],
      scripts: [
        { type: "application/ld+json", children: JSON.stringify(breadcrumbSchema) },
        { type: "application/ld+json", children: JSON.stringify(collectionSchema) },
      ],
    };
  },
  notFoundComponent: () => (
    <NotFoundPage
      title="Team Collection Not Found"
      message="We couldn't find that team collection. Browse all clubs and national teams below."
    />
  ),
  component: TeamCollectionPage,
});

function TeamCollectionPage() {
  const { collection, initialProducts } = Route.useLoaderData();
  const { products } = useCatalog();
  const [sort, setSort] = useState<"featured" | "price-asc" | "price-desc">("featured");

  const list = useMemo(() => {
    const source = products.length > 0 ? products : initialProducts;
    const matched = source.filter((p) => matchesSeoCollection(p, collection));
    const base = matched.length > 0 ? matched : initialProducts;
    if (sort === "price-asc") return [...base].sort((a, b) => Number(a.price) - Number(b.price));
    if (sort === "price-desc") return [...base].sort((a, b) => Number(b.price) - Number(a.price));
    return base;
  }, [products, initialProducts, collection, sort]);

  const related = useMemo(
    () => SEO_COLLECTIONS.filter((c) => c.group === collection.group && c.slug !== collection.slug).slice(0, 10),
    [collection],
  );

  return (
    <SiteChrome>
      <main className="w-full bg-[#eceae7] text-[#151919] pt-20 pb-20">
        <div className="border-b border-[#151919]/15 py-8 sm:py-10 bg-[#eceae7]">
          <header className="mx-auto max-w-7xl px-5 sm:px-6 flex flex-col gap-2">
            <nav aria-label="Breadcrumb" className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#565957] flex items-center gap-2">
              <Link to="/" className="hover:text-[#151919]">Home</Link>
              <span>/</span>
              <Link to="/teams" className="hover:text-[#151919]">Teams</Link>
              <span>/</span>
              <span className="text-[#151919]">{collection.teamName}</span>
            </nav>
            <h1 className="bk text-3xl sm:text-5xl tracking-[-0.03em] text-[#151919] leading-none mt-1">
              {collection.h1}
            </h1>
            <p className="max-w-2xl text-xs sm:text-sm font-medium text-[#565957] leading-relaxed mt-1">
              {collection.intro}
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
              onChange={(e) => setSort(e.target.value as "featured" | "price-asc" | "price-desc")}
              aria-label="Sort jerseys"
              className="rounded-none border border-[#151919]/30 bg-[#f4f3f1] px-3 py-2 text-xs font-bold uppercase tracking-wider text-[#151919] outline-none focus:border-[#151919] cursor-pointer"
            >
              <option value="featured">Featured</option>
              <option value="price-asc">Price · Low to High</option>
              <option value="price-desc">Price · High to Low</option>
            </select>
          </div>

          {list.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
              {list.map((p) => (
                <ProductCard key={p.id} p={p} />
              ))}
            </div>
          ) : (
            <div className="border border-[#d2cfca] bg-[#f4f3f1] p-10 text-center space-y-4">
              <p className="text-sm font-medium text-[#565957]">
                New {collection.teamName} kits are restocking soon. Explore all available football jerseys in the meantime.
              </p>
              <Link to="/shop/football" className="kb-btn kb-btn-solid inline-flex h-[44px] px-6 text-xs justify-center">
                <span>Browse All Football Kits</span>
              </Link>
            </div>
          )}

          {/* Related Team Internal Links */}
          <section className="mt-14 pt-8 border-t border-[#d2cfca]">
            <h2 className="text-lg font-bold tracking-[-0.015em] mb-4">Explore More Teams &amp; Collections</h2>
            <div className="flex flex-wrap gap-2">
              {related.map((c) => (
                <Link
                  key={c.slug}
                  to="/teams/$slug"
                  params={{ slug: c.slug }}
                  className="border border-[#d2cfca] bg-[#f4f3f1] px-3 py-1.5 text-xs font-semibold text-[#151919] hover:border-[#151919] transition-colors"
                >
                  {c.h1}
                </Link>
              ))}
              <Link
                to="/under-799"
                className="border border-[#151919]/40 bg-[#f4f3f1] px-3 py-1.5 text-xs font-semibold text-[#151919] hover:border-[#151919] transition-colors"
              >
                Under ₹799
              </Link>
              <Link
                to="/under-899"
                className="border border-[#151919]/40 bg-[#f4f3f1] px-3 py-1.5 text-xs font-semibold text-[#151919] hover:border-[#151919] transition-colors"
              >
                Under ₹899
              </Link>
              <Link
                to="/under-1399"
                className="border border-[#151919]/40 bg-[#f4f3f1] px-3 py-1.5 text-xs font-semibold text-[#151919] hover:border-[#151919] transition-colors"
              >
                Under ₹1,399
              </Link>
              <Link
                to="/customised"
                className="border border-[#151919]/40 bg-[#f4f3f1] px-3 py-1.5 text-xs font-semibold text-[#151919] hover:border-[#151919] transition-colors"
              >
                Custom Name &amp; Number
              </Link>
            </div>
          </section>
        </div>
      </main>
    </SiteChrome>
  );
}
