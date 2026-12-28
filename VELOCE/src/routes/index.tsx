import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { SiteChrome } from "@/components/chrome";
import { KerbsideHome } from "@/components/KerbsideHome";
import { useCatalog } from "@/lib/catalog-store";
import { useSiteImages } from "@/lib/site-images";
import { useHomepageFeatured } from "@/lib/homepage-featured";

export const Route = createFileRoute("/")({
  component: Index,
  head: () => {
    const faqSchema = {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "Do you offer free shipping and Cash on Delivery in India?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes, Veloce Wear offers free express shipping across India (4–5 days) and Cash on Delivery (₹80 prepaid advance, balance on delivery). We also ship internationally with tracked delivery in 9–15 days ($2 flat rate).",
          },
        },
        {
          "@type": "Question",
          name: "What payment methods are accepted for international orders?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "International shoppers can pay securely using cryptocurrency (USDT TRC-20, Bitcoin, or Ethereum) with automated on-chain TXID verification. Customers in India can also pay via UPI, cards, net banking, or Cash on Delivery.",
          },
        },
        {
          "@type": "Question",
          name: "Are the football jerseys at Veloce Wear match-grade quality?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes, every jersey at Veloce Wear is a match-grade performance kit featuring breathable athletic fabric, precision heat-pressed or embroidered club crests, and match-day fit.",
          },
        },
        {
          "@type": "Question",
          name: "What is the exchange policy if the jersey size does not fit?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "We provide a hassle-free 4-day easy exchange policy on unworn, unwashed jerseys with tags attached.",
          },
        },
      ],
    };

    return {
      meta: [
        {
          title: "Veloce Wear: Buy Football Jerseys Online from ₹499",
        },
        {
          name: "description",
          content:
            "Shop 26/27 club, World Cup & retro football jerseys from ₹499 at Veloce Wear. Player version kits, custom printing & free shipping across India.",
        },
        {
          property: "og:title",
          content: "Veloce Wear: Buy Football Jerseys Online from ₹499",
        },
        {
          property: "og:description",
          content:
            "Shop 26/27 club, World Cup & retro football jerseys from ₹499. Player version kits, custom printing, COD & free shipping across India.",
        },
        { property: "og:image", content: "https://velocewear.shop/og-image.jpg" },
        { property: "og:url", content: "https://velocewear.shop" },
        { name: "twitter:title", content: "Veloce Wear: Buy Football Jerseys Online from ₹499" },
        {
          name: "twitter:description",
          content:
            "Shop 26/27 club, World Cup & retro football jerseys from ₹499 with free shipping across India.",
        },
        { name: "twitter:image", content: "https://velocewear.shop/og-image.jpg" },
      ],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify(faqSchema),
        },
      ],
    };
  },
});

function Index() {
  const { products } = useCatalog();
  const siteImages = useSiteImages();
  const { featured: homepageFeatured } = useHomepageFeatured();

  const footballProducts = useMemo(() => {
    if (homepageFeatured.football && homepageFeatured.football.length > 0) {
      const byId = new Map(products.map((p) => [p.id, p]));
      const curated = homepageFeatured.football
        .map((id) => byId.get(id))
        .filter((p): p is (typeof products)[0] => !!p);
      if (curated.length > 0) return curated;
    }
    return products.filter((p) => p.category === "football" || p.category === "worldcup").slice(0, 8);
  }, [products, homepageFeatured.football]);

  const cricketProducts = useMemo(() => {
    if (homepageFeatured.cricket && homepageFeatured.cricket.length > 0) {
      const byId = new Map(products.map((p) => [p.id, p]));
      const curated = homepageFeatured.cricket
        .map((id) => byId.get(id))
        .filter((p): p is (typeof products)[0] => !!p);
      if (curated.length > 0) return curated;
    }
    return products.filter((p) => p.category === "cricket").slice(0, 8);
  }, [products, homepageFeatured.cricket]);

  const campaignPosterUrl =
    siteImages.get("featured-cricket-pc") || siteImages.get("featured-2-pc") || undefined;

  return (
    <SiteChrome>
      <KerbsideHome
        footballProducts={footballProducts}
        cricketProducts={cricketProducts}
        campaignPosterUrl={campaignPosterUrl}
      />
    </SiteChrome>
  );
}
