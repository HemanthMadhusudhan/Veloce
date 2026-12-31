import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Package, Check, ShieldCheck, Truck, Banknote } from "lucide-react";
import { SiteChrome } from "@/components/chrome";
import { MYSTERY_BOXES, type MysteryBoxDef } from "@/lib/addons";
import { useShop } from "@/lib/store";
import { formatINR } from "@/lib/format";
import { toast } from "sonner";
import { trackAddToCart } from "@/components/Analytics";

export const Route = createFileRoute("/mystery-box")({
  head: () => ({
    meta: [
      { title: "Mystery Football Jersey Box & 2-Kit Bundle | Veloce Wear" },
      {
        name: "description",
        content:
          "Unbox surprise club & retro football jerseys from ₹799, or grab the 2-Jersey Matchday Bundle for ₹1,499. Exclude rival clubs. Free shipping & COD India.",
      },
      { property: "og:title", content: "Mystery Football Jersey Box & Bundle | Veloce Wear" },
      {
        property: "og:description",
        content: "Surprise club & retro football jersey boxes from ₹799 with free shipping & COD across India.",
      },
      { property: "og:url", content: "https://velocewear.shop/mystery-box" },
      { property: "og:image", content: "https://velocewear.shop/og-image.jpg" },
    ],
  }),
  component: MysteryBoxPage,
});

function BoxCard({ box }: { box: MysteryBoxDef }) {
  const { addToCart } = useShop();
  const [size, setSize] = useState("L");
  const [avoidNote, setAvoidNote] = useState("");

  const handleAdd = () => {
    const cleanNote = avoidNote.trim().slice(0, 40);
    addToCart(
      {
        id: box.id,
        qty: 1,
        size,
        color: cleanNote ? `Avoid: ${cleanNote}` : "Surprise Edition",
        name: box.name,
        image: box.image,
        price: box.price,
        compareAt: box.compareAt,
      },
      99,
    );
    trackAddToCart({ id: box.id, name: box.name, price: box.price, qty: 1, category: "mystery-box" });
    toast.success(`${box.name} (Size ${size}) added to bag!`);
  };

  return (
    <article className="border border-[#d2cfca] bg-[#f4f3f1] flex flex-col">
      <div className="relative aspect-[4/5] bg-[#eceae7] overflow-hidden flex items-center justify-center p-4">
        <img
          src={box.image}
          alt={box.name}
          className="h-full w-full object-contain"
        />
        <span className="absolute top-3 left-3 bg-[#151919] text-[#eceae7] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.16em]">
          {box.badge}
        </span>
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2">
          <h2 className="font-display text-2xl font-bold text-[#151919] leading-tight">{box.name}</h2>
          <p className="text-xs text-[#565957] leading-relaxed">{box.description}</p>
          <div className="flex items-baseline gap-2.5 pt-1">
            <span className="font-mono text-2xl font-bold text-[#151919]">{formatINR(box.price)}</span>
            <span className="font-mono text-xs text-[#7a7c7b] line-through">{formatINR(box.compareAt)}</span>
          </div>
          <ul className="space-y-1.5 pt-2 text-xs text-[#3f4240]">
            {box.highlights.map((h) => (
              <li key={h} className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5 text-[#0fa958] shrink-0" />
                <span>{h}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-3 pt-2 border-t border-[#d2cfca]">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#565957] mb-2">
              Select Size
            </div>
            <div className="flex flex-wrap gap-2">
              {box.sizes.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSize(s)}
                  className={`h-9 min-w-[44px] px-2.5 text-xs font-bold border cursor-pointer ${
                    size === s
                      ? "border-[#151919] bg-[#151919] text-[#eceae7]"
                      : "border-[#d2cfca] bg-[#eceae7] text-[#151919] hover:border-[#151919]"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-[0.18em] text-[#565957] mb-1.5">
              Clubs to Avoid (optional)
            </label>
            <input
              type="text"
              value={avoidNote}
              onChange={(e) => setAvoidNote(e.target.value)}
              maxLength={40}
              placeholder="e.g. No Chelsea / PSG"
              className="w-full h-9 border border-[#d2cfca] bg-[#eceae7] px-3 text-xs outline-none focus:border-[#151919]"
            />
          </div>

          <button
            type="button"
            onClick={handleAdd}
            className="w-full h-11 bg-[#151919] text-[#eceae7] text-xs font-bold uppercase tracking-[0.18em] hover:bg-[#151919]/90 transition-colors cursor-pointer"
          >
            Add Box to Bag · {formatINR(box.price)}
          </button>
        </div>
      </div>
    </article>
  );
}

function MysteryBoxPage() {
  return (
    <SiteChrome>
      <div className="w-full bg-[#eceae7] text-[#151919] pb-20">
        <div className="border-b border-[#151919]/15 py-6 sm:py-8">
          <div className="mx-auto max-w-7xl px-5 sm:px-6 space-y-2">
            <nav aria-label="Breadcrumb" className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#565957] flex items-center gap-2">
              <Link to="/" className="hover:text-[#151919]">Home</Link>
              <span>/</span>
              <span className="text-[#151919]">Mystery Boxes &amp; Bundles</span>
            </nav>
            <div className="flex items-center gap-2.5 pt-1">
              <Package className="h-6 w-6 text-[#151919]" />
              <h1 className="bk text-3xl sm:text-5xl tracking-[-0.03em] leading-none">
                Mystery Jersey Boxes &amp; Bundles
              </h1>
            </div>
            <p className="max-w-2xl text-xs sm:text-sm text-[#565957] leading-relaxed">
              Curated surprise football jerseys packed in your exact size. Pick a single Club Kit box, a Retro Icon drop, or our best-value 2-Jersey Matchday Bundle — guaranteed zero duplicates.
            </p>
          </div>
        </div>

        <div className="mx-auto max-w-7xl px-5 sm:px-6 pt-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {MYSTERY_BOXES.map((box) => (
              <BoxCard key={box.id} box={box} />
            ))}
          </div>

          <div className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-[#d2cfca] pt-8 text-xs text-[#565957]">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 text-[#151919] shrink-0" />
              <span>Every box holds match-grade kits — no dead stock.</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Truck className="h-4 w-4 text-[#151919] shrink-0" />
              <span>Free express shipping across India (4–5 days).</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Banknote className="h-4 w-4 text-[#151919] shrink-0" />
              <span>COD available (₹80 advance) &amp; 5% OFF prepaid.</span>
            </div>
          </div>
        </div>
      </div>
    </SiteChrome>
  );
}
