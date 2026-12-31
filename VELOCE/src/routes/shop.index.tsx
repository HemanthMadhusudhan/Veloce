import { createFileRoute } from "@tanstack/react-router";
import { SiteChrome } from "@/components/chrome";
import { ShopInner } from "./shop";

export const Route = createFileRoute("/shop/")({
  head: () => ({
    meta: [
      { title: "Shop All Football Jerseys from ₹799 | Veloce Wear" },
      {
        name: "description",
        content: "Browse all 250+ match-grade football, World Cup, retro & cricket jerseys from ₹799. Player version kits, custom printing & free shipping across India.",
      },
      { property: "og:title", content: "Shop All Football Jerseys from ₹799 | Veloce Wear" },
      { property: "og:description", content: "Browse match-grade football, World Cup, retro & cricket jerseys from ₹799 with free shipping across India." },
      { property: "og:image", content: "https://velocewear.shop/og-image.jpg" },
      { property: "og:url", content: "https://velocewear.shop/shop" },
      { name: "twitter:title", content: "Shop All Football Jerseys from ₹799 | Veloce Wear" },
      { name: "twitter:description", content: "Browse match-grade football, World Cup, retro & cricket jerseys from ₹799 with free shipping across India." },
      { name: "twitter:image", content: "https://velocewear.shop/og-image.jpg" },
    ],
  }),
  component: () => (
    <SiteChrome>
      <ShopInner
        title="Shop All Football & Cricket Jerseys"
        subtitle="Browse match-grade 26/27 club, World Cup, retro & cricket kits from ₹799."
      />
      <div className="mx-auto max-w-7xl px-5 sm:px-6 pb-16 prose prose-sm sm:prose-base max-w-none text-muted-foreground">
        <h2>Explore Football, World Cup, Retro &amp; Cricket Jerseys</h2>
        <p>
          Shop our complete match-grade jersey catalog starting from ₹799 with free express shipping and COD across India.
          Jump straight into <a href="/under-799">jerseys under ₹799</a>, <a href="/under-899">under ₹899</a>, <a href="/under-1399">under ₹1,399</a>, <a href="/new-kits">26/27 new season drops</a>,{" "}
          <a href="/player-version">player version kits</a>, <a href="/customised">custom printing</a>, or browse all{" "}
          <a href="/teams">club &amp; country collections</a>.
        </p>
      </div>
    </SiteChrome>
  ),
});
