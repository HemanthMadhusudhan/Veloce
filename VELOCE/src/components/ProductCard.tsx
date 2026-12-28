import { Link } from "@tanstack/react-router";
import { Heart, Plus, Star, ShoppingBag, X } from "lucide-react";
import { useShop } from "@/lib/store";
import { useCatalog } from "@/lib/catalog-store";
import type { Product } from "@/lib/catalog";
import { formatINR } from "@/lib/format";
import { useRegion } from "@/lib/region";
import { Picture } from "./Picture";
import { toast } from "sonner";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const GRID_SIZES =
  "(min-width: 1280px) 320px, (min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw";
const LIST_SIZES = "(min-width: 640px) 160px, 128px";

function formatCardTitle(rawName: string): string {
  if (!rawName) return "";
  let s = rawName.trim();

  // Strip trailing quoted colors/variants like 'YELLOW', 'BLUE', "GREEN", etc.
  s = s.replace(/['"][A-Za-z0-9\s/-]+['"]$/i, "").trim();

  // Convert ALL-CAPS to clean Title Case
  if (s === s.toUpperCase() && /[A-Z]/.test(s)) {
    s = s
      .toLowerCase()
      .split(" ")
      .map((w) => {
        if (!w) return "";
        const u = w.toUpperCase();
        if (["NBA", "IPL", "F1", "PSG", "RCB", "CSK", "MI", "KKR", "SRH", "DC", "PBKS", "RR", "LSG", "GT", "CR7", "LM10", "UCL"].includes(u)) {
          return u;
        }
        return w.charAt(0).toUpperCase() + w.slice(1);
      })
      .join(" ");
  }

  // Clean redundant marketplace boilerplate words
  s = s
    .replace(/Dri-Fit\s+/gi, "")
    .replace(/Icon Edition\s+/gi, "")
    .replace(/Swingman Icon Edition\s+/gi, "Swingman ")
    .replace(/Swingman Jersey\s+Jersey/gi, "Swingman Jersey")
    .replace(/\s{2,}/g, " ")
    .trim();

  return s;
}

/** Renders a product card image that fast-crossfades to the second image on hover when available. */
export function ProductCardMedia({
  product,
  sizes,
  loading,
  fetchPriority,
  decoding,
  hoverBackdropClass = "bg-[#eceae7]",
  singleImageHoverClass = "group-hover:scale-105",
}: {
  product: Product;
  sizes: string;
  loading: "eager" | "lazy";
  fetchPriority: "high" | "auto";
  decoding?: "async" | "sync" | "auto";
  hoverBackdropClass?: string;
  singleImageHoverClass?: string;
}) {
  const primaryImage = product.images?.[0] || "";
  const rawSecondImage = product.images?.[1];
  const secondaryImage =
    rawSecondImage && rawSecondImage.trim() !== "" && rawSecondImage !== primaryImage
      ? rawSecondImage
      : undefined;
  const secondImgRef = useRef<HTMLImageElement | null>(null);
  const [secondLoaded, setSecondLoaded] = useState(false);
  const [secondFailed, setSecondFailed] = useState(false);

  // Reset and check cache status when the secondary image URL changes.
  useEffect(() => {
    setSecondFailed(false);
    const img = secondImgRef.current;
    setSecondLoaded(Boolean(secondaryImage && img?.complete && img.naturalWidth > 0));
  }, [secondaryImage]);

  const hasSecondImage = Boolean(secondaryImage && !secondFailed);

  if (!hasSecondImage) {
    return (
      <Picture
        src={primaryImage}
        alt={product.name}
        sizes={sizes}
        className="h-full w-full flex items-center justify-center overflow-hidden"
        imgClassName={`h-full w-full object-contain transition-transform duration-200 ease-out ${singleImageHoverClass}`}
        loading={loading}
        fetchPriority={fetchPriority}
        decoding={decoding}
      />
    );
  }

  return (
    <div className="pointer-events-none relative h-full w-full">
      <Picture
        src={primaryImage}
        alt={product.name}
        sizes={sizes}
        className="h-full w-full flex items-center justify-center overflow-hidden"
        imgClassName="h-full w-full object-contain"
        loading={loading}
        fetchPriority={fetchPriority}
        decoding={decoding}
      />
      <div
        className={`absolute inset-0 h-full w-full ${hoverBackdropClass} opacity-0 transition-opacity duration-200 ease-out ${
          secondLoaded ? "group-hover:opacity-100" : ""
        }`}
      >
        <img
          ref={secondImgRef}
          src={secondaryImage}
          alt={`${product.name} — alternate view`}
          sizes={sizes}
          className="h-full w-full object-contain"
          loading={loading}
          decoding="async"
          onLoad={() => setSecondLoaded(true)}
          onError={() => setSecondFailed(true)}
        />
      </div>
    </div>
  );
}

export function ProductCard({ p: initialP, view = "grid", priority = false }: { p: Product; view?: "grid" | "list"; priority?: boolean }) {
  useRegion(); // Subscribe to region/currency changes for instant re-render
  const { wishlist, toggleWishlist, addToCart, isAdmin } = useShop();
  const { getById } = useCatalog();
  const p = getById(initialP.id) ?? initialP;
  const wished = wishlist.includes(p.id);
  const [showSizes, setShowSizes] = useState(false);
  const quickAdd = () => {
    if (p.sizes.length > 1) {
      setShowSizes(true);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("overlay-change", { detail: { open: true } }));
      }
    } else {
      const size = p.sizes[0];
      const maxStock = p.stockBySize?.[size] !== undefined ? p.stockBySize[size] : p.stock;
      addToCart({ id: p.id, qty: 1, size, color: p.colors[0] }, maxStock);
    }
  };
  
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [sizeError, setSizeError] = useState(false);

  const selectedSizeStock = selectedSize
    ? p.stockBySize?.[selectedSize] !== undefined
      ? p.stockBySize[selectedSize]
      : p.stock
    : null;

  const closeSizeModal = () => {
    setShowSizes(false);
    setSelectedSize(null);
    setSizeError(false);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("overlay-change", { detail: { open: false } }));
    }
  };
  
  const handleSizeAdd = (s: string) => {
    const maxStock = p.stockBySize?.[s] !== undefined ? p.stockBySize[s] : p.stock;
    addToCart({ id: p.id, qty: 1, size: s, color: p.colors[0] }, maxStock);
    setShowSizes(false);
    setSelectedSize(null);
  };

  const displayName = formatCardTitle(p.name);

  if (view === "list") {
    return (
      <div className="group relative flex gap-4 rounded-none border border-[#d2cfca] bg-[#eceae7] p-3 transition-colors hover:border-[#151919] sm:gap-6 sm:p-4 font-sans">
        <Link
          to="/product/$id"
          params={{ id: p.id }}
          className="relative aspect-square w-28 shrink-0 overflow-hidden rounded-none bg-[#f3f2ef] sm:w-40 flex items-center justify-center p-2.5"
        >
          <ProductCardMedia
            product={p}
            sizes={LIST_SIZES}
            loading="eager"
            fetchPriority="high"
            hoverBackdropClass="bg-[#f3f2ef]"
            singleImageHoverClass="lg:group-hover:scale-105"
          />
        </Link>
        <div className="flex min-w-0 flex-1 flex-col justify-between">
          <div>
            <div className="text-[9.5px] font-medium uppercase tracking-[0.26em] text-[#565957]">
              {p.team || p.tag}
            </div>
            <Link
              to="/product/$id"
              params={{ id: p.id }}
              className="mt-1 block truncate text-[15px] font-medium tracking-[-0.01em] text-[#151919] hover:opacity-70 transition-opacity"
            >
              {displayName}
            </Link>
            {(p.rating > 0 || p.reviews > 0) && (
              <div className="mt-1 flex items-center gap-1 text-xs text-[#565957]">
                <Star className="h-3 w-3 fill-[#151919] text-[#151919]" />
                <span className="text-[#151919] font-medium">{p.rating}</span>
                <span>({p.reviews})</span>
              </div>
            )}
          </div>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-baseline gap-2">
              <span className="text-sm font-medium text-[#151919]">{formatINR(p.price)}</span>
              {p.compareAt && p.compareAt > p.price && (
                <span className="text-[11px] text-[#565957] line-through">{formatINR(p.compareAt)}</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {!isAdmin && (
                <button
                  onClick={() => toggleWishlist(p.id)}
                  aria-label="Wishlist"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[#d2cfca] bg-[#eceae7] text-[#151919] hover:border-[#151919] transition-colors cursor-pointer"
                >
                  <Heart className={`h-3.5 w-3.5 ${wished ? "fill-[#151919]" : ""}`} />
                </button>
              )}
              {!isAdmin && (
                <button
                  onClick={(e) => { e.preventDefault(); quickAdd(); }}
                  className="inline-flex h-8 items-center gap-1 rounded-full bg-[#151919] px-3.5 text-[10px] font-medium uppercase tracking-[0.14em] text-[#eceae7] hover:opacity-85 transition-opacity cursor-pointer"
                >
                  <Plus className="h-3 w-3" /> Add
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="group relative bg-[#eceae7] rounded-none border border-[#d2cfca] hover:border-[#151919] p-2.5 sm:p-3 flex flex-col justify-between transition-colors duration-200 font-sans">
        {/* Product Image Box */}
        <div className="relative aspect-[4/5] w-full overflow-hidden rounded-none bg-[#f3f2ef] flex items-center justify-center">
          <Link
            to="/product/$id"
            params={{ id: p.id }}
            preload="intent"
            className="absolute inset-0 h-full w-full flex items-center justify-center p-1"
          >
            <ProductCardMedia
              product={p}
              sizes={GRID_SIZES}
              loading={priority ? "eager" : "lazy"}
              fetchPriority={priority ? "high" : "auto"}
              decoding="async"
              hoverBackdropClass="bg-[#f3f2ef]"
            />
          </Link>
          
          {/* Top Left Discount Badge */}
          {p.compareAt && p.compareAt > p.price && (
            <span className="absolute left-2 top-2 z-10 bg-[#151919] px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.14em] text-[#eceae7] pointer-events-none">
              −{Math.round((1 - p.price / p.compareAt) * 100)}%
            </span>
          )}

          {/* Top Right Hairline Round Wishlist Button */}
          {!isAdmin && (
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                toggleWishlist(p.id);
              }}
              className="absolute right-2 top-2 z-20 flex h-8 w-8 items-center justify-center bg-[#eceae7]/92 border border-[#d2cfca] transition-colors hover:border-[#151919] cursor-pointer"
              aria-label="Wishlist"
            >
              <Heart className={`h-3.5 w-3.5 ${wished ? "fill-[#151919] text-[#151919]" : "text-[#151919]"}`} />
            </button>
          )}

          {/* Bottom Right Hairline Round Bag Button */}
          {!isAdmin && (
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                quickAdd();
              }}
              className="absolute right-2 bottom-2 z-20 flex h-8 w-8 items-center justify-center bg-[#151919] text-[#eceae7] hover:bg-[#4f7fae] transition-colors cursor-pointer"
              aria-label="Quick add"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Card Body */}
        <div className="flex flex-col items-start text-left px-0.5 pt-3 pb-1 w-full">
          {/* Team Label */}
          {p.team && (
            <div className="text-[9.5px] font-medium uppercase tracking-[0.26em] text-[#565957] mb-1 truncate w-full">
              {p.team}
            </div>
          )}

          {/* Title */}
          <div className="w-full h-9 sm:h-10 flex items-start justify-start overflow-hidden">
            <Link
              to="/product/$id"
              params={{ id: p.id }}
              className="text-[13px] font-medium tracking-[-0.01em] text-[#151919] hover:opacity-70 transition-opacity text-left w-full leading-[1.3]"
              style={{
                display: "-webkit-box",
                WebkitLineClamp: 2,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
                wordBreak: "break-word",
              }}
              title={p.name}
            >
              {displayName}
            </Link>
          </div>

          {/* Pricing Hierarchy */}
          <div className="flex items-baseline gap-2 mt-1.5">
            <span className="text-sm font-medium text-[#151919] tracking-[-0.01em] leading-none">
              {formatINR(p.price)}
            </span>
            {p.compareAt && p.compareAt > p.price && (
              <span className="text-[11px] text-[#565957] line-through font-normal leading-none">
                {formatINR(p.compareAt)}
              </span>
            )}
          </div>
        </div>
      </div>
    {/* QUICK ADD MODAL */}
      {showSizes &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 p-4 animate-in fade-in duration-200"
            onClick={(e) => {
              e.preventDefault();
              closeSizeModal();
            }}
          >
            <div
              className="w-full max-w-sm bg-[#eceae7] text-[#151919] font-sans shadow-2xl overflow-hidden relative animate-in zoom-in-95 duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between p-5 pb-3">
                <h2 className="text-[21px] font-bold">Select size</h2>
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    closeSizeModal();
                  }}
                  className="text-[#151919] hover:opacity-70 p-1 cursor-pointer"
                  aria-label="Close"
                >
                  <X className="h-5 w-5 stroke-[2.5]" />
                </button>
              </div>

              <div className="p-5 pt-3">
                <div className="group flex gap-4">
                  <div className="w-[100px] h-[100px] shrink-0 bg-[#e3e0dc] overflow-hidden">
                    <ProductCardMedia
                      product={p}
                      sizes="100px"
                      loading="eager"
                      fetchPriority="high"
                      hoverBackdropClass="bg-[#e3e0dc]"
                    />
                  </div>
                  <div className="flex flex-col text-[14px] leading-tight">
                    <span className="font-bold mb-1">{p.name}</span>
                    <span className="text-[#565957] mb-1.5">
                      Size: {selectedSize ?? "Select below"}
                    </span>
                    <div className="flex items-baseline flex-wrap gap-1.5 font-sans">
                      <span className="font-bold text-[#151919]">{formatINR(p.price)}</span>
                      {p.compareAt && p.compareAt > p.price && (
                        <>
                          <span className="text-[13px] text-[#7a7c7b] line-through">
                            {formatINR(p.compareAt)}
                          </span>
                          <span className="text-[12px] font-bold text-[#4f7fae]">
                            Save {Math.round((1 - p.price / p.compareAt) * 100)}%
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="text-[12px] font-bold text-[#565957] uppercase tracking-wider shrink-0">
                      Select Size
                    </div>
                    {sizeError && !selectedSize ? (
                      <span className="text-[12px] font-semibold text-[#4f7fae]">
                        Please select a size
                      </span>
                    ) : selectedSizeStock !== null ? (
                      <span
                        className={`text-[12px] text-right leading-none ${
                          selectedSizeStock <= 0
                            ? "font-medium text-[#7a7c7b]"
                            : selectedSizeStock <= 3
                              ? "font-bold text-[#4f7fae]"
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
                      gridTemplateColumns: `repeat(${Math.min(Math.max(p.sizes.length, 1), 6)}, minmax(0, 1fr))`,
                    }}
                  >
                    {p.sizes.map((s) => {
                      const sizeStock = p.stockBySize?.[s];
                      const isOos = (sizeStock !== undefined ? sizeStock : p.stock) <= 0;
                      return (
                        <button
                          key={s}
                          onClick={(e) => {
                            e.preventDefault();
                            if (!isOos) {
                              setSelectedSize(s);
                              setSizeError(false);
                            }
                          }}
                          disabled={isOos}
                          className={`h-10 w-full flex items-center justify-center border text-[13px] font-bold transition-colors cursor-pointer ${
                            isOos
                              ? "border-[#d2cfca] text-gray-300 line-through cursor-not-allowed bg-[#e3e0dc]/55"
                              : selectedSize === s
                                ? "border-[#181818] bg-[#151919] text-white"
                                : sizeError
                                  ? "border-[#4f7fae] text-[#151919] bg-[#eceae7] hover:border-[#151919]"
                                  : "border-[#b8b5b0] text-[#151919] bg-[#eceae7] hover:border-[#151919]"
                          }`}
                        >
                          {s}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-4">
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      if (selectedSize) {
                        handleSizeAdd(selectedSize);
                        setSizeError(false);
                        if (typeof window !== "undefined") {
                          window.dispatchEvent(new CustomEvent("overlay-change", { detail: { open: false } }));
                        }
                      } else {
                        setSizeError(true);
                      }
                    }}
                    className="kb-btn kb-btn-solid w-full h-[50px] justify-center"
                  >
                    <span>{selectedSize ? `Add to Cart - ${selectedSize}` : "Select a size to add"}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

function IconBtn({
  children,
  onClick,
  active,
  label,
}: {
  children: React.ReactNode;
  onClick: (e: React.MouseEvent) => void;
  active?: boolean;
  label: string;
}) {
  return (
    <button
      aria-label={label}
      onClick={onClick}
      className={`flex h-7 w-7 sm:h-9 sm:w-9 items-center justify-center rounded-full border transition ${active ? "border-foreground bg-foreground text-background" : "border-border bg-background text-foreground hover:border-foreground"}`}
    >
      {children}
    </button>
  );
}
