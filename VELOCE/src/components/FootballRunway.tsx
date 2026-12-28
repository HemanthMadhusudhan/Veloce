import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { createPortal } from "react-dom";
import {
  ArrowDown,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Heart,
  ShoppingBag,
  Star,
  X,
} from "lucide-react";
import type { Product } from "@/lib/catalog";
import { useShop } from "@/lib/store";
import { formatINR } from "@/lib/format";
import { ProductCardMedia } from "./ProductCard";

export type RunwayLookOverride = {
  productId: string;
  modelImage: string;
  alt: string;
  fallbackLabel: string;
};

const FOOTBALL_RUNWAY_LOOKS: RunwayLookOverride[] = [
  {
    productId: "real-madrid-mens-home-authentic-jersey-26-27-white",
    modelImage: "/runway/look-real-madrid.webp",
    alt: "Model wearing Real Madrid Mens Home Jersey 26/27 White",
    fallbackLabel: "Real Madrid Home 26/27",
  },
  {
    productId: "fc-barcelona-home-26-27-master-version",
    modelImage: "/runway/look-barcelona.webp",
    alt: "Model wearing FC Barcelona Home 26/27 Master Version",
    fallbackLabel: "FC Barcelona Home 26/27",
  },
  {
    productId: "manchester-city-home-long-sleeve-jersey-26-27",
    modelImage: "/runway/look-man-city.webp",
    alt: "Model wearing Manchester City Home Long Sleeve Jersey 26/27",
    fallbackLabel: "Man City Home LS 26/27",
  },
  {
    productId: "manchester-united-home-player-version-26-27",
    modelImage: "/runway/look-man-united.webp",
    alt: "Model wearing Manchester United Home Player Version 26/27",
    fallbackLabel: "Man United Home 26/27",
  },
  {
    productId: "bayern-munich-men-authentic-jersey-away-26-27",
    modelImage: "/runway/look-bayern.webp",
    alt: "Model wearing Bayern Munich Men Jersey Away 26/27",
    fallbackLabel: "Bayern Munich Away 26/27",
  },
  {
    productId: "liverpool-away-26-27-master-version",
    modelImage: "/runway/look-liverpool.webp",
    alt: "Model wearing Liverpool Away 26/27 Master Version",
    fallbackLabel: "Liverpool Away 26/27",
  },
  {
    productId: "arsenal-away-26-27-master-version",
    modelImage: "/runway/look-arsenal.webp",
    alt: "Model wearing Arsenal Away 26/27 Master Version",
    fallbackLabel: "Arsenal Away 26/27",
  },
  {
    productId: "a-c-milan-home-26-27-master-version",
    modelImage: "/runway/look-ac-milan.webp",
    alt: "Model wearing A.C. Milan Home 26/27 Master Version",
    fallbackLabel: "A.C. Milan Home 26/27",
  },
];

function formatShortLabel(name: string): string {
  return name
    .replace(/Men'?s?\s+/gi, "")
    .replace(/Authentic Jersey\s*/gi, "")
    .replace(/Master Version/gi, "")
    .replace(/Player Version/gi, "")
    .replace(/Long Sleeve Jersey/gi, "LS")
    .replace(/26\/27/g, "")
    .replace(/25\/26/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export type KitRunwayProps = {
  products: Product[];
  title: string;
  subtitle: string;
  viewAllLabel: string;
  viewAllTo: string;
  lookOverrides?: RunwayLookOverride[];
};

type RunwayEntry = {
  productId: string;
  modelImage: string;
  alt: string;
  hasModelPhoto: boolean;
  product: Product;
};

/**
 * Scroll-driven, evenly spaced 3D runway fan reusable across all homepage featured sections.
 * Scrolling vertically smoothly glides through every kit before releasing to the next section.
 */
export function KitRunway({
  products,
  title,
  subtitle,
  viewAllLabel,
  viewAllTo,
  lookOverrides,
}: KitRunwayProps) {
  const { addToCart, wishlist, toggleWishlist } = useShop();

  const items = useMemo<RunwayEntry[]>(() => {
    const byId = new Map(products.map((p) => [p.id, p]));
    const matchedIds = new Set<string>();
    const list: RunwayEntry[] = [];

    if (lookOverrides && lookOverrides.length > 0) {
      for (const look of lookOverrides) {
        const product = byId.get(look.productId);
        if (!product) continue;
        matchedIds.add(product.id);
        list.push({
          productId: product.id,
          modelImage: look.modelImage || product.images?.[0] || "",
          alt: look.alt,
          hasModelPhoto: Boolean(look.modelImage),
          product,
        });
      }
    }

    for (const product of products) {
      if (matchedIds.has(product.id)) continue;
      list.push({
        productId: product.id,
        modelImage: product.images?.[0] || "",
        alt: product.name,
        hasModelPhoto: false,
        product,
      });
    }

    return list;
  }, [products, lookOverrides]);

  const count = items.length;
  const maxIndex = Math.max(count - 1, 0);

  const [ringPosition, setRingPosition] = useState(0);
  const [sweepKey, setSweepKey] = useState(0);
  const [selectedLook, setSelectedLook] = useState<RunwayEntry | null>(null);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [sizeError, setSizeError] = useState(false);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const dragStartX = useRef<number | null>(null);
  const dragMoved = useRef(false);
  const prevActiveRef = useRef(0);
  const rafRef = useRef<number | null>(null);

  const activeIndex =
    count > 0 ? Math.min(Math.max(Math.round(ringPosition), 0), maxIndex) : 0;
  const activeItem = items[activeIndex] ?? null;
  const overallProgress = maxIndex > 0 ? Math.min(Math.max(ringPosition / maxIndex, 0), 1) : 1;

  useEffect(() => {
    if (prevActiveRef.current !== activeIndex) {
      prevActiveRef.current = activeIndex;
      setSweepKey((k) => k + 1);
    }
  }, [activeIndex]);

  useEffect(() => {
    const updateFromScroll = () => {
      rafRef.current = null;
      const el = scrollContainerRef.current;
      if (!el || maxIndex <= 0) return;

      const rect = el.getBoundingClientRect();
      const maxScroll = Math.max(el.offsetHeight - window.innerHeight, 1);
      const scrolled = Math.min(Math.max(-rect.top, 0), maxScroll);
      const nextPos = (scrolled / maxScroll) * maxIndex;
      setRingPosition(nextPos);
    };

    const scheduleUpdate = () => {
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(updateFromScroll);
    };

    updateFromScroll();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });
    return () => {
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, [maxIndex]);

  const scrollToIndex = useCallback(
    (index: number) => {
      if (count === 0) return;
      const clamped = Math.min(Math.max(index, 0), maxIndex);
      const el = scrollContainerRef.current;
      if (!el) return;

      const containerTop = el.getBoundingClientRect().top + window.scrollY;
      const maxScroll = Math.max(el.offsetHeight - window.innerHeight, 1);
      const targetY = maxIndex > 0 ? containerTop + (clamped / maxIndex) * maxScroll : containerTop;
      window.scrollTo({ top: targetY, behavior: "smooth" });
    },
    [count, maxIndex],
  );

  const next = useCallback(() => {
    if (activeIndex < maxIndex) scrollToIndex(activeIndex + 1);
    else scrollToIndex(0);
  }, [activeIndex, maxIndex, scrollToIndex]);

  const prev = useCallback(() => {
    if (activeIndex > 0) scrollToIndex(activeIndex - 1);
    else scrollToIndex(maxIndex);
  }, [activeIndex, maxIndex, scrollToIndex]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (selectedLook) {
        if (e.key === "Escape") closeShopModal();
        return;
      }
      const el = scrollContainerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const inView = rect.top <= 120 && rect.bottom >= window.innerHeight - 120;
      if (!inView) return;
      if (e.key === "ArrowRight") next();
      else if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [next, prev, selectedLook]);

  const openShopModal = (entry: RunwayEntry) => {
    setSelectedLook(entry);
    setSelectedSize(entry.product.sizes.length === 1 ? entry.product.sizes[0] : null);
    setSizeError(false);
  };

  const closeShopModal = () => {
    setSelectedLook(null);
    setSelectedSize(null);
    setSizeError(false);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    dragStartX.current = e.clientX;
    dragMoved.current = false;
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (dragStartX.current === null) return;
    if (Math.abs(e.clientX - dragStartX.current) > 10) {
      dragMoved.current = true;
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (dragStartX.current === null) return;
    const dx = e.clientX - dragStartX.current;
    dragStartX.current = null;
    if (Math.abs(dx) > 45) {
      if (dx < 0) next();
      else prev();
    }
  };

  if (count === 0 || !activeItem) return null;

  const selectedProduct = selectedLook?.product ?? null;
  const selectedSizeStock =
    selectedProduct && selectedSize
      ? selectedProduct.stockBySize?.[selectedSize] !== undefined
        ? selectedProduct.stockBySize[selectedSize]
        : selectedProduct.stock
      : null;

  const handleAddToCart = () => {
    if (!selectedProduct) return;
    if (!selectedSize) {
      setSizeError(true);
      return;
    }
    const maxStock =
      selectedProduct.stockBySize?.[selectedSize] !== undefined
        ? selectedProduct.stockBySize[selectedSize]
        : selectedProduct.stock;
    addToCart(
      {
        id: selectedProduct.id,
        qty: 1,
        size: selectedSize,
        color: selectedProduct.colors?.[0] || "Default",
      },
      maxStock,
    );
    closeShopModal();
  };

  const scrollSectionHeight = `calc(100vh + ${maxIndex * 40}vh)`;

  return (
    <div
      ref={scrollContainerRef}
      style={{ height: scrollSectionHeight }}
      className="relative w-full bg-white"
    >
      <style>{`
        @keyframes veloce-runway-sweep {
          0% { transform: translateX(-110%) skewX(-18deg); opacity: 0; }
          35% { opacity: 0.4; }
          100% { transform: translateX(210%) skewX(-18deg); opacity: 0; }
        }
      `}</style>

      {/* Sticky full-viewport stage that releases cleanly after the final look */}
      <div className="sticky top-0 h-[100dvh] w-full bg-white overflow-x-clip flex flex-col justify-between pt-[64px] sm:pt-[76px] pb-2 sm:pb-3 select-none">
        {/* Editorial Section Header */}
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-end justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h3 className="font-display text-2xl sm:text-4xl lg:text-5xl font-semibold text-black tracking-tight leading-none">
              {title}
            </h3>
            <p className="text-[12px] sm:text-[13px] text-neutral-500 mt-1 truncate">
              {subtitle}
            </p>
          </div>

          <div className="flex items-center gap-3 sm:gap-5 shrink-0">
            <div className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
              {activeIndex < maxIndex ? (
                <>
                  <ArrowDown className="h-3.5 w-3.5 animate-bounce" />
                  <span>Scroll to explore</span>
                </>
              ) : (
                <>
                  <ArrowDown className="h-3.5 w-3.5" />
                  <span>Next section below</span>
                </>
              )}
            </div>

            <Link
              to={viewAllTo}
              className="group inline-flex items-center gap-1 text-[12px] sm:text-[13px] font-bold text-black hover:opacity-75 transition-opacity whitespace-nowrap"
            >
              <span>{viewAllLabel}</span>
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </div>
        </div>

        {/* ======================================================== */}
        {/* DESKTOP EVENLY SPACED 3D RUNWAY FAN (Scroll-linked) */}
        {/* ======================================================== */}
        <div
          className="hidden md:flex relative flex-1 min-h-0 w-full items-end justify-center overflow-hidden cursor-grab active:cursor-grabbing"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          {/* Subtle Light Sweep on Look Change */}
          <div
            key={sweepKey}
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-1/3 z-[120]"
            style={{
              background:
                "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.85) 50%, transparent 100%)",
              animation: "veloce-runway-sweep 800ms cubic-bezier(0.22, 1, 0.36, 1) forwards",
            }}
          />

          <div className="relative h-full w-full max-w-[1600px] mx-auto">
            {items.map((entry, idx) => {
              let offset = idx - ringPosition;
              if (count > 3) {
                if (offset > count / 2) offset -= count;
                if (offset < -count / 2) offset += count;
              }

              const absOff = Math.abs(offset);
              const xPct = Math.sign(offset) * Math.pow(absOff, 0.88) * 16.5;
              const yShift = -Math.min(absOff, 3.2) * 12;
              const scale = Math.max(0.48, 1 - absOff * 0.16);
              const blurPx = absOff < 0.08 ? 0 : Math.min(5.5, absOff * 1.9);
              const opacity = absOff <= 3.3 ? Math.max(0.16, 1 - absOff * 0.25) : 0;
              const zIndex = Math.round(100 - absOff * 20);
              const isCenter = idx === activeIndex;

              return (
                <div
                  key={entry.productId}
                  style={{
                    position: "absolute",
                    left: "50%",
                    bottom: "6px",
                    height: "calc(100% - 8px)",
                    maxHeight: "560px",
                    zIndex,
                    opacity,
                    transform: `translate3d(calc(-50% + ${xPct}vw), ${yShift}px, 0) scale(${scale})`,
                    transformOrigin: "bottom center",
                    filter: blurPx > 0.2 ? `blur(${blurPx.toFixed(1)}px)` : "none",
                    pointerEvents: absOff <= 2.6 ? "auto" : "none",
                    willChange: "transform, opacity, filter",
                  }}
                  className="aspect-[2/3] flex items-end justify-center mix-blend-multiply"
                >
                  {/* Ground contact shadow */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-1 left-1/2 -translate-x-1/2 w-[56%] h-5 rounded-full"
                    style={{
                      background:
                        "radial-gradient(ellipse at center, rgba(0,0,0,0.22) 0%, rgba(0,0,0,0.08) 45%, transparent 72%)",
                    }}
                  />

                  <button
                    type="button"
                    onClick={(e) => {
                      if (dragMoved.current) {
                        e.preventDefault();
                        return;
                      }
                      if (isCenter) openShopModal(entry);
                      else scrollToIndex(idx);
                    }}
                    aria-label={isCenter ? `Shop ${entry.product.name}` : `View ${entry.product.name}`}
                    className="relative w-full h-full flex items-end justify-center cursor-pointer focus:outline-none"
                  >
                    <img
                      src={entry.modelImage}
                      alt={entry.alt}
                      draggable={false}
                      className={`w-full h-full object-contain pointer-events-none ${
                        entry.hasModelPhoto
                          ? "object-bottom brightness-[1.06] contrast-[1.04]"
                          : "object-center p-4"
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={prev}
            aria-label="Previous look"
            className="absolute left-5 lg:left-8 top-1/2 -translate-y-1/2 z-[150] h-11 w-11 bg-white/95 border border-gray-300 flex items-center justify-center text-black hover:border-black hover:bg-black hover:text-white transition-colors cursor-pointer"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next look"
            className="absolute right-5 lg:right-8 top-1/2 -translate-y-1/2 z-[150] h-11 w-11 bg-white/95 border border-gray-300 flex items-center justify-center text-black hover:border-black hover:bg-black hover:text-white transition-colors cursor-pointer"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        {/* ======================================================== */}
        {/* MOBILE SWIPE + SCROLL RUNWAY STAGE */}
        {/* ======================================================== */}
        <div
          className="md:hidden relative flex-1 min-h-0 w-full flex items-end justify-center overflow-hidden my-1"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          {items.map((entry, idx) => {
            let offset = idx - ringPosition;
            if (count > 3) {
              if (offset > count / 2) offset -= count;
              if (offset < -count / 2) offset += count;
            }
            if (Math.abs(offset) > 1.35) return null;

            const absOff = Math.abs(offset);
            const isCenter = idx === activeIndex;
            const scale = Math.max(0.62, 1 - absOff * 0.36);
            const opacity = Math.max(0.48, 1 - absOff * 0.42);
            const blurPx = absOff < 0.1 ? 0 : Math.min(2, absOff * 1.6);

            return (
              <div
                key={entry.productId}
                style={{
                  position: "absolute",
                  left: "50%",
                  bottom: "8px",
                  height: "calc(100% - 12px)",
                  maxHeight: "420px",
                  zIndex: Math.round((2 - absOff) * 20),
                  opacity,
                  filter: blurPx > 0.2 ? `blur(${blurPx.toFixed(1)}px)` : "none",
                  transform: `translate3d(calc(-50% + ${offset * 34}vw), ${absOff * -8}px, 0) scale(${scale})`,
                  transformOrigin: "bottom center",
                  willChange: "transform, opacity, filter",
                }}
                className="aspect-[2/3] flex items-end justify-center mix-blend-multiply"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-1 left-1/2 -translate-x-1/2 w-[56%] h-4 rounded-full"
                  style={{
                    background:
                      "radial-gradient(ellipse at center, rgba(0,0,0,0.22) 0%, transparent 72%)",
                  }}
                />
                <button
                  type="button"
                  onClick={(e) => {
                    if (dragMoved.current) {
                      e.preventDefault();
                      return;
                    }
                    if (isCenter) openShopModal(entry);
                    else scrollToIndex(idx);
                  }}
                  aria-label={isCenter ? `Shop ${entry.product.name}` : `View ${entry.product.name}`}
                  className="relative w-full h-full flex items-end justify-center cursor-pointer"
                >
                  <img
                    src={entry.modelImage}
                    alt={entry.alt}
                    draggable={false}
                    className={`w-full h-full object-contain pointer-events-none ${
                      entry.hasModelPhoto
                        ? "object-bottom brightness-[1.06] contrast-[1.04]"
                        : "object-center p-3"
                    }`}
                  />
                </button>
              </div>
            );
          })}

          <button
            type="button"
            onClick={prev}
            aria-label="Previous look"
            className="absolute left-2 top-1/2 -translate-y-1/2 z-40 h-8 w-8 bg-white/95 border border-gray-300 flex items-center justify-center text-black cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next look"
            className="absolute right-2 top-1/2 -translate-y-1/2 z-40 h-8 w-8 bg-white/95 border border-gray-300 flex items-center justify-center text-black cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* ======================================================== */}
        {/* BOTTOM DOCK: SCROLL PROGRESS + ACTIVE BAR + THUMBNAILS */}
        {/* ======================================================== */}
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-2 shrink-0">
          <div className="h-[2px] w-full bg-gray-200 overflow-hidden">
            <div className="h-full bg-black" style={{ width: `${overallProgress * 100}%` }} />
          </div>

          <div className="border border-gray-200 bg-white px-3 py-2.5 sm:px-4 sm:py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-[52px] h-[52px] sm:w-[60px] sm:h-[60px] bg-gray-100 border border-gray-200 shrink-0 overflow-hidden">
                <img
                  src={activeItem.product.images?.[0]}
                  alt={activeItem.product.name}
                  className="w-full h-full object-contain p-1"
                />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500">
                  Look {String(activeIndex + 1).padStart(2, "0")} / {String(count).padStart(2, "0")} ·{" "}
                  {activeItem.product.team}
                </div>
                <h4 className="text-[14px] sm:text-[16px] font-bold text-black truncate mt-0.5">
                  {activeItem.product.name}
                </h4>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="font-mono font-bold text-[14px] text-black">
                    {formatINR(activeItem.product.price)}
                  </span>
                  {activeItem.product.compareAt && activeItem.product.compareAt > activeItem.product.price && (
                    <>
                      <span className="font-mono text-[12px] text-gray-400 line-through">
                        {formatINR(activeItem.product.compareAt)}
                      </span>
                      <span className="text-[11px] font-bold text-[#d32f2f]">
                        Save {Math.round((1 - activeItem.product.price / activeItem.product.compareAt) * 100)}%
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => openShopModal(activeItem)}
                className="flex-1 sm:flex-initial bg-[#181818] text-white px-5 py-2.5 text-[12px] font-bold uppercase tracking-wider hover:bg-black transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                <span>Shop This Jersey</span>
              </button>
              <Link
                to="/product/$id"
                params={{ id: activeItem.product.id }}
                className="border border-gray-300 px-3.5 py-2.5 text-[12px] font-bold uppercase tracking-wider text-black hover:border-black transition-colors inline-flex items-center justify-center"
              >
                View
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* "SHOP THIS JERSEY" BOX MODAL */}
      {/* ======================================================== */}
      {selectedLook &&
        selectedProduct &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[160] flex items-center justify-center bg-black/60 p-4 animate-in fade-in duration-200"
            onClick={closeShopModal}
          >
            <div
              className="w-full max-w-md bg-white text-black font-sans shadow-2xl overflow-hidden relative animate-in zoom-in-95 duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between p-5 pb-3 border-b border-gray-100">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500">
                    Shop This Jersey
                  </div>
                  <h2 className="text-[20px] font-bold leading-tight mt-0.5">{selectedProduct.team}</h2>
                </div>
                <button
                  type="button"
                  onClick={closeShopModal}
                  className="text-black hover:opacity-70 p-1 cursor-pointer"
                  aria-label="Close"
                >
                  <X className="h-5 w-5 stroke-[2.5]" />
                </button>
              </div>

              <div className="p-5">
                <div className="group flex gap-4">
                  <div className="w-[108px] h-[108px] shrink-0 bg-gray-100 overflow-hidden">
                    <ProductCardMedia
                      product={selectedProduct}
                      sizes="108px"
                      loading="eager"
                      fetchPriority="high"
                      hoverBackdropClass="bg-gray-100"
                    />
                  </div>
                  <div className="flex flex-col justify-center min-w-0 text-[14px] leading-tight">
                    <span className="font-bold text-black mb-1">{selectedProduct.name}</span>
                    <div className="flex items-center gap-1 text-[12px] text-gray-600 mb-1.5">
                      <Star className="h-3 w-3 fill-black text-black" />
                      <span className="font-semibold text-black">
                        {selectedProduct.rating > 0 ? selectedProduct.rating.toFixed(1) : "4.8"}
                      </span>
                      <span>({selectedProduct.reviews || 45})</span>
                    </div>
                    <div className="flex items-baseline flex-wrap gap-1.5">
                      <span className="font-mono font-bold text-[16px] text-black">
                        {formatINR(selectedProduct.price)}
                      </span>
                      {selectedProduct.compareAt && selectedProduct.compareAt > selectedProduct.price && (
                        <>
                          <span className="font-mono text-[13px] text-gray-400 line-through">
                            {formatINR(selectedProduct.compareAt)}
                          </span>
                          <span className="text-[12px] font-bold text-[#d32f2f]">
                            Save{" "}
                            {Math.round((1 - selectedProduct.price / selectedProduct.compareAt) * 100)}%
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-5">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-[12px] font-bold text-gray-500 uppercase tracking-wider">
                      Select Size
                    </span>
                    {sizeError && !selectedSize ? (
                      <span className="text-[12px] font-semibold text-[#d32f2f]">
                        Please select a size
                      </span>
                    ) : selectedSizeStock !== null ? (
                      <span
                        className={`text-[12px] leading-none ${
                          selectedSizeStock <= 0
                            ? "font-medium text-gray-400"
                            : selectedSizeStock <= 3
                              ? "font-bold text-[#d32f2f]"
                              : selectedSizeStock <= 10
                                ? "font-semibold text-amber-700"
                                : "font-semibold text-emerald-700"
                        }`}
                      >
                        {selectedSizeStock <= 0
                          ? "Out of stock"
                          : selectedSizeStock <= 3
                            ? `Hurry up! Only ${selectedSizeStock} left`
                            : selectedSizeStock <= 10
                              ? `Only ${selectedSizeStock} left — order soon`
                              : `${selectedSizeStock} in stock`}
                      </span>
                    ) : null}
                  </div>
                  <div
                    className="grid gap-2 w-full"
                    style={{
                      gridTemplateColumns: `repeat(${Math.min(
                        Math.max(selectedProduct.sizes.length, 1),
                        6,
                      )}, minmax(0, 1fr))`,
                    }}
                  >
                    {selectedProduct.sizes.map((s) => {
                      const sizeStock = selectedProduct.stockBySize?.[s];
                      const isOos =
                        (sizeStock !== undefined ? sizeStock : selectedProduct.stock) <= 0;
                      return (
                        <button
                          key={s}
                          type="button"
                          disabled={isOos}
                          onClick={() => {
                            setSelectedSize(s);
                            setSizeError(false);
                          }}
                          className={`h-10 w-full flex items-center justify-center border text-[13px] font-bold transition-colors cursor-pointer ${
                            isOos
                              ? "border-gray-200 text-gray-300 line-through cursor-not-allowed bg-gray-50"
                              : selectedSize === s
                                ? "border-[#181818] bg-[#181818] text-white"
                                : sizeError
                                  ? "border-[#d32f2f] text-black bg-white hover:border-black"
                                  : "border-gray-300 text-black bg-white hover:border-black"
                          }`}
                        >
                          {s}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-4 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={handleAddToCart}
                    className="w-full bg-[#181818] text-white py-3.5 text-[14px] font-bold uppercase tracking-wider hover:bg-black transition-colors cursor-pointer"
                  >
                    {selectedSize ? `Add to Cart - ${selectedSize}` : "Select a size to add"}
                  </button>

                  <div className="grid grid-cols-12 gap-2">
                    <Link
                      to="/product/$id"
                      params={{ id: selectedProduct.id }}
                      onClick={closeShopModal}
                      className="col-span-10 border border-gray-300 py-3 text-center text-[13px] font-bold uppercase tracking-wider text-black hover:border-black transition-colors"
                    >
                      View Product
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleWishlist(selectedProduct.id)}
                      aria-label="Toggle wishlist"
                      className={`col-span-2 border flex items-center justify-center transition-colors cursor-pointer ${
                        wishlist.includes(selectedProduct.id)
                          ? "border-[#d32f2f] text-[#d32f2f] bg-[#d32f2f]/5"
                          : "border-gray-300 text-black hover:border-black"
                      }`}
                    >
                      <Heart
                        className={`h-4 w-4 ${
                          wishlist.includes(selectedProduct.id) ? "fill-[#d32f2f]" : ""
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

/** Football-specific runway wrapper using Veloce Wear's 8 generated studio model portraits. */
export function FootballRunway({ products }: { products: Product[] }) {
  return (
    <KitRunway
      products={products}
      title="Try the Look."
      subtitle={`Scroll to rotate through all ${products.length} 26/27 kits. Click a model to shop.`}
      viewAllLabel="View All Football"
      viewAllTo="/shop/football"
      lookOverrides={FOOTBALL_RUNWAY_LOOKS}
    />
  );
}

export const CRICKET_RUNWAY_LOOKS: RunwayLookOverride[] = [
  {
    productId: "indian-cricket-jersey-one-day-champion-s-trophy-25",
    modelImage: "/runway/look-india-odi.webp",
    alt: "Model wearing Indian Cricket Jersey - One Day (Champion's trophy 25)",
    fallbackLabel: "India ODI 25",
  },
  {
    productId: "puma-x-rcb-2026-men-s-vk18-official-jersey",
    modelImage: "/runway/look-rcb-vk18.webp",
    alt: "Model wearing RCB 2026 Men's Virat18 Jersey",
    fallbackLabel: "RCB Virat18",
  },
  {
    productId: "dhoni-csk-match-jersey-2026",
    modelImage: "/runway/look-csk-dhoni.webp",
    alt: "Model wearing Dhoni - CSK Match Jersey 2026",
    fallbackLabel: "CSK Dhoni 7",
  },
  {
    productId: "mumbai-indians-home-kit-2026",
    modelImage: "/runway/look-mi.webp",
    alt: "Model wearing Mumbai Indians Home Kit 2026",
    fallbackLabel: "Mumbai Indians",
  },
  {
    productId: "rajasthan-royals",
    modelImage: "/runway/look-rr.webp",
    alt: "Model wearing Rajasthan Royals Home Kit",
    fallbackLabel: "Rajasthan Royals",
  },
  {
    productId: "delhi-capitals-official-fan-jersey",
    modelImage: "/runway/look-delhi-capitals.webp",
    alt: "Model wearing DELHI CAPITALS FAN Jersey",
    fallbackLabel: "Delhi Capitals",
  },
  {
    productId: "puma-x-rcb-2026-men-s-relaxed-fit-shirt",
    modelImage: "/runway/look-rcb-relaxed.webp",
    alt: "Model wearing RCB 2026 Men's Relaxed Fit Shirt",
    fallbackLabel: "RCB Relaxed Shirt",
  },
  {
    productId: "puma-x-rcb-2026-unisex-striper-polo-alpine-snow",
    modelImage: "/runway/look-rcb-polo.webp",
    alt: "Model wearing RCB 2026 Unisex Striper Polo Alpine Snow",
    fallbackLabel: "RCB Striper Polo",
  },
  {
    productId: "kkr-jersey-official",
    modelImage: "/runway/look-kkr.webp",
    alt: "Model wearing KKR Jersey",
    fallbackLabel: "KKR 2026",
  },
  {
    productId: "srh-2026-jersey",
    modelImage: "/runway/look-srh.webp",
    alt: "Model wearing SRH 2026 Jersey",
    fallbackLabel: "SRH 2026",
  },
  {
    productId: "punjab-kings-jersey-2026",
    modelImage: "/runway/look-pbks.webp",
    alt: "Model wearing Punjab Kings Jersey 2026",
    fallbackLabel: "Punjab Kings 2026",
  },
  {
    productId: "rajasthan-royals-jersey-2026",
    modelImage: "/runway/look-rr-2026.webp",
    alt: "Model wearing Rajasthan Royals Jersey 2026",
    fallbackLabel: "RR 2026",
  },
  {
    productId: "lsg-jersey-2026-golden-stripes",
    modelImage: "/runway/look-lsg.webp",
    alt: "Model wearing LSG Jersey 2026 – Golden Stripes",
    fallbackLabel: "LSG 2026",
  },
  {
    productId: "gujarat-titans-jersey",
    modelImage: "/runway/look-gt.webp",
    alt: "Model wearing Gujarat Titans Jersey",
    fallbackLabel: "GT 2026",
  },
  {
    productId: "india-odi-cricket-jersey",
    modelImage: "/runway/look-india-odi.webp",
    alt: "Model wearing INDIA ODI Cricket Jersey",
    fallbackLabel: "India ODI",
  },
];
