import { createFileRoute } from "@tanstack/react-router";
import { SiteChrome } from "@/components/chrome";
import { ShopInner } from "./shop";
import categorySeo from "@/lib/category-seo.json";

export const Route = createFileRoute("/shop/retro")({
  head: () => ({
    meta: [
      { title: categorySeo.retro.title },
      { name: "description", content: categorySeo.retro.description },
      { property: "og:title", content: categorySeo.retro.title },
      { property: "og:description", content: categorySeo.retro.description },
      { property: "og:image", content: "https://velocewear.shop/og-image.jpg" },
      { property: "og:url", content: "https://velocewear.shop/shop/retro" },
      { name: "twitter:title", content: categorySeo.retro.title },
      { name: "twitter:description", content: categorySeo.retro.description },
      { name: "twitter:image", content: "https://velocewear.shop/og-image.jpg" },
    ],
  }),
  component: () => (
    <SiteChrome>
      <ShopInner
        title="Retro Football Jerseys"
        subtitle="Iconic vintage masterpieces & legendary matchwear from football's greatest eras."
        category="retro"
      />
      <div className="mx-auto max-w-7xl px-5 sm:px-6" dangerouslySetInnerHTML={{ __html: categorySeo.retro.content }} />
    </SiteChrome>
  ),
});
