import { createFileRoute } from "@tanstack/react-router";
import { SiteChrome } from "@/components/chrome";
import { ShopInner } from "./shop";
import { useNewKits } from "@/lib/new-kits";

export const Route = createFileRoute("/new-kits")({
  head: () => ({
    meta: [
      { title: "Buy New Season Football Kits 2026/27 Online India — Veloce Wear" },
      {
        name: "description",
        content: "Discover the newest 2026/27 football kits, club home & away jerseys, and player editions in India with free shipping and Cash on Delivery.",
      },
      {
        name: "keywords",
        content: "new football kits india, 2026 2027 football jerseys, latest club jerseys india, buy new season kits online india",
      },
      { property: "og:title", content: "Buy New Season Football Kits 2026/27 Online India — Veloce Wear" },
      { property: "og:description", content: "Discover the newest 2026/27 football kits, club home & away jerseys in India." },
      { property: "og:url", content: "https://velocewear.shop/new-kits" },
    ],
  }),
  component: NewKitsPage,
});

function NewKitsPage() {
  const { newKitsIds } = useNewKits();

  return (
    <SiteChrome>
      <ShopInner
        title="New 2026/27 Kits"
        subtitle="The latest arrivals for the upcoming season."
        customProductIds={newKitsIds}
      />
    </SiteChrome>
  );
}
