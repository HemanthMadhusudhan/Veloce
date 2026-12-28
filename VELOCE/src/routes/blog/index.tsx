import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteChrome } from "@/components/chrome";

export const Route = createFileRoute("/blog/")({
  head: () => ({
    meta: [
      { title: "Veloce Wear Journal — Football Jersey Guides & Kit Culture" },
      { name: "description", content: "Explore sizing guides, player version vs fan edition comparisons, and football jersey care articles for supporters worldwide." },
      { property: "og:title", content: "Veloce Wear Journal — Football Jersey Guides & Kit Culture" },
      { property: "og:description", content: "Sizing guides, player version vs fan edition comparisons, and football shirt culture articles." },
      { property: "og:image", content: "https://velocewear.shop/og-image.jpg" },
      { property: "og:url", content: "https://velocewear.shop/blog" },
    ],
  }),
  component: BlogIndex,
});

function BlogIndex() {
  return (
    <SiteChrome>
      <div className="mx-auto max-w-7xl px-5 py-20 sm:px-6">
        <h1 className="text-4xl font-display font-bold mb-4">Veloce Wear Blog</h1>
        <p className="text-muted-foreground mb-12 max-w-2xl">
          Buying guides, sizing tips, and stories from global football shirt culture.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8">
          <Link to={"/blog/how-to-choose-football-jersey" as any} className="group block">
            <div className="aspect-[4/3] bg-gray-100 rounded-xl overflow-hidden mb-4">
              <img src="/og-image.jpg" alt="How to choose the right football jersey size" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
            </div>
            <h2 className="text-xl font-bold group-hover:text-primary transition-colors">How to Choose the Perfect Football Jersey Size</h2>
            <p className="text-sm text-muted-foreground mt-2">A complete guide to player version vs fan editions, and how to find your ideal fit.</p>
          </Link>
          <Link to={"/blog/player-issue-vs-fan-edition" as any} className="group block">
            <div className="aspect-[4/3] bg-gray-100 rounded-xl overflow-hidden mb-4">
              <img src="/og-image.jpg" alt="Player issue vs fan edition football jerseys" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
            </div>
            <h2 className="text-xl font-bold group-hover:text-primary transition-colors">Player Issue vs Fan Edition Jerseys</h2>
            <p className="text-sm text-muted-foreground mt-2">Compare fabric, fit, crests, and breathability before choosing your next matchday shirt.</p>
          </Link>
        </div>
      </div>
    </SiteChrome>
  );
}
