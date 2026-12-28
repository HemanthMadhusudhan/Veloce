import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Search,
  ArrowRight,
  ArrowLeft,
  Check,
  RotateCcw,
  Shirt,
  Type,
  ShoppingBag,
} from "lucide-react";
import { SiteChrome } from "@/components/chrome";
import { useCatalog } from "@/lib/catalog-store";
import { usePlayerVersions } from "@/lib/player-versions";
import { useRegion } from "@/lib/region";
import { useShop } from "@/lib/store";
import { formatINR } from "@/lib/format";
import type { Product } from "@/lib/catalog";

export const Route = createFileRoute("/customised")({
  head: () => ({
    meta: [
      { title: "Custom Football Jerseys — Name & Number Print | Veloce Wear" },
      {
        name: "description",
        content:
          "Personalise any eligible football, World Cup or cricket jersey with custom name and number printing. Free express shipping & COD across India.",
      },
      {
        property: "og:title",
        content: "Custom Football Jerseys — Name & Number Print | Veloce Wear",
      },
      {
        property: "og:description",
        content: "Personalise football, World Cup & cricket jerseys with custom name and number printing. Free shipping across India.",
      },
      { property: "og:image", content: "https://velocewear.shop/og-image.jpg" },
      {
        property: "og:url",
        content: "https://velocewear.shop/customised",
      },
      { name: "twitter:title", content: "Custom Football Jerseys — Name & Number Print | Veloce Wear" },
      { name: "twitter:image", content: "https://velocewear.shop/og-image.jpg" },
    ],
  }),
  component: CustomisedPage,
});

const PRINT_FEE = 100;

type PrintInk = {
  id: "white" | "black" | "gold" | "silver";
  label: string;
  swatch: string;
};

const PRINT_INKS: PrintInk[] = [
  { id: "white", label: "Match White", swatch: "#f7f6f2" },
  { id: "black", label: "Obsidian Black", swatch: "#16181a" },
  { id: "gold", label: "Metallic Gold", swatch: "#d4a63a" },
  { id: "silver", label: "Chrome Silver", swatch: "#cfd4da" },
];

const SPORT_TABS = [
  { id: "all", label: "All Kits" },
  { id: "football", label: "Football" },
  { id: "cricket", label: "Cricket" },
  { id: "worldcup", label: "World Cup" },
] as const;

const STEPS = [
  { num: 1 as const, label: "Choose Jersey", icon: Shirt },
  { num: 2 as const, label: "Name & Number", icon: Type },
  { num: 3 as const, label: "Preview & Bag", icon: ShoppingBag },
];

function isPlayerVersionProduct(product: Product, playerVersionIdSet: Set<string>): boolean {
  if (playerVersionIdSet.has(product.id)) return true;
  const lower = (product.name || "").toLowerCase();
  return (
    lower.includes("player version") ||
    lower.includes("player edition") ||
    lower.includes("player issue")
  );
}

function guessDefaultInk(name: string): PrintInk["id"] {
  const lower = name.toLowerCase();
  if (
    lower.includes("white") ||
    lower.includes("cream") ||
    lower.includes("ivory") ||
    lower.includes("yellow") ||
    lower.includes("light blue") ||
    lower.includes("sky")
  ) {
    return "black";
  }
  return "white";
}

function JerseyStage({
  product,
  showBack,
  setShowBack,
  customName,
  customNumber,
  ink,
  large = false,
  onReset,
}: {
  product: Product;
  showBack: boolean;
  setShowBack: (v: boolean) => void;
  customName: string;
  customNumber: string;
  ink: PrintInk;
  large?: boolean;
  onReset?: () => void;
}) {
  const hasBackImage = (product.images?.length || 0) > 1;
  const imgSrc =
    product.images?.[showBack && hasBackImage ? 1 : 0] ||
    product.images?.[0] ||
    "/products/standardized/arsenal-home-player-version-26-27-main.webp";

  const cleanName = customName.trim().toUpperCase();
  const cleanNumber = customNumber.replace(/\D/g, "").slice(0, 2);
  const hasPrint = cleanName.length > 0 || cleanNumber.length > 0;

  return (
    <div className={`w-full ${large ? "max-w-[580px] mx-auto" : ""} space-y-3`}>
      <div className="relative w-full aspect-[4/5] sm:aspect-square bg-[#f3f2ef] flex items-center justify-center overflow-hidden p-3">
        <img
          src={imgSrc}
          alt={product.name}
          className="w-full h-full object-contain select-none pointer-events-none"
        />

        {/* View Label */}
        <div className="absolute top-3.5 left-3.5 z-10 bg-[#eceae7]/90 border border-[#d2cfca] px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.22em] text-[#151919]">
          {showBack && hasBackImage ? "Back View" : "Front View"}
        </div>

        {hasBackImage && (
          <div className="absolute bottom-3.5 left-3.5 z-10 flex items-center gap-1 bg-[#eceae7]/92 border border-[#d2cfca] p-1">
            <button
              type="button"
              onClick={() => setShowBack(false)}
              className={`px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] cursor-pointer transition-colors ${
                !showBack
                  ? "bg-[#151919] text-[#eceae7]"
                  : "text-[#565957] hover:text-[#151919]"
              }`}
            >
              Front
            </button>
            <button
              type="button"
              onClick={() => setShowBack(true)}
              className={`px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] cursor-pointer transition-colors ${
                showBack
                  ? "bg-[#151919] text-[#eceae7]"
                  : "text-[#565957] hover:text-[#151919]"
              }`}
            >
              Back
            </button>
          </div>
        )}

        {hasPrint && onReset && (
          <button
            type="button"
            onClick={onReset}
            className="absolute bottom-3.5 right-3.5 z-10 inline-flex items-center gap-1.5 bg-[#eceae7]/92 border border-[#d2cfca] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#151919] hover:border-[#151919] cursor-pointer transition-colors"
          >
            <RotateCcw className="h-3 w-3" />
            Clear
          </button>
        )}
      </div>

      {/* Separate Print Spec Strip (no text overlaid on the jersey photo) */}
      <div className="flex items-center justify-between gap-4 border border-[#d2cfca] bg-[#e3e0dc]/40 px-4 py-3">
        <div className="min-w-0">
          <div className="text-[9px] uppercase tracking-[0.22em] text-[#565957]">
            Requested Back Print
          </div>
          <div className="mt-0.5 text-[15px] sm:text-[17px] font-bold uppercase tracking-[0.08em] text-[#151919] truncate">
            {hasPrint
              ? `${cleanName || "PLAYER"}${cleanNumber ? `  #${cleanNumber}` : ""}`
              : "Not entered yet"}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span
            className="h-4 w-4 rounded-full border border-[#b8b5b0]"
            style={{ backgroundColor: ink.swatch }}
            title={ink.label}
          />
          <span className="text-[10px] uppercase tracking-[0.16em] text-[#565957] hidden sm:inline">
            {ink.label}
          </span>
        </div>
      </div>
    </div>
  );
}

function CustomisedPage() {
  const { products } = useCatalog();
  const { playerVersionIds } = usePlayerVersions();
  const { showCricket } = useRegion();
  const { addToCart } = useShop();

  const playerVersionIdSet = useMemo(
    () => new Set(playerVersionIds || []),
    [playerVersionIds],
  );

  const visibleSportTabs = useMemo(
    () => (showCricket ? SPORT_TABS : SPORT_TABS.filter((tab) => tab.id !== "cricket")),
    [showCricket],
  );

  const customisableProducts = useMemo(
    () =>
      products.filter(
        (p) =>
          !isPlayerVersionProduct(p, playerVersionIdSet) &&
          (showCricket || p.category !== "cricket"),
      ),
    [products, playerVersionIdSet, showCricket],
  );

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [sport, setSport] = useState<(typeof SPORT_TABS)[number]["id"]>("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [customName, setCustomName] = useState("");
  const [customNumber, setCustomNumber] = useState("");
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [sizeError, setSizeError] = useState(false);
  const [nameError, setNameError] = useState(false);
  const [showBack, setShowBack] = useState(true);
  const [inkOverride, setInkOverride] = useState<PrintInk["id"] | null>(null);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return customisableProducts.filter((p) => {
      if (sport !== "all" && p.category !== sport) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.team || "").toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [customisableProducts, sport, query]);

  const activeProduct = useMemo(() => {
    if (selectedId) {
      const found = customisableProducts.find((p) => p.id === selectedId);
      if (found) return found;
    }
    return customisableProducts[0] || null;
  }, [customisableProducts, selectedId]);

  const effectiveInkId = inkOverride ?? guessDefaultInk(activeProduct?.name || "");
  const effectiveInk = PRINT_INKS.find((k) => k.id === effectiveInkId) || PRINT_INKS[0];

  const cleanName = customName.trim().toUpperCase();
  const cleanNumber = customNumber.replace(/\D/g, "").slice(0, 2);
  const hasCustomPrint = cleanName.length > 0 || cleanNumber.length > 0;

  const activeStock =
    activeProduct && selectedSize
      ? activeProduct.stockBySize?.[selectedSize] !== undefined
        ? activeProduct.stockBySize[selectedSize]
        : activeProduct.stock
      : null;

  const printCharge = hasCustomPrint ? PRINT_FEE : 0;
  const totalPrice = (activeProduct?.price || 0) + printCharge;

  const pickJerseyAndContinue = (id: string) => {
    setSelectedId(id);
    setSelectedSize(null);
    setSizeError(false);
    setInkOverride(null);
    setShowBack(true);
    setStep(2);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goToStep = (next: 1 | 2 | 3) => {
    if (next === 2 && !activeProduct) return;
    if (next === 3) {
      if (!activeProduct) return;
      if (!hasCustomPrint) {
        setNameError(true);
        return;
      }
    }
    setStep(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleAddCustomised = () => {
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
        customName: cleanName || (cleanNumber ? "PLAYER" : undefined),
        customNumber: cleanNumber || undefined,
      },
      maxStock,
    );

    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 2000);
  };

  return (
    <SiteChrome>
      <div className="min-h-[calc(100svh-70px)] w-full bg-[#eceae7] text-[#151919] pt-2 sm:pt-4 pb-16">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#d2cfca]">
            <div>
              <div className="kb-label mb-2">
                <span className="kb-square" />
                <span>Veloce Custom Studio</span>
              </div>
              <h1 className="bk text-[30px] sm:text-[46px] tracking-[-0.03em] leading-none text-[#151919]">
                Customised Jerseys
              </h1>
            </div>
            <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#565957]">
              Custom Print: <span className="text-[#151919] font-semibold">+{formatINR(PRINT_FEE)}</span>
            </div>
          </div>

          {/* 3-Step Progress Stepper */}
          <nav
            aria-label="Customisation steps"
            className="grid grid-cols-3 gap-2 sm:gap-4 py-6 border-b border-[#d2cfca]"
          >
            {STEPS.map((s) => {
              const Icon = s.icon;
              const isCurrent = step === s.num;
              const isDone = step > s.num;
              const isClickable =
                s.num === 1 ||
                (s.num === 2 && Boolean(activeProduct)) ||
                (s.num === 3 && Boolean(activeProduct) && hasCustomPrint);

              return (
                <button
                  key={s.num}
                  type="button"
                  disabled={!isClickable}
                  onClick={() => isClickable && goToStep(s.num)}
                  className={`group flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-2 sm:gap-3 py-3 px-2 sm:px-4 border transition-all ${
                    isCurrent
                      ? "border-[#151919] bg-[#151919] text-[#eceae7]"
                      : isDone
                        ? "border-[#151919]/40 bg-[#e3e0dc]/80 text-[#151919] hover:border-[#151919]"
                        : "border-[#d2cfca] bg-transparent text-[#565957]"
                  } ${isClickable ? "cursor-pointer" : "cursor-not-allowed opacity-60"}`}
                >
                  <span
                    className={`h-6 w-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                      isCurrent
                        ? "bg-[#eceae7] text-[#151919]"
                        : isDone
                          ? "bg-[#151919] text-[#eceae7]"
                          : "border border-[#b8b5b0] text-[#565957]"
                    }`}
                  >
                    {isDone ? <Check className="h-3.5 w-3.5" /> : s.num}
                  </span>
                  <div className="text-center sm:text-left min-w-0">
                    <div className="hidden sm:block text-[9px] uppercase tracking-[0.22em] opacity-75">
                      Step {s.num}
                    </div>
                    <div className="flex items-center gap-1.5 text-[10px] sm:text-[12px] font-semibold uppercase tracking-[0.12em] truncate">
                      <Icon className="hidden md:block h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{s.label}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </nav>

          {/* ================================================================
              STEP 1: CHOOSE JERSEY
             ================================================================ */}
          {step === 1 && (
            <section className="pt-8 space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h2 className="text-[18px] sm:text-[22px] font-medium tracking-[-0.02em] text-[#151919]">
                    Step 1 — Choose your jersey
                  </h2>
                  <p className="text-[13px] text-[#565957] mt-1">
                    Select any eligible kit below (Player Version kits are excluded).
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-5">
                  {visibleSportTabs.map((tab) => {
                    const active = sport === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setSport(tab.id)}
                        className={`text-[11px] font-semibold uppercase tracking-[0.18em] pb-1 cursor-pointer transition-colors ${
                          active
                            ? "text-[#151919] border-b-2 border-[#151919]"
                            : "text-[#565957] hover:text-[#151919]"
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="relative max-w-[460px]">
                <Search className="h-4 w-4 text-[#565957] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search club, country, or kit name..."
                  className="w-full h-12 pl-11 pr-4 bg-transparent border border-[#d2cfca] focus:border-[#151919] outline-none text-[13px] text-[#151919] placeholder:text-[#7a7c7b]"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-5">
                {filteredProducts.map((p) => {
                  const isSelected = selectedId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => pickJerseyAndContinue(p.id)}
                      className={`group text-left flex flex-col border transition-all cursor-pointer ${
                        isSelected
                          ? "border-[#151919] bg-[#e3e0dc]"
                          : "border-[#d2cfca] bg-transparent hover:border-[#151919]"
                      }`}
                    >
                      <div className="relative aspect-[4/5] w-full bg-[#f3f2ef] overflow-hidden flex items-center justify-center p-1.5">
                        <img
                          src={p.images?.[0]}
                          alt={p.name}
                          loading="lazy"
                          className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                        />
                        <span className="absolute bottom-2.5 right-2.5 bg-[#151919] text-[#eceae7] text-[9px] font-semibold uppercase tracking-[0.18em] px-2.5 py-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          Customise →
                        </span>
                      </div>

                      <div className="p-3 sm:p-3.5 flex-1 flex flex-col justify-between gap-2">
                        <div>
                          <div className="text-[9px] uppercase tracking-[0.2em] text-[#565957] truncate">
                            {p.team || p.category}
                          </div>
                          <div className="mt-1 text-[12px] sm:text-[13px] font-medium text-[#151919] line-clamp-2 leading-snug">
                            {p.name}
                          </div>
                        </div>
                        <div className="flex items-baseline gap-2">
                          <span className="font-mono text-[13px] font-semibold text-[#151919]">
                            {formatINR(p.price)}
                          </span>
                          {p.compareAt && p.compareAt > p.price && (
                            <span className="font-mono text-[11px] text-[#7a7c7b] line-through">
                              {formatINR(p.compareAt)}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {filteredProducts.length === 0 && (
                <div className="py-16 text-center text-[14px] text-[#565957]">
                  No jerseys matched &ldquo;{query}&rdquo;. Try another club or country.
                </div>
              )}
            </section>
          )}

          {/* ================================================================
              STEP 2: NAME & NUMBER
             ================================================================ */}
          {step === 2 && activeProduct && (
            <section className="pt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
              <div className="lg:col-span-6">
                <JerseyStage
                  product={activeProduct}
                  showBack={showBack}
                  setShowBack={setShowBack}
                  customName={customName}
                  customNumber={customNumber}
                  ink={effectiveInk}
                  onReset={() => {
                    setCustomName("");
                    setCustomNumber("");
                    setNameError(false);
                  }}
                />
                <p className="mt-2.5 text-[11px] text-[#565957]">
                  Name &amp; number are custom-printed to match matchday club typography before dispatch.
                </p>
              </div>

              <div className="lg:col-span-6 space-y-6">
                <div>
                  <div className="text-[10px] uppercase tracking-[0.24em] text-[#565957]">
                    Step 2 of 3 · {activeProduct.team || activeProduct.category}
                  </div>
                  <h2 className="mt-1 text-[24px] sm:text-[28px] font-medium tracking-[-0.02em] text-[#151919] leading-tight">
                    Enter your name &amp; number
                  </h2>
                  <p className="mt-1.5 text-[13px] text-[#565957]">
                    Customising <span className="text-[#151919] font-medium">{activeProduct.name}</span>
                  </p>
                </div>

                {nameError && !hasCustomPrint && (
                  <div className="border border-[#b42318]/40 bg-[#b42318]/5 px-4 py-2.5 text-[12px] font-medium text-[#b42318]">
                    Please enter a name or jersey number to continue.
                  </div>
                )}

                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="step2-name"
                      className="block text-[10px] font-semibold uppercase tracking-[0.22em] text-[#151919] mb-2"
                    >
                      Player Name (max 14 characters)
                    </label>
                    <input
                      id="step2-name"
                      type="text"
                      maxLength={14}
                      value={customName}
                      onChange={(e) => {
                        setCustomName(e.target.value.toUpperCase());
                        setNameError(false);
                      }}
                      placeholder="E.G. RONALDO"
                      className="w-full h-13 bg-transparent border border-[#d2cfca] focus:border-[#151919] outline-none px-4 text-[16px] font-bold uppercase tracking-[0.14em] text-[#151919] placeholder:text-[#7a7c7b]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="step2-number"
                      className="block text-[10px] font-semibold uppercase tracking-[0.22em] text-[#151919] mb-2"
                    >
                      Jersey Number (0–99)
                    </label>
                    <input
                      id="step2-number"
                      type="text"
                      inputMode="numeric"
                      maxLength={2}
                      value={customNumber}
                      onChange={(e) => {
                        setCustomNumber(e.target.value.replace(/\D/g, "").slice(0, 2));
                        setNameError(false);
                      }}
                      placeholder="07"
                      className="w-full h-13 bg-transparent border border-[#d2cfca] focus:border-[#151919] outline-none px-4 text-[20px] font-black tracking-[0.08em] text-[#151919] placeholder:text-[#7a7c7b]"
                    />
                  </div>

                  <div className="pt-1">
                    <div className="flex items-center justify-between mb-2.5">
                      <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#151919]">
                        Preferred Print Colour
                      </span>
                      <span className="text-[11px] text-[#565957]">{effectiveInk.label}</span>
                    </div>
                    <div className="flex items-center gap-3" role="radiogroup" aria-label="Preferred print colour">
                      {PRINT_INKS.map((ink) => {
                        const active = effectiveInk.id === ink.id;
                        return (
                          <button
                            key={ink.id}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => setInkOverride(ink.id)}
                            title={ink.label}
                            className={`h-8 w-8 rounded-full border border-[#b8b5b0] cursor-pointer transition-transform ${
                              active
                                ? "ring-2 ring-[#151919] ring-offset-2 ring-offset-[#eceae7] scale-105"
                                : "hover:scale-105"
                            }`}
                            style={{ backgroundColor: ink.swatch }}
                          />
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="border-t border-b border-[#d2cfca] py-4 space-y-1.5 text-[13px]">
                  <div className="flex justify-between text-[#565957]">
                    <span>Jersey Price</span>
                    <span className="font-mono text-[#151919]">{formatINR(activeProduct.price)}</span>
                  </div>
                  <div className="flex justify-between text-[#565957]">
                    <span>Custom Name &amp; Number Print</span>
                    <span className="font-mono text-[#151919]">+{formatINR(PRINT_FEE)}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-[#d2cfca]/70 text-[15px] font-semibold text-[#151919]">
                    <span>Total</span>
                    <span className="font-mono">{formatINR(activeProduct.price + PRINT_FEE)}</span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    onClick={() => goToStep(1)}
                    className="h-12 px-5 border border-[#d2cfca] hover:border-[#151919] text-[11px] font-semibold uppercase tracking-[0.2em] text-[#151919] inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Change Jersey
                  </button>

                  <button
                    type="button"
                    onClick={() => goToStep(3)}
                    className="kb-btn kb-btn-solid flex-1 h-12 px-7 justify-center"
                  >
                    <span>Review &amp; Add to Cart</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* ================================================================
              STEP 3: REVIEW & ADD TO CART
             ================================================================ */}
          {step === 3 && activeProduct && (
            <section className="pt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
              <div className="lg:col-span-6">
                <JerseyStage
                  product={activeProduct}
                  showBack={showBack}
                  setShowBack={setShowBack}
                  customName={customName}
                  customNumber={customNumber}
                  ink={effectiveInk}
                  large
                />
              </div>

              <div className="lg:col-span-6 space-y-6">
                <div>
                  <div className="text-[10px] uppercase tracking-[0.24em] text-[#565957]">
                    Step 3 of 3 · Final Review
                  </div>
                  <h2 className="mt-1 text-[26px] sm:text-[32px] font-medium tracking-[-0.025em] text-[#151919] leading-tight">
                    {activeProduct.name}
                  </h2>
                </div>

                <div className="bg-[#e3e0dc]/60 border border-[#d2cfca] p-5 space-y-3 text-[13px]">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#565957]">
                    Your Custom Print Details
                  </div>
                  <div className="grid grid-cols-2 gap-4 pt-1">
                    <div>
                      <div className="text-[10px] uppercase tracking-[0.18em] text-[#565957]">Name</div>
                      <div className="mt-0.5 text-[16px] font-bold uppercase tracking-[0.08em] text-[#151919]">
                        {cleanName || "—"}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase tracking-[0.18em] text-[#565957]">Number</div>
                      <div className="mt-0.5 text-[16px] font-bold text-[#151919]">
                        #{cleanNumber || "—"}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase tracking-[0.18em] text-[#565957]">Print Colour</div>
                      <div className="mt-0.5 text-[13px] font-medium text-[#151919] flex items-center gap-2">
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-[#b8b5b0] inline-block"
                          style={{ backgroundColor: effectiveInk.swatch }}
                        />
                        {effectiveInk.label}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase tracking-[0.18em] text-[#565957]">Club / Sport</div>
                      <div className="mt-0.5 text-[13px] font-medium text-[#151919]">
                        {activeProduct.team || activeProduct.category}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#151919]">
                      Select Size
                    </span>
                    {sizeError && !selectedSize ? (
                      <span className="text-[11px] font-semibold text-[#b42318]">
                        Please choose a size
                      </span>
                    ) : activeStock !== null ? (
                      <span
                        className={`text-[11px] font-medium ${
                          activeStock <= 0
                            ? "text-[#7a7c7b]"
                            : activeStock <= 3
                              ? "text-[#b42318]"
                              : "text-[#565957]"
                        }`}
                      >
                        {activeStock <= 0
                          ? "Out of stock"
                          : activeStock <= 3
                            ? `Hurry — only ${activeStock} left`
                            : `${activeStock} in stock`}
                      </span>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {activeProduct.sizes.map((s) => {
                      const sStock = activeProduct.stockBySize?.[s];
                      const isOos = (sStock !== undefined ? sStock : activeProduct.stock) <= 0;
                      const active = selectedSize === s;
                      return (
                        <button
                          key={s}
                          type="button"
                          disabled={isOos}
                          onClick={() => {
                            setSelectedSize(s);
                            setSizeError(false);
                          }}
                          className={`kb-pill min-w-[54px] px-4 ${active ? "on" : ""} ${isOos ? "opacity-35 line-through cursor-not-allowed" : ""}`}
                        >
                          {s}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="border-t border-b border-[#d2cfca] py-4 space-y-1.5 text-[13px]">
                  <div className="flex justify-between text-[#565957]">
                    <span>{activeProduct.name}</span>
                    <span className="font-mono text-[#151919]">{formatINR(activeProduct.price)}</span>
                  </div>
                  <div className="flex justify-between text-[#565957]">
                    <span>
                      Custom Print ({cleanName || "PLAYER"}
                      {cleanNumber ? ` #${cleanNumber}` : ""})
                    </span>
                    <span className="font-mono text-[#151919]">+{formatINR(printCharge)}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-[#d2cfca]/70 text-[18px] font-semibold text-[#151919]">
                    <span>Total</span>
                    <span className="font-mono">{formatINR(totalPrice)}</span>
                  </div>
                </div>

                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={handleAddCustomised}
                    className="kb-btn kb-btn-solid w-full h-14 px-8 justify-center"
                  >
                    {addedFeedback ? (
                      <span className="inline-flex items-center gap-2">
                        <Check className="h-4 w-4" />
                        <span>Added Customised Jersey to Bag</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-2">
                        <ShoppingBag className="h-4 w-4" />
                        <span>Add to Cart — {formatINR(totalPrice)}</span>
                      </span>
                    )}
                  </button>

                  <div className="flex items-center justify-between gap-4 pt-1">
                    <button
                      type="button"
                      onClick={() => goToStep(2)}
                      className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#565957] hover:text-[#151919] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Edit Name &amp; Number
                    </button>

                    <button
                      type="button"
                      onClick={() => goToStep(1)}
                      className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#565957] hover:text-[#151919] cursor-pointer underline underline-offset-4"
                    >
                      Change Jersey
                    </button>
                  </div>

                  <div className="pt-2 text-center">
                    <Link
                      to="/product/$id"
                      params={{ id: activeProduct.id }}
                      className="text-[10px] uppercase tracking-[0.22em] text-[#565957] hover:text-[#151919]"
                    >
                      View full product specs →
                    </Link>
                  </div>
                </div>
              </div>
            </section>
          )}
        </div>
      </div>
    </SiteChrome>
  );
}
