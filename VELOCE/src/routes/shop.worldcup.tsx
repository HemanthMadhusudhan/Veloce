import { createFileRoute } from "@tanstack/react-router";
import { SiteChrome } from "@/components/chrome";
import { ShopInner } from "./shop";
import categorySeo from "@/lib/category-seo.json";

export const Route = createFileRoute("/shop/worldcup")({
  head: () => ({
    meta: [
      { title: categorySeo.worldcup.title },
      { name: "description", content: categorySeo.worldcup.description },
      { name: "keywords", content: "world cup jerseys india, buy fifa world cup jersey india, argentina 3 star jersey, portugal world cup jersey, brazil world cup kit, messi world cup jersey india" },
      { property: "og:title", content: categorySeo.worldcup.title },
      { property: "og:description", content: categorySeo.worldcup.description },
      { property: "og:url", content: "https://velocewear.shop/shop/worldcup" },
    ],
  }),
  component: () => (
    <SiteChrome>
      <ShopInner
        title="FIFA World Cup Jerseys"
        subtitle="Champions editions, national team kits, and tournament collectibles from football's greatest stage."
        category="worldcup"
      />
      <div className="mx-auto max-w-7xl px-5 sm:px-6" dangerouslySetInnerHTML={{ __html: categorySeo.worldcup.content }} />
    </SiteChrome>
  ),
});
