import { useMemo, useState } from "react";
import { X, Ruler } from "lucide-react";

const SIZE_ORDER = ["S", "M", "L", "XL", "XXL"] as const;

export function SizeFinderModal({
  open,
  onClose,
  isPlayerVersion,
  availableSizes,
  onSelectSize,
}: {
  open: boolean;
  onClose: () => void;
  isPlayerVersion?: boolean;
  availableSizes?: string[];
  onSelectSize: (size: string) => void;
}) {
  const [tab, setTab] = useState<"finder" | "chart">("finder");
  const [heightCm, setHeightCm] = useState(175);
  const [weightKg, setWeightKg] = useState(72);
  const [fit, setFit] = useState<"slim" | "regular" | "oversized">("regular");

  const recommended = useMemo(() => {
    // Base sizing score from height & weight (matches standard S=38", M=40", L=42", XL=44", XXL=46")
    let idx = 1; // M
    if (weightKg < 60 && heightCm < 170) idx = 0; // S
    else if (weightKg < 68 && heightCm < 176) idx = 1; // M
    else if (weightKg < 78 && heightCm < 183) idx = 2; // L
    else if (weightKg < 90 && heightCm < 190) idx = 3; // XL
    else idx = 4; // XXL

    // Player Version fits slimmer -> suggest +1 size unless user wants slim
    if (isPlayerVersion && fit !== "slim") idx = Math.min(4, idx + 1);
    if (fit === "oversized") idx = Math.min(4, idx + 1);
    if (fit === "slim" && !isPlayerVersion) idx = Math.max(0, idx - 1);

    const pick = SIZE_ORDER[idx];
    if (availableSizes && availableSizes.length > 0 && !availableSizes.includes(pick)) {
      return availableSizes[Math.min(availableSizes.length - 1, Math.max(0, idx))] || pick;
    }
    return pick;
  }, [heightCm, weightKg, fit, isPlayerVersion, availableSizes]);

  if (!open) return null;

  return (
    <div
      id="size-guide-modal"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md bg-[#eceae7] text-[#151919] border border-[#d2cfca] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#d2cfca]">
          <div className="flex items-center gap-2">
            <Ruler className="h-4 w-4" />
            <h3 className="text-sm font-bold uppercase tracking-[0.18em]">Size Guide &amp; Finder</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close size guide"
            className="p-1.5 hover:bg-[#e3e0dc] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 border-b border-[#d2cfca]">
          <button
            type="button"
            onClick={() => setTab("finder")}
            className={`py-2.5 text-[11px] font-bold uppercase tracking-[0.16em] cursor-pointer transition-colors ${
              tab === "finder" ? "bg-[#151919] text-[#eceae7]" : "text-[#565957] hover:text-[#151919]"
            }`}
          >
            Quick Size Finder
          </button>
          <button
            type="button"
            onClick={() => setTab("chart")}
            className={`py-2.5 text-[11px] font-bold uppercase tracking-[0.16em] cursor-pointer transition-colors ${
              tab === "chart" ? "bg-[#151919] text-[#eceae7]" : "text-[#565957] hover:text-[#151919]"
            }`}
          >
            Size Chart (in)
          </button>
        </div>

        {tab === "finder" ? (
          <div className="p-5 space-y-4">
            {isPlayerVersion && (
              <p className="text-[11px] font-medium bg-[#e3e0dc] border border-[#d2cfca] px-3 py-2 text-[#151919]">
                Player Version kit detected — we automatically adjust for its slimmer athletic cut.
              </p>
            )}

            <div>
              <div className="flex justify-between text-[11px] font-bold uppercase tracking-wider mb-1.5">
                <span>Height</span>
                <span className="font-mono">{heightCm} cm ({Math.floor(heightCm / 30.48)}&apos;{Math.round((heightCm % 30.48) / 2.54)}&quot;)</span>
              </div>
              <input
                type="range"
                min={150}
                max={200}
                value={heightCm}
                onChange={(e) => setHeightCm(Number(e.target.value))}
                className="w-full accent-[#151919]"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] font-bold uppercase tracking-wider mb-1.5">
                <span>Weight</span>
                <span className="font-mono">{weightKg} kg</span>
              </div>
              <input
                type="range"
                min={42}
                max={120}
                value={weightKg}
                onChange={(e) => setWeightKg(Number(e.target.value))}
                className="w-full accent-[#151919]"
              />
            </div>

            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider mb-2">Preferred Fit</div>
              <div className="grid grid-cols-3 gap-2">
                {(["slim", "regular", "oversized"] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setFit(opt)}
                    className={`py-2 text-[11px] font-bold uppercase tracking-wider border cursor-pointer ${
                      fit === opt
                        ? "border-[#151919] bg-[#151919] text-[#eceae7]"
                        : "border-[#d2cfca] bg-[#f4f3f1] text-[#151919] hover:border-[#151919]"
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            <div className="border border-[#151919]/25 bg-[#e3e0dc]/70 p-4 flex items-center justify-between gap-4">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#565957]">
                  Recommended Size
                </div>
                <div className="text-3xl font-display font-bold text-[#151919] mt-0.5">{recommended}</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onSelectSize(recommended);
                  onClose();
                }}
                className="bg-[#151919] text-[#eceae7] px-5 py-2.5 text-xs font-bold uppercase tracking-[0.14em] cursor-pointer hover:bg-[#151919]/90"
              >
                Select {recommended}
              </button>
            </div>
          </div>
        ) : (
          <div className="p-5">
            <p className="text-xs text-[#565957] mb-4">
              Measurements in inches. For Player Version kits, go one size up if you prefer a relaxed fit.
            </p>
            <div className="border border-[#d2cfca] overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-[#e3e0dc] text-[#565957]">
                  <tr>
                    <th className="py-2.5 px-4 text-left text-[10px] font-bold uppercase tracking-widest">Size</th>
                    <th className="py-2.5 px-4 text-left text-[10px] font-bold uppercase tracking-widest">Chest</th>
                    <th className="py-2.5 px-4 text-left text-[10px] font-bold uppercase tracking-widest">Length</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#d2cfca]">
                  <tr><td className="py-2.5 px-4 font-bold">S</td><td className="py-2.5 px-4 text-[#565957]">38&quot;</td><td className="py-2.5 px-4 text-[#565957]">27&quot;</td></tr>
                  <tr><td className="py-2.5 px-4 font-bold">M</td><td className="py-2.5 px-4 text-[#565957]">40&quot;</td><td className="py-2.5 px-4 text-[#565957]">28&quot;</td></tr>
                  <tr><td className="py-2.5 px-4 font-bold">L</td><td className="py-2.5 px-4 text-[#565957]">42&quot;</td><td className="py-2.5 px-4 text-[#565957]">29&quot;</td></tr>
                  <tr><td className="py-2.5 px-4 font-bold">XL</td><td className="py-2.5 px-4 text-[#565957]">44&quot;</td><td className="py-2.5 px-4 text-[#565957]">30&quot;</td></tr>
                  <tr><td className="py-2.5 px-4 font-bold">XXL</td><td className="py-2.5 px-4 text-[#565957]">46&quot;</td><td className="py-2.5 px-4 text-[#565957]">31&quot;</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
