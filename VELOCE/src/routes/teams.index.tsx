import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteChrome } from "@/components/chrome";
import { useCatalog, getLiveProducts } from "@/lib/catalog-store";
import { useRegion } from "@/lib/region";
import { SEO_COLLECTIONS, matchesSeoCollection } from "@/lib/seo-collections";
import { formatINR } from "@/lib/format";

export const Route = createFileRoute("/teams/")({
  loader: () => {
    const products = getLiveProducts();
    const counts: Record<string, { count: number; minPrice: number }> = {};
    for (const c of SEO_COLLECTIONS) {
      const matches = products.filter((p) => matchesSeoCollection(p, c));
      counts[c.slug] = {
        count: matches.length,
        minPrice: matches.length > 0 ? Math.min(...matches.map((p) => Number(p.price) || 0)) : 499,
      };
    }
    return { counts };
  },
  head: () => {
    const url = "https://velocewear.shop/teams";
    const title = "Shop Jerseys by Club & Country | Veloce Wear";
    const description =
      "Browse match-grade football, World Cup & cricket jerseys by team — Real Madrid, Barcelona, Arsenal, Man Utd, Argentina, Portugal, RCB & more from ₹799.";
    const breadcrumbSchema = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://velocewear.shop" },
        { "@type": "ListItem", position: 2, name: "Teams", item: url },
      ],
    };
    const collectionSchema = {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: "Football & Cricket Jerseys by Team",
      url,
      description,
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
      ],
      scripts: [
        { type: "application/ld+json", children: JSON.stringify(breadcrumbSchema) },
        { type: "application/ld+json", children: JSON.stringify(collectionSchema) },
      ],
    };
  },
  component: TeamsIndexPage,
});

function TeamsIndexPage() {
  const { counts: initialCounts } = Route.useLoaderData();
  const { products } = useCatalog();
  const { showCricket } = useRegion();

  const liveCounts = (slug: string) => {
    const col = SEO_COLLECTIONS.find((c) => c.slug === slug);
    if (!col || products.length === 0) return initialCounts[slug] || { count: 0, minPrice: 499 };
    const matches = products.filter((p) => matchesSeoCollection(p, col));
    if (matches.length === 0) return initialCounts[slug] || { count: 0, minPrice: 499 };
    return {
      count: matches.length,
      minPrice: Math.min(...matches.map((p) => Number(p.price) || 0)),
    };
  };

  const groups: { key: "club" | "national" | "cricket"; label: string }[] = [
    { key: "club", label: "Club Football Jerseys" },
    { key: "national", label: "World Cup & National Teams" },
    ...(showCricket ? ([{ key: "cricket", label: "Cricket & IPL Teams" }] as const) : []),
  ];

  return (
    <SiteChrome>
      <main className="w-full bg-[#eceae7] text-[#151919] pt-6 sm:pt-8 pb-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-6">
          <div className="border-b border-[#151919]/15 pb-8 mb-10">
            <div className="kb-label">
              <span className="kb-square" />
              <span>Team Directory</span>
            </div>
            <h1 className="bk mt-2 text-3xl sm:text-5xl tracking-[-0.03em] text-[#151919] leading-none">
              Shop by Club &amp; Country
            </h1>
            <p className="mt-3 max-w-2xl text-sm text-[#565957]">
              Browse dedicated collections for top European football clubs, World Cup national squads, and Indian
              cricket teams — with free express shipping across India and easy 4-day exchanges.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link to="/under-799" className="border border-[#151919] bg-[#151919] text-[#eceae7] px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider">
                Under ₹799
              </Link>
              <Link to="/under-899" className="border border-[#151919]/30 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider hover:border-[#151919]">
                Under ₹899
              </Link>
              <Link to="/under-1399" className="border border-[#151919]/30 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider hover:border-[#151919]">
                Under ₹1,399
              </Link>
              <Link to="/new-kits" className="border border-[#151919]/30 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider hover:border-[#151919]">
                26/27 Season Kits
              </Link>
              <Link to="/player-version" className="border border-[#151919]/30 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider hover:border-[#151919]">
                Player Version
              </Link>
              <Link to="/shop/retro" className="border border-[#151919]/30 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider hover:border-[#151919]">
                Retro Jerseys
              </Link>
            </div>
          </div>

          <div className="space-y-12">
            {groups.map((g) => {
              const items = SEO_COLLECTIONS.filter((c) => c.group === g.key);
              return (
                <section key={g.key}>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.02em] mb-4">{g.label}</h2>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                    {items.map((c) => {
                      const info = liveCounts(c.slug);
                      return (
                        <Link
                          key={c.slug}
                          to="/teams/$slug"
                          params={{ slug: c.slug }}
                          className="group border border-[#d2cfca] bg-[#f4f3f1] p-4 hover:border-[#151919] transition-colors flex flex-col justify-between gap-2"
                        >
                          <div className="text-[15px] font-bold text-[#151919] group-hover:text-[#4f7fae] transition-colors">
                            {c.h1}
                          </div>
                          <div className="text-[12px] font-mono text-[#565957]">
                            {info.count} {info.count === 1 ? "kit" : "kits"} · from {formatINR(info.minPrice)}
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      </main>
    </SiteChrome>
  );
}
