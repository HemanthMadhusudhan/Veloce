import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useRef, useState, useEffect } from "react";
import { scrollToSection } from "@/lib/scroll";
import {
  Heart,
  ShoppingBag,
  Truck,
  ShieldCheck,
  RotateCw,
  Star,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  X,
  Lock,
  Banknote,
  Minus,
  Plus,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  ExternalLink,
} from "lucide-react";
import { SiteChrome } from "@/components/chrome";
import { NotFoundPage } from "@/components/NotFoundPage";
import { ProductCard } from "@/components/ProductCard";
import { Carousel, CarouselContent, CarouselItem, CarouselDots } from "@/components/ui/carousel";
import { CATEGORY_LABEL } from "@/lib/catalog";
import { useCatalog, getLiveProduct } from "@/lib/catalog-store";
import { slugify } from "@/lib/slugify";
import { formatINR } from "@/lib/format";
import { useRegion } from "@/lib/region";
import { pickRelatedProducts, useRecommendationSeed } from "@/lib/recommendations";
import { useShop } from "@/lib/store";
import { TEAM_LOGOS } from "@/lib/logos";
import { SLEEVE_PATCHES, getPatchFee, isFootballCategory, REAL_PHOTOS_DRIVE_URL } from "@/lib/addons";
import { PincodeEstimator } from "@/components/PincodeEstimator";
import { ProductReviews } from "@/components/ProductReviews";
import { RestockAlert } from "@/components/RestockAlert";
import { SizeFinderModal } from "@/components/SizeFinderModal";
import { trackAddToCart, trackViewContent } from "@/components/Analytics";
import { toast } from "sonner";

export const Route = createFileRoute("/product/$id")({
  loader: ({ params }) => ({ id: params.id, product: getLiveProduct(params.id) ?? null }),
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
    const canonicalUrl = product
      ? `https://velocewear.shop/${product.category}/${product.slug}`
      : "https://velocewear.shop";
    if (product) {
      const productImages = product.images && product.images.length > 0
        ? product.images.map(toAbsImg)
        : ["https://velocewear.shop/og-image.jpg"];
      const isAvailable = product.stock > 0 || (product.stockBySize && Object.values(product.stockBySize).some((v: any) => Number(v) > 0));

      const productSchema = {
        "@context": "https://schema.org/",
        "@type": "Product",
        "name": product.name,
        "image": productImages,
        "description": product.description || `${product.name} — Match-grade kit with breathable fabric and heat-pressed badges. Shipped worldwide with tracked delivery.`,
        "sku": product.id,
        "mpn": product.id,
        "brand": {
          "@type": "Brand",
          "name": product.team || "Veloce Wear"
        },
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

    const title = product
      ? (isCricket
          ? `Buy ${product.name} Online — Veloce Wear`
          : `Buy ${product.name} Online India — Veloce Wear`)
      : "Veloce Wear: Buy Football Jerseys Online from ₹799";
    const description = product?.description
      || (isCricket
          ? `Buy ${product?.name ?? "cricket jersey"} online at Veloce Wear. Match-grade breathable fabric, COD & free express shipping across India.`
          : `Buy ${product?.name ?? "football jersey"} online from Veloce Wear. Match-grade fabric, custom name & number print, COD & free shipping across India.`);
    const image = toAbsImg(product?.images?.[0]);

    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:image", content: image },
        { property: "og:url", content: canonicalUrl },
        { property: "og:type", content: "product" },
        { property: "product:price:amount", content: String(product?.price || "") },
        { property: "product:price:currency", content: "INR" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        { name: "twitter:image", content: image }
      ],
      links: product
        ? [
            { rel: "canonical", href: canonicalUrl },
            { rel: "alternate", hrefLang: "x-default", href: canonicalUrl },
          ]
        : [],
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

import { getLiveTeamLogo } from "@/lib/teams";

// Helper to resolve team crest/logo
function resolveTeamLogo(teamName: string) {
  return getLiveTeamLogo(teamName);
}

// Helper to resolve exact team shop category route
function getTeamShopRoute(team: string, category: string) {
  if (!team) return { to: "/shop" as const, search: {} };
  const cat = category?.toLowerCase();
  if (cat === "football") return { to: "/shop/football" as const, search: { team } };
  if (cat === "f1") return { to: "/shop/f1" as const, search: { team } };
  if (cat === "cricket") return { to: "/shop/cricket" as const, search: { team } };
  if (cat === "basketball") return { to: "/shop/basketball" as const, search: { team } };
  if (cat === "worldcup") return { to: "/shop/worldcup" as const, search: { team } };
  if (cat === "retro") return { to: "/shop/retro" as const, search: { team } };
  return { to: "/shop" as const, search: { team } };
}

// Interactive Size Guide Modal (Works on Mobile & Desktop)
function SizeGuideModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [unit, setUnit] = useState<"in" | "cm">("in");

  if (!open) return null;

  const measurements = [
    { size: "S", chestIn: '38"', chestCm: "96 cm", lenIn: '27"', lenCm: "68 cm", shoulderIn: '17"', shoulderCm: "43 cm" },
    { size: "M", chestIn: '40"', chestCm: "101 cm", lenIn: '28"', lenCm: "71 cm", shoulderIn: '18"', shoulderCm: "45 cm" },
    { size: "L", chestIn: '42"', chestCm: "106 cm", lenIn: '29"', lenCm: "74 cm", shoulderIn: '19"', shoulderCm: "48 cm" },
    { size: "XL", chestIn: '44"', chestCm: "112 cm", lenIn: '30"', lenCm: "76 cm", shoulderIn: '20"', shoulderCm: "51 cm" },
    { size: "XXL", chestIn: '46"', chestCm: "117 cm", lenIn: '31"', lenCm: "79 cm", shoulderIn: '21"', shoulderCm: "53 cm" },
  ];

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center bg-black/65 backdrop-blur-xs p-4" role="dialog" aria-modal="true" aria-label="Size guide">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-[#eceae7] border border-[#d2cfca] shadow-2xl p-5 sm:p-7 text-[#151919] font-sans max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3.5 border-b border-[#d2cfca]">
          <div>
            <div className="kb-label mb-1">
              <span className="kb-square" />
              <span>Fit Reference</span>
            </div>
            <h3 className="bk text-xl sm:text-2xl tracking-[-0.02em] text-[#151919]">Size Guide</h3>
          </div>
          <button
            onClick={onClose}
            className="h-9 w-9 border border-[#d2cfca] hover:border-[#151919] flex items-center justify-center text-[#151919] transition-colors cursor-pointer"
            aria-label="Close size guide"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="my-4 flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#565957]">Unit</span>
          <div className="inline-flex border border-[#d2cfca]">
            <button
              onClick={() => setUnit("in")}
              className={`px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] transition-colors cursor-pointer ${unit === "in" ? "bg-[#151919] text-[#eceae7]" : "text-[#565957] hover:text-[#151919]"}`}
            >
              Inches
            </button>
            <button
              onClick={() => setUnit("cm")}
              className={`px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] transition-colors cursor-pointer ${unit === "cm" ? "bg-[#151919] text-[#eceae7]" : "text-[#565957] hover:text-[#151919]"}`}
            >
              CM
            </button>
          </div>
        </div>

        <div className="overflow-hidden border border-[#d2cfca] mb-5">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-[#e3e0dc] border-b border-[#d2cfca]">
              <tr>
                <th className="py-2.5 px-3.5 font-bold uppercase text-[10.5px] tracking-[0.1em] text-[#151919]">Size</th>
                <th className="py-2.5 px-3.5 font-bold uppercase text-[10.5px] tracking-[0.1em] text-[#151919]">Chest</th>
                <th className="py-2.5 px-3.5 font-bold uppercase text-[10.5px] tracking-[0.1em] text-[#151919]">Length</th>
                <th className="py-2.5 px-3.5 font-bold uppercase text-[10.5px] tracking-[0.1em] text-[#151919]">Shoulder</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#d2cfca] bg-[#eceae7]">
              {measurements.map((m) => (
                <tr key={m.size} className="hover:bg-[#e3e0dc]/50 transition-colors">
                  <td className="py-2.5 px-3.5 font-bold text-[#151919]">{m.size}</td>
                  <td className="py-2.5 px-3.5 font-mono text-[#565957]">{unit === "in" ? m.chestIn : m.chestCm}</td>
                  <td className="py-2.5 px-3.5 font-mono text-[#565957]">{unit === "in" ? m.lenIn : m.lenCm}</td>
                  <td className="py-2.5 px-3.5 font-mono text-[#565957]">{unit === "in" ? m.shoulderIn : m.shoulderCm}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="text-[12px] text-[#565957] leading-relaxed border-l-2 border-[#4f7fae] pl-3">
          For regular fan wear, take your standard size. For <strong className="text-[#151919]">Player Version</strong> slim-fit kits, we recommend sizing <strong className="text-[#151919]">one size up</strong>.
        </p>

        <button
          onClick={onClose}
          className="kb-btn kb-btn-solid mt-5 w-full h-[46px] text-[12px] justify-center"
        >
          <span>Back to Product</span>
        </button>
      </div>
    </div>
  );
}

// Sharp Fullscreen Image Lightbox (Desktop & Mobile tap-to-zoom)
function ImageLightbox({
  images,
  index,
  onClose,
  onChange,
  alt,
}: {
  images: string[];
  index: number | null;
  onClose: () => void;
  onChange: (i: number) => void;
  alt: string;
}) {
  useEffect(() => {
    if (index === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onChange((index + 1) % images.length);
      if (e.key === "ArrowLeft") onChange((index - 1 + images.length) % images.length);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [index, images.length, onClose, onChange]);

  if (index === null) return null;

  return (
    <div className="fixed inset-0 z-[320] bg-[#151919]/95 flex items-center justify-center p-4" role="dialog" aria-modal="true" onClick={onClose}>
      <button
        onClick={onClose}
        aria-label="Close image preview"
        className="absolute top-4 right-4 h-10 w-10 border border-[#eceae7]/30 text-[#eceae7] flex items-center justify-center hover:bg-[#eceae7] hover:text-[#151919] transition-colors cursor-pointer"
      >
        <X className="h-5 w-5" />
      </button>

      {images.length > 1 && (
        <>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onChange((index - 1 + images.length) % images.length);
            }}
            aria-label="Previous image"
            className="absolute left-4 top-1/2 -translate-y-1/2 h-11 w-11 border border-[#eceae7]/30 text-[#eceae7] flex items-center justify-center hover:bg-[#eceae7] hover:text-[#151919] transition-colors cursor-pointer"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onChange((index + 1) % images.length);
            }}
            aria-label="Next image"
            className="absolute right-4 top-1/2 -translate-y-1/2 h-11 w-11 border border-[#eceae7]/30 text-[#eceae7] flex items-center justify-center hover:bg-[#eceae7] hover:text-[#151919] transition-colors cursor-pointer"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </>
      )}

      <img
        src={images[index]}
        alt={`${alt} — view ${index + 1}`}
        className="max-h-[88vh] max-w-[92vw] object-contain"
        onClick={(e) => e.stopPropagation()}
      />

      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 font-mono text-[11px] font-bold tracking-[0.14em] text-[#eceae7]/80">
        {index + 1} / {images.length}
      </div>
    </div>
  );
}

// Flagship Swipeable Mobile/Tablet Product Gallery (Nike / Adidas / Puma style)
function ProductGallerySlider({
  images,
  name,
  badge,
  isAdmin,
  wished,
  toggleWishlist,
  productId,
  onOpenLightbox,
}: {
  images: string[];
  name: string;
  badge?: string;
  isAdmin?: boolean;
  wished?: boolean;
  toggleWishlist?: (id: string) => void;
  productId?: string;
  onOpenLightbox: (i: number) => void;
}) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);

  const safeImages = images.length > 0 ? images : ["https://velocewear.shop/logo.png"];
  const goTo = (idx: number) => setCurrentIndex((idx + safeImages.length) % safeImages.length);

  return (
    <div className="relative w-full bg-[#e3e0dc] overflow-hidden select-none">
      <div
        className="relative w-full aspect-[4/5] sm:aspect-square"
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0].clientX;
          touchEndX.current = null;
        }}
        onTouchMove={(e) => {
          touchEndX.current = e.touches[0].clientX;
        }}
        onTouchEnd={() => {
          if (touchStartX.current === null || touchEndX.current === null) return;
          const diff = touchStartX.current - touchEndX.current;
          if (diff > 28) goTo(currentIndex + 1);
          else if (diff < -28) goTo(currentIndex - 1);
          touchStartX.current = null;
          touchEndX.current = null;
        }}
        onClick={() => onOpenLightbox(currentIndex)}
      >
        {safeImages.map((img, i) => (
          <div
            key={i}
            className={`absolute inset-0 flex items-center justify-center p-4 transition-opacity duration-300 ease-out ${i === currentIndex ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"}`}
          >
            <img
              src={img}
              alt={`${name} — view ${i + 1}`}
              className="w-full h-full object-contain"
              loading={i === 0 ? "eager" : "lazy"}
            />
          </div>
        ))}
      </div>

      {badge && badge.toUpperCase() !== "VELOCE" && (
        <span className="absolute top-3 left-3 z-20 bg-[#151919] text-[#eceae7] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em]">
          {badge}
        </span>
      )}

      {!isAdmin && toggleWishlist && productId && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            toggleWishlist(productId);
          }}
          className={`absolute top-3 right-3 z-20 h-9 w-9 border flex items-center justify-center transition-colors cursor-pointer ${wished ? "bg-[#151919] border-[#151919] text-[#eceae7]" : "bg-[#eceae7]/90 border-[#d2cfca] text-[#151919]"}`}
          aria-label="Save to wishlist"
        >
          <Heart className={`h-4 w-4 ${wished ? "fill-current" : ""}`} strokeWidth={1.8} />
        </button>
      )}

      {safeImages.length > 1 && (
        <>
          <span className="absolute bottom-3 right-3 z-20 bg-[#eceae7]/90 border border-[#d2cfca] px-2 py-0.5 font-mono text-[10px] font-bold text-[#151919]">
            {currentIndex + 1} / {safeImages.length}
          </span>
          <div className="absolute bottom-0 inset-x-0 z-20 flex h-[3px] bg-[#d2cfca]">
            {safeImages.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`View image ${i + 1}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setCurrentIndex(i);
                }}
                className={`flex-1 h-full transition-colors cursor-pointer ${i === currentIndex ? "bg-[#151919]" : "bg-transparent"}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function Pdp() {
  const { id, product: seed } = Route.useLoaderData() as {
    id: string;
    product: import("@/lib/catalog").Product | null;
  };
  const { getById, products } = useCatalog();
  const { isIndia, region, showCricket } = useRegion();
  const targetId = (id || "").toLowerCase();
  const product =
    products.find(
      (p) =>
        p.id?.toLowerCase() === targetId ||
        p.slug?.toLowerCase() === targetId ||
        (p.name && slugify(p.name).toLowerCase() === targetId),
    ) ?? getById(id) ?? seed;
  const nav = useNavigate();

  if (!product) {
    return (
      <div className="mx-auto max-w-xl px-6 py-20 text-center">
        <h1 className="bk text-3xl text-[#151919]">Product Not Found</h1>
        <Link to="/shop" className="kb-btn kb-btn-solid mt-6 h-[46px] px-8 justify-center">
          <span>Back to Shop</span>
        </Link>
      </div>
    );
  }

  const { addToCart, toggleWishlist, wishlist, isAdmin, userId, profile } = useShop();
  const [size, setSize] = useState<string>("");
  const [sizeError, setSizeError] = useState(false);
  const [qty, setQty] = useState(1);
  const [patch, setPatch] = useState("");
  const [activeAccordion, setActiveAccordion] = useState<string | null>("description");
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [showStickyAdd, setShowStickyAdd] = useState(false);

  const inlineAddRef = useRef<HTMLDivElement>(null);
  const sizeSectionRef = useRef<HTMLDivElement>(null);
  const reviewsRef = useRef<HTMLElement>(null);

  useEffect(() => {
    trackViewContent({
      id: product.id,
      name: product.name,
      price: product.price,
      category: product.category,
    });
  }, [product.id, product.name, product.price, product.category]);

  useEffect(() => {
    const el = inlineAddRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setShowStickyAdd(!entry.isIntersecting),
      { threshold: 0.1 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [product.id]);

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

  const teamLogoUrl = resolveTeamLogo(product.team);
  const images = product.images?.length ? product.images : ["https://velocewear.shop/logo.png"];
  const color = product.colors?.[0] || "Default";
  const sizesList = product.sizes && product.sizes.length > 0 ? product.sizes : ["S", "M", "L", "XL"];
  const currentStock = size ? (product.stockBySize?.[size] ?? product.stock) : product.stock;
  const ratingVal = product.rating > 0 ? product.rating : 4.7;
  const reviewCount = product.reviews > 0 ? product.reviews : 146;
  const discountPct =
    product.compareAt && product.compareAt > product.price
      ? Math.round((1 - product.price / product.compareAt) * 100)
      : 0;

  const toggleAccordion = (accId: string) => {
    setActiveAccordion((prev) => (prev === accId ? null : accId));
  };

  const handleAddToCart = () => {
    if (!size) {
      setSizeError(true);
      scrollToSection(sizeSectionRef.current, { offset: 96, block: "center" });
      toast.error("Please select a size to continue");
      return;
    }
    setSizeError(false);
    addToCart(
      { id: product.id, qty, size, color, patch: patch || undefined },
      product.stockBySize?.[size] !== undefined ? product.stockBySize[size] : product.stock,
    );
    trackAddToCart({
      id: product.id,
      name: product.name,
      price: product.price + getPatchFee(patch),
      qty,
      category: product.category,
    });
  };

  const ratingRows = [
    { stars: 5, pct: 85 },
    { stars: 4, pct: 10 },
    { stars: 3, pct: 3 },
    { stars: 2, pct: 1 },
    { stars: 1, pct: 1 },
  ];

  return (
    <div className="bg-[#eceae7] text-[#151919] pb-24 lg:pb-16">
      <div className="max-w-[1440px] mx-auto lg:px-10 pt-0 lg:pt-5">
        {/* Breadcrumb */}
        <nav className="hidden sm:flex items-center gap-2.5 px-4 lg:px-0 py-3 lg:pb-5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#565957]">
          <Link to="/shop" className="hover:text-[#151919] transition-colors">
            Shop
          </Link>
          <span className="text-[#a9a7a3]">/</span>
          <Link
            to={
              product.category === "worldcup"
                ? "/shop/worldcup"
                : product.category === "cricket"
                  ? "/shop/cricket"
                  : "/shop/football"
            }
            className="hover:text-[#151919] transition-colors"
          >
            {CATEGORY_LABEL[product.category as keyof typeof CATEGORY_LABEL] || product.category}
          </Link>
          <span className="text-[#a9a7a3]">/</span>
          <span className="truncate text-[#151919]">{product.name}</span>
        </nav>

        {/* Main Flagship 2-Column Layout (Nike / Adidas / Puma editorial cadence) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-0 lg:gap-10 xl:gap-14 items-start">
          {/* LEFT: Gallery */}
          <div className="lg:col-span-7 xl:col-span-8">
            {/* Mobile & Tablet swipe gallery */}
            <div className="lg:hidden">
              <ProductGallerySlider
                images={images}
                name={product.name}
                badge={product.badge}
                isAdmin={isAdmin}
                wished={wished}
                toggleWishlist={toggleWishlist}
                productId={product.id}
                onOpenLightbox={(i) => setLightboxIdx(i)}
              />
            </div>

            {/* Desktop editorial studio photo grid */}
            <div className={`hidden lg:grid gap-3 ${images.length === 1 ? "grid-cols-1" : "grid-cols-2"}`}>
              {images.map((img, i) => {
                const spanFull = images.length >= 3 && images.length % 2 === 1 && i === 0;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setLightboxIdx(i)}
                    className={`group relative bg-[#e3e0dc] border border-[#d2cfca] overflow-hidden flex items-center justify-center p-6 cursor-zoom-in ${spanFull ? "col-span-2 aspect-[16/10]" : images.length === 1 ? "aspect-[5/4]" : "aspect-[4/5]"}`}
                  >
                    <img
                      src={img}
                      alt={`${product.name} — view ${i + 1}`}
                      className="w-full h-full object-contain transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                      loading={i < 2 ? "eager" : "lazy"}
                    />
                    {i === 0 && product.badge && product.badge.toUpperCase() !== "VELOCE" && (
                      <span className="absolute top-4 left-4 bg-[#151919] text-[#eceae7] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em]">
                        {product.badge}
                      </span>
                    )}
                    <span className="absolute bottom-3 right-3 bg-[#eceae7]/90 border border-[#d2cfca] px-2 py-0.5 font-mono text-[10px] font-bold text-[#151919] opacity-0 group-hover:opacity-100 transition-opacity">
                      {i + 1} / {images.length}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* RIGHT: Sticky Buy Panel */}
          <aside className="lg:col-span-5 xl:col-span-4 px-4 sm:px-6 lg:px-0 pt-5 lg:pt-0 lg:sticky lg:top-[88px]">
            <div className="space-y-5">
              {/* Eyebrow + Crest */}
              <div className="flex items-center justify-between gap-3">
                <div className="kb-label min-w-0">
                  <span className="kb-square shrink-0" />
                  <span className="truncate">
                    {product.team || product.category} · {CATEGORY_LABEL[product.category as keyof typeof CATEGORY_LABEL] || product.category}
                  </span>
                </div>
                {teamLogoUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      const route = getTeamShopRoute(product.team, product.category);
                      nav({ to: route.to as any, search: route.search as any });
                    }}
                    className="shrink-0 h-10 w-10 border border-[#d2cfca] hover:border-[#151919] bg-[#f4f3f1] p-1.5 flex items-center justify-center transition-colors cursor-pointer"
                    title={`View ${product.team} collection`}
                  >
                    <img src={teamLogoUrl} alt={product.team} className="w-full h-full object-contain" />
                  </button>
                )}
              </div>

              {/* Product Title & Rating Link */}
              <div>
                <h1 className="bk text-[24px] sm:text-[28px] lg:text-[30px] tracking-[-0.025em] leading-[1.08] text-[#151919]">
                  {product.name}
                </h1>
                <button
                  type="button"
                  onClick={() => scrollToSection(reviewsRef.current, { offset: 86 })}
                  className="mt-2.5 inline-flex items-center gap-2 text-[12px] font-bold text-[#151919] hover:text-[#4f7fae] transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-0.5">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`h-3.5 w-3.5 ${i < Math.round(ratingVal) ? "fill-[#151919] text-[#151919]" : "text-[#a9a7a3]"}`}
                      />
                    ))}
                  </span>
                  <span className="font-mono">{ratingVal.toFixed(1)}</span>
                  <span className="text-[#565957] font-semibold underline underline-offset-4">
                    {reviewCount} Reviews
                  </span>
                </button>
              </div>

              {/* Price Row */}
              <div className="border-y border-[#d2cfca] py-4">
                <div className="flex items-baseline flex-wrap gap-2.5">
                  <span className="text-[24px] sm:text-[26px] font-extrabold font-mono tracking-[-0.02em] text-[#151919]">
                    {formatINR(product.price)}
                  </span>
                  {product.compareAt && product.compareAt > product.price && (
                    <>
                      <span className="text-[14px] font-mono text-[#7a7c7b] line-through">
                        {formatINR(product.compareAt)}
                      </span>
                      <span className="bg-[#4f7fae] text-[#f4f3f1] px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.08em]">
                        {discountPct}% OFF
                      </span>
                    </>
                  )}
                </div>
                <p className="mt-1.5 text-[11.5px] font-medium text-[#565957]">
                  {isIndia
                    ? "Free express delivery across India (4–5 days) · 4-day easy exchange"
                    : region.shippingNote}
                </p>
                {isFootballCategory(product.category) && (
                  <p className="mt-2.5 text-[13px] font-medium text-[#151919]">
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

              {/* Size Selector Grid */}
              <div ref={sizeSectionRef}>
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-[11.5px] font-extrabold uppercase tracking-[0.1em] text-[#151919]">
                    Select Size
                    {sizeError && !size && (
                      <span className="ml-2 text-[#b42318] font-bold">— Required</span>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSizeGuideOpen(true)}
                    className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#565957] hover:text-[#151919] underline underline-offset-4 cursor-pointer"
                  >
                    Size Guide
                  </button>
                </div>

                <div className="grid grid-cols-5 gap-2">
                  {sizesList.map((s) => {
                    const sizeStock = product.stockBySize?.[s];
                    const isOos = (sizeStock !== undefined ? sizeStock : product.stock) <= 0;
                    const active = size === s;
                    return (
                      <button
                        key={s}
                        type="button"
                        disabled={isOos}
                        onClick={() => {
                          if (isOos) return;
                          setSize(s);
                          setSizeError(false);
                          const maxS = sizeStock !== undefined ? sizeStock : product.stock;
                          setQty((q) => Math.min(Math.max(1, q), Math.max(1, maxS)));
                        }}
                        className={`kb-pill h-[44px] w-full ${active ? "on" : ""} ${sizeError && !size ? "border-[#b42318]" : ""} ${isOos ? "opacity-35 line-through cursor-not-allowed" : ""}`}
                      >
                        <span>{s}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Sleeve Patch Add-On (Football kits only) */}
              {isFootballCategory(product.category) && (
                <div className="pt-1 border-t border-[#d2cfca]">
                  <div className="flex items-center justify-between mb-2 pt-3">
                    <span className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-[#151919]">
                      Sleeve Patch Add-On
                    </span>
                    {getPatchFee(patch) > 0 && (
                      <span className="text-[11px] font-mono font-bold text-[#0fa958]">
                        +₹{getPatchFee(patch)}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {SLEEVE_PATCHES.map((opt) => {
                      const selected = opt.feeInr === 0 ? !patch : patch === opt.label;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setPatch(opt.feeInr === 0 ? "" : opt.label)}
                          className={`px-2.5 py-1.5 text-[11px] font-bold border transition-colors cursor-pointer ${
                            selected
                              ? "border-[#151919] bg-[#151919] text-[#eceae7]"
                              : "border-[#b8b5b0] bg-[#eceae7] text-[#151919] hover:border-[#151919]"
                          }`}
                        >
                          {opt.shortLabel} {opt.feeInr > 0 ? `+₹${opt.feeInr}` : ""}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Quantity & Stock */}
              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-3">
                  <span className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-[#565957]">
                    Qty
                  </span>
                  <div className="inline-flex items-center border border-[#b8b5b0] bg-[#eceae7]">
                    <button
                      type="button"
                      disabled={qty <= 1}
                      onClick={() => setQty(Math.max(1, qty - 1))}
                      className="h-9 w-9 flex items-center justify-center text-[#151919] hover:bg-[#e3e0dc] disabled:opacity-30 cursor-pointer transition-colors"
                      aria-label="Decrease quantity"
                    >
                      −
                    </button>
                    <span className="w-9 text-center font-mono text-[13px] font-bold text-[#151919] border-x border-[#d2cfca] h-9 flex items-center justify-center">
                      {qty}
                    </span>
                    <button
                      type="button"
                      disabled={qty >= Math.max(1, currentStock)}
                      onClick={() => setQty(Math.min(Math.max(1, currentStock), qty + 1))}
                      className="h-9 w-9 flex items-center justify-center text-[#151919] hover:bg-[#e3e0dc] disabled:opacity-30 cursor-pointer transition-colors"
                      aria-label="Increase quantity"
                    >
                      +
                    </button>
                  </div>
                </div>

                <span className="text-[11px] font-bold uppercase tracking-[0.08em]">
                  {currentStock <= 0 ? (
                    <span className="text-[#b42318]">Out of Stock</span>
                  ) : currentStock <= 5 ? (
                    <span className="text-[#4f7fae]">Only {currentStock} Left</span>
                  ) : (
                    <span className="text-[#565957]">In Stock</span>
                  )}
                </span>
              </div>

              {/* Primary CTA Row (no 4-grid trust boxes) */}
              <div ref={inlineAddRef} className="flex items-center gap-2.5 pt-1">
                {!isAdmin && (
                  product.stock <= 0 ? (
                    <button
                      type="button"
                      disabled
                      className="kb-btn kb-btn-solid flex-1 h-[52px] justify-center opacity-45 cursor-not-allowed"
                    >
                      <span>Out of Stock</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleAddToCart}
                      className="kb-btn kb-btn-solid flex-1 h-[52px] text-[13px]"
                    >
                      <span>Add to Bag</span>
                      <span aria-hidden="true">→</span>
                    </button>
                  )
                )}
                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id)}
                  className={`h-[52px] w-[52px] shrink-0 border flex items-center justify-center transition-colors cursor-pointer ${wished ? "border-[#151919] bg-[#151919] text-[#eceae7]" : "border-[#151919] bg-transparent text-[#151919] hover:bg-[#151919] hover:text-[#eceae7]"}`}
                  aria-label="Save to wishlist"
                >
                  <Heart className={`h-5 w-5 ${wished ? "fill-current" : ""}`} strokeWidth={1.7} />
                </button>
              </div>

              {/* Out-of-Stock Alert & Pincode Delivery Estimator */}
              {currentStock <= 0 && (
                <RestockAlert productId={product.id} productName={product.name} size={size || "L"} />
              )}
              <PincodeEstimator />

              {/* Clean Editorial Accordions */}
              <div className="border-t border-[#d2cfca] pt-1">
                <PdpAccordion id="description" title="Details" active={activeAccordion} toggle={toggleAccordion}>
                  {product.description || `Rep ${product.team || "the club"} with this matchday jersey. Engineered with breathable moisture-wicking fabric and crisp team badges.`}
                </PdpAccordion>
                <PdpAccordion id="specs" title="Specifications" active={activeAccordion} toggle={toggleAccordion}>
                  <dl className="divide-y divide-[#d2cfca]/70">
                    <SpecRow k="Material" v={product.material || "100% Breathable Polyester"} />
                    <SpecRow k="Team" v={product.team || "Matchday Kit"} />
                    <SpecRow k="Category" v={CATEGORY_LABEL[product.category as keyof typeof CATEGORY_LABEL] || product.category} />
                  </dl>
                </PdpAccordion>
                <PdpAccordion id="shipping" title="Shipping & Returns" active={activeAccordion} toggle={toggleAccordion}>
                  {isIndia
                    ? "Dispatched within 24–48 hours. Free express delivery across India in 4–5 business days. 4-day easy size exchange and returns policy."
                    : "Dispatched within 24–48 hours. Flat $2.00 tracked international shipping arriving in 9–15 business days."}
                </PdpAccordion>
                <PdpAccordion id="care" title="Care Instructions" active={activeAccordion} toggle={toggleAccordion}>
                  Machine wash cold inside out. Do not iron directly on crest, number, or sponsor print. Do not bleach or tumble dry.
                </PdpAccordion>
              </div>
            </div>
          </aside>
        </div>

        {/* REAL PHOTO REVIEWS & GOOGLE DRIVE GALLERY */}
        <section ref={reviewsRef} id="reviews" className="px-4 sm:px-6 lg:px-0">
          <ProductReviews
            productId={product.id}
            productName={product.name}
            category={product.category}
            userId={userId}
            userName={profile?.fullName}
          />
        </section>

        {/* YOU MAY ALSO LIKE */}
        {related.length > 0 && (
          <section className="mt-14 lg:mt-20 border-t border-[#d2cfca] pt-10 lg:pt-12 px-4 sm:px-6 lg:px-0">
            <div className="flex items-end justify-between gap-4 mb-6">
              <div>
                <div className="kb-label mb-2">
                  <span className="kb-square" />
                  <span>You May Also Like</span>
                </div>
                <h2 className="bk text-[24px] sm:text-[32px] tracking-[-0.025em] leading-none text-[#151919]">
                  Related Kits
                </h2>
              </div>
              <Link
                to="/shop"
                className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-[#151919] hover:text-[#4f7fae] whitespace-nowrap transition-colors"
              >
                View All →
              </Link>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
              {related.map((p) => (
                <ProductCard key={p.id} p={p} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* MOBILE STICKY BOTTOM BAR */}
      {!isAdmin && product.stock > 0 && (
        <div
          className={`lg:hidden fixed bottom-0 left-0 right-0 px-4 py-3 bg-[#eceae7] border-t border-[#d2cfca] z-50 flex items-center justify-between gap-4 transition-all duration-300 ${
            showStickyAdd ? "translate-y-0 opacity-100" : "translate-y-full opacity-0 pointer-events-none"
          }`}
        >
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#565957]">
              {size ? `Size ${size}` : "Price"}
            </div>
            <div className="font-mono font-bold text-[16px] text-[#151919]">
              {formatINR(product.price)}
            </div>
          </div>
          <button
            type="button"
            onClick={handleAddToCart}
            className="kb-btn kb-btn-solid flex-1 max-w-[230px] h-[46px] text-[12px]"
          >
            <span>Add to Bag</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      )}

      <SizeFinderModal
        open={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
        isPlayerVersion={String(product.name || "").toLowerCase().includes("player version")}
        availableSizes={sizesList}
        onSelectSize={(s) => {
          setSize(s);
          setSizeError(false);
          setQty(1);
        }}
      />
      <ImageLightbox
        images={images}
        index={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onChange={(i) => setLightboxIdx(i)}
        alt={product.name}
      />
    </div>
  );
}

function PdpAccordion({
  id,
  title,
  active,
  toggle,
  children,
}: {
  id: string;
  title: string;
  active: string | null;
  toggle: (id: string) => void;
  children: React.ReactNode;
}) {
  const isOpen = active === id;
  const itemRef = useRef<HTMLDivElement>(null);
  return (
    <div ref={itemRef} className="border-b border-[#d2cfca]">
      <button
        type="button"
        onClick={() => {
          toggle(id);
          if (!isOpen) scrollToSection(itemRef.current, { offset: 82, delayMs: 140 });
        }}
        className="w-full flex items-center justify-between py-4 text-left bg-transparent hover:text-[#4f7fae] transition-colors cursor-pointer"
      >
        <span className="text-[12px] uppercase tracking-[0.09em] font-extrabold text-[#151919]">
          {title}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-[#565957] transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}
        />
      </button>
      <div
        className={`overflow-hidden transition-all duration-300 ease-in-out ${isOpen ? "max-h-96 pb-4 opacity-100" : "max-h-0 opacity-0"}`}
      >
        <div className="text-[13px] text-[#565957] leading-relaxed font-medium">{children}</div>
      </div>
    </div>
  );
}

function SpecRow({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between py-2 text-[12.5px] font-medium">
      <dt className="text-[#565957]">{k}</dt>
      <dd className="text-[#151919] font-semibold text-right">{v}</dd>
    </div>
  );
}
