import { useState } from "react";
import { MapPin, Truck, Banknote, Loader2, CheckCircle2 } from "lucide-react";
import { useRegion } from "@/lib/region";
import { POSTAL_RULES, validatePostalCode, lookupPostalCode } from "@/lib/postal";

export function PincodeEstimator() {
  const { regionCode, isIndia } = useRegion();
  const rule = POSTAL_RULES[regionCode] || POSTAL_RULES.IN;
  const [code, setCode] = useState("");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    place: string;
    eta: string;
    shipping: string;
    cod: boolean;
  } | null>(null);

  const handleCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);

    const trimmed = code.trim();
    const validationErr = validatePostalCode(trimmed, regionCode);
    if (validationErr) {
      setError(validationErr);
      return;
    }

    setChecking(true);
    try {
      const info = await lookupPostalCode(trimmed, regionCode);
      const now = new Date();
      const addDays = (d: number) => {
        const copy = new Date(now);
        copy.setDate(copy.getDate() + d);
        return copy.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
      };
      const eta = isIndia ? `${addDays(4)} – ${addDays(6)}` : `${addDays(9)} – ${addDays(15)}`;
      const place = info ? [info.city, info.state].filter(Boolean).join(", ") : trimmed;
      setResult({
        place: place || trimmed,
        eta,
        shipping: isIndia ? "FREE Express Delivery" : "$2 USD Flat Tracked Shipping",
        cod: isIndia,
      });
    } catch {
      setError("Could not verify pincode right now. Please try again.");
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="mt-5 border border-[#d2cfca] bg-[#e3e0dc]/45 p-4">
      <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#151919] mb-2.5">
        <MapPin className="h-3.5 w-3.5" />
        <span>Check Delivery Date &amp; COD</span>
      </div>
      <form onSubmit={handleCheck} className="flex gap-2">
        <input
          type="text"
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            setError(null);
          }}
          placeholder={isIndia ? "Enter 6-digit pincode" : `Enter ${rule.label.toLowerCase()}`}
          maxLength={isIndia ? 6 : 12}
          className="flex-1 min-w-0 h-10 border border-[#d2cfca] bg-[#eceae7] px-3 text-xs font-medium text-[#151919] placeholder:text-[#7a7c7b] outline-none focus:border-[#151919]"
        />
        <button
          type="submit"
          disabled={checking || !code.trim()}
          className="h-10 px-4 bg-[#151919] text-[#eceae7] text-[11px] font-bold uppercase tracking-[0.14em] disabled:opacity-50 cursor-pointer inline-flex items-center gap-1.5 shrink-0"
        >
          {checking ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Check"}
        </button>
      </form>

      {error && <p className="mt-2 text-[11px] font-medium text-[#b42318]">{error}</p>}

      {result && (
        <div className="mt-3 space-y-1.5 text-[12px] text-[#151919]">
          <div className="flex items-center gap-1.5 font-semibold text-[#0fa958]">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            <span>Delivers to {result.place} by {result.eta}</span>
          </div>
          <div className="flex items-center gap-1.5 text-[#565957]">
            <Truck className="h-3.5 w-3.5 shrink-0" />
            <span>{result.shipping}</span>
          </div>
          {result.cod && (
            <div className="flex items-center gap-1.5 text-[#565957]">
              <Banknote className="h-3.5 w-3.5 shrink-0" />
              <span>Cash on Delivery available (₹80 advance)</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
