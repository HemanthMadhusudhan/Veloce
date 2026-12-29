import { createFileRoute } from "@tanstack/react-router";
import { SiteChrome } from "@/components/chrome";
import { ShopInner } from "./shop";
import { useNewKits } from "@/lib/new-kits";

export const Route = createFileRoute("/new-kits")({
  head: () => ({
    meta: [
      { title: "26/27 Football Jerseys & New Season Kits | Veloce Wear" },
      {
        name: "description",
        content: "Shop the newest 2026/27 football jerseys & club home, away & third kits online in India. Free express shipping & COD from Veloce Wear.",
      },
      { property: "og:title", content: "26/27 Football Jerseys & New Season Kits | Veloce Wear" },
      { property: "og:description", content: "Shop the newest 2026/27 football jerseys & club kits online in India with free express shipping." },
      { property: "og:image", content: "https://velocewear.shop/og-image.jpg" },
      { property: "og:url", content: "https://velocewear.shop/new-kits" },
      { name: "twitter:title", content: "26/27 Football Jerseys & New Season Kits | Veloce Wear" },
      { name: "twitter:description", content: "Shop the newest 2026/27 football jerseys & club kits online in India." },
      { name: "twitter:image", content: "https://velocewear.shop/og-image.jpg" },
    ],
  }),
  component: NewKitsPage,
});

function NewKitsPage() {
  const { newKitsIds } = useNewKits();

  return (
    <SiteChrome>
      <ShopInner
        title="26/27 Season Kits"
        subtitle="The latest arrivals for the upcoming season."
        customProductIds={newKitsIds}
      />
      <div className="mx-auto max-w-7xl px-5 sm:px-6 pb-16 prose prose-sm sm:prose-base max-w-none text-muted-foreground">
        <h2>New 2026/27 Club &amp; Country Football Kits</h2>
        <p>
          Stay ahead of kickoff with 26/27 season releases for <a href="/teams/real-madrid">Real Madrid</a>,{" "}
          <a href="/teams/barcelona">FC Barcelona</a>, <a href="/teams/arsenal">Arsenal</a>,{" "}
          <a href="/teams/manchester-city">Manchester City</a>, <a href="/teams/manchester-united">Manchester United</a>,{" "}
          <a href="/teams/liverpool">Liverpool</a>, <a href="/teams/bayern-munich">Bayern Munich</a>, and{" "}
          <a href="/teams/ac-milan">AC Milan</a>. Looking for budget deals? Explore <a href="/under-799">jerseys under ₹799</a>, <a href="/under-899">under ₹899</a>, and <a href="/under-1399">under ₹1,399</a>.
        </p>
      </div>
    </SiteChrome>
  );
}
