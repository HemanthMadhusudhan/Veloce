import { createFileRoute } from "@tanstack/react-router";
import { SiteChrome } from "@/components/chrome";
import { ShopInner } from "./shop";
import categorySeo from "@/lib/category-seo.json";

const FOOTBALL_FAQS = [
  {
    q: "What is the difference between Player Version and Fan Edition football jerseys?",
    a: "Player Version jerseys use lightweight micro-mesh fabric, heat-pressed crests, and a slimmer athletic cut built for matchdays. Fan Editions offer a relaxed everyday fit with durable detailing.",
  },
  {
    q: "Can I add a custom name and number to my football jersey?",
    a: "Yes. Eligible club and national team jerseys support custom name and number printing for ₹100 extra via our Custom Studio.",
  },
  {
    q: "Do you offer Cash on Delivery and free shipping in India?",
    a: "Yes. Every order in India ships free (4–5 days express), with Cash on Delivery available (₹80 advance) and an instant 5% discount on prepaid UPI/card orders.",
  },
];

export const Route = createFileRoute("/shop/football")({
  head: () => ({
    meta: [
      { title: categorySeo.football.title },
      { name: "description", content: categorySeo.football.description },
      { property: "og:title", content: categorySeo.football.title },
      { property: "og:description", content: categorySeo.football.description },
      { property: "og:image", content: "https://velocewear.shop/og-image.jpg" },
      { property: "og:url", content: "https://velocewear.shop/shop/football" },
      { name: "twitter:title", content: categorySeo.football.title },
      { name: "twitter:description", content: categorySeo.football.description },
      { name: "twitter:image", content: "https://velocewear.shop/og-image.jpg" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FOOTBALL_FAQS.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }),
      },
    ],
  }),
  component: () => (
    <SiteChrome>
      <ShopInner
        title="Football Jerseys & Club Kits"
        subtitle="Match-grade 26/27 home, away, third & player version kits from Europe's top clubs."
        category="football"
      />
      <div className="mx-auto max-w-7xl px-5 sm:px-6" dangerouslySetInnerHTML={{ __html: categorySeo.football.content }} />
      <section className="mx-auto max-w-7xl px-5 sm:px-6 pb-16">
        <h2 className="text-lg font-bold text-[#151919] mb-4">Frequently Asked Questions</h2>
        <div className="divide-y divide-[#d2cfca] border-t border-b border-[#d2cfca]">
          {FOOTBALL_FAQS.map((f) => (
            <div key={f.q} className="py-4">
              <h3 className="text-sm font-bold text-[#151919]">{f.q}</h3>
              <p className="mt-1 text-sm text-[#565957] leading-relaxed">{f.a}</p>
            </div>
          ))}
        </div>
      </section>
    </SiteChrome>
  ),
});
