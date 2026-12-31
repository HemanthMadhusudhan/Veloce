import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Pause, Play, ShieldCheck, CheckCircle2 } from "lucide-react";
import type { Product } from "@/lib/catalog";
import { useShop } from "@/lib/store";
import { formatINR } from "@/lib/format";
import { useRegion } from "@/lib/region";
import { useFestival } from "@/components/FestivalProvider";
import { FestivalHeroBackdrop, FestivalHeroStage } from "@/components/FestivalLayer";
import { CRICKET_RUNWAY_LOOKS, type RunwayLookOverride } from "./FootballRunway";
import { MYSTERY_BOXES } from "@/lib/addons";
import generatedModels from "@/lib/generated-models.json";

const GENERATED_MODEL_MAP: Record<string, string> = generatedModels;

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
  {
    productId: "al-nassr-home-player-version-26-27",
    modelImage: "/runway/look-al-nassr.webp",
    alt: "Model wearing Al Nassr Home Player Version 26/27",
    fallbackLabel: "Al Nassr Home 26/27",
  },
  {
    productId: "psg-nike-home-stadium-shirt-26-27",
    modelImage: "/runway/look-psg.webp",
    alt: "Model wearing PSG Home Stadium Shirt 26/27",
    fallbackLabel: "PSG Home 26/27",
  },
  {
    productId: "aston-villa-home-player-version-26-27",
    modelImage: "/runway/look-aston-villa.webp",
    alt: "Model wearing Aston Villa Home Player Version 26/27",
    fallbackLabel: "Aston Villa Home 26/27",
  },
  {
    productId: "juventus-third-player-version-26-27",
    modelImage: "/runway/look-juventus.webp",
    alt: "Model wearing Juventus Third Player Version 26/27",
    fallbackLabel: "Juventus Third 26/27",
  },
];

function FourPointStar({ className = "h-7 w-7 text-[#4f7fae]" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 0c.9 6.3 5.7 11.1 12 12-6.3.9-11.1 5.7-12 12-.9-6.3-5.7-11.1-12-12C6.3 11.1 11.1 6.3 12 0z" />
    </svg>
  );
}

function ClipArrow({ className = "h-4 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 25 20" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
      <path d="M1 10h21M14 2l8 8-8 8" />
    </svg>
  );
}

type RunwayEntry = {
  product: Product;
  modelImage: string;
  alt: string;
};

function buildEntries(products: Product[], overrides: RunwayLookOverride[]): RunwayEntry[] {
  const byId = new Map(products.map((p) => [p.id, p]));
  const used = new Set<string>();
  const out: RunwayEntry[] = [];

  for (const ov of overrides) {
    const p = byId.get(ov.productId);
    if (!p) continue;
    used.add(p.id);
    out.push({
      product: p,
      modelImage: ov.modelImage || p.images?.[0] || "",
      alt: ov.alt,
    });
  }
  for (const p of products) {
    if (used.has(p.id)) continue;
    out.push({
      product: p,
      modelImage: GENERATED_MODEL_MAP[p.id] || p.images?.[0] || "",
      alt: p.name,
    });
  }
  return out;
}

function RunwaySection({
  id,
  heading,
  sportLabel,
  shopTo,
  entries,
  sectionRef,
}: {
  id: string;
  heading: string;
  sportLabel: string;
  shopTo: "/shop/football" | "/shop/cricket";
  entries: RunwayEntry[];
  sectionRef?: React.RefObject<HTMLElement | null>;
}) {
  const { addToCart } = useShop();
  const navigate = useNavigate();

  const [activeIdx, setActiveIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [sizeError, setSizeError] = useState(false);

  const dragStartX = useRef<number | null>(null);
  const dragMoved = useRef(false);

  const count = entries.length;
  const safeIdx = count > 0 ? ((activeIdx % count) + count) % count : 0;
  const activeEntry = entries[safeIdx] ?? null;
  const activeProduct = activeEntry?.product ?? null;

  useEffect(() => {
    setSelectedSize(null);
    setSizeError(false);
  }, [safeIdx]);

  // Autoplay when enabled (respects prefers-reduced-motion)
  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (!isPlaying || prefersReduced || count <= 1) return;
    const t = window.setInterval(() => {
      setActiveIdx((i) => (i + 1) % count);
    }, 2100);
    return () => window.clearInterval(t);
  }, [isPlaying, count]);

  const stepRunway = useCallback(
    (delta: number) => {
      if (count === 0) return;
      setIsPlaying(false);
      setActiveIdx((i) => (((i + delta) % count) + count) % count);
    },
    [count],
  );

  const handleRunwayPointerDown = (e: React.PointerEvent) => {
    dragStartX.current = e.clientX;
    dragMoved.current = false;
  };
  const handleRunwayPointerMove = (e: React.PointerEvent) => {
    if (dragStartX.current === null) return;
    if (Math.abs(e.clientX - dragStartX.current) > 40) {
      dragMoved.current = true;
      const dx = e.clientX - dragStartX.current;
      dragStartX.current = null;
      stepRunway(dx < 0 ? 1 : -1);
    }
  };
  const handleRunwayPointerUp = () => {
    dragStartX.current = null;
  };

  const activeSizeStock =
    activeProduct && selectedSize
      ? activeProduct.stockBySize?.[selectedSize] !== undefined
        ? activeProduct.stockBySize[selectedSize]
        : activeProduct.stock
      : null;

  const handleAddLook = () => {
    if (!activeProduct) return;
    if (!selectedSize) {
      setSizeError(true);
      return;
    }
    const maxStock =
      activeProduct.stockBySize?.[selectedSize] !== undefined
        ? activeProduct.stockBySize[selectedSize]
        : activeProduct.stock;
    addToCart(
      {
        id: activeProduct.id,
        qty: 1,
        size: selectedSize,
        color: activeProduct.colors?.[0] || "Default",
      },
      maxStock,
    );
  };

  if (count === 0) return null;

  return (
    <section
      ref={sectionRef}
      id={id}
      className="w-full min-h-[100svh] bg-[#eceae7] border-t border-[#151919]/10 py-16 sm:py-24 px-4 sm:px-8 lg:px-12 flex flex-col justify-center"
    >
      <div className="w-full max-w-[1440px] mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 lg:mb-10">
          <div>
            <div className="kb-label mb-2.5">
              <span className="kb-square" />
              <span>{sportLabel}</span>
            </div>
            <h2 className="bk text-[34px] sm:text-[52px] tracking-[-0.03em] leading-none text-[#151919]">
              {heading}
            </h2>
            <p className="text-[13px] text-[#565957] mt-2 font-medium">
              {count} matchday looks. Drag, tap arrows, or pick your size to bag.
            </p>
          </div>

          <Link
            to={shopTo}
            className="group self-start sm:self-auto inline-flex items-center gap-2 pb-1 text-[13px] font-bold uppercase tracking-[0.08em] text-[#151919] border-b-[2px] border-[#4f7fae] hover:text-[#4f7fae] transition-colors whitespace-nowrap"
          >
            <span>Shop All {sportLabel}</span>
            <ClipArrow className="h-3.5 w-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

        {/* Main Grid: 3-Slot Ring (Left) + Inline Look Panel (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left: 3-Model Runway Stage + Controls */}
          <div className="lg:col-span-7 flex flex-col items-center">
            <div
              className="relative w-full h-[430px] sm:h-[580px] lg:h-[640px] flex items-end justify-center overflow-hidden cursor-grab active:cursor-grabbing select-none"
              style={{ touchAction: "pan-y" }}
              onPointerDown={handleRunwayPointerDown}
              onPointerMove={handleRunwayPointerMove}
              onPointerUp={handleRunwayPointerUp}
              onPointerCancel={handleRunwayPointerUp}
            >
              {entries.map((entry, idx) => {
                let offset = idx - safeIdx;
                if (offset > count / 2) offset -= count;
                if (offset < -count / 2) offset += count;
                const absOff = Math.abs(offset);
                const isVisible = absOff <= 1;
                const isBehind = absOff === 2;
                if (!isVisible && !isBehind) return null;

                // Kerbside-proportioned spacing: side models sit cleanly shoulder-to-shoulder
                // (~62% of own width left/right) with scale 0.80 & opacity 0.60.
                const scale = isBehind ? 0.72 : 1 - absOff * 0.2;
                const opacity = isBehind ? 0 : 1 - absOff * 0.4;
                const xOffset = isBehind ? Math.sign(offset) * 96 : offset * 62;

                return (
                  <button
                    key={entry.product.id}
                    type="button"
                    onClick={() => {
                      if (dragMoved.current) return;
                      if (offset === 0) {
                        if (typeof window !== "undefined" && window.innerWidth < 1024) {
                          navigate({ to: "/product/$id", params: { id: entry.product.id } });
                        }
                      } else {
                        setIsPlaying(false);
                        setActiveIdx(idx);
                      }
                    }}
                    aria-label={entry.product.name}
                    style={{
                      position: "absolute",
                      left: "50%",
                      bottom: "0px",
                      height: "100%",
                      zIndex: offset === 0 ? 3 : isVisible ? 2 : 1,
                      opacity,
                      pointerEvents: isVisible ? "auto" : "none",
                      transform: `translate3d(calc(-50% + ${xOffset}%), 0, 0) scale(${scale})`,
                      transformOrigin: "50% 100%",
                      transition:
                        "transform 850ms cubic-bezier(0.32, 0.72, 0, 1), opacity 650ms cubic-bezier(0.32, 0.72, 0, 1)",
                    }}
                    className="aspect-[2/3] flex items-end justify-center cursor-pointer focus:outline-none border-0 bg-transparent"
                  >
                    <img
                      src={entry.modelImage}
                      alt={entry.alt}
                      draggable={false}
                      className="h-full w-full object-contain object-bottom pointer-events-none"
                    />
                  </button>
                );
              })}

              {/* Editorial Callout Tag with Thin Leader Line (matches Kerbside video) */}
              {activeProduct && (
                <div className="pointer-events-none hidden sm:flex items-center absolute left-[57%] top-[34%] z-10">
                  <span className="inline-block w-7 h-px bg-[#151919]" />
                  <span className="bg-white px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.04em] text-[#151919] shadow-[0_1px_2px_rgba(0,0,0,0.08)] whitespace-nowrap">
                    {activeProduct.team || "MATCH KIT"}
                  </span>
                </div>
              )}
            </div>

            {/* Mobile-only clean swipe indicator + Quick Buy (replaces cluttered pager on small screens) */}
            {activeProduct && (
              <div className="mt-4 w-full max-w-[440px] lg:hidden space-y-2.5">
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.08em] text-[#565957]">
                  <span>
                    {String(safeIdx + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
                  </span>
                  <span>Swipe or tap model to view</span>
                </div>
                <div className="h-[2px] w-full bg-[#151919]/15 overflow-hidden">
                  <div
                    className="h-full bg-[#4f7fae] transition-all duration-300"
                    style={{ width: `${((safeIdx + 1) / Math.max(count, 1)) * 100}%` }}
                  />
                </div>
                <Link
                  to="/product/$id"
                  params={{ id: activeProduct.id }}
                  className="kb-btn kb-btn-solid w-full h-[46px] text-[12px]"
                >
                  <span>Quick Buy — {formatINR(activeProduct.price)}</span>
                  <ClipArrow className="h-3.5 w-4 shrink-0" />
                </Link>
              </div>
            )}

            {/* Runway Controls Row (Desktop only) */}
            <div className="mt-6 hidden lg:flex flex-wrap items-center justify-center gap-4 sm:gap-6">
              <button
                type="button"
                onClick={() => stepRunway(-1)}
                aria-label="Previous look"
                className="h-11 w-11 sm:h-12 sm:w-12 rounded-full border-[1.6px] border-[#151919] flex items-center justify-center text-[#151919] hover:bg-[#151919] hover:text-[#eceae7] transition-colors cursor-pointer"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>

              <div className="flex items-center flex-wrap justify-center gap-2 sm:gap-3">
                {entries.map((entry, idx) => {
                  const active = idx === safeIdx;
                  return (
                    <button
                      key={entry.product.id}
                      type="button"
                      onClick={() => {
                        setIsPlaying(false);
                        setActiveIdx(idx);
                      }}
                      className={`h-9 w-7 sm:w-8 flex items-center justify-center text-[15px] sm:text-[17px] font-bold transition-colors cursor-pointer ${
                        active
                          ? "text-[#4f7fae] border-b-[3px] border-[#4f7fae]"
                          : "text-[#565957] hover:text-[#151919]"
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => stepRunway(1)}
                aria-label="Next look"
                className="h-11 w-11 sm:h-12 sm:w-12 rounded-full border-[1.6px] border-[#151919] flex items-center justify-center text-[#151919] hover:bg-[#151919] hover:text-[#eceae7] transition-colors cursor-pointer"
              >
                <ChevronRight className="h-5 w-5" />
              </button>

              <button
                type="button"
                aria-pressed={isPlaying}
                onClick={() => setIsPlaying((p) => !p)}
                className={`inline-flex items-center gap-2 text-[14px] sm:text-[15px] font-extrabold uppercase tracking-[0.06em] cursor-pointer transition-colors ${
                  isPlaying ? "text-[#151919]" : "text-[#565957] hover:text-[#151919]"
                }`}
              >
                {isPlaying ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current" />}
                <span>{isPlaying ? "Pause" : "Play"}</span>
              </button>
            </div>
          </div>

          {/* Right: Inline Look Panel (Desktop only — mobile uses Quick Buy under models) */}
          {activeProduct && (
            <div className="hidden lg:block lg:col-span-5 w-full max-w-[440px] mx-auto lg:mx-0 lg:ml-auto bg-[#f4f3f1]/70 lg:bg-transparent border border-[#151919]/10 lg:border-0 p-4 sm:p-5 lg:p-0">
              <div className="kb-label">
                <span className="kb-square" />
                <span>
                  LOOK {safeIdx + 1} / {sportLabel}
                </span>
              </div>

              <h3 className="mt-2 text-[20px] sm:text-[26px] lg:text-[28px] font-extrabold uppercase tracking-[-0.02em] leading-tight text-[#151919]">
                {activeProduct.team || activeProduct.name}
              </h3>

              {/* Garment Row */}
              <div className="mt-4 lg:mt-6 flex items-center gap-3.5 sm:gap-5 border-t border-b border-[#151919]/15 py-3.5 sm:py-4">
                <Link
                  to="/product/$id"
                  params={{ id: activeProduct.id }}
                  className="h-[64px] w-[64px] sm:h-[68px] sm:w-[68px] bg-[#dedad4] shrink-0 overflow-hidden flex items-center justify-center"
                >
                  <img
                    src={activeProduct.images?.[0]}
                    alt={activeProduct.name}
                    className="h-full w-full object-contain p-1 mix-blend-multiply"
                  />
                </Link>

                <div className="min-w-0 flex-1">
                  <div className="text-[13px] sm:text-[15px] font-extrabold uppercase text-[#151919] leading-snug line-clamp-2">
                    {activeProduct.name}
                  </div>
                  <div className="mt-1 flex items-baseline flex-wrap gap-2">
                    <span className="font-mono text-[14px] sm:text-[15px] font-bold text-[#151919]">
                      {formatINR(activeProduct.price)}
                    </span>
                    {activeProduct.compareAt && activeProduct.compareAt > activeProduct.price && (
                      <>
                        <span className="font-mono text-[12px] text-[#565957] line-through">
                          {formatINR(activeProduct.compareAt)}
                        </span>
                        <span className="text-[11px] font-bold uppercase text-[#4f7fae]">
                          Save {Math.round((1 - activeProduct.price / activeProduct.compareAt) * 100)}%
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Size Selector */}
              <div className="mt-4 lg:mt-5">
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="text-[12px] font-extrabold uppercase tracking-[0.06em] text-[#151919]">
                    Select Size
                  </span>
                  {sizeError && !selectedSize ? (
                    <span className="text-[12px] font-bold text-[#b42318]">
                      Pick a size first
                    </span>
                  ) : activeSizeStock !== null ? (
                    <span
                      className={`text-[12px] font-bold ${
                        activeSizeStock <= 0
                          ? "text-[#7a7c7b]"
                          : activeSizeStock <= 3
                            ? "text-[#b42318]"
                            : "text-[#4f7fae]"
                      }`}
                    >
                      {activeSizeStock <= 0
                        ? "Out of stock"
                        : activeSizeStock <= 3
                          ? `Hurry — only ${activeSizeStock} left`
                          : `${activeSizeStock} in stock`}
                    </span>
                  ) : null}
                </div>

                <div
                  className="grid gap-2 w-full"
                  style={{
                    gridTemplateColumns: `repeat(${Math.min(
                      Math.max(activeProduct.sizes.length, 1),
                      5,
                    )}, minmax(0, 1fr))`,
                  }}
                >
                  {activeProduct.sizes.map((s) => {
                    const sStock = activeProduct.stockBySize?.[s];
                    const isOos = (sStock !== undefined ? sStock : activeProduct.stock) <= 0;
                    const isOn = selectedSize === s;
                    return (
                      <button
                        key={s}
                        type="button"
                        disabled={isOos}
                        onClick={() => {
                          setSelectedSize(s);
                          setSizeError(false);
                        }}
                        className={`kb-pill ${isOn ? "on" : ""} ${
                          isOos ? "opacity-35 line-through cursor-not-allowed" : ""
                        }`}
                      >
                        <span>{s}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Primary CTA */}
              <div className="mt-6 flex flex-col gap-3">
                <button
                  type="button"
                  onClick={handleAddLook}
                  className="kb-btn kb-btn-solid w-full h-[58px]"
                >
                  <span>
                    {selectedSize
                      ? `Add Look (${selectedSize}) — ${formatINR(activeProduct.price)}`
                      : `Add Look — ${formatINR(activeProduct.price)}`}
                  </span>
                  <ClipArrow className="h-4 w-5 shrink-0" />
                </button>

                <Link
                  to="/product/$id"
                  params={{ id: activeProduct.id }}
                  className="text-center text-[12px] font-bold uppercase tracking-[0.08em] text-[#565957] hover:text-[#151919] underline underline-offset-4 py-1"
                >
                  View Full Product Details
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export function KerbsideHome({
  footballProducts,
  cricketProducts,
  campaignPosterUrl,
}: {
  footballProducts: Product[];
  cricketProducts: Product[];
  campaignPosterUrl?: string;
}) {
  const { showCricket, isIndia, t } = useRegion();
  // Scroll-linked motion refs/state
  const [heroProgress, setHeroProgress] = useState(0);
  const [dropProgress, setDropProgress] = useState(0);
  const [campaignProgress, setCampaignProgress] = useState(0);
  const [trackMax, setTrackMax] = useState(0);
  const [isDesktopPin, setIsDesktopPin] = useState(false);

  const heroRef = useRef<HTMLElement | null>(null);
  const runwayRef = useRef<HTMLElement | null>(null);
  const dropSectionRef = useRef<HTMLElement | null>(null);
  const dropTrackRef = useRef<HTMLDivElement | null>(null);
  const dropFrameRef = useRef<HTMLDivElement | null>(null);
  const campaignRef = useRef<HTMLElement | null>(null);
  const mobileDropRef = useRef<HTMLDivElement | null>(null);

  const footballEntries = useMemo(
    () => buildEntries(footballProducts, FOOTBALL_RUNWAY_LOOKS),
    [footballProducts],
  );
  const cricketEntries = useMemo(
    () => buildEntries(cricketProducts, CRICKET_RUNWAY_LOOKS),
    [cricketProducts],
  );

  const dropProducts = useMemo(() => {
    const combined = showCricket
      ? [...footballProducts, ...cricketProducts]
      : [...footballProducts];
    const seen = new Set<string>();
    return combined.filter((p) => {
      if (seen.has(p.id)) return false;
      seen.add(p.id);
      return true;
    }).slice(0, 30);
  }, [footballProducts, cricketProducts, showCricket]);

  // Measure horizontal Drop track scroll width
  useEffect(() => {
    const measure = () => {
      const desktop = window.innerWidth >= 900 && window.innerHeight >= 560;
      setIsDesktopPin(desktop);
      if (desktop && dropTrackRef.current && dropFrameRef.current) {
        const overflow = Math.max(
          0,
          dropTrackRef.current.scrollWidth - (dropFrameRef.current.clientWidth - 96),
        );
        setTrackMax(overflow);
      } else {
        setTrackMax(0);
      }
    };
    measure();
    window.addEventListener("resize", measure, { passive: true });
    return () => window.removeEventListener("resize", measure);
  }, [dropProducts.length]);

  // Single passive scroll loop driving Hero split, Drop 01 scrub, Campaign split
  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      setHeroProgress(0);
      setCampaignProgress(1);
      return;
    }

    let raf = 0;
    const update = () => {
      raf = 0;
      const vh = window.innerHeight || 1;
      const sy = window.scrollY;

      // 1. Hero headline split
      setHeroProgress(Math.min(Math.max(sy / vh, 0), 1));

      // 2. Drop 01 horizontal scrub
      if (dropSectionRef.current && trackMax > 0) {
        const rect = dropSectionRef.current.getBoundingClientRect();
        const p = Math.min(Math.max(-rect.top / trackMax, 0), 1);
        setDropProgress(p);
      }

      // 3. Campaign 02 split-headline arrival
      if (campaignRef.current) {
        const rect = campaignRef.current.getBoundingClientRect();
        const raw = Math.min(Math.max((vh - rect.top) / (0.85 * vh), 0), 1);
        const eased = 1 - Math.pow(1 - raw, 3);
        setCampaignProgress(eased);
      }
    };

    const schedule = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      window.removeEventListener("scroll", schedule);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [trackMax]);

  const scrollToSection = useCallback((el: HTMLElement | null) => {
    if (!el) return;
    window.scrollTo({ top: el.offsetTop, behavior: "smooth" });
  }, []);

  const handleMobileDropScroll = () => {
    const el = mobileDropRef.current;
    if (!el) return;
    const max = Math.max(el.scrollWidth - el.clientWidth, 1);
    setDropProgress(Math.min(Math.max(el.scrollLeft / max, 0), 1));
  };

  const posterImage =
    campaignPosterUrl ||
    (showCricket ? cricketEntries[0]?.modelImage : undefined) ||
    footballEntries[0]?.modelImage ||
    "/runway/look-real-madrid.webp";

  const { activeFestival } = useFestival();

  return (
    <div className="w-full bg-[#eceae7] text-[#151919] overflow-x-clip">
      <h1 className="sr-only">
        Veloce Wear — Buy Football Jerseys Online in India from ₹799
      </h1>

      {/* ====================================================================
          SECTION 1: HERO — "OWN THE PITCH." (Raw Denim + Difference Blend)
         ==================================================================== */}
      <section
        ref={heroRef}
        className="relative w-full min-h-[100svh] bg-[#eceae7] pt-[calc(56px+var(--festival-banner-h,0px))] sm:pt-[calc(70px+var(--festival-banner-h,0px))] overflow-hidden flex flex-col justify-between"
        style={{ isolation: "isolate" }}
      >
        {/* Festival lights & subtle accents only (original #eceae7 background preserved) */}
        <FestivalHeroBackdrop />

        {/* Top/Left UI Block (compact 2-col on mobile, lifted slightly so props sit cleanly below) */}
        <div className="relative z-10 w-full max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 pt-5 sm:pt-12 lg:pt-[11vh]">
          <div className="w-full lg:max-w-[260px]">
            <div className="flex items-center justify-between lg:justify-start gap-3 mb-3 lg:mb-4">
              <div className="flex items-center gap-2.5">
                <FourPointStar className="h-5 w-5 sm:h-7 sm:w-7 text-[var(--festival-accent,#4f7fae)] shrink-0" />
                <span className="text-[12px] sm:text-[15px] font-bold uppercase tracking-[0.06em] text-[#151919]">
                  {activeFestival ? activeFestival.shortName : "DROP 01"}
                </span>
              </div>
              <span className="lg:hidden text-[10px] font-bold uppercase tracking-[0.14em] text-[#565957]">
                {activeFestival ? `Flat ${activeFestival.discountPercent}% OFF` : "26/27 Match Kits"}
              </span>
            </div>

            <div className="grid grid-cols-2 lg:flex lg:flex-col gap-2.5 sm:gap-4 lg:gap-5 w-full lg:max-w-[238px]">
              <Link
                to="/shop"
                className="kb-btn kb-btn-solid w-full h-[46px] sm:h-[56px] lg:h-[60px] px-3.5 sm:px-6 text-[11px] sm:text-[13px] whitespace-nowrap"
              >
                <span>{t("hero.shopAll")}</span>
                <ClipArrow className="h-3.5 w-4 sm:h-4 sm:w-5 shrink-0" />
              </Link>

              <Link
                to="/customised"
                className="kb-btn kb-btn-outline w-full h-[46px] sm:h-[56px] lg:h-[60px] px-3.5 sm:px-6 text-[11px] sm:text-[13px] whitespace-nowrap"
              >
                <span>{t("hero.customKits")}</span>
                <ClipArrow className="h-3.5 w-4 sm:h-4 sm:w-5 shrink-0" />
              </Link>
            </div>
          </div>
        </div>

        {/* Full-stage festival props positioned strictly above the OWN THE PITCH headline */}
        <FestivalHeroStage />

        {/* Mobile-only subtle editorial ghost watermark filling upper-mid space */}
        <div
          aria-hidden="true"
          className="pointer-events-none lg:hidden absolute inset-x-0 top-[185px] sm:top-[200px] text-center bk text-[28vw] leading-none tracking-[-0.04em] text-[#151919]/[0.12] select-none z-[1]"
        >
          26/27
        </div>

        {/* Center Hero El Clasico Duo (true transparent WebP — zero boxes on iOS/Android/Desktop) */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-[-16px] sm:bottom-[-12px] top-[150px] sm:top-[90px] lg:top-[34px] flex items-end justify-center z-[2] overflow-hidden"
        >
          <img
            src="/runway/hero-duo.webp"
            alt="Models wearing Real Madrid and FC Barcelona 26/27 football jerseys from Veloce Wear"
            className="w-[142%] max-w-[640px] h-auto max-h-[82%] object-contain object-bottom sm:w-auto sm:max-w-none sm:h-[96%] sm:max-h-[900px] select-none"
          />
        </div>

        {/* Monumental Difference-Blend Split Headline */}
        <div
          aria-hidden="true"
          className="pointer-events-none relative z-[3] w-full max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 pb-4 sm:pb-5 lg:pb-6"
          style={{
            mixBlendMode: "difference",
            color: "#ffffff",
            transform: `translate3d(0, ${-heroProgress * 36}vh, 0)`,
            willChange: "transform",
          }}
        >
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between leading-[0.84] text-center lg:text-left gap-0.5 lg:gap-0">
            <span
              className="bk text-[15vw] sm:text-[11vw] lg:text-[clamp(90px,10.8vw,166px)] tracking-[-0.056em] block"
              style={{
                transform: `translate3d(${-heroProgress * 14}vw, 0, 0)`,
                willChange: "transform",
              }}
            >
              {t("hero.headline1")}
            </span>
            <span
              className="it text-[21vw] sm:text-[14vw] lg:text-[clamp(100px,11.4vw,176px)] tracking-[-0.058em] block"
              style={{
                transform: `translate3d(${heroProgress * 14}vw, 0, 0)`,
                willChange: "transform",
              }}
            >
              {t("hero.headline2")}
            </span>
          </div>
        </div>
      </section>

      {/* ====================================================================
          SECTION 2A: FOOTBALL RUNWAY — Independent 3-Model Lineup + Side Panel
         ==================================================================== */}
      <RunwaySection
        id="runway"
        heading={t("runway.football")}
        sportLabel={t("nav.football").toUpperCase()}
        shopTo="/shop/football"
        entries={footballEntries}
        sectionRef={runwayRef}
      />

      {/* ====================================================================
          SECTION 2B: CRICKET RUNWAY — India Only
         ==================================================================== */}
      {showCricket && (
        <RunwaySection
          id="cricket-runway"
          heading={t("runway.cricket")}
          sportLabel={t("nav.cricket").toUpperCase()}
          shopTo="/shop/cricket"
          entries={cricketEntries}
        />
      )}

      {/* ====================================================================
          SECTION 3: DROP 01 — Pinned Horizontal Product Track (Dark #151919)
         ==================================================================== */}
      <section
        ref={dropSectionRef}
        id="drop-01"
        style={isDesktopPin ? { height: `calc(100vh + ${trackMax}px)` } : undefined}
        className="relative w-full bg-[#151919] text-[#eceae7]"
      >
        <div
          ref={dropFrameRef}
          className={
            isDesktopPin
              ? "sticky top-0 h-[100dvh] w-full overflow-hidden flex flex-col justify-center pt-[96px] pb-12"
              : "w-full py-16 sm:py-20"
          }
        >
          {/* Header */}
          <div className="w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 flex items-end justify-between gap-4 mb-8 sm:mb-10">
            <div>
              <h2 className="bk text-[40px] sm:text-[64px] lg:text-[74px] leading-[0.85] tracking-[-0.03em] text-[#eceae7]">
                DROP 01
              </h2>
            </div>
            <Link
              to="/shop"
              className="group inline-flex items-center gap-2 text-[13px] sm:text-[15px] font-extrabold uppercase tracking-[0.06em] text-[#eceae7] hover:text-[#4f7fae] transition-colors whitespace-nowrap"
            >
              <span>Shop All</span>
              <ClipArrow className="h-3.5 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>

          {/* Track: Scroll-scrubbed on Desktop, Native Swipe on Mobile/Tablet */}
          {isDesktopPin ? (
            <div className="w-full overflow-hidden pl-12">
              <div
                ref={dropTrackRef}
                className="flex gap-5 will-change-transform"
                style={{
                  transform: `translate3d(${-dropProgress * trackMax}px, 0, 0)`,
                }}
              >
                {dropProducts.map((p, idx) => (
                  <Link
                    key={p.id}
                    to="/product/$id"
                    params={{ id: p.id }}
                    className="group w-[360px] lg:w-[420px] shrink-0 block"
                  >
                    <div className="aspect-[16/10] w-full bg-[#dedad4] overflow-hidden flex items-center justify-center">
                      <img
                        src={p.images?.[0]}
                        alt={p.name}
                        loading="lazy"
                        className="h-full w-full object-contain p-4 mix-blend-multiply transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    <div className="mt-4 px-1">
                      <div className="flex items-center gap-2.5 text-[12px] font-bold uppercase tracking-[0.08em] text-[#a9a7a3]">
                        <span className="kb-square" />
                        <span>
                          {idx + 1} / {p.team || p.category}
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-[22px] font-extrabold uppercase tracking-[-0.015em] text-[#eceae7] truncate">
                        {p.name}
                      </h3>
                      <div className="mt-1 flex items-baseline gap-2.5">
                        <span className="font-mono text-[16px] font-bold text-[#eceae7]">
                          {formatINR(p.price)}
                        </span>
                        {p.compareAt && p.compareAt > p.price && (
                          <span className="font-mono text-[13px] text-[#7a7c7b] line-through">
                            {formatINR(p.compareAt)}
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          ) : (
            <div
              ref={mobileDropRef}
              onScroll={handleMobileDropScroll}
              className="flex gap-3.5 overflow-x-auto no-scrollbar snap-x snap-mandatory px-5 sm:px-8"
            >
              {dropProducts.map((p, idx) => (
                <Link
                  key={p.id}
                  to="/product/$id"
                  params={{ id: p.id }}
                  className="snap-start shrink-0 w-[270px] sm:w-[320px] block"
                >
                  <div className="aspect-[16/10] w-full bg-[#dedad4] overflow-hidden flex items-center justify-center">
                    <img
                      src={p.images?.[0]}
                      alt={p.name}
                      loading="lazy"
                      className="h-full w-full object-contain p-3 mix-blend-multiply"
                    />
                  </div>
                  <div className="mt-3 px-0.5">
                    <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.08em] text-[#a9a7a3]">
                      <span className="kb-square" />
                      <span>
                        {idx + 1} / {p.team || p.category}
                      </span>
                    </div>
                    <h3 className="mt-1 text-[17px] font-extrabold uppercase text-[#eceae7] truncate">
                      {p.name}
                    </h3>
                    <div className="mt-0.5 flex items-baseline gap-2">
                      <span className="font-mono text-[14px] font-bold text-[#eceae7]">
                        {formatINR(p.price)}
                      </span>
                      {p.compareAt && p.compareAt > p.price && (
                        <span className="font-mono text-[12px] text-[#7a7c7b] line-through">
                          {formatINR(p.compareAt)}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {/* Progress Line */}
          <div className="w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 mt-8 sm:mt-10">
            <div className="h-[4px] w-full bg-[#3a3f3f] overflow-hidden">
              <div
                className="h-full bg-[#4f7fae] origin-left"
                style={{
                  transform: `scaleX(${0.18 + 0.82 * dropProgress})`,
                  willChange: "transform",
                }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          SECTION 3B: MYSTERY BOXES — 6 Curated Bundle Tiers (1 to 5 Kits)
         ==================================================================== */}
      <section
        id="mystery-boxes"
        className="w-full bg-[#eceae7] text-[#151919] py-16 sm:py-24 px-5 sm:px-8 lg:px-12 border-t border-[#d2cfca]"
      >
        <div className="w-full max-w-[1440px] mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 sm:mb-12">
            <div>
              <div className="kb-label mb-2">
                <span className="kb-square" />
                <span>MYSTERY BOXES</span>
              </div>
              <h2 className="bk text-[34px] sm:text-[52px] tracking-[-0.03em] leading-[0.95] text-[#151919]">
                UNBOX THE DROP.
              </h2>
              <p className="mt-2.5 max-w-xl text-[13.5px] sm:text-[15px] text-[#565957]">
                From 1-kit starter surprises to our 5-jersey Starting Five bundle — zero duplicates, exclude rival clubs, free shipping &amp; COD across India.
              </p>
            </div>
            <Link
              to="/mystery-box"
              className="kb-btn kb-btn-solid self-start sm:self-auto px-6 h-[46px] text-[11px] justify-center shrink-0"
            >
              <span>Explore All 6 Boxes</span>
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {MYSTERY_BOXES.map((box) => (
              <Link
                key={box.id}
                to="/mystery-box"
                className="group border border-[#d2cfca] bg-[#f4f3f1] hover:border-[#151919] transition-colors flex flex-col overflow-hidden"
              >
                <div className="relative aspect-square w-full bg-[#eceae7] overflow-hidden">
                  <img
                    src={box.image}
                    alt={`${box.name} — ${box.kitCount} ${box.kitCount === 1 ? "model" : "models"} wearing mystery football kits`}
                    loading="lazy"
                    className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <span className="absolute top-2.5 left-2.5 sm:top-3 sm:left-3 bg-[#151919] text-[#eceae7] px-2 sm:px-2.5 py-1 text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.14em]">
                    {box.badge}
                  </span>
                </div>
                <div className="p-3.5 sm:p-5 flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-[14px] sm:text-[18px] leading-tight text-[#151919] group-hover:underline">
                      {box.name}
                    </h3>
                    <p className="mt-1 text-[11.5px] sm:text-[13px] text-[#565957] line-clamp-2">
                      {box.tagline}
                    </p>
                  </div>
                  <div className="flex items-baseline gap-2 pt-1.5">
                    <span className="font-mono text-[15px] sm:text-[19px] font-bold text-[#151919]">
                      {formatINR(box.price)}
                    </span>
                    <span className="font-mono text-[11px] sm:text-[12px] text-[#7a7c7b] line-through">
                      {formatINR(box.compareAt)}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ====================================================================
          SECTION 4: CAMPAIGN 02 — Poster + Split Headline (Dark #151919)
         ==================================================================== */}
      <section
        ref={campaignRef}
        className="relative -mt-px w-full bg-[#151919] text-[#eceae7] py-20 sm:py-28 px-5 sm:px-8 lg:px-12 border-t border-white/10 overflow-hidden"
      >
        <div className="w-full max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Copy Block (comes first on mobile, right on desktop) */}
          <div className="lg:col-span-6 lg:order-2 flex flex-col items-start">
            <div className="flex items-center gap-3 text-[13px] sm:text-[15px] font-bold uppercase tracking-[0.1em] text-[#eceae7]">
              <span className="kb-square" />
              <span>CAMPAIGN 02</span>
            </div>

            <div className="mt-7 sm:mt-9 leading-[0.9] overflow-hidden w-full">
              <div
                className="bk text-[11vw] sm:text-[68px] lg:text-[84px] tracking-[-0.03em] text-[#eceae7]"
                style={{
                  transform: `translate3d(${-(1 - campaignProgress) * 14}vw, 0, 0)`,
                  opacity: 0.2 + 0.8 * campaignProgress,
                  willChange: "transform, opacity",
                }}
              >
                VELOCE ON
              </div>
              <div
                className="it text-[13vw] sm:text-[84px] lg:text-[110px] tracking-[-0.045em] text-[#eceae7] mt-1"
                style={{
                  transform: `translate3d(${(1 - campaignProgress) * 14}vw, 0, 0)`,
                  opacity: 0.2 + 0.8 * campaignProgress,
                  willChange: "transform, opacity",
                }}
              >
                THE PITCH.
              </div>
            </div>

            <Link
              to={showCricket ? "/shop/cricket" : "/shop/football"}
              className="kb-btn kb-btn-light mt-9 w-[220px] sm:w-[240px] h-[56px] sm:h-[60px]"
            >
              <span>{showCricket ? "Shop Cricket" : `${t("runway.shopAll")} ${t("nav.football")}`}</span>
              <ClipArrow className="h-4 w-5 shrink-0" />
            </Link>
          </div>

          {/* Poster Block */}
          <div className="lg:col-span-6 lg:order-1">
            <Link
              to={showCricket ? "/shop/cricket" : "/shop/football"}
              className="group relative block aspect-square w-full max-w-[530px] mx-auto bg-[#2a2d2d] overflow-hidden"
            >
              <img
                src={posterImage}
                alt="Veloce Wear Matchday Campaign"
                className="h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#151919]/70 via-transparent to-transparent" />

              {/* Hotspot Box */}
              <div className="absolute left-[34%] top-[34%] w-[26%] h-[18%] border-[1.5px] border-[#4f7fae]">
                <span className="absolute -top-7 left-full ml-1 whitespace-nowrap bg-[#4f7fae] px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.06em] text-white">
                  MATCH KIT
                </span>
              </div>

              {/* Poster Wordmark */}
              <div className="bk absolute inset-x-0 bottom-[5.5%] text-center text-[36px] sm:text-[50px] tracking-[-0.02em] text-[#efedea] leading-none">
                VELOCE
              </div>
            </Link>
          </div>
        </div>

        {/* Compact Trust Bar */}
        <div className="w-full max-w-[1440px] mx-auto mt-20 pt-10 border-t border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-6 text-center sm:text-left">
          <div className="flex items-center justify-center sm:justify-start gap-3">
            <ShieldCheck className="h-5 w-5 text-[#4f7fae] shrink-0" />
            <div>
              <div className="text-[12px] font-extrabold uppercase tracking-[0.08em] text-[#eceae7]">
                {t("trust.qualityTitle")}
              </div>
              <div className="text-[12px] text-[#a9a7a3]">{t("trust.qualitySub")}</div>
            </div>
          </div>
          <div className="flex items-center justify-center sm:justify-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-[#4f7fae] shrink-0" />
            <div>
              <div className="text-[12px] font-extrabold uppercase tracking-[0.08em] text-[#eceae7]">
                {isIndia ? t("trust.shippingTitleIN") : t("trust.shippingTitleIntl")}
              </div>
              <div className="text-[12px] text-[#a9a7a3]">
                {isIndia ? t("trust.shippingSubIN") : t("trust.shippingSubIntl")}
              </div>
            </div>
          </div>
          <div className="flex items-center justify-center sm:justify-start gap-3">
            <FourPointStar className="h-5 w-5 text-[#4f7fae] shrink-0" />
            <div>
              <div className="text-[12px] font-extrabold uppercase tracking-[0.08em] text-[#eceae7]">
                {t("trust.exchangeTitle")}
              </div>
              <div className="text-[12px] text-[#a9a7a3]">{t("trust.exchangeSub")}</div>
            </div>
          </div>
        </div>

        {/* Popular Collections & Club Links (Internal SEO Hub) */}
        <div className="w-full max-w-[1440px] mx-auto mt-14 pt-10 border-t border-white/10">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
            <div>
              <div className="flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#a9a7a3]">
                <span className="kb-square" />
                <span>Shop by Club &amp; Collection</span>
              </div>
              <h2 className="mt-2 text-[22px] sm:text-[28px] font-bold tracking-[-0.02em] text-[#eceae7]">
                Football Jerseys Online in India, Starting at ₹799
              </h2>
            </div>
            <Link
              to="/teams"
              className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#4f7fae] hover:text-[#eceae7] transition-colors"
            >
              View All Teams →
            </Link>
          </div>
          <p className="max-w-3xl text-[13.5px] leading-relaxed text-[#a9a7a3] mb-6">
            Explore match-grade 26/27 club kits, World Cup national team shirts, retro classics, and player version
            jerseys with custom name &amp; number printing, Cash on Delivery, and free express shipping across India.
          </p>
          <div className="flex flex-wrap gap-2">
            {[
              ["Under ₹799", "/under-799"],
              ["Under ₹899", "/under-899"],
              ["Under ₹1,399", "/under-1399"],
              ["26/27 Season Kits", "/new-kits"],
              ["Player Version", "/player-version"],
              ["Retro Jerseys", "/shop/retro"],
              ["World Cup Kits", "/shop/worldcup"],
              ["Custom Printing", "/customised"],
              ["Real Madrid", "/teams/real-madrid"],
              ["FC Barcelona", "/teams/barcelona"],
              ["Manchester United", "/teams/manchester-united"],
              ["Manchester City", "/teams/manchester-city"],
              ["Arsenal", "/teams/arsenal"],
              ["Liverpool", "/teams/liverpool"],
              ["Chelsea", "/teams/chelsea"],
              ["Bayern Munich", "/teams/bayern-munich"],
              ["AC Milan", "/teams/ac-milan"],
              ["PSG", "/teams/psg"],
              ["Portugal", "/teams/portugal"],
              ["Argentina", "/teams/argentina"],
              ["Brazil", "/teams/brazil"],
              ["Spain", "/teams/spain"],
              ["Germany", "/teams/germany"],
              ["France", "/teams/france"],
              ...(showCricket
                ? ([
                    ["RCB Jerseys", "/teams/rcb"],
                    ["Team India Cricket", "/teams/india-cricket"],
                  ] as const)
                : []),
            ].map(([label, href]) => (
              <Link
                key={href}
                to={href}
                className="border border-white/15 px-3 py-1.5 text-[11.5px] font-semibold text-[#eceae7]/90 hover:border-[#4f7fae] hover:text-white transition-colors"
              >
                {label}
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
