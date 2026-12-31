import { createFileRoute, useSearch } from "@tanstack/react-router";
import { useMemo } from "react";
import { SiteChrome } from "@/components/chrome";
import { ProductCard } from "@/components/ProductCard";
import { useCatalog } from "@/lib/catalog-store";
import { useRegion } from "@/lib/region";
import { Search } from "lucide-react";

export const Route = createFileRoute("/search")({
  head: () => ({
    meta: [
      { title: "Search Football Jerseys — Veloce Wear" },
      { name: "robots", content: "noindex, follow" },
    ],
  }),
  component: SearchPage,
});

function getCuratedSearchTitle(query: string): string | null {
  const q = query.toLowerCase().trim();
  if (q === "ronaldo" || q === "cr7" || q === "cristiano" || q === "cristiano ronaldo") {
    return "Cristiano Ronaldo Kits";
  }
  if (q === "messi" || q === "leo messi" || q === "lionel messi") {
    return "Lionel Messi Kits";
  }
  if (q === "hamilton" || q === "lewis hamilton" || q === "lewis") {
    return "Lewis Hamilton Kits";
  }
  if (q === "rcb" || q === "virat" || q === "virat kohli" || q.includes("rcb") || q.includes("virat")) {
    return "RCB & Virat Kits";
  }
  if (q === "verstappen" || q === "max verstappen" || q === "max") {
    return "Max Verstappen Kits";
  }
  return null;
}

function SearchPage() {
  const { products: rawProducts } = useCatalog();
  const { showCricket } = useRegion();
  const products = useMemo(
    () => (showCricket ? rawProducts : rawProducts.filter((p) => p.category !== "cricket")),
    [rawProducts, showCricket],
  );
  const search = useSearch({ strict: false }) as { q?: string };
  const query = search.q || "";

  const results = useMemo(() => {
    if (!query.trim()) return [];
    const s = query.toLowerCase().trim();
    const isHeroSearch = Boolean(getCuratedSearchTitle(s));

    const matched = products.filter((p) => {
      // Exclude accessories from banner clicks / hero collection searches
      const isAccessory =
        (p.category || "").toLowerCase() === "accessories" ||
        (p.tag || "").toLowerCase() === "accessories";
      if (isHeroSearch && isAccessory) {
        return false;
      }

      const name = (p.name || "").toLowerCase();
      const team = (p.team || "").toLowerCase();
      const driver = (p.driver || "").toLowerCase();
      const player = (p.player || "").toLowerCase();
      const tag = (p.tag || "").toLowerCase();
      const desc = (p.description || "").toLowerCase();
      const id = (p.id || "").toLowerCase();

      // Direct substring match across all product fields
      if (
        name.includes(s) ||
        team.includes(s) ||
        driver.includes(s) ||
        player.includes(s) ||
        tag.includes(s) ||
        desc.includes(s) ||
        id.includes(s)
      ) {
        return true;
      }

      // Alias / synonym matching for sports stars and teams
      if (s === "rcb" || s === "virat" || s === "virat kohli" || s.includes("rcb") || s.includes("virat")) {
        if (
          team.includes("royal challengers") ||
          team.includes("rcb") ||
          name.includes("rcb") ||
          name.includes("virat") ||
          id.includes("rcb")
        ) {
          return true;
        }
      }

      if (s === "ronaldo" || s === "cr7" || s === "cristiano") {
        if (name.includes("ronaldo") || desc.includes("ronaldo") || id.includes("ronaldo")) {
          return true;
        }
      }

      if (s === "messi" || s === "leo messi" || s === "lionel messi") {
        if (name.includes("messi") || desc.includes("messi") || id.includes("messi")) {
          return true;
        }
      }

      if (s === "hamilton" || s === "lewis" || s === "lewis hamilton") {
        if (name.includes("hamilton") || driver.includes("hamilton") || desc.includes("hamilton") || id.includes("hamilton")) {
          return true;
        }
      }

      if (s === "verstappen" || s === "max" || s === "max verstappen") {
        if (name.includes("verstappen") || driver.includes("verstappen") || desc.includes("verstappen") || id.includes("verstappen")) {
          return true;
        }
      }

      return false;
    });

    // Custom ordering: For RCB & Virat searches, show Virat18 Jersey 1st and Green Match Jersey 2nd
    if (s === "rcb" || s === "virat" || s === "virat kohli" || s.includes("rcb") || s.includes("virat")) {
      matched.sort((a, b) => {
        const getPriority = (item: typeof a) => {
          const itemId = (item.id || "").toLowerCase();
          const itemName = (item.name || "").toLowerCase();
          if (itemId.includes("vk18") || itemName.includes("virat18") || itemId.includes("virat18")) return 1;
          if (itemId.includes("green") || itemName.includes("match jersey green") || itemName.includes("jersey green")) return 2;
          return 99;
        };
        return getPriority(a) - getPriority(b);
      });
    }

    return matched;
  }, [query, products]);

  const curatedTitle = getCuratedSearchTitle(query);

  return (
    <SiteChrome>
      <div className="mx-auto max-w-7xl px-4 pt-5 sm:pt-6 pb-12 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <h1 className="font-display text-4xl font-black uppercase tracking-tight text-foreground md:text-5xl">
            {curatedTitle || "Search Results"}
          </h1>
          <p className="mt-3 text-sm sm:text-base text-muted-foreground">
            {results.length} product{results.length !== 1 ? "s" : ""} found {curatedTitle ? "" : `for "${query}"`}
          </p>
        </div>

        {results.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="mb-6 rounded-full bg-muted/50 p-6">
              <Search className="h-12 w-12 text-muted-foreground/50" />
            </div>
            <h2 className="text-2xl font-bold tracking-tight">No matches found</h2>
            <p className="mt-2 text-muted-foreground">
              We couldn't find anything matching your search. Try adjusting your keywords.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-8">
            {results.map((product) => (
              <ProductCard key={product.id} p={product} />
            ))}
          </div>
        )}
      </div>
    </SiteChrome>
  );
}
