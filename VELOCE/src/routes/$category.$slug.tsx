import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useRef, useState, useEffect } from "react";
import { scrollToSection } from "@/lib/scroll";
import {
  Heart,
  ShoppingBag,
  Truck,
  ShieldCheck,
  RotateCw,
  Play,
  Star,
  ChevronRight,
  ChevronDown,
  X,
  Lock,
  Banknote,
  Minus,
  Plus,
} from "lucide-react";
import { SiteChrome } from "@/components/chrome";
import { NotFoundPage } from "@/components/NotFoundPage";
import { ProductCard } from "@/components/ProductCard";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious, CarouselDots } from "@/components/ui/carousel";
import Autoplay from "embla-carousel-autoplay";
import Fade from "embla-carousel-fade";
import { CATEGORY_LABEL } from "@/lib/catalog";
import { useCatalog, getLiveProductBySlug } from "@/lib/catalog-store";
import { slugify } from "@/lib/slugify";
import { formatINR } from "@/lib/format";
import { useRegion } from "@/lib/region";
import { pickRelatedProducts, useRecommendationSeed } from "@/lib/recommendations";
import { useShop } from "@/lib/store";
import { useSiteImage } from "@/lib/site-images";
import { TEAM_LOGOS } from "@/lib/logos";
import { getLiveTeamLogo } from "@/lib/teams";
import { SLEEVE_PATCHES, getPatchFee, isFootballCategory, REAL_PHOTOS_DRIVE_URL } from "@/lib/addons";
import { PincodeEstimator } from "@/components/PincodeEstimator";
import { ProductReviews } from "@/components/ProductReviews";
import { RestockAlert } from "@/components/RestockAlert";
import { SizeFinderModal } from "@/components/SizeFinderModal";
import { trackAddToCart, trackViewContent } from "@/components/Analytics";

export const Route = createFileRoute("/$category/$slug")({
  loader: ({ params }) => ({ slug: params.slug, product: getLiveProductBySlug(params.slug) ?? null }),
  head: ({ loaderData }) => {
    const product = loaderData?.product;
    const scripts: any[] = [];
    const toAbsImg = (src?: string) => {
      if (!src) return "https://velocewear.shop/og-image.jpg";
      return src.startsWith("http://") || src.startsWith("https://")
        ? src
        : `https://velocewear.shop${src.startsWith("/") ? src : `/${src}`}`;
    };
    const isCricket = product?.category === "cricket";
    if (product) {
      const canonicalUrl = `https://velocewear.shop/${product.category}/${product.slug}`;
      const productImages = product.images && product.images.length > 0
        ? product.images.map(toAbsImg)
        : ["https://velocewear.shop/og-image.jpg"];
      const isAvailable = product.stock > 0 || (product.stockBySize && Object.values(product.stockBySize).some((v: any) => Number(v) > 0));

      const productSchema: Record<string, any> = {
        "@context": "https://schema.org/",
        "@type": "Product",
        "name": product.name,
        "image": productImages,
        "description": (product.description || `${product.name} — Match-grade kit with breathable fabric and heat-pressed badges. Shipped worldwide with tracked delivery.`).slice(0, 300),
        "sku": product.id,
        "mpn": product.id,
        "brand": {
          "@type": "Brand",
          "name": product.team || "Veloce Wear"
        },
        ...(Number(product.reviews) > 0 && Number(product.rating) > 0
          ? {
              aggregateRating: {
                "@type": "AggregateRating",
                ratingValue: Number(product.rating).toFixed(1),
                reviewCount: Math.round(Number(product.reviews)),
              },
            }
          : {}),
        "category": product.category || "Sportswear",
        "offers": {
          "@type": "Offer",
          "url": canonicalUrl,
          "priceCurrency": "INR",
          "price": product.price,
          "priceValidUntil": "2027-12-31",
          "itemCondition": "https://schema.org/NewCondition",
          "availability": isAvailable !== false ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
          "seller": {
            "@type": "Organization",
            "name": "Veloce Wear",
            "url": "https://velocewear.shop"
          },
          "shippingDetails": isCricket
            ? [
                {
                  "@type": "OfferShippingDetails",
                  "shippingRate": {
                    "@type": "MonetaryAmount",
                    "value": "0",
                    "currency": "INR"
                  },
                  "shippingDestination": {
                    "@type": "DefinedRegion",
                    "addressCountry": "IN"
                  },
                  "deliveryTime": {
                    "@type": "ShippingDeliveryTime",
                    "handlingTime": { "@type": "QuantitativeValue", "minValue": 0, "maxValue": 1, "unitCode": "DAY" },
                    "transitTime": { "@type": "QuantitativeValue", "minValue": 2, "maxValue": 5, "unitCode": "DAY" }
                  }
                }
              ]
            : [
                {
                  "@type": "OfferShippingDetails",
                  "shippingRate": {
                    "@type": "MonetaryAmount",
                    "value": "2.00",
                    "currency": "USD"
                  },
                  "shippingDestination": {
                    "@type": "DefinedRegion",
                    "addressCountry": ["US", "GB", "CA", "AU", "DE", "FR", "ES", "IT", "NL", "PT", "BE", "BR", "MX", "AE", "SA", "SG", "JP", "KR", "ZA", "NG"]
                  },
                  "deliveryTime": {
                    "@type": "ShippingDeliveryTime",
                    "handlingTime": { "@type": "QuantitativeValue", "minValue": 0, "maxValue": 1, "unitCode": "DAY" },
                    "transitTime": { "@type": "QuantitativeValue", "minValue": 9, "maxValue": 15, "unitCode": "DAY" }
                  }
                },
                {
                  "@type": "OfferShippingDetails",
                  "shippingRate": {
                    "@type": "MonetaryAmount",
                    "value": "0",
                    "currency": "INR"
                  },
                  "shippingDestination": {
                    "@type": "DefinedRegion",
                    "addressCountry": "IN"
                  },
                  "deliveryTime": {
                    "@type": "ShippingDeliveryTime",
                    "handlingTime": { "@type": "QuantitativeValue", "minValue": 0, "maxValue": 1, "unitCode": "DAY" },
                    "transitTime": { "@type": "QuantitativeValue", "minValue": 2, "maxValue": 5, "unitCode": "DAY" }
                  }
                }
              ],
          "hasMerchantReturnPolicy": {
            "@type": "MerchantReturnPolicy",
            "applicableCountry": isCricket
              ? ["IN"]
              : ["IN", "US", "GB", "CA", "AU", "DE", "FR", "ES", "IT", "NL", "PT", "AE"],
            "returnPolicyCategory": "https://schema.org/MerchantReturnFiniteReturnWindow",
            "merchantReturnDays": 4,
            "returnMethod": "https://schema.org/ReturnByMail",
            "returnFees": "https://schema.org/FreeReturn"
          }
        }
      };

      const breadcrumbSchema = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
          {
            "@type": "ListItem",
            "position": 1,
            "name": "Home",
            "item": "https://velocewear.shop"
          },
          {
            "@type": "ListItem",
            "position": 2,
            "name": product.category ? (CATEGORY_LABEL[product.category] || "Shop") : "Shop",
            "item": `https://velocewear.shop/shop/${product.category || ""}`
          },
          {
            "@type": "ListItem",
            "position": 3,
            "name": product.name,
            "item": canonicalUrl
          }
        ]
      };

      scripts.push({
        type: "application/ld+json",
        children: JSON.stringify(productSchema)
      });

      scripts.push({
        type: "application/ld+json",
        children: JSON.stringify(breadcrumbSchema)
      });
    }

    const clampText = (raw: string, maxLen: number) => {
      const clean = String(raw || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
      if (clean.length <= maxLen) return clean;
      const cut = clean.slice(0, maxLen - 1);
      const lastSpace = cut.lastIndexOf(" ");
      return (lastSpace > maxLen * 0.6 ? cut.slice(0, lastSpace) : cut).trim() + "…";
    };

    const rawTitle = product
      ? (isCricket
          ? `Buy ${product.name} Online | Veloce Wear`
          : `Buy ${product.name} Online India | Veloce Wear`)
      : "Veloce Wear: Buy Football Jerseys Online from ₹799";
    const title = product && rawTitle.length > 60
      ? (`${product.name} | Veloce Wear`.length <= 60 ? `${product.name} | Veloce Wear` : clampText(product.name, 60))
      : rawTitle;
    const fallbackDesc = isCricket
      ? `Buy ${product?.name ?? "cricket jersey"} online at Veloce Wear. Match-grade breathable fabric, COD & free express shipping across India.`
      : `Buy ${product?.name ?? "football jersey"} online at Veloce Wear. Match-grade fabric, custom name & number print, COD & free shipping India.`;
    const description = clampText(product?.description || fallbackDesc, 158);
    const image = toAbsImg(product?.images?.[0]);
    const url = product ? `https://velocewear.shop/${product.category}/${product.slug}` : "https://velocewear.shop";

    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:image", content: image },
        { property: "og:url", content: url },
        { property: "og:type", content: "product" },
        { property: "product:price:amount", content: String(product?.price || "") },
        { property: "product:price:currency", content: "INR" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        { name: "twitter:image", content: image }
      ],
      scripts
    };
  },
  notFoundComponent: () => (
    <NotFoundPage
      title="Matchday Kit Not Found"
      message="This jersey may be sold out, archived, or moved. Explore our latest kits or search below."
    />
  ),
  errorComponent: ({ error }) => (
    <SiteChrome>
      <div className="mx-auto max-w-xl px-6 py-20 text-center text-sm text-muted-foreground">
        {error.message}
      </div>
    </SiteChrome>
  ),
  component: PdpPage,
});

function PdpPage() {
  return (
    <SiteChrome>
      <Pdp />
    </SiteChrome>
  );
}

function MobilePdp({
  product, wishlist, toggleWishlist, addToCart, isAdmin,
  color, size, setSize, qty, setQty,
  canCustomise, customiseOpen, setCustomiseOpen,
  customName, setCustomName, customNumber, setCustomNumber,
  patch, setPatch, userId, userName,
  inlineAddRef, sizeGuideOpen, setSizeGuideOpen, related, showStickyAdd
}: any) {
  const wished = wishlist.includes(product.id);
  const [activeAccordion, setActiveAccordion] = useState<string | null>("description");
  
  const toggleAccordion = (id: string) => {
    setActiveAccordion(activeAccordion === id ? null : id);
  };

  return (
    <div className="md:hidden bg-[#f9f9f9] min-h-screen pb-24">
      {/* GALLERY */}
      <div className="relative w-full bg-[#e3e0dc] overflow-hidden">
        <Carousel opts={{ loop: true }} plugins={[Autoplay({ delay: 3000 }), Fade()]}>
          <CarouselContent className="ml-0">
            {product.images.map((img: string, i: number) => (
              <CarouselItem key={i} className="pl-0">
                <div className="relative w-full aspect-square flex items-center justify-center p-2">
                  <img src={img} alt={`${product.name} — view ${i + 1}`} className="w-full h-full object-contain scale-[1.05]" />
                </div>
              </CarouselItem>
            ))}
          </CarouselContent>
          <div className="absolute bottom-4 left-0 right-0 flex justify-center z-10 pointer-events-none">
             <CarouselDots className="gap-1.5" /> 
          </div>
        </Carousel>
        
        {product.badge && product.badge.toUpperCase() !== "VELOCE" && (
          <div className="absolute top-4 left-4 z-20">
            <span className="rounded-full bg-[#eceae7]/90 backdrop-blur-md px-3 py-1.5 text-[9px] font-bold text-[#151919] uppercase tracking-[0.2em] shadow-sm">
              {product.badge}
            </span>
          </div>
        )}
      </div>

      {/* HEADER EXACTLY LIKE IMAGE 3 */}
      <div className="bg-[#eceae7] px-5 py-6 shadow-sm relative z-10">
        <div className="flex items-start justify-between">
          <div className="flex flex-col flex-1 pr-4">
            <span className="text-[10px] uppercase tracking-[0.25em] text-[#565957] font-bold mb-2">{CATEGORY_LABEL[product.category as keyof typeof CATEGORY_LABEL] || product.category}</span>
            <div className="text-[22px] font-bold text-[#151919] leading-tight tracking-tight">{product.name}</div>
          </div>
          {product.team && getLiveTeamLogo(product.team) && (
            <div className="shrink-0 mt-1">
              <img src={getLiveTeamLogo(product.team)!} alt={product.team} className="w-12 h-12 object-contain bg-[#eceae7] rounded-[6px] border border-gray-100 p-1" />
            </div>
          )}
        </div>
        
        {(product.rating > 0 || product.reviews > 0) && (
          <div className="mt-4 flex items-center gap-1.5">
            <div className="flex items-center gap-1 text-[#151919]">
              <Star className="w-3.5 h-3.5 fill-black text-[#151919]" />
              <span className="text-[13px] font-bold">{product.rating}</span>
            </div>
            <span className="text-[#7a7c7b] text-[13px]">·</span>
            <span className="text-[13px] text-gray-700">{product.reviews} reviews</span>
          </div>
        )}

        <div className="mt-5 flex items-baseline gap-2.5">
           <span className="text-[28px] font-display font-bold tracking-tight text-[#151919]">{formatINR(product.price)}</span>
           {product.compareAt && product.compareAt > product.price && (
             <span className="text-[13px] font-medium text-[#7a7c7b] line-through decoration-gray-300">{formatINR(product.compareAt)}</span>
           )}
        </div>
        {isFootballCategory(product.category) && (
          <p className="mt-3 text-[13px] font-medium text-[#151919]">
            <a
              href={REAL_PHOTOS_DRIVE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-[#e85d38] hover:underline"
            >
              Click here
            </a>{" "}
            to view Real-time Sample Jerseys
          </p>
        )}
        
        
      </div>

      {/* SIZE AND QUANTITY */}
      <div className="bg-[#eceae7] px-5 py-6 mt-2 shadow-sm">
        <div className="flex items-center justify-between mb-4">
           <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#565957]">SIZE</h3>
           <button onClick={() => setSizeGuideOpen(true)} className="text-[10px] font-bold tracking-[0.1em] text-[#565957] hover:text-[#151919] transition-colors">Size guide</button>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {product.sizes.map((s: string) => {
             const sizeStock = product.stockBySize?.[s];
             const isOos = (sizeStock !== undefined ? sizeStock : product.stock) <= 0;
             return (
                <button
                  key={s}
                  disabled={isOos}
                  onClick={() => {
                     setSize(s);
                     setQty(1);
                  }}
                  className={`h-[42px] min-w-[54px] rounded-[4px] flex items-center justify-center text-[13px] font-bold transition-all active:scale-95 px-3 ${
                    isOos ? "border border-gray-100 text-gray-300 line-through bg-[#e3e0dc]/55" :
                    size === s ? "bg-black text-white" :
                    "border border-[#d2cfca] text-[#151919] hover:border-[#151919] bg-[#eceae7]"
                  }`}
                >
                  {s}
                </button>
             )
          })}
        </div>

        {/* SLEEVE PATCH ADD-ON (Football kits only) */}
        {isFootballCategory(product.category) && (
          <div className="mt-5 pt-4 border-t border-[#d2cfca]">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#565957]">
                Sleeve Patch Add-On
              </span>
              {getPatchFee(patch) > 0 && (
                <span className="text-[11px] font-mono font-bold text-[#0fa958]">+₹{getPatchFee(patch)}</span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {SLEEVE_PATCHES.map((opt) => {
                const selected = opt.feeInr === 0 ? !patch : patch === opt.label;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPatch(opt.feeInr === 0 ? "" : opt.label)}
                    className={`px-3 py-1.5 text-[11px] font-bold border transition-colors ${
                      selected
                        ? "border-[#151919] bg-[#151919] text-[#eceae7]"
                        : "border-[#d2cfca] bg-[#eceae7] text-[#151919]"
                    }`}
                  >
                    {opt.shortLabel} {opt.feeInr > 0 ? `+₹${opt.feeInr}` : ""}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* QUANTITY AND STOCK */}
        <div className="mt-6 flex items-center gap-4">
          <div className="flex items-center border border-[#d2cfca] rounded-full h-[42px] w-[110px]">
            <button 
              disabled={qty <= 1}
              onClick={() => setQty(Math.max(1, qty - 1))}
              className="flex-1 h-full flex items-center justify-center text-[#565957] hover:text-[#151919] disabled:opacity-50"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="w-8 text-center text-[13px] font-bold text-[#151919]">{qty}</span>
            <button 
              disabled={size ? qty >= (product.stockBySize?.[size] ?? product.stock) : qty >= product.stock}
              onClick={() => setQty(qty + 1)}
              className="flex-1 h-full flex items-center justify-center text-[#565957] hover:text-[#151919] disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
          <span className="text-[12px] text-[#565957] font-medium">
            {size 
              ? `${product.stockBySize?.[size] ?? product.stock} in stock` 
              : `${product.stock} in stock`}
          </span>
        </div>
      </div>

      {/* INLINE ADD TO CART & WISHLIST */}
      <div className="bg-[#eceae7] px-5 pb-8 pt-4 flex items-center gap-3" ref={inlineAddRef}>
        {!isAdmin && (
          <button 
            onClick={() => toggleWishlist(product.id)} 
            className="w-[56px] h-[56px] rounded-[4px] bg-[#f7f7f7] border border-gray-100 flex items-center justify-center shrink-0 active:scale-95 transition-transform"
          >
             <Heart className={`w-5 h-5 ${wished ? 'fill-black text-[#151919]' : 'text-[#151919]'}`} />
          </button>
        )}
        {!isAdmin && (
          product.stock <= 0 ? (
            <div className="flex-1 h-[56px] bg-[#e3e0dc] text-[#7a7c7b] flex items-center justify-center font-bold text-[13px] tracking-widest uppercase rounded-[4px]">
              Out of Stock
            </div>
          ) : (
            <button
              onClick={() => {
                if (!size) {
                  alert("Please select a size first.");
                  return;
                }
                addToCart(
                  {
                    id: product.id,
                    qty,
                    size,
                    color,
                    patch: patch || undefined,
                    customName: canCustomise && customiseOpen && customName.trim() ? customName.trim().toUpperCase() : undefined,
                    customNumber: canCustomise && customiseOpen && customNumber.trim() ? customNumber.trim() : undefined,
                  },
                  product.stockBySize?.[size] !== undefined ? product.stockBySize[size] : product.stock
                );
                trackAddToCart({ id: product.id, name: product.name, price: product.price + getPatchFee(patch), qty, category: product.category });
              }}
              className="flex-1 h-[56px] bg-[#1a1a1a] text-white flex items-center justify-center font-bold text-[14px] tracking-widest uppercase rounded-[4px] active:scale-[0.98] transition-all duration-300 shadow-md"
            >
              {size ? "Add To Cart" : "Select Size"}
            </button>
          )
        )}
      </div>

      {/* PINCODE DELIVERY ESTIMATOR & RESTOCK ALERT */}
      <div className="bg-[#eceae7] px-5 pb-6">
        {(product.stock <= 0 || (size && (product.stockBySize?.[size] ?? product.stock) <= 0)) && (
          <RestockAlert productId={product.id} productName={product.name} size={size} />
        )}
        <PincodeEstimator />
      </div>

      {/* ACCORDIONS (no unprofessional 4-box trust grid) */}
      <div className="bg-[#eceae7] px-5 py-2 border-t border-[#d2cfca]">
        <MobileAccordion id="description" title="Details" active={activeAccordion} toggle={toggleAccordion}>
          {product.description}
        </MobileAccordion>
        <MobileAccordion id="specs" title="Specifications" active={activeAccordion} toggle={toggleAccordion}>
          <dl className="space-y-2 text-sm text-[#565957]">
            <SpecRow k="Material" v={product.material} />
            <SpecRow k="Team" v={product.team} />
            {product.driver && <SpecRow k="Driver" v={product.driver} />}
            <SpecRow k="Category" v={CATEGORY_LABEL[product.category as keyof typeof CATEGORY_LABEL]} />
          </dl>
        </MobileAccordion>
        <MobileAccordion id="shipping" title="Shipping & Returns" active={activeAccordion} toggle={toggleAccordion}>
          Orders are dispatched within 24-48 hours. Free express shipping across India via Bluedart/Delhivery. 4-day easy returns policy with instant refunds.
        </MobileAccordion>
        <MobileAccordion id="care" title="Care Instructions" active={activeAccordion} toggle={toggleAccordion}>
          Machine wash cold. Do not iron on print. Do not tumble dry. Wash inside out to preserve badge and sponsor quality.
        </MobileAccordion>
      </div>

      {/* REAL PHOTO REVIEWS & GOOGLE DRIVE GALLERY */}
      <div className="bg-[#eceae7] px-5 pb-8">
        <ProductReviews
          productId={product.id}
          productName={product.name}
          category={product.category}
          userId={userId}
          userName={userName}
        />
      </div>

      {/* RELATED */}
      {related.length > 0 && (
        <div className="bg-[#eceae7] px-4 sm:px-5 py-12 mt-2">
           <div className="text-center mb-8">
             <div className="text-[10px] uppercase tracking-[0.24em] text-brand font-bold mb-2">You may also like</div>
             <h2 className="font-display text-3xl font-bold text-[#151919]">Related Pieces</h2>
           </div>
           <div className="grid grid-cols-2 gap-3 sm:gap-4">
             {related.map((p: any) => <ProductCard key={p.id} p={p} />)}
           </div>
        </div>
      )}
            {/* STICKY ADD TO CART */}
      <div className={`fixed bottom-0 left-0 right-0 z-40 bg-[#eceae7] border-t border-gray-100 p-4 pb-8 shadow-[0_-10px_20px_rgba(0,0,0,0.05)] transition-transform duration-300 ease-out flex gap-3 ${showStickyAdd ? 'translate-y-0' : 'translate-y-full'}`}>
        {!isAdmin && (
          <button 
            onClick={() => toggleWishlist(product.id)} 
            className="w-[56px] h-[56px] rounded-[4px] bg-[#f7f7f7] border border-gray-100 flex items-center justify-center shrink-0 active:scale-95 transition-transform"
          >
             <Heart className={`w-5 h-5 ${wished ? 'fill-black text-[#151919]' : 'text-[#151919]'}`} />
          </button>
        )}
        {!isAdmin && (
          product.stock <= 0 ? (
            <div className="flex-1 h-[56px] bg-[#e3e0dc] text-[#7a7c7b] flex items-center justify-center font-bold text-[13px] tracking-widest uppercase rounded-[4px]">
              Out of Stock
            </div>
          ) : (
            <button
              onClick={() => {
                if (!size) {
                  alert("Please select a size first.");
                  const sizeHeader = document.getElementById("size-guide-modal");
                  if(sizeHeader) sizeHeader.scrollIntoView({ behavior: "smooth" });
                  return;
                }
                addToCart(
                  {
                    id: product.id,
                    qty,
                    size,
                    color,
                    patch: patch || undefined,
                    customName: canCustomise && customiseOpen && customName.trim() ? customName.trim().toUpperCase() : undefined,
                    customNumber: canCustomise && customiseOpen && customNumber.trim() ? customNumber.trim() : undefined,
                  },
                  product.stockBySize?.[size] !== undefined ? product.stockBySize[size] : product.stock
                );
                trackAddToCart({ id: product.id, name: product.name, price: product.price + getPatchFee(patch), qty, category: product.category });
              }}
              className="flex-1 h-[56px] bg-[#1a1a1a] text-white flex items-center justify-center font-bold text-[14px] tracking-widest uppercase rounded-[4px] active:scale-[0.98] transition-all duration-300 shadow-md"
            >
              {size ? "Add To Cart" : "Select Size"}
            </button>
          )
        )}
      </div>

      {/* SIZE GUIDE & FINDER MODAL */}
      <SizeFinderModal
        open={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
        isPlayerVersion={String(product.name || "").toLowerCase().includes("player version")}
        availableSizes={product.sizes}
        onSelectSize={(s) => {
          setSize(s);
          setQty(1);
        }}
      />
    </div>
  );
}

function Pdp() {
  const { slug, product: seed } = Route.useLoaderData() as {
    slug: string;
    product: import("@/lib/catalog").Product | null;
  };
  const { products } = useCatalog();
  const target = (slug || "").toLowerCase();
  const product =
    products.find(
      (p: any) =>
        p.id?.toLowerCase() === target ||
        p.slug?.toLowerCase() === target ||
        (p.name && slugify(p.name).toLowerCase() === target)
    ) ?? seed;
  if (!product) {
    return (
      <div className="mx-auto max-w-xl px-6 py-20 text-center">
        <h1 className="font-display text-3xl">Product not found</h1>
        <Link to="/shop" className="mt-4 inline-block text-sm text-brand">
          Back to shop
        </Link>
      </div>
    );
  }
  const { addToCart, toggleWishlist, wishlist, isAdmin, userId, profile } = useShop();
  const [active, setActive] = useState(0);
  const [color, setColor] = useState(product.colors[0]);
  const [size, setSize] = useState(product.sizes.includes("S") ? "S" : product.sizes[0]);
  const [qty, setQty] = useState(1);
  const [patch, setPatch] = useState("");
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const [rot, setRot] = useState(0);
  const [spin, setSpin] = useState(false);
  const dragRef = useRef<{ x: number; r: number } | null>(null);

  useEffect(() => {
    trackViewContent({
      id: product.id,
      name: product.name,
      price: product.price,
      category: product.category,
    });
  }, [product.id, product.name, product.price, product.category]);

  const [customName, setCustomName] = useState("");
  const [customNumber, setCustomNumber] = useState("");
  const [customiseOpen, setCustomiseOpen] = useState(false);
  const canCustomise = ["football", "cricket", "f1"].includes(product.category);

  const [showStickyAdd, setShowStickyAdd] = useState(false);
  const inlineAddRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = inlineAddRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowStickyAdd(!entry.isIntersecting);
      },
      { threshold: 0 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  const { showCricket } = useRegion();
  const wished = wishlist.includes(product.id);
  const recSeed = useRecommendationSeed(product.id);
  const related = useMemo(
    () =>
      pickRelatedProducts(products, {
        count: 4,
        excludeIds: [product.id],
        preferCategories: [product.category],
        excludeTeams: product.team ? [product.team] : [],
        showCricket,
        seed: recSeed,
      }),
    [product, products, showCricket, recSeed],
  );

  const onMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setZoom({
      x: ((e.clientX - r.left) / r.width) * 100,
      y: ((e.clientY - r.top) / r.height) * 100,
    });
  };

  const startDrag = (e: React.PointerEvent) => {
    dragRef.current = { x: e.clientX, r: rot };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };
  const moveDrag = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    const delta = e.clientX - dragRef.current.x;
    setRot((dragRef.current.r + delta / 2) % 360);
  };
  const endDrag = () => {
    dragRef.current = null;
  };
  const frameIdx = ((Math.round(rot / 90) % 4) + 4) % 4;

  return (
    <>
      <MobilePdp
        product={product}
        wishlist={wishlist}
        toggleWishlist={toggleWishlist}
        addToCart={addToCart}
        isAdmin={isAdmin}
        color={color}
        size={size}
        setSize={setSize}
        qty={qty}
        setQty={setQty}
        canCustomise={canCustomise}
        customiseOpen={customiseOpen}
        setCustomiseOpen={setCustomiseOpen}
        customName={customName}
        setCustomName={setCustomName}
        customNumber={customNumber}
        setCustomNumber={setCustomNumber}
        patch={patch}
        setPatch={setPatch}
        userId={userId}
        userName={profile?.fullName}
        inlineAddRef={inlineAddRef}
        sizeGuideOpen={sizeGuideOpen}
        setSizeGuideOpen={setSizeGuideOpen}
        related={related}
        showStickyAdd={showStickyAdd}
      />
      <div className="hidden md:block mx-auto max-w-7xl px-4 pt-6 sm:px-6">
      <nav className="mb-6 flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
        <Link to="/shop" className="hover:text-foreground">
          Shop
        </Link>
        <ChevronRight className="h-3 w-3" />
        <Link
          to={
            product.category === "worldcup"
              ? "/shop/worldcup"
              : product.category === "retro"
                ? "/shop"
                : product.category === "f1"
                  ? "/shop/f1"
                  : "/shop/football"
          }
          className="hover:text-foreground"
        >
          {CATEGORY_LABEL[product.category as keyof typeof CATEGORY_LABEL]}
        </Link>
        <ChevronRight className="h-3 w-3" />
        <span className="truncate text-foreground">{product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-[1fr_minmax(320px,420px)]">
        <div>
          <div className="flex flex-col sm:flex-row gap-4">
            {/* CAROUSEL GALLERY */}
            <Carousel
              opts={{
                loop: true,
                duration: 40,
              }}
              plugins={[
                Autoplay({
                  delay: 3000,
                  stopOnInteraction: false,
                  stopOnMouseEnter: true,
                }),
              ]}
              className="w-full relative group"
            >
              <CarouselContent className="ml-0">
                {product.images.map((img: string, i: number) => (
                  <CarouselItem key={i} className="pl-0">
                    <div className="relative aspect-[4/5] w-full overflow-hidden bg-surface rounded-xl sm:rounded-2xl">
                      <img src={img} alt={`${product.name} — view ${i + 1}`} className="h-full w-full object-cover" />
                    </div>
                  </CarouselItem>
                ))}
                {product.has360 && (
                  <CarouselItem className="pl-0">
                    <div className="relative aspect-[4/5] w-full flex items-center justify-center overflow-hidden bg-surface rounded-xl sm:rounded-2xl border border-border/50">
                      <div className="flex flex-col items-center gap-2 text-muted-foreground">
                        <RotateCw className="h-8 w-8" />
                        <span className="text-[10px] uppercase tracking-[0.15em]">
                          360° Desktop View
                        </span>
                      </div>
                    </div>
                  </CarouselItem>
                )}
              </CarouselContent>
              <CarouselDots className="mt-4 pb-2" />
              <div className="hidden sm:block opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                <CarouselPrevious className="left-4 bg-background/80 hover:bg-background/100 backdrop-blur" />
                <CarouselNext className="right-4 bg-background/80 hover:bg-background/100 backdrop-blur" />
              </div>
            </Carousel>

            {/* DESKTOP ONLY SIDEBAR & MAIN IMAGE */}
            <div className="hidden">
              {product.images.map((img: string, i: number) => (
                <button
                  key={i}
                  onClick={() => {
                    setActive(i);
                    setSpin(false);
                  }}
                  className={`aspect-square overflow-hidden rounded-lg border ${active === i ? "border-foreground" : "border-border/50"}`}
                >
                  <img src={img} alt={`${product.name} thumbnail ${i + 1}`} className="h-full w-full object-cover" />
                </button>
              ))}
              {product.has360 && (
                <button
                  onClick={() => setSpin((s) => !s)}
                  className={`flex aspect-square items-center justify-center rounded-lg border text-[10px] uppercase tracking-[0.15em] ${spin ? "border-brand text-brand" : "border-border/50 text-muted-foreground"}`}
                >
                  <div className="flex flex-col items-center gap-1">
                    <RotateCw className="h-4 w-4" />
                    <span>360°</span>
                  </div>
                </button>
              )}
            </div>
            <div
              className="hidden"
              onMouseMove={onMouseMove}
              onMouseLeave={() => setZoom(null)}
              onPointerDown={spin ? startDrag : undefined}
              onPointerMove={spin ? moveDrag : undefined}
              onPointerUp={spin ? endDrag : undefined}
              style={{ cursor: spin ? "grab" : zoom ? "zoom-in" : "default" }}
            >
              <img
                src={spin ? product.images[frameIdx] : product.images[active]}
                alt={product.name}
                className="h-full w-full object-cover transition-transform duration-300"
                style={
                  zoom && !spin
                    ? { transformOrigin: `${zoom.x}% ${zoom.y}%`, transform: "scale(1.8)" }
                    : undefined
                }
                draggable={false}
              />
              {spin && (
                <div className="absolute bottom-4 left-4 rounded-full bg-background/70 px-3 py-1 text-[10px] uppercase tracking-[0.2em] backdrop-blur">
                  Drag to rotate
                </div>
              )}
              {product.badge && (
                <span className="absolute left-4 top-4 rounded-full bg-background/70 px-3 py-1 text-[10px] uppercase tracking-[0.2em] backdrop-blur">
                  {product.badge}
                </span>
              )}
            </div>
          </div>



          <section className="hidden">
            <div>
              <div className="text-[10px] uppercase tracking-[0.24em] text-brand">Details</div>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                {product.description}
              </p>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-[0.24em] text-brand">
                Specifications
              </div>
              <dl className="mt-3 space-y-2 text-sm">
                <SpecRow k="Material" v={product.material} />
                <SpecRow k="Team" v={product.team} />
                {product.driver && <SpecRow k="Driver" v={product.driver} />}
                <SpecRow k="Category" v={CATEGORY_LABEL[product.category as keyof typeof CATEGORY_LABEL]} />
              </dl>
            </div>
          </section>
        </div>

        <aside className="lg:sticky lg:top-28 lg:h-fit">
          <div className="rounded-2xl border border-border/50 bg-card/40 p-6 pb-8 sm:pb-6 backdrop-blur">
            <div className="text-[10px] uppercase tracking-[0.24em] text-muted-foreground">
              {product.tag}
            </div>
            <div className="flex items-start justify-between gap-4 mt-1">
              <h1 className="font-display text-3xl font-bold tracking-tight">{product.name}</h1>
              {getLiveTeamLogo(product.team) && (
                <div className="w-14 h-14 bg-[#eceae7] rounded-xl border border-border/40 p-2 shadow-sm shrink-0 flex items-center justify-center">
                  <img src={getLiveTeamLogo(product.team)!} alt={product.team} className="w-full h-full object-contain filter drop-shadow-sm" />
                </div>
              )}
            </div>
            <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
              <div className="flex items-center gap-1">
                <Star className="h-3.5 w-3.5 fill-brand text-brand" />
                <span className="font-mono">{product.rating}</span>
              </div>
              <span>·</span>
              <span>{product.reviews.toLocaleString()} reviews</span>
            </div>
            <div className="mt-4 flex items-baseline gap-3">
              <div className="font-display text-3xl font-bold">{formatINR(product.price)}</div>
              {product.compareAt && (
                <div className="font-mono text-sm text-muted-foreground line-through">
                  {formatINR(product.compareAt)}
                </div>
              )}
            </div>
            {isFootballCategory(product.category) && (
              <p className="mt-3 text-[13px] font-medium text-[#151919]">
                <a
                  href={REAL_PHOTOS_DRIVE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-[#e85d38] hover:underline"
                >
                  Click here
                </a>{" "}
                to view Real-time Sample Jerseys
              </p>
            )}

            <div className="mt-6">
              <div className="mb-2 text-[10px] uppercase tracking-[0.24em] text-muted-foreground">
                Colour · <span className="text-foreground">{color}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((c: string) => (
                  <button
                    key={c}
                    onClick={() => setColor(c)}
                    className={`rounded-full border px-3 py-1.5 text-xs ${color === c ? "border-foreground bg-foreground text-background" : "border-border/70 hover:border-foreground"}`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            {product.category !== "accessories" && (
              <div className="mt-5">
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-foreground">
                    Size
                  </span>
                  <button onClick={() => setSizeGuideOpen(true)} className="text-[11px] font-bold text-brand hover:underline uppercase tracking-wider cursor-pointer">
                    Size Guide
                  </button>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {(product.sizes && product.sizes.length > 0 ? product.sizes : ["S", "M", "L", "XL"]).map((s: string) => {
                    const sizeStock = product.stockBySize?.[s];
                    const isOos = (sizeStock !== undefined ? sizeStock : product.stock) <= 0;
                    return (
                      <button
                        key={s}
                        onClick={() => {
                          if (isOos) return;
                          setSize(s);
                          const newSizeStock =
                            product.stockBySize?.[s] !== undefined
                              ? product.stockBySize[s]
                              : product.stock;
                          setQty((q) => Math.min(q, newSizeStock));
                        }}
                        disabled={isOos}
                        className={`h-[42px] min-w-[54px] rounded-lg border px-3 text-[13px] font-bold transition-all cursor-pointer ${
                          isOos
                            ? "border-border/30 text-muted-foreground/40 line-through cursor-not-allowed bg-[#e3e0dc]/55"
                            : size === s
                              ? "border-2 border-foreground bg-foreground text-background shadow-xs font-black"
                              : "border-border/70 bg-card text-foreground hover:border-foreground"
                        }`}
                      >
                        {s}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* DESKTOP SLEEVE PATCH ADD-ON (Football kits only) */}
            {isFootballCategory(product.category) && (
              <div className="mt-5 pt-4 border-t border-border/50">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-foreground">
                    Sleeve Patch Add-On
                  </span>
                  {getPatchFee(patch) > 0 && (
                    <span className="text-xs font-mono font-bold text-[#0fa958]">+₹{getPatchFee(patch)}</span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {SLEEVE_PATCHES.map((opt) => {
                    const selected = opt.feeInr === 0 ? !patch : patch === opt.label;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPatch(opt.feeInr === 0 ? "" : opt.label)}
                        className={`px-3 py-1.5 text-[11px] font-bold border transition-colors cursor-pointer ${
                          selected
                            ? "border-[#151919] bg-[#151919] text-[#eceae7]"
                            : "border-border/70 bg-card text-foreground hover:border-foreground"
                        }`}
                      >
                        {opt.shortLabel} {opt.feeInr > 0 ? `+₹${opt.feeInr}` : ""}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="mt-5 flex items-center gap-3">
              <div className="inline-flex items-center rounded-full border border-border/70">
                <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="px-3 py-2">
                  −
                </button>
                <span className="w-6 text-center font-mono text-sm">{qty}</span>
                <button
                  onClick={() =>
                    setQty((q) =>
                      Math.min(
                        product.stockBySize?.[size] !== undefined
                          ? product.stockBySize[size]
                          : product.stock,
                        q + 1,
                      ),
                    )
                  }
                  className="px-3 py-2"
                >
                  +
                </button>
              </div>
              <div className="text-xs text-muted-foreground">
                <span className="font-mono text-foreground">
                  {product.stockBySize?.[size] !== undefined
                    ? product.stockBySize[size]
                    : product.stock}
                </span>{" "}
                in stock
              </div>
            </div>

              {/* ADD TO BAG & WISHLIST BUTTONS (INLINE) */}
            <div className="mt-6 flex flex-col gap-3">
              {!isAdmin && (
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => toggleWishlist(product.id)}
                    className={`flex h-[52px] w-[52px] shrink-0 items-center justify-center border transition rounded-sm ${wished ? "border-brand text-brand bg-brand/5" : "border-border/70 hover:border-foreground active:border-foreground bg-surface/50 sm:bg-transparent"}`}
                  >
                    <Heart className={`h-6 w-6 ${wished ? "fill-brand" : ""}`} strokeWidth={1.5} />
                  </button>
                  {product.stock <= 0 ? (
                    <div className="flex h-[52px] flex-1 items-center justify-center border border-border/50 bg-surface/50 text-[13px] font-semibold uppercase tracking-[0.24em] text-muted-foreground rounded-sm cursor-not-allowed">
                      Out of Stock
                    </div>
                  ) : (
                    <button
                      onClick={() => {
                        addToCart(
                          {
                            id: product.id,
                            qty,
                            size,
                            color,
                            patch: patch || undefined,
                            customName: canCustomise && customiseOpen && customName.trim() ? customName.trim().toUpperCase() : undefined,
                            customNumber: canCustomise && customiseOpen && customNumber.trim() ? customNumber.trim() : undefined,
                          },
                          product.stockBySize?.[size] !== undefined
                            ? product.stockBySize[size]
                            : product.stock,
                        );
                        trackAddToCart({ id: product.id, name: product.name, price: product.price + getPatchFee(patch), qty, category: product.category });
                      }}
                      className="flex h-[52px] flex-1 items-center justify-center bg-[#151919] text-[15px] font-bold uppercase tracking-widest text-white transition hover:bg-black active:bg-black rounded-sm"
                    >
                      ADD TO CART
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* DESKTOP RESTOCK ALERT & PINCODE ESTIMATOR */}
            {(product.stock <= 0 || (size && (product.stockBySize?.[size] ?? product.stock) <= 0)) && (
              <RestockAlert productId={product.id} productName={product.name} size={size} />
            )}
            <PincodeEstimator />

            <ul className="mt-6 space-y-3 border-t border-border/50 pt-5 text-xs text-muted-foreground">
              <li className="flex items-center gap-3">
                <Truck className="h-4 w-4 text-foreground" /> Free express shipping on all orders
              </li>
              <li className="flex items-center gap-3">
                <ShieldCheck className="h-4 w-4 text-foreground" /> match-grade quality
                guarantee
              </li>
              <li className="flex items-center gap-3">
                <RotateCw className="h-4 w-4 text-foreground" /> 30-day free returns
              </li>
            </ul>

            {/* MOBILE DETAILS & SPECS (Hidden on Desktop) */}
            <div className="mt-8 flex flex-col gap-8 border-t border-border/50 pt-8">
              <div>
                <div className="text-[10px] uppercase tracking-[0.24em] text-brand">Details</div>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  {product.description}
                </p>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-[0.24em] text-brand">
                  Specifications
                </div>
                <dl className="mt-3 space-y-2 text-sm">
                  <SpecRow k="Material" v={product.material} />
                  <SpecRow k="Team" v={product.team} />
                  {product.driver && <SpecRow k="Driver" v={product.driver} />}
                  <SpecRow k="Category" v={CATEGORY_LABEL[product.category as keyof typeof CATEGORY_LABEL]} />
                </dl>
              </div>
            </div>
          </div>
        </aside>
      </div>

      <section className="mt-12 sm:mt-24">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <div className="text-[10px] uppercase tracking-[0.24em] text-brand">
              You may also like
            </div>
            <h2 className="mt-1 font-display text-2xl font-bold sm:text-3xl">Related pieces</h2>
          </div>
          <Link
            to="/shop"
            className="text-xs uppercase tracking-[0.2em] text-muted-foreground hover:text-foreground"
          >
            View all
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 md:grid-cols-4">
          {related.map((p) => (
            <ProductCard key={p.id} p={p} />
          ))}
        </div>
      </section>



      {/* SMART STICKY ADD TO CART BAR (MOBILE ONLY) */}
      {!isAdmin && (
        <div 
          className={`fixed bottom-0 left-0 right-0 z-40 bg-background border-t border-border/30 px-4 py-3 sm:px-6 sm:py-4 transition-transform duration-300 shadow-[0_-10px_20px_rgba(0,0,0,0.08)] ${showStickyAdd ? "translate-y-0" : "translate-y-full"}`}
        >
          {product.stock <= 0 ? (
            <div className="flex h-[52px] w-full items-center justify-center border border-border/50 bg-surface/50 text-[13px] font-semibold uppercase tracking-[0.24em] text-muted-foreground rounded-sm cursor-not-allowed">
              Out of Stock
            </div>
          ) : (
            <button
              onClick={() => {
                addToCart(
                  {
                    id: product.id,
                    qty,
                    size,
                    color,
                  },
                  product.stockBySize?.[size] !== undefined
                    ? product.stockBySize[size]
                    : product.stock,
                );
                window.scrollTo({ top: 0, behavior: 'smooth' }); // Optional UX enhancement
              }}
              className="flex h-[52px] w-full items-center justify-center bg-[#151919] text-[15px] font-bold uppercase tracking-widest text-white transition active:bg-black rounded-sm"
            >
              ADD TO CART
            </button>
          )}
        </div>
      )}

            {/* STICKY ADD TO CART */}
      <div className={`fixed bottom-0 left-0 right-0 z-40 bg-[#eceae7] border-t border-gray-100 p-4 pb-8 shadow-[0_-10px_20px_rgba(0,0,0,0.05)] transition-transform duration-300 ease-out flex gap-3 ${showStickyAdd ? 'translate-y-0' : 'translate-y-full'}`}>
        {!isAdmin && (
          <button 
            onClick={() => toggleWishlist(product.id)} 
            className="w-[56px] h-[56px] rounded-[4px] bg-[#f7f7f7] border border-gray-100 flex items-center justify-center shrink-0 active:scale-95 transition-transform"
          >
             <Heart className={`w-5 h-5 ${wished ? 'fill-black text-[#151919]' : 'text-[#151919]'}`} />
          </button>
        )}
        {!isAdmin && (
          product.stock <= 0 ? (
            <div className="flex-1 h-[56px] bg-[#e3e0dc] text-[#7a7c7b] flex items-center justify-center font-bold text-[13px] tracking-widest uppercase rounded-[4px]">
              Out of Stock
            </div>
          ) : (
            <button
              onClick={() => {
                if (!size) {
                  alert("Please select a size first.");
                  const sizeHeader = document.getElementById("size-guide-modal");
                  if(sizeHeader) sizeHeader.scrollIntoView({ behavior: "smooth" });
                  return;
                }
                addToCart(
                  {
                    id: product.id,
                    qty,
                    size,
                    color,
                    patch: patch || undefined,
                    customName: canCustomise && customiseOpen && customName.trim() ? customName.trim().toUpperCase() : undefined,
                    customNumber: canCustomise && customiseOpen && customNumber.trim() ? customNumber.trim() : undefined,
                  },
                  product.stockBySize?.[size] !== undefined ? product.stockBySize[size] : product.stock
                );
                trackAddToCart({ id: product.id, name: product.name, price: product.price + getPatchFee(patch), qty, category: product.category });
              }}
              className="flex-1 h-[56px] bg-[#1a1a1a] text-white flex items-center justify-center font-bold text-[14px] tracking-widest uppercase rounded-[4px] active:scale-[0.98] transition-all duration-300 shadow-md"
            >
              {size ? "Add To Cart" : "Select Size"}
            </button>
          )
        )}
      </div>

      {/* DESKTOP REAL PHOTO REVIEWS & DRIVE GALLERY */}
      <ProductReviews
        productId={product.id}
        productName={product.name}
        category={product.category}
        userId={userId}
        userName={profile?.fullName}
      />

      {/* SIZE GUIDE & FINDER MODAL */}
      <SizeFinderModal
        open={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
        isPlayerVersion={String(product.name || "").toLowerCase().includes("player version")}
        availableSizes={product.sizes}
        onSelectSize={(s) => {
          setSize(s);
          setQty(1);
        }}
      />
      </div>
    </>
  );
}

function MobileAccordion({ id, title, active, toggle, children }: any) {
  const isOpen = active === id;
  const itemRef = useRef<HTMLDivElement>(null);
  return (
    <div ref={itemRef} className="border-b border-border/40">
      <button
        onClick={() => {
          toggle(id);
          if (!isOpen) scrollToSection(itemRef.current, { offset: 82, delayMs: 140 });
        }}
        className="w-full flex items-center justify-between py-5 text-left bg-transparent active:opacity-70 transition-opacity"
      >
        <span className="text-[11px] uppercase tracking-[0.2em] font-bold text-foreground">{title}</span>
        <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`} />
      </button>
      <div className={`overflow-hidden transition-all duration-300 ease-in-out ${isOpen ? "max-h-96 pb-5 opacity-100" : "max-h-0 opacity-0"}`}>
        <div className="text-sm text-muted-foreground leading-relaxed">
          {children}
        </div>
      </div>
    </div>
  );
}

function SpecRow({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between border-b border-border/40 py-1.5 text-xs">
      <dt className="text-muted-foreground">{k}</dt>
      <dd>{v}</dd>
    </div>
  );
}
