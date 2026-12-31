import { createFileRoute, Link } from "@tanstack/react-router";
import { Globe, ArrowRight } from "lucide-react";
import { SiteChrome } from "@/components/chrome";
import { ShopInner } from "./shop";
import { useRegion } from "@/lib/region";
import categorySeo from "@/lib/category-seo.json";

export const Route = createFileRoute("/shop/cricket")({
  head: () => ({
    meta: [
      { title: categorySeo.cricket.title },
      { name: "description", content: categorySeo.cricket.description },
      { property: "og:title", content: categorySeo.cricket.title },
      { property: "og:description", content: categorySeo.cricket.description },
      { property: "og:image", content: "https://velocewear.shop/og-image.jpg" },
      { property: "og:url", content: "https://velocewear.shop/shop/cricket" },
    ],
  }),
  component: CricketShopPage,
});

function CricketShopPage() {
  const { showCricket, t } = useRegion();

  if (!showCricket) {
    return (
      <SiteChrome>
        <main className="min-h-[75svh] w-full bg-[#eceae7] text-[#151919] flex items-center justify-center px-5 pt-28 pb-20">
          <div className="max-w-[520px] text-center space-y-5">
            <div className="mx-auto h-12 w-12 rounded-full border border-[#d2cfca] flex items-center justify-center">
              <Globe className="h-5 w-5 text-[#4f7fae]" />
            </div>
            <h1 className="text-[28px] sm:text-[34px] font-bold tracking-[-0.025em] leading-tight">
              {t("cricket.indiaOnlyTitle")}
            </h1>
            <p className="text-[14px] text-[#565957] leading-relaxed">
              {t("cricket.indiaOnlyBody")}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                to="/shop/football"
                className="kb-btn kb-btn-solid h-[46px] px-6 text-[12px] justify-center"
              >
                <span>{t("cricket.browseFootball")}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </main>
      </SiteChrome>
    );
  }

  return (
    <SiteChrome>
      <ShopInner
        title="Cricket & IPL Jerseys"
        subtitle="Match-grade national and IPL team kits with COD & free express shipping across India."
        category="cricket"
      />
      <div className="mx-auto max-w-7xl px-5 sm:px-6" dangerouslySetInnerHTML={{ __html: categorySeo.cricket.content }} />
    </SiteChrome>
  );
}
