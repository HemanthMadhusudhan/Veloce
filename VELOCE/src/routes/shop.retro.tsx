import { createFileRoute } from "@tanstack/react-router";
import { SiteChrome } from "@/components/chrome";
import { ShopInner } from "./shop";
import categorySeo from "@/lib/category-seo.json";

export const Route = createFileRoute("/shop/retro")({
  head: () => ({
    meta: [
      { title: categorySeo.retro.title },
      { name: "description", content: categorySeo.retro.description },
      { name: "keywords", content: "retro football jerseys india, vintage football kits india, maradona argentina jersey, zidane france 1998, ronaldo 2002 jersey, classic football shirts india" },
      { property: "og:title", content: categorySeo.retro.title },
      { property: "og:description", content: categorySeo.retro.description },
      { property: "og:url", content: "https://velocewear.shop/shop/retro" },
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
