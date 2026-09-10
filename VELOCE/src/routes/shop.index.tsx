import { createFileRoute } from "@tanstack/react-router";
import { SiteChrome } from "@/components/chrome";
import { ShopInner } from "./shop";

export const Route = createFileRoute("/shop/")({
  head: () => ({
    meta: [
      { title: "Buy Sports & Football Jerseys Online India - All Collections | Veloce Wear" },
      {
        name: "description",
        content: "Explore the full collection of 1:1 authentic football jerseys, vintage retro kits, Formula 1 teamwear, and cricket jerseys in India. COD & Free express delivery.",
      },
      {
        name: "keywords",
        content: "buy jerseys online india, football jerseys india, sports jerseys india, buy retro jersey online, authentic jerseys store india",
      },
      { property: "og:title", content: "Buy Sports & Football Jerseys Online India - All Collections | Veloce Wear" },
      { property: "og:description", content: "Explore the full collection of 1:1 authentic football jerseys, vintage retro kits, and F1 teamwear." },
      { property: "og:url", content: "https://velocewear.shop/shop" },
    ],
  }),
  component: () => (
    <SiteChrome>
      <ShopInner title="Shop All" subtitle="The full Veloce Wear collection." />
    </SiteChrome>
  ),
});
