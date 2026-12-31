import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { PackageSearch, Loader2, CheckCircle2, Truck, Clock, XCircle } from "lucide-react";
import { SiteChrome } from "@/components/chrome";
import { supabase } from "@/integrations/supabase/client";
import { formatINR } from "@/lib/format";

export const Route = createFileRoute("/track-order")({
  validateSearch: (search: Record<string, unknown>): { orderId?: string } => ({
    orderId: typeof search.orderId === "string" ? search.orderId : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Track Your Order | Veloce Wear" },
      {
        name: "description",
        content:
          "Track your Veloce Wear football jersey order using your Order ID and email or phone number. Live dispatch and delivery status.",
      },
      { property: "og:title", content: "Track Your Order | Veloce Wear" },
      { property: "og:url", content: "https://velocewear.shop/track-order" },
    ],
  }),
  component: TrackOrderPage,
});

type TrackResult = {
  order_id: string;
  status: string;
  created_at: string;
  total: number;
  payment_mode: string;
  city: string;
  items: { name: string; qty: number; size: string; patch?: string }[];
};

const STEPS = [
  { key: "pending", label: "Order Confirmed" },
  { key: "processing", label: "Packing & Printing" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
];

function getStepIndex(status: string): number {
  const s = status.toLowerCase();
  if (s === "delivered") return 3;
  if (s === "shipped") return 2;
  if (s === "processing") return 1;
  return 0;
}

function TrackOrderPage() {
  const search = Route.useSearch();
  const [orderRef, setOrderRef] = useState(search.orderId || "");
  const [contact, setContact] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TrackResult | null>(null);

  useEffect(() => {
    if (search.orderId) setOrderRef(search.orderId);
  }, [search.orderId]);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);

    if (orderRef.trim().length < 4 || contact.trim().length < 4) {
      setError("Enter both your Order ID (e.g. VEL-ABCD1234) and your email or phone number.");
      return;
    }

    setLoading(true);
    try {
      const { data, error: rpcErr } = await supabase.rpc("track_order_public", {
        p_order_ref: orderRef.trim(),
        p_contact: contact.trim(),
      });

      if (rpcErr) {
        if (rpcErr.code === "PGRST202" || rpcErr.code === "42883") {
          setError("Public tracking is being activated. Please run FEATURES_SETUP.sql in Supabase or sign in to view your orders.");
        } else {
          setError("Could not look up that order right now. Please try again.");
        }
        return;
      }

      if (!data) {
        setError("No matching order found. Double-check your Order ID and email/phone used at checkout.");
        return;
      }

      setResult(data as TrackResult);
    } catch {
      setError("Could not look up that order right now.");
    } finally {
      setLoading(false);
    }
  };

  const isCancelled = result?.status?.toLowerCase() === "cancelled";
  const stepIdx = result ? getStepIndex(result.status) : 0;

  return (
    <SiteChrome>
      <div className="mx-auto max-w-2xl px-5 sm:px-6 pt-6 sm:pt-10 pb-20">
        <div className="mb-8">
          <nav aria-label="Breadcrumb" className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#565957] flex items-center gap-2 mb-3">
            <Link to="/" className="hover:text-[#151919]">Home</Link>
            <span>/</span>
            <span className="text-[#151919]">Track Order</span>
          </nav>
          <div className="flex items-center gap-2.5">
            <PackageSearch className="h-6 w-6 text-[#151919]" />
            <h1 className="bk text-3xl sm:text-4xl tracking-[-0.03em] text-[#151919]">Track Your Order</h1>
          </div>
          <p className="mt-2 text-sm text-[#565957]">
            Enter the Order ID from your confirmation email along with your email or phone number.
          </p>
        </div>

        <form onSubmit={handleTrack} className="border border-[#d2cfca] bg-[#f4f3f1] p-5 sm:p-6 space-y-4">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-[0.18em] text-[#565957] mb-1.5">
              Order ID
            </label>
            <input
              type="text"
              value={orderRef}
              onChange={(e) => setOrderRef(e.target.value)}
              placeholder="e.g. VEL-A1B2C3D4"
              required
              className="w-full h-11 border border-[#d2cfca] bg-[#eceae7] px-3 text-sm font-mono uppercase outline-none focus:border-[#151919]"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-[0.18em] text-[#565957] mb-1.5">
              Email or Phone Number
            </label>
            <input
              type="text"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="Email or 10-digit mobile number"
              required
              className="w-full h-11 border border-[#d2cfca] bg-[#eceae7] px-3 text-sm outline-none focus:border-[#151919]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 bg-[#151919] text-[#eceae7] text-xs font-bold uppercase tracking-[0.18em] disabled:opacity-50 cursor-pointer inline-flex items-center justify-center gap-2"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Track Order
          </button>
          {error && <p className="text-xs font-medium text-[#b42318]">{error}</p>}
        </form>

        {result && (
          <div className="mt-8 border border-[#d2cfca] bg-[#e3e0dc]/60 p-5 sm:p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d2cfca] pb-4">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#565957]">Order</div>
                <div className="font-mono text-lg font-bold text-[#151919]">{result.order_id}</div>
              </div>
              <span
                className={`px-3 py-1 text-[11px] font-bold uppercase tracking-wider border ${
                  isCancelled
                    ? "border-[#b42318]/40 bg-[#b42318]/10 text-[#b42318]"
                    : "border-[#b8cfc4] bg-[#e2ece7] text-[#0fa958]"
                }`}
              >
                {result.status}
              </span>
            </div>

            {isCancelled ? (
              <div className="flex items-center gap-2.5 text-sm font-medium text-[#b42318]">
                <XCircle className="h-5 w-5 shrink-0" />
                <span>This order has been cancelled. Contact help@velocewear.shop if you have questions.</span>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {STEPS.map((st, idx) => {
                  const done = idx <= stepIdx;
                  return (
                    <div
                      key={st.key}
                      className={`border p-3 text-center ${
                        done ? "border-[#151919] bg-[#151919] text-[#eceae7]" : "border-[#d2cfca] bg-[#eceae7] text-[#7a7c7b]"
                      }`}
                    >
                      <div className="flex justify-center mb-1">
                        {done ? (
                          idx === 2 ? <Truck className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />
                        ) : (
                          <Clock className="h-4 w-4" />
                        )}
                      </div>
                      <div className="text-[10px] font-bold uppercase tracking-wider leading-tight">{st.label}</div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="space-y-2 border-t border-[#d2cfca] pt-4 text-xs">
              <div className="flex justify-between">
                <span className="text-[#565957]">Placed On</span>
                <span className="font-mono font-semibold text-[#151919]">
                  {new Date(result.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                </span>
              </div>
              {result.city && (
                <div className="flex justify-between">
                  <span className="text-[#565957]">Destination City</span>
                  <span className="font-semibold text-[#151919]">{result.city}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#565957]">Order Value</span>
                <span className="font-mono font-semibold text-[#151919]">{formatINR(Number(result.total || 0))}</span>
              </div>
            </div>

            {Array.isArray(result.items) && result.items.length > 0 && (
              <div className="border-t border-[#d2cfca] pt-4 space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#565957] mb-2">Items</div>
                {result.items.map((it, i) => (
                  <div key={i} className="flex justify-between text-xs">
                    <span className="text-[#151919] font-medium">
                      {it.name} {it.size ? `(${it.size})` : ""} {it.patch ? `· ${it.patch}` : ""}
                    </span>
                    <span className="font-mono text-[#565957]">× {it.qty}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <p className="mt-6 text-center text-xs text-[#565957]">
          Signed-in customer?{" "}
          <Link to="/profile" search={{ tab: "orders" }} className="font-bold text-[#151919] underline">
            View all orders in My Account
          </Link>
        </p>
      </div>
    </SiteChrome>
  );
}
