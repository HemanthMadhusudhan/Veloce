import { createFileRoute, Link, useNavigate, useLocation } from "@tanstack/react-router";
import {
  ShoppingBag, Trash2, ArrowLeft, Plus, Minus, Check,
  MapPin, CreditCard, ShieldCheck, ChevronDown, ChevronRight,
  Truck, Ticket, AlertCircle, Loader2, Sparkles, Wallet,
  Banknote, Heart, Percent, Info, Lock, RefreshCw, CheckCircle2,
  ShieldAlert
} from "lucide-react";
import { useState, useMemo, useEffect, useRef } from "react";
import { scrollToSection } from "@/lib/scroll";
import { useShop, type Order } from "@/lib/store";
import { useCatalog } from "@/lib/catalog-store";
import { computeCart } from "@/lib/pricing";
import { useRegion } from "@/lib/region";
import { pickRelatedProducts, useRecommendationSeed } from "@/lib/recommendations";
import { formatFlatShippingINR, formatINR, formatOrderTotal } from "@/lib/format";
import { getPatchFee } from "@/lib/addons";
import { trackBeginCheckout, trackPurchase } from "@/components/Analytics";
import { POSTAL_RULES, validatePostalCode, lookupPostalCode } from "@/lib/postal";
import { ProductCard, ProductCardMedia } from "@/components/ProductCard";
import { OrderReceiptPrinter } from "@/components/ReceiptPrinter";
import {
  createRazorpayOrder,
  verifyRazorpayPayment,
  type SpinTokenPayload,
} from "@/lib/razorpay";
import { CryptoGateway } from "@/components/CryptoGateway";
import { verifyCryptoTx, type CryptoCoin } from "@/lib/crypto";
import { INTL_SHIPPING_INR_BASE } from "@/lib/format";
import { useSalesOffers, type SaleOfferItem } from "@/lib/sales-offers";
import { useFestival } from "@/components/FestivalProvider";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { SiteChrome } from "@/components/chrome";

// Load Razorpay Checkout Script dynamically
const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    if (typeof window !== "undefined" && (window as any).Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

export const Route = createFileRoute("/checkout")({
  validateSearch: (search: Record<string, unknown>): { step?: string } => ({
    step: typeof search?.step === "string" ? search.step : undefined,
  }),
  head: () => ({ meta: [{ title: "Bag & Checkout — Veloce Wear" }] }),
  component: () => (
    <SiteChrome>
      <CheckoutPage />
    </SiteChrome>
  ),
});

function CheckoutPage() {
  const {
    cart, clearCart, placeOrder, userEmail, userId, updateProfile, profile,
    orders, updateQty, removeFromCart, addToCart, wishlist, toggleWishlist, addWalletBalance
  } = useShop();
  const { getById, products, deductStock } = useCatalog();
  const { region, regionCode, isIndia, showCricket } = useRegion();
  const postalRule = POSTAL_RULES[regionCode] || POSTAL_RULES.WORLD;
  const nav = useNavigate();
  const search = Route.useSearch() as { step?: string };

  // 4 steps synced with URL: "cart" | "select_address" | "address" | "payment"
  const step: "cart" | "select_address" | "address" | "payment" =
    search.step === "payment" ? "payment" :
      search.step === "select_address" ? "select_address" :
        search.step === "address" ? "address" : "cart";

  const setStep = (newStep: "cart" | "select_address" | "address" | "payment") => {
    nav({
      to: "/checkout",
      search: { step: newStep },
    });
  };

  const handleBack = () => {
    if (step === "payment") {
      setStep("select_address");
    } else if (step === "address") {
      setStep(hasStoredAddress ? "select_address" : "cart");
    } else if (step === "select_address") {
      setStep("cart");
    } else {
      window.history.back();
    }
  };

  // Scroll to top whenever step changes
  useEffect(() => {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  }, [step]);

  // Dual-Button Sync: Track in-page actual buttons across all checkout steps
  const [showStickyCart, setShowStickyCart] = useState(false);
  const [showStickyAddress, setShowStickyAddress] = useState(false);
  const [showStickyPayment, setShowStickyPayment] = useState(false);
  const [shippingInfoOpen, setShippingInfoOpen] = useState(false);

  // Dynamic estimated delivery date range (India: 4–5 days, International: 9–15 days)
  const estimatedDeliveryDate = useMemo(() => {
    const minDays = isIndia ? 4 : 9;
    const maxDays = isIndia ? 5 : 15;
    const start = new Date();
    start.setDate(start.getDate() + minDays);
    const end = new Date();
    end.setDate(end.getDate() + maxDays);
    const fmt = (d: Date) =>
      d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
    return `${fmt(start)} – ${fmt(end)}`;
  }, [isIndia]);

  const inlineProceedRef = useRef<HTMLButtonElement>(null);
  const inlineAddressProceedRef = useRef<HTMLButtonElement>(null);
  const inlinePaymentPayRef = useRef<HTMLButtonElement>(null);
  const cryptoSectionRef = useRef<HTMLDivElement>(null);
  const offersSectionRef = useRef<HTMLDivElement>(null);
  const promoMobileRef = useRef<HTMLDivElement>(null);
  const promoDesktopRef = useRef<HTMLDivElement>(null);
  const shippingInfoRef = useRef<HTMLDivElement>(null);

  // Cart Step Sync
  useEffect(() => {
    if (step !== "cart") {
      setShowStickyCart(false);
      return;
    }
    const el = inlineProceedRef.current;
    if (!el) {
      setShowStickyCart(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowStickyCart(!entry.isIntersecting);
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [step, cart.length]);

  // Address Step Sync
  useEffect(() => {
    if (step !== "select_address") {
      setShowStickyAddress(false);
      return;
    }
    const el = inlineAddressProceedRef.current;
    if (!el) {
      setShowStickyAddress(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowStickyAddress(!entry.isIntersecting);
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [step]);

  // Payment Step Sync
  useEffect(() => {
    if (step !== "payment") {
      setShowStickyPayment(false);
      return;
    }
    const el = inlinePaymentPayRef.current;
    if (!el) {
      setShowStickyPayment(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowStickyPayment(!entry.isIntersecting);
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [step]);

  // Address form fields
  const [pincode, setPincode] = useState("");
  const [houseNo, setHouseNo] = useState("");
  const [roadName, setRoadName] = useState("");
  const [cityName, setCityName] = useState("");
  const [stateName, setStateName] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [addressErrors, setAddressErrors] = useState<Record<string, string>>({});

  // Pincode detection states
  const [isDetectingPincode, setIsDetectingPincode] = useState(false);
  const [pincodeStatus, setPincodeStatus] = useState<"idle" | "detecting" | "valid" | "invalid">("idle");

  // Payment method: "prepaid" (UPI/Cards) | "wallet" | "cod" (India only) | "crypto"
  const [paymentOption, setPaymentOption] = useState<"prepaid" | "wallet" | "cod" | "crypto">("prepaid");
  const [cryptoCoin, setCryptoCoin] = useState<CryptoCoin>("USDT");
  const [cryptoTxid, setCryptoTxid] = useState("");
  const [cryptoVerifiedMsg, setCryptoVerifiedMsg] = useState<string | null>(null);
  const [cryptoErrorMsg, setCryptoErrorMsg] = useState<string | null>(null);
  const [cryptoVerifiedTxid, setCryptoVerifiedTxid] = useState<string | null>(null);

  // Address hydration guard so saved addresses aren't bounced to "address" before loading
  const [addressHydrated, setAddressHydrated] = useState(false);

  // Guard: International checkout is crypto-only (Razorpay international cards require IEC)
  useEffect(() => {
    if (!isIndia && paymentOption !== "crypto") {
      setPaymentOption("crypto");
    }
  }, [isIndia, paymentOption]);

  // Accordion states
  const [offersExpanded, setOffersExpanded] = useState(false);
  const [priceExpanded, setPriceExpanded] = useState(true);
  const [promoExpanded, setPromoExpanded] = useState(false);

  // Sales offers & coupons
  const { findCoupon } = useSalesOffers();
  const { activeFestival, checkFestivalCoupon } = useFestival();
  const [appliedCustomOffer, setAppliedCustomOffer] = useState<SaleOfferItem | null>(null);
  // Promo code
  const [appliedCoupon, setAppliedCoupon] = useState("");
  const [couponInput, setCouponInput] = useState("");

  const hasStoredAddress = Boolean(contactName?.trim() && contactPhone?.trim() && (postalRule.optional || pincode?.trim()) && (houseNo?.trim() || roadName?.trim()));

  const handleProceedFromCart = () => {
    if (!userId) {
      toast.error("Please log in to continue with your order");
      nav({ to: "/login", search: { redirect: "/checkout" } as any });
      return;
    }

    if (hasStoredAddress) {
      setStep("select_address");
    } else {
      setStep("address"); // Show address adding page first
    }
  };

  // Processing state
  const [isProcessing, setIsProcessing] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);

  const isFirstOrder = useMemo(() => orders.length === 0, [orders]);
  const customOfferForPricing = useMemo(() => {
    if (!appliedCustomOffer || (appliedCustomOffer.prepaidOnly && paymentOption === "cod")) return null;
    return {
      code: appliedCustomOffer.couponCode || "",
      discountType: appliedCustomOffer.discountType || "percentage",
      discountValue: appliedCustomOffer.discountValue || 0,
      maxDiscount: appliedCustomOffer.maxDiscount,
    };
  }, [appliedCustomOffer, paymentOption]);

  const totals = useMemo(
    () =>
      computeCart(
        cart,
        getById,
        appliedCoupon,
        isFirstOrder,
        customOfferForPricing,
        isIndia,
      ),
    [cart, getById, appliedCoupon, isFirstOrder, customOfferForPricing, isIndia],
  );

  const { lines, subtotal, discount, shipping, total } = totals;

  // Wallet balance
  const walletBalance = profile?.walletBalance ?? 0;

  // Prepaid 5% discount (applied when prepaid is chosen and no custom percentage coupon is active)
  const prepaidDiscount = paymentOption === "prepaid" && !appliedCustomOffer ? Math.round((subtotal - discount) * 0.05) : 0;

  // Wallet deduction
  const basePayable = Math.max(0, total - prepaidDiscount);
  const walletUsed = paymentOption === "wallet" ? Math.min(walletBalance, basePayable) : 0;

  // Final amount to pay
  const finalPayable = Math.max(0, basePayable - walletUsed);

  // Full price & savings breakdown for all Order Summary panels
  const mrpTotal = useMemo(
    () =>
      lines.reduce((sum, { item, product: p }) => {
        const customFee = (item.customName ? 100 : 0) + getPatchFee(item.patch);
        const unitMrp = (p.compareAt && p.compareAt > p.price ? p.compareAt : p.price) + customFee;
        return sum + unitMrp * item.qty;
      }, 0),
    [lines],
  );
  const productDiscount = Math.max(0, mrpTotal - subtotal);
  const itemCount = useMemo(() => lines.reduce((sum, l) => sum + l.item.qty, 0), [lines]);

  const renderOrderSummaryBreakdown = ({
    includePayment = false,
    totalLabel = "Total Payable",
  }: {
    includePayment?: boolean;
    totalLabel?: string;
  } = {}) => {
    const appliedPrepaid = includePayment && paymentOption === "prepaid" ? prepaidDiscount : 0;
    const appliedWallet = includePayment && paymentOption === "wallet" ? walletUsed : 0;
    const totalSavings = productDiscount + discount + appliedPrepaid;
    const payableAmount = includePayment ? finalPayable : total;

    return (
      <div className={`${includePayment ? "space-y-3 text-[14.5px]" : "space-y-2.5 text-[14px]"} font-semibold text-gray-700`}>
        {productDiscount > 0 && (
          <>
            <div className="flex justify-between">
              <span>Total MRP ({itemCount} {itemCount === 1 ? "item" : "items"})</span>
              <span className="font-mono text-[#565957] line-through">{formatINR(mrpTotal)}</span>
            </div>
            <div className="flex justify-between text-[#0fa958]">
              <span>Product Discount</span>
              <span className="font-mono font-bold">- {formatINR(productDiscount)}</span>
            </div>
          </>
        )}

        <div className="flex justify-between">
          <span>Bag Total ({itemCount} {itemCount === 1 ? "item" : "items"})</span>
          <span className="font-bold font-mono text-[#151919]">{formatINR(subtotal)}</span>
        </div>

        {(appliedCoupon || discount > 0) && (
          <div className="flex justify-between items-center gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span>Coupon</span>
              {appliedCoupon && (
                <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 bg-[#e2ece7] border border-[#b8cfc4] text-[#0fa958] truncate">
                  {appliedCoupon}
                </span>
              )}
            </div>
            <span className="font-mono font-bold text-[#0fa958] shrink-0">
              {discount > 0 ? `- ${formatINR(discount)}` : "Applied"}
            </span>
          </div>
        )}

        {appliedPrepaid > 0 && (
          <div className="flex justify-between text-[#0fa958] font-bold">
            <span>5% Prepaid Offer</span>
            <span className="font-mono">- {formatINR(appliedPrepaid)}</span>
          </div>
        )}

        {appliedWallet > 0 && (
          <div className="flex justify-between text-[#0fa958] font-bold">
            <span>Wallet Balance Applied</span>
            <span className="font-mono">- {formatINR(appliedWallet)}</span>
          </div>
        )}

        <div>
          <div className="flex justify-between">
            <div className="flex items-center gap-1.5">
              <span>Shipping Charges</span>
              <button
                type="button"
                onClick={() => {
                  const next = !shippingInfoOpen;
                  setShippingInfoOpen(next);
                  if (next) scrollToSection(shippingInfoRef.current, { offset: 96, delayMs: 50 });
                }}
                aria-label="Shipping charges details"
                aria-expanded={shippingInfoOpen}
                className="text-[#7a7c7b] hover:text-[#151919] transition-colors cursor-pointer p-0.5 -m-0.5"
              >
                <Info className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              {isIndia ? (
                <>
                  <span className="text-[#7a7c7b] line-through font-mono text-[13px]">₹99</span>
                  <span className="text-[#0fa958] font-bold">FREE</span>
                </>
              ) : (
                <span className="text-[#151919] font-mono font-bold">
                  {formatFlatShippingINR(region.shippingINR)}
                </span>
              )}
            </div>
          </div>
          {shippingInfoOpen && (
            <div ref={shippingInfoRef} className="mt-2 border border-[#d2cfca] bg-[#eceae7] p-3 text-[12px] font-medium text-[#565957] leading-relaxed">
              {isIndia ? (
                <>
                  <div className="font-bold text-[#151919] mb-0.5">Free Pan-India Express Shipping</div>
                  <p>The standard ₹99 delivery fee is waived on all India orders. Estimated delivery by {estimatedDeliveryDate}.</p>
                </>
              ) : (
                <>
                  <div className="font-bold text-[#151919] mb-0.5">Flat International Shipping ($2 USD)</div>
                  <p>{region.shippingNote}. Free shipping is available in India only.</p>
                </>
              )}
              <Link
                to="/info/$page"
                params={{ page: "shipping" }}
                className="inline-block mt-1.5 font-bold text-[#151919] underline hover:text-[#4f7fae]"
              >
                View Shipping Policy
              </Link>
            </div>
          )}
        </div>

        {includePayment && paymentOption === "cod" ? (
          <>
            <div className="border-t border-[#d2cfca] pt-2.5 flex justify-between items-center font-bold text-[15px] text-[#151919]">
              <span>COD Advance (Pay Now)</span>
              <span className="font-mono text-[#4f7fae]">₹80</span>
            </div>
            <div className="flex justify-between font-medium text-[#565957] text-[12.5px]">
              <span>Balance Due on Delivery</span>
              <span className="font-mono font-bold text-[#151919]">
                {formatINR(Math.max(0, subtotal - discount - 80))}
              </span>
            </div>
          </>
        ) : includePayment && paymentOption === "wallet" && finalPayable > 0 ? (
          <div className="border-t border-[#d2cfca] pt-2.5 flex justify-between items-center font-bold text-[16px] text-[#151919]">
            <span>Remaining via Razorpay</span>
            <span className="font-mono text-[#4f7fae]">{formatOrderTotal(finalPayable, shipping)}</span>
          </div>
        ) : (
          <div className="border-t border-[#d2cfca] pt-2.5 flex justify-between items-center font-bold text-[16px] text-[#151919]">
            <span>{totalLabel}</span>
            <span className="font-mono">
              {includePayment && paymentOption === "wallet" && finalPayable === 0
                ? `${formatFlatShippingINR(0)} (Wallet Paid)`
                : formatOrderTotal(payableAmount, shipping)}
            </span>
          </div>
        )}

        {totalSavings > 0 && (
          <div className="bg-[#e2ece7] border border-[#b8cfc4] px-3 py-1.5 text-[11.5px] font-bold text-[#0fa958] text-center">
            You save {formatINR(totalSavings)} on this order
          </div>
        )}
      </div>
    );
  };

  // Diverse, fresh recommendations per visitor & cart state (never repeating the same club)
  const cartRecKey = useMemo(() => cart.map((c) => c.id).sort().join("|") || "empty-cart", [cart]);
  const recSeed = useRecommendationSeed(cartRecKey);
  const relatedProducts = useMemo(() => {
    const inCartIds = new Set(cart.map((c) => c.id));
    const cartTeams = lines.map((l) => l.product.team || "").filter(Boolean);
    const cartCats = lines.map((l) => l.product.category).filter(Boolean);
    return pickRelatedProducts(products, {
      count: 4,
      excludeIds: inCartIds,
      preferCategories: cartCats,
      excludeTeams: cartTeams,
      showCricket,
      seed: recSeed,
      mixCategories: true,
    });
  }, [products, cart, lines, showCricket, recSeed]);

  // Load address from profile or localStorage on mount without overwriting user edits
  useEffect(() => {
    if (profile) {
      if (profile.fullName) setContactName((prev) => prev || profile.fullName || "");
      if (profile.phone) setContactPhone((prev) => prev || profile.phone || "");
      if (profile.addressLine1) setHouseNo((prev) => prev || profile.addressLine1 || "");
      if (profile.addressLine2) setRoadName((prev) => prev || profile.addressLine2 || "");
      if (profile.city) setCityName((prev) => prev || profile.city || "");
      if (profile.state) setStateName((prev) => prev || profile.state || "");
      if (profile.postalCode) setPincode((prev) => prev || profile.postalCode || "");
    } else {
      try {
        const saved = localStorage.getItem("veloce_shipping_address");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed.pincode) setPincode((prev) => prev || parsed.pincode);
          if (parsed.houseNo) setHouseNo((prev) => prev || parsed.houseNo);
          if (parsed.roadName) setRoadName((prev) => prev || parsed.roadName);
          if (parsed.cityName) setCityName((prev) => prev || parsed.cityName);
          if (parsed.stateName) setStateName((prev) => prev || parsed.stateName);
          if (parsed.contactName) setContactName((prev) => prev || parsed.contactName);
          if (parsed.contactPhone) setContactPhone((prev) => prev || parsed.contactPhone);
        }
      } catch {
        // ignore
      }
    }
    setAddressHydrated(true);
  }, [profile]);

  // Synchronize and clamp existing cart item quantities against current live stock
  useEffect(() => {
    cart.forEach((item) => {
      const prod = getById(item.id);
      if (prod) {
        const availableStock =
          prod.stockBySize?.[item.size] !== undefined
            ? prod.stockBySize[item.size]
            : (prod.stock ?? 10);
        if (availableStock > 0 && item.qty > availableStock) {
          updateQty(item.id, item.size, item.color, availableStock, availableStock);
          toast.info(
            `Adjusted ${prod.name} (Size: ${item.size}) quantity to available stock (${availableStock})`
          );
        }
      }
    });
  }, [cart, getById, updateQty]);

  // Auto-remove prepaid-only coupon if user switches to COD
  useEffect(() => {
    if (paymentOption === "cod" && appliedCustomOffer?.prepaidOnly) {
      toast.warning(`Coupon "${appliedCoupon}" was removed because it is only valid on Prepaid orders.`);
      setAppliedCoupon("");
      setAppliedCustomOffer(null);
    }
  }, [paymentOption, appliedCustomOffer, appliedCoupon]);

  // If user is on select_address after hydration with no stored address, show address form first
  useEffect(() => {
    if (addressHydrated && step === "select_address" && !hasStoredAddress) {
      setStep("address");
    }
  }, [addressHydrated, step, hasStoredAddress]);

  // Region-aware Postal / PIN / ZIP Code Auto-verification & City/State lookup
  useEffect(() => {
    const cleanPin = pincode.trim();
    if (!cleanPin) {
      setPincodeStatus("idle");
      return;
    }
    const validationErr = validatePostalCode(cleanPin, regionCode);
    if (validationErr) {
      setPincodeStatus("idle");
      return;
    }

    let cancelled = false;
    setIsDetectingPincode(true);
    setPincodeStatus("detecting");
    lookupPostalCode(cleanPin, regionCode)
      .then((res) => {
        if (cancelled || !res) return;
        if (res.valid) {
          if (res.city) setCityName(res.city);
          if (res.state) setStateName(res.state);
          setPincodeStatus("valid");
          setAddressErrors((prev) => {
            const copy = { ...prev };
            delete copy.pincode;
            return copy;
          });
        } else {
          setPincodeStatus("invalid");
        }
      })
      .catch(() => {
        if (!cancelled) setPincodeStatus("idle");
      })
      .finally(() => {
        if (!cancelled) setIsDetectingPincode(false);
      });

    return () => {
      cancelled = true;
    };
  }, [pincode, regionCode]);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) return;

    // 1. Check custom admin-configured sales & combo coupons
    const customOffer = findCoupon(code);
    if (customOffer) {
      // Rule A: Prepaid only restriction
      if (customOffer.prepaidOnly && paymentOption === "cod") {
        toast.error(`Coupon "${code}" is only valid on Prepaid (UPI / Cards) orders. Select UPI / Cards to use this coupon.`);
        return;
      }

      // Rule B: Once per account restriction
      if (customOffer.oncePerAccount) {
        if (!userId) {
          toast.error(`Coupon "${code}" is exclusive to registered accounts. Please sign in to apply.`, {
            action: {
              label: "Sign In",
              onClick: () => nav({ to: "/login", search: { redirect: "/checkout" } as any }),
            },
          });
          return;
        }

        // Check already loaded user orders
        const usedInLoadedOrders = (orders || []).some((o) => {
          if (o.status === "cancelled") return false;
          const ordCoupon = ((o.payment as any)?.coupon || (o.customer as any)?.coupon || "").trim().toUpperCase();
          return ordCoupon === code;
        });

        if (usedInLoadedOrders) {
          toast.error(`Coupon "${code}" has already been used on your account. Each account can only redeem this offer once.`);
          return;
        }

        // Live check against Supabase orders database table
        try {
          const { data: dbOrders } = await supabase
            .from("orders")
            .select("id, payment, customer, status")
            .eq("user_id", userId)
            .neq("status", "cancelled");

          const usedInDb = (dbOrders || []).some((o: any) => {
            const ordCoupon = (o.payment?.coupon || o.customer?.coupon || "").trim().toUpperCase();
            return ordCoupon === code;
          });

          if (usedInDb) {
            toast.error(`Coupon "${code}" has already been used on your account. Each account can only redeem this offer once.`);
            return;
          }
        } catch (dbErr) {
          console.warn("Coupon redemption check error:", dbErr);
        }
      }

      // Rule C: Minimum order subtotal check
      if (customOffer.minOrderValue && subtotal < customOffer.minOrderValue) {
        toast.error(`Minimum order amount for coupon "${code}" is ₹${customOffer.minOrderValue.toLocaleString("en-IN")}. Current bag total is ₹${subtotal.toLocaleString("en-IN")}.`);
        return;
      }

      setAppliedCoupon(code);
      setAppliedCustomOffer(customOffer);
      setCouponInput("");
      toast.success(`Coupon "${code}" applied: ${customOffer.discountType === "percentage" ? `${customOffer.discountValue}% OFF` : `₹${customOffer.discountValue} OFF`}!`);
      return;
    }

    // 2. Check automatic / admin-activated 7-day Festival coupon
    const festCheck = checkFestivalCoupon(code);
    if (festCheck.valid && festCheck.festival && festCheck.discountPercent) {
      const festOffer: SaleOfferItem = {
        id: `festival-${festCheck.festival.id}`,
        title: festCheck.festival.name,
        bannerText: festCheck.festival.headline,
        enabled: true,
        showInBanner: true,
        hasCoupon: true,
        couponCode: festCheck.festival.promoCode,
        discountType: "percentage",
        discountValue: festCheck.discountPercent,
        prepaidOnly: false,
        oncePerAccount: false,
        startsAt: Date.now(),
        endsAt: festCheck.endsAt ?? null,
        createdAt: Date.now(),
      };
      setAppliedCoupon(code);
      setAppliedCustomOffer(festOffer);
      setCouponInput("");
      toast.success(`${festCheck.festival.shortName} coupon "${code}" applied: Flat ${festCheck.discountPercent}% OFF!`);
      return;
    }
    if (festCheck.expiredOrInactive && festCheck.festival) {
      toast.error(`Festival coupon "${code}" is only valid during ${festCheck.festival.name} (7-day event).`);
      return;
    }

    // 3. Built-in legacy coupons
    if (code === "SAVE10" || code === "VELOCE500" || code === "FIRST10" || code === "MATCHDAY") {
      setAppliedCoupon(code);
      setAppliedCustomOffer(null);
      toast.success(`Coupon "${code}" applied successfully!`);
      setCouponInput("");
    } else {
      toast.error("Invalid coupon code");
    }
  };

  const handleSaveAddress = (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};
    const pinErr = validatePostalCode(pincode, regionCode);
    if (pinErr) errors.pincode = pinErr;
    else if (pincodeStatus === "invalid") errors.pincode = `Could not verify this ${postalRule.label} for ${region.label}`;
    if (!houseNo.trim()) errors.houseNo = isIndia ? "House / Flat / Building is required" : "Street address is required";
    if (isIndia && !roadName.trim()) errors.roadName = "Road / Area / Colony is required";
    if (!isIndia && !cityName.trim()) errors.cityName = "City is required";
    if (!contactName.trim()) errors.contactName = "Contact Name is required";
    const phoneDigits = contactPhone.replace(/\D/g, "");
    if (isIndia ? phoneDigits.length !== 10 : phoneDigits.length < 7 || phoneDigits.length > 15) {
      errors.contactPhone = isIndia
        ? "Enter a valid 10-digit mobile number"
        : "Enter a valid international phone number (7–15 digits)";
    }

    if (Object.keys(errors).length > 0) {
      setAddressErrors(errors);
      toast.error("Please fill in all required address fields");
      return;
    }

    try {
      localStorage.setItem("veloce_shipping_address", JSON.stringify({
        pincode, houseNo, roadName, cityName, stateName, contactName, contactPhone
      }));
    } catch (e) {
      // ignore
    }

    if (userId) {
      updateProfile({
        fullName: contactName,
        phone: contactPhone,
        addressLine1: houseNo,
        addressLine2: roadName,
        city: cityName,
        state: stateName,
        postalCode: pincode
      });
    }

    toast.success("Delivery address saved successfully");
    setStep("select_address");
  };

  // Shared order item builder & post-creation cleanup
  const buildRichOrderItems = () =>
    lines.map((l) => ({
      id: l.item.id,
      name: l.product?.name || "Veloce Matchday Kit",
      image: l.product?.images?.[0] || "https://velocewear.shop/logo.png",
      price: l.product?.price || 999,
      compareAt: l.product?.compareAt || l.product?.price || 999,
      qty: l.item.qty,
      size: l.item.size,
      color: l.item.color,
      customName: l.item.customName,
      customNumber: l.item.customNumber,
      patch: l.item.patch,
    }));

  const buildBaseCustomer = () => ({
    email: userEmail || "customer@velocewear.shop",
    name: contactName,
    phone: contactPhone,
    address: [houseNo, roadName].map((s) => s.trim()).filter(Boolean).join(", "),
    city: cityName,
    state: stateName,
    pincode: pincode,
    coupon: appliedCoupon || null,
  });

  const finalizeCreatedOrder = async (created: Order, successMessage: string) => {
    // Sync in-memory catalog stock immediately (Supabase was already updated inside placeOrder)
    try {
      await deductStock(
        lines.map((l) => ({
          id: l.product.id,
          size: l.item.size,
          qty: l.item.qty,
        })),
        { skipRemote: true },
      );
    } catch (stockDeductErr) {
      console.error("Failed to sync local stock:", stockDeductErr);
    }

    clearCart();
    setCompletedOrder(created);
    setIsProcessing(false);
    trackPurchase(created.id, created.total, itemCount);
    toast.success(successMessage);
  };

  // Domestic India Cash on Delivery (₹80 Razorpay advance, no extra form)
  const finishDomesticCodOrder = async (razorpayPaymentId: string) => {
    if (!razorpayPaymentId) {
      setIsProcessing(false);
      toast.error("Payment verification is required before creating an order.");
      return;
    }
    try {
      const created = await placeOrder({
        items: buildRichOrderItems(),
        subtotal,
        discount,
        shipping: 0,
        tax: 0,
        total: 80,
        customer: buildBaseCustomer(),
        payment: {
          method: "razorpay",
          vpa: "",
          txnId: razorpayPaymentId,
          mode: "cod",
          paidNow: 80,
          codDue: Math.max(0, subtotal - discount - 80),
          coupon: appliedCoupon || null,
          couponDiscount: discount,
        },
        status: "pending",
      });

      await finalizeCreatedOrder(created, "Order Placed Successfully!");
    } catch {
      setIsProcessing(false);
      toast.error("Failed to save order. Please check your connection.");
    }
  };

  const handlePlaceDomesticCodOrder = async () => {
    if (isProcessing) return;
    if (lines.length === 0) {
      toast.error("Your shopping bag is empty");
      return;
    }
    if (!contactName || !contactPhone || !pincode) {
      toast.error("Please provide your delivery address first");
      setStep("address");
      return;
    }
    if (!isIndia) {
      toast.error("Domestic COD is available within India only.");
      return;
    }

    setIsProcessing(true);
    try {
      const isLoaded = await loadRazorpayScript();
      if (!isLoaded) {
        toast.error("Payment gateway failed to load. Please check your internet connection.");
        setIsProcessing(false);
        return;
      }

      const advanceAmount = 80;
      const serverItems = lines.map((l) => ({
        id: l.product.id,
        qty: l.item.qty,
        customName: l.item.customName,
        patch: l.item.patch,
      }));
      const orderRes = await createRazorpayOrder({
        data: {
          mode: "cod",
          items: serverItems,
          isIndia: true,
          receipt: `rcpt_cod_${Date.now().toString(36)}`,
        },
      });
      if (!orderRes?.order_id) {
        throw new Error("Server did not return a payment order ID");
      }
      const authoritativePaise = orderRes.amount || advanceAmount * 100;

      const razorpayKey = import.meta.env.VITE_RAZORPAY_KEY_ID;
      if (!razorpayKey) {
        toast.error("Payment configuration missing. Please contact support.");
        setIsProcessing(false);
        return;
      }

      const razorpayInstance = new (window as any).Razorpay({
        key: razorpayKey,
        amount: authoritativePaise,
        currency: "INR",
        name: "Veloce Wear",
        description: "COD Advance Deposit (₹80)",
        image: "/logo.png",
        order_id: orderRes.order_id,
        handler: async function (response: any) {
          try {
            if (
              !response?.razorpay_order_id ||
              !response?.razorpay_payment_id ||
              !response?.razorpay_signature
            ) {
              throw new Error("Missing payment verification signature from Razorpay");
            }
            await verifyRazorpayPayment({
              data: {
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                expectedAmountPaise: authoritativePaise,
              },
            });
            await finishDomesticCodOrder(response.razorpay_payment_id);
          } catch (verifyErr) {
            console.error("Payment verification failed:", verifyErr);
            setIsProcessing(false);
            toast.error("Payment verification failed. If your money was deducted, please contact support.");
          }
        },
        prefill: {
          name: contactName,
          email: userEmail || "customer@velocewear.shop",
          contact: contactPhone,
        },
        theme: { color: "#151919" },
        modal: {
          ondismiss: function () {
            setIsProcessing(false);
            toast.error("Payment was cancelled");
          },
        },
      });

      razorpayInstance.on("payment.failed", function (response: any) {
        setIsProcessing(false);
        toast.error(response.error.description || "Payment failed. Please try again.");
      });
      razorpayInstance.open();
    } catch (e) {
      console.error("Domestic COD init failed:", e);
      setIsProcessing(false);
      toast.error("Could not initialize secure COD advance payment. Please try again.");
    }
  };

  const readSpinToken = (code?: string): SpinTokenPayload | null => {
    if (!code || typeof window === "undefined") return null;
    try {
      const raw = localStorage.getItem("veloce_last_prize");
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.code === code && parsed.sig && parsed.percent && parsed.exp) {
        return {
          code: String(parsed.code),
          label: String(parsed.label || ""),
          percent: Number(parsed.percent),
          exp: Number(parsed.exp),
          sig: String(parsed.sig),
        };
      }
    } catch {}
    return null;
  };

  const deductWalletAuthoritatively = async (amount: number, description: string): Promise<number> => {
    const { data: newBal, error } = await supabase.rpc("deduct_own_wallet", {
      p_amount: amount,
      p_description: description,
    });
    if (!error) {
      return Number(newBal ?? Math.max(0, walletBalance - amount));
    }
    // Temporary transition fallback before SECURITY_LOCKDOWN_RLS.sql is applied
    if (error.code === "PGRST202" || error.code === "42883") {
      if (!userId) throw new Error("Please sign in to use your wallet");
      const remainingWallet = Math.max(0, (walletBalance || 0) - amount);
      const { error: updErr } = await supabase
        .from("users")
        .update({ wallet_balance: remainingWallet })
        .eq("id", userId);
      if (updErr) throw updErr;
      await supabase.from("wallet_transactions").insert({
        user_id: userId,
        amount,
        type: "debit",
        description,
      });
      return remainingWallet;
    }
    throw error;
  };

  // ================================================================
  // PREPAID / WALLET / CRYPTO ORDER HANDLER
  // ================================================================
  const handlePlaceOrder = async () => {
    if (paymentOption === "cod") {
      await handlePlaceDomesticCodOrder();
      return;
    }

    if (isProcessing) return;

    if (lines.length === 0) {
      toast.error("Your shopping bag is empty");
      return;
    }

    if (!contactName || !contactPhone || (!postalRule.optional && !pincode)) {
      toast.error("Please provide your delivery address first");
      setStep("address");
      return;
    }

    // Check if wallet option was chosen with 0 balance
    if (paymentOption === "wallet" && walletBalance <= 0) {
      toast.error("Your wallet balance is ₹0. Please select UPI, Cards, Crypto or COD.");
      setPaymentOption("prepaid");
      return;
    }

    // SECURITY: Block crypto checkout completely unless TXID is verified on-chain
    if (paymentOption === "crypto") {
      const txidCandidate = (cryptoVerifiedTxid || cryptoTxid || "").trim();
      if (!cryptoVerifiedTxid || !txidCandidate) {
        const msg = `Please send ${cryptoCoin} and click "Verify TXID" to confirm your payment on-chain before placing the order.`;
        setCryptoErrorMsg(msg);
        toast.error(msg);
        return;
      }

      setIsProcessing(true);
      try {
        const expectedUsdNow = isIndia
          ? finalPayable * 0.012
          : Math.max(0, finalPayable - shipping) * 2 * 0.012 +
          INTL_SHIPPING_INR_BASE * 0.012;
        const serverItems = lines.map((l) => ({
          id: l.product.id,
          qty: l.item.qty,
          customName: l.item.customName,
          patch: l.item.patch,
        }));
        const { data: sessionData } = await supabase.auth.getSession();
        const recheck = await verifyCryptoTx({
          data: {
            coin: cryptoCoin,
            txid: txidCandidate,
            expectedUsd: expectedUsdNow,
            isIndia,
            items: serverItems,
            couponCode: appliedCoupon || undefined,
            accessToken: sessionData?.session?.access_token,
            spinToken: readSpinToken(appliedCoupon),
          },
        });
        if (!recheck.verified || !recheck.txid) {
          setCryptoVerifiedTxid(null);
          setCryptoVerifiedMsg(null);
          setCryptoErrorMsg(recheck.message || "On-chain verification failed.");
          toast.error(recheck.message || "Payment verification failed. Order was NOT placed.");
          setIsProcessing(false);
          return;
        }
        await finishOrder(recheck.txid, true);
      } catch (err: any) {
        setIsProcessing(false);
        toast.error(err?.message || "Could not verify crypto payment. Order was NOT placed.");
      }
      return;
    }

    setIsProcessing(true);

    try {
      const requiresRazorpay =
        paymentOption === "prepaid" || (paymentOption === "wallet" && finalPayable > 0);

      if (requiresRazorpay) {
        if (!isIndia) {
          toast.error("Card payments are temporarily unavailable outside India. Please pay via Cryptocurrency.");
          setPaymentOption("crypto");
          setIsProcessing(false);
          return;
        }

        const isLoaded = await loadRazorpayScript();
        if (!isLoaded) {
          toast.error("Payment gateway failed to load. Please check your internet connection.");
          setIsProcessing(false);
          return;
        }

        const amountToPay = finalPayable;
        if (!Number.isFinite(amountToPay) || amountToPay < 1) {
          toast.error("Invalid payable amount. Order cancelled.");
          setIsProcessing(false);
          return;
        }

        // FAIL-CLOSED: MUST obtain server-created Razorpay order_id with server-computed price
        const serverItems = lines.map((l) => ({
          id: l.product.id,
          qty: l.item.qty,
          customName: l.item.customName,
          patch: l.item.patch,
        }));
        const { data: sessionData } = await supabase.auth.getSession();
        const serverMode = paymentOption === "wallet" ? "wallet_split" : "prepaid";
        let razorpayOrderId = "";
        let authoritativePaise = Math.round(amountToPay * 100);
        try {
          const orderRes = await createRazorpayOrder({
            data: {
              mode: serverMode,
              items: serverItems,
              couponCode: appliedCoupon || undefined,
              isIndia: true,
              accessToken: sessionData?.session?.access_token,
              spinToken: readSpinToken(appliedCoupon),
              receipt: `rcpt_${Date.now().toString(36)}`,
            },
          });
          if (!orderRes?.order_id || !Number.isFinite(orderRes.amount)) {
            throw new Error("Server did not return a payment order ID");
          }
          razorpayOrderId = orderRes.order_id;
          authoritativePaise = Math.round(orderRes.amount);
        } catch (e: any) {
          console.error("Server order init failed:", e);
          toast.error("Could not initialize secure payment order. Please try again.");
          setIsProcessing(false);
          return;
        }

        const razorpayKey = import.meta.env.VITE_RAZORPAY_KEY_ID;
        if (!razorpayKey) {
          toast.error("Payment configuration missing. Please contact support.");
          setIsProcessing(false);
          return;
        }

        const paymentDescription =
          paymentOption === "wallet"
            ? `Remaining Balance (₹${Math.round(authoritativePaise / 100)}) [₹${walletUsed} Wallet Applied]`
            : "Jersey Order Payment";

        const options = {
          key: razorpayKey,
          amount: authoritativePaise,
          currency: "INR",
          name: "Veloce Wear",
          description: paymentDescription,
          image: "/logo.png",
          order_id: razorpayOrderId,
          handler: async function (response: any) {
            try {
              // FAIL-CLOSED: ALWAYS require & verify order_id, payment_id, AND HMAC signature
              if (
                !response?.razorpay_order_id ||
                !response?.razorpay_payment_id ||
                !response?.razorpay_signature
              ) {
                throw new Error("Missing payment verification signature from Razorpay");
              }
              await verifyRazorpayPayment({
                data: {
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                  expectedAmountPaise: authoritativePaise,
                },
              });
              await finishOrder(response.razorpay_payment_id, false);
            } catch (verifyErr) {
              console.error("Payment verification failed:", verifyErr);
              setIsProcessing(false);
              toast.error("Payment verification failed. If your money was deducted, please contact support.");
            }
          },
          prefill: {
            name: contactName,
            email: userEmail || "customer@velocewear.shop",
            contact: contactPhone
          },
          theme: {
            color: "#151919"
          },
          modal: {
            ondismiss: function () {
              setIsProcessing(false);
              toast.error("Payment was cancelled");
            }
          }
        };

        const razorpayInstance = new (window as any).Razorpay(options);
        razorpayInstance.on("payment.failed", function (response: any) {
          setIsProcessing(false);
          toast.error(response.error.description || "Payment failed. Please try again.");
        });

        try {
          razorpayInstance.open();
        } catch (err) {
          setIsProcessing(false);
          toast.error("Failed to open Razorpay payment window. Please try again.");
        }
      } else {
        // 100% Pure Wallet payment (ONLY allowed when server walletBalance >= basePayable AND isIndia)
        if (!isIndia || walletUsed < basePayable || finalPayable > 0) {
          setIsProcessing(false);
          toast.error("Insufficient wallet balance. Please complete payment first.");
          return;
        }
        try {
          const remaining = await deductWalletAuthoritatively(
            walletUsed,
            `Order Payment (Full wallet ₹${walletUsed})`,
          );
          updateProfile({ walletBalance: remaining });
        } catch (wErr: any) {
          setIsProcessing(false);
          toast.error(wErr?.message || "Wallet verification failed. Order was NOT placed.");
          return;
        }
        await finishOrder(`WALLET_${Date.now()}`, false, true);
      }
    } catch (err) {
      setIsProcessing(false);
      toast.error("Could not initialize order. Please try again.");
    }
  };

  const finishOrder = async (
    paymentId: string,
    cryptoServerVerified = false,
    walletAlreadyDeducted = false,
  ) => {
    // Defense-in-depth: never create an order without a verified payment ID
    if (!paymentId || (paymentOption === "crypto" && !cryptoServerVerified)) {
      setIsProcessing(false);
      toast.error("Payment verification is required before creating an order.");
      return;
    }
    try {
      const created = await placeOrder({
        items: buildRichOrderItems(),
        subtotal,
        discount: discount + prepaidDiscount,
        shipping: isIndia ? 0 : shipping,
        tax: 0,
        total: basePayable,
        customer: buildBaseCustomer(),
        payment: {
          method:
            paymentOption === "crypto"
              ? "crypto"
              : paymentOption === "wallet"
                ? "wallet"
                : "razorpay",
          vpa: paymentOption === "crypto" ? cryptoCoin : "",
          txnId: paymentId,
          mode: paymentOption === "wallet" ? "wallet" : "full",
          paidNow:
            paymentOption === "wallet" && finalPayable === 0 ? walletUsed : finalPayable,
          codDue: 0,
          coupon: appliedCoupon || null,
          couponDiscount: discount,
        },
        status: "pending",
      });

      // Deduct wallet balance for wallet-split orders (full-wallet orders already deducted atomically beforehand)
      if (paymentOption === "wallet" && walletUsed > 0 && userId && !walletAlreadyDeducted) {
        try {
          const remainingWallet = await deductWalletAuthoritatively(
            walletUsed,
            `Order Payment for #${created.id} (Wallet applied ₹${walletUsed})`,
          );
          updateProfile({ walletBalance: remainingWallet });
        } catch (wErr) {
          console.error("Wallet deduction error:", wErr);
        }
      }

      await finalizeCreatedOrder(
        created,
        paymentOption === "crypto"
          ? `Order confirmed! ${cryptoCoin} payment verified on-chain.`
          : "Order Placed Successfully!",
      );
    } catch {
      setIsProcessing(false);
      toast.error("Failed to save order. Please check your connection.");
    }
  };

  // When order is completed, auto scroll to top immediately and intercept browser back navigation
  useEffect(() => {
    if (!completedOrder) return;

    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;

    window.history.pushState({ orderDone: true }, "", window.location.href);

    const handlePopState = (event: PopStateEvent) => {
      event.preventDefault();
      setCompletedOrder(null);
      nav({ to: "/" });
    };

    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, [completedOrder, nav]);

  // Order Confirmed State - Animated Thermal Receipt Printer
  if (completedOrder) {
    return (
      <div className="bg-[#e3e0dc]/55 min-h-[70vh] pt-2 pb-8 sm:pt-4 sm:pb-12 flex flex-col items-center justify-start animate-in fade-in duration-300">
        <OrderReceiptPrinter
          order={completedOrder}
          onContinueShopping={() => {
            setCompletedOrder(null);
            nav({ to: "/" });
          }}
        />
      </div>
    );
  }

  // Empty Bag State
  if (lines.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 sm:px-6 py-16 text-center font-sans bg-[#eceae7] min-h-[50vh] flex flex-col items-center justify-center animate-in fade-in duration-300">
        <div className="w-20 h-20 bg-[#e3e0dc] border border-[#d2cfca] flex items-center justify-center text-[#7a7c7b] mb-6">
          <ShoppingBag className="h-9 w-9 stroke-[1.5]" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#151919] tracking-tight">Your Bag is Empty</h1>
        <p className="text-[14px] font-medium text-[#565957] mt-2 mb-8 max-w-md">
          Looks like you haven't added any jerseys or apparel to your bag yet. Explore our latest kits, F1 gear, and World Cup collection!
        </p>
        <Link
          to="/shop"
          className="kb-btn kb-btn-solid px-10 h-[50px] justify-center"
        >
          <span>Explore Kits</span>
        </Link>
      </div>
    );
  }

  return (
    <div className={`mx-auto ${step === "payment" ? "max-w-[1440px] px-4 sm:px-6 lg:px-10 pt-2 sm:pt-3 pb-4 lg:pb-5" : "max-w-7xl px-4 sm:px-6 lg:px-8 pt-2 sm:pt-4 pb-8 sm:pb-12"} text-[#151919] font-sans bg-[#eceae7]`}>
      {/* ---------------------------------------------------- */}
      {/* STEP INDICATOR HEADER */}
      {/* ---------------------------------------------------- */}
      <div className={`flex items-center justify-center gap-3 sm:gap-6 ${step === "payment" ? "mb-3 pb-2.5" : "mb-5 sm:mb-7 pb-3.5"} text-xs sm:text-sm font-bold uppercase tracking-wider select-none border-b border-[#d2cfca]`}>
        <button
          onClick={() => setStep("cart")}
          className={`flex items-center gap-2 transition-colors cursor-pointer ${step === "cart" ? "text-[#4f7fae]" : "text-[#565957] hover:text-[#151919]"}`}
        >
          <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[12px] font-bold ${step === "cart" ? "bg-[#4f7fae] text-white shadow-xs" : "bg-[#e3e0dc] text-neutral-800"}`}>
            1
          </span>
          <span className={step === "cart" ? "font-bold" : "font-semibold"}>Bag</span>
        </button>

        <span className="text-neutral-300 font-bold">/</span>

        <button
          onClick={() => lines.length > 0 && setStep("select_address")}
          className={`flex items-center gap-2 transition-colors cursor-pointer ${step === "select_address" || step === "address" ? "text-[#4f7fae]" : "text-[#565957] hover:text-[#151919]"}`}
        >
          <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[12px] font-bold ${step === "select_address" || step === "address" ? "bg-[#4f7fae] text-white shadow-xs" : "bg-[#e3e0dc] text-neutral-800"}`}>
            2
          </span>
          <span className={step === "select_address" || step === "address" ? "font-bold" : "font-semibold"}>Address</span>
        </button>

        <span className="text-neutral-300 font-bold">/</span>

        <button
          onClick={() =>
            lines.length > 0 &&
            contactName &&
            contactPhone &&
            (postalRule.optional || pincode) &&
            setStep("payment")
          }
          className={`flex items-center gap-2 transition-colors cursor-pointer ${step === "payment" ? "text-[#4f7fae]" : "text-neutral-400"}`}
        >
          <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[12px] font-bold ${step === "payment" ? "bg-[#4f7fae] text-white shadow-xs" : "bg-[#e3e0dc] text-neutral-700"}`}>
            3
          </span>
          <span className={step === "payment" ? "font-bold" : "font-semibold"}>Payment</span>
        </button>
      </div>

      {/* ---------------------------------------------------- */}
      {/* PAGE 1: BAG SCREEN (Responsive 2-Column Desktop Grid) */}
      {/* ---------------------------------------------------- */}
      {step === "cart" && (
        <div className="animate-in fade-in duration-200 pb-24 lg:pb-0">
          <div className="lg:grid lg:grid-cols-12 lg:gap-10 xl:gap-14 lg:items-start">
            {/* Left Column: Items List & Details */}
            <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-5">
              {/* Header Title */}
              <div className="flex items-center justify-between border-b border-[#d2cfca] pb-3.5">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-[#151919] tracking-tight">Shopping Bag</h1>
                  <p className="text-[13px] sm:text-[14px] text-[#565957] mt-0.5 font-semibold">
                    {cart.length} {cart.length === 1 ? "item" : "items"} <span className="mx-1.5 text-gray-300">|</span> {formatOrderTotal(total, shipping)}
                  </p>
                </div>
                <Link to="/shop" className="text-[12px] sm:text-[13px] font-bold uppercase tracking-wider text-[#151919] border border-[#b8b5b0] px-3 py-2 hover:border-[#151919] transition-colors">
                  + Add more
                </Link>
              </div>

              {/* Cart Items List */}
              <div className="flex flex-col divide-y divide-gray-200">
                {lines.map((line, idx) => {
                  const { item, product: p } = line;
                  const isWished = wishlist.includes(p.id);

                  return (
                    <div
                      key={`${item.id}-${item.size}-${idx}`}
                      className="py-4 sm:py-5 first:pt-1 flex gap-4 sm:gap-5 group"
                    >
                      {/* Image Thumbnail */}
                      <div className="w-[96px] h-[112px] sm:w-[116px] sm:h-[132px] shrink-0 bg-[#e3e0dc] border border-[#d2cfca] overflow-hidden self-start">
                        <ProductCardMedia
                          product={p}
                          sizes="120px"
                          loading="eager"
                          fetchPriority="high"
                          hoverBackdropClass="bg-[#e3e0dc]"
                        />
                      </div>

                      {/* Details & Controls */}
                      <div className="flex flex-col flex-1 justify-between min-w-0">
                        <div className="space-y-1.5">
                          <div className="flex justify-between items-start gap-3">
                            <h3 className="font-bold text-[14px] sm:text-[15px] text-[#151919] leading-snug">
                              {p.name}
                            </h3>
                            <div className="text-right shrink-0 font-sans">
                              <div className="font-bold text-[14px] sm:text-[15px] text-[#151919]">
                                {formatINR((p.price + (item.customName ? 100 : 0) + getPatchFee(item.patch)) * item.qty)}
                              </div>
                              {p.compareAt && p.compareAt > p.price && (
                                <div className="flex items-center justify-end gap-1.5 mt-0.5">
                                  <span className="text-[12px] text-[#7a7c7b] line-through">
                                    {formatINR((p.compareAt + (item.customName ? 100 : 0) + getPatchFee(item.patch)) * item.qty)}
                                  </span>
                                  <span className="text-[11px] font-bold text-[#4f7fae]">
                                    Save {Math.round((1 - p.price / p.compareAt) * 100)}%
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 text-[12px] text-[#565957] capitalize pt-0.5 font-semibold flex-wrap">
                            <span className="bg-[#e3e0dc] border border-[#d2cfca] text-[#151919] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider">
                              {p.category || p.tag || "Kit"}
                            </span>
                            <span className="font-bold text-[#151919]">Size: {item.size}</span>
                            {(item.customName || item.customNumber) && (
                              <span className="inline-flex items-center gap-1.5 bg-[#151919] text-[#eceae7] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.06em]">
                                <span>Print:</span>
                                <span>{item.customName || "PLAYER"}</span>
                                {item.customNumber && <span>#{item.customNumber}</span>}
                                {item.customName && (
                                  <span className="text-[#eceae7]/75 font-mono">(+{formatINR(100)})</span>
                                )}
                              </span>
                            )}
                            {item.patch && getPatchFee(item.patch) > 0 && (
                              <span className="inline-flex items-center gap-1 bg-[#e2ece7] border border-[#b8cfc4] text-[#0fa958] px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.06em]">
                                <span>{item.patch}</span>
                                <span className="font-mono">(+{formatINR(getPatchFee(item.patch))})</span>
                              </span>
                            )}
                            {(() => {
                              const prod = getById(item.id);
                              const availableStock =
                                prod?.stockBySize?.[item.size] !== undefined
                                  ? prod.stockBySize[item.size]
                                  : (prod?.stock ?? (p?.stock || 10));
                              if (availableStock <= 5) {
                                return (
                                  <span className="text-[11px] font-bold text-[#4f7fae] border border-[#4f7fae]/40 bg-[#4f7fae]/5 px-1.5 py-0.5">
                                    Hurry! Only {availableStock} left
                                  </span>
                                );
                              }
                              return null;
                            })()}
                          </div>

                          <div className="text-[12px] text-[#565957] flex flex-wrap items-center gap-2 pt-0.5 font-medium">
                            <span className="flex items-center gap-1 text-[#0fa958] font-semibold">
                              <Truck className="h-3.5 w-3.5" /> Delivery by {estimatedDeliveryDate}
                            </span>
                            <span className="text-gray-300">·</span>
                            <span>4-Day Return</span>
                          </div>
                        </div>

                        {/* Quantity Stepper & Action Controls */}
                        <div className="flex items-center justify-between pt-3 mt-2 border-t border-gray-100">
                          <div className="flex items-center gap-2">
                            {/* Quantity Box */}
                            <div className="flex items-center border border-[#b8b5b0] bg-[#eceae7] text-[13px] font-bold text-[#151919]">
                              <button
                                onClick={() => {
                                  if (item.qty > 1) {
                                    updateQty(item.id, item.size, item.color, item.qty - 1);
                                  } else {
                                    removeFromCart(item.id, item.size, item.color);
                                  }
                                }}
                                className="h-8 w-8 flex items-center justify-center text-[#565957] hover:bg-[#e3e0dc] hover:text-[#151919] transition-colors cursor-pointer"
                                aria-label="Decrease quantity"
                              >
                                {item.qty === 1 ? <Trash2 className="h-3.5 w-3.5" /> : <Minus className="h-3 w-3 stroke-[2.5]" />}
                              </button>
                              <span className="w-8 text-center font-bold text-[13px] border-x border-[#d2cfca] h-8 flex items-center justify-center">{item.qty}</span>
                              <button
                                onClick={() => {
                                  const prod = getById(item.id);
                                  const availableStock =
                                    prod?.stockBySize?.[item.size] !== undefined
                                      ? prod.stockBySize[item.size]
                                      : (prod?.stock ?? (p?.stock || 10));

                                  if (item.qty >= availableStock) {
                                    toast.error(`Only ${availableStock} items in stock for size ${item.size}`);
                                    return;
                                  }
                                  updateQty(item.id, item.size, item.color, item.qty + 1, availableStock);
                                }}
                                disabled={(() => {
                                  const prod = getById(item.id);
                                  const availableStock =
                                    prod?.stockBySize?.[item.size] !== undefined
                                      ? prod.stockBySize[item.size]
                                      : (prod?.stock ?? (p?.stock || 10));
                                  return item.qty >= availableStock;
                                })()}
                                className="h-8 w-8 flex items-center justify-center text-[#565957] hover:bg-[#e3e0dc] hover:text-[#151919] transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                                aria-label="Increase quantity"
                              >
                                <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                              </button>
                            </div>

                            {/* Wishlist Button */}
                            <button
                              onClick={() => {
                                toggleWishlist(p.id);
                              }}
                              className={`h-8 px-2.5 sm:px-3 border flex items-center gap-1.5 text-[11px] sm:text-[12px] font-semibold transition-colors cursor-pointer ${isWished ? "border-[#4f7fae] text-[#4f7fae] bg-[#4f7fae]/5" : "border-[#b8b5b0] bg-[#eceae7] text-gray-700 hover:border-[#151919] hover:text-[#151919]"
                                }`}
                            >
                              <Heart className={`h-3.5 w-3.5 ${isWished ? "fill-[#4f7fae]" : ""}`} />
                              <span>{isWished ? "Saved" : "Save"}</span>
                            </button>
                          </div>

                          <button
                            onClick={() => {
                              removeFromCart(item.id, item.size, item.color);
                            }}
                            className="text-[11px] sm:text-[12px] text-[#565957] hover:text-[#4f7fae] transition-colors flex items-center gap-1 cursor-pointer font-semibold"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>



              {/* MOBILE ONLY: Promo Code & Order Summary (Exact PC Card Design) */}
              <div className="lg:hidden flex flex-col gap-4 mt-2">
                {/* Promo Code Box */}
                <div ref={promoMobileRef} className="border border-[#d2cfca] bg-[#eceae7] p-5">
                  <div
                    onClick={() => {
                      const next = !promoExpanded;
                      setPromoExpanded(next);
                      if (next) scrollToSection(promoMobileRef.current, { offset: 86, delayMs: 60 });
                    }}
                    className="flex items-center justify-between cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <div className="text-[#151919] bg-[#e3e0dc] border border-[#d2cfca] p-2">
                        <Ticket className="h-4 w-4 stroke-[2]" />
                      </div>
                      <div>
                        <h4 className="text-[14px] font-bold text-[#151919]">Have a promo code?</h4>
                        <p className="text-[12px] text-[#565957] font-medium">Apply now to get instant savings</p>
                      </div>
                    </div>
                    <ChevronDown className={`h-4 w-4 text-[#565957] transition-transform duration-200 ${promoExpanded ? "rotate-180" : ""}`} />
                  </div>

                  {promoExpanded && activeFestival && !activeFestival.isPreview && !appliedCoupon && (
                    <button
                      type="button"
                      onClick={() => {
                        const code = activeFestival.promoCode;
                        setAppliedCoupon(code);
                        setAppliedCustomOffer({
                          id: `festival-${activeFestival.id}`,
                          title: activeFestival.name,
                          bannerText: activeFestival.headline,
                          enabled: true,
                          showInBanner: true,
                          hasCoupon: true,
                          couponCode: code,
                          discountType: "percentage",
                          discountValue: activeFestival.discountPercent,
                          prepaidOnly: false,
                          oncePerAccount: false,
                          startsAt: activeFestival.startsAt,
                          endsAt: activeFestival.endsAt,
                          createdAt: Date.now(),
                        });
                        setCouponInput("");
                        toast.success(`${activeFestival.shortName} coupon "${code}" applied: Flat ${activeFestival.discountPercent}% OFF!`);
                      }}
                      className="mt-3 w-full flex items-center justify-between px-3 py-2 text-[11px] font-bold uppercase tracking-wider cursor-pointer transition-opacity hover:opacity-90"
                      style={{
                        backgroundColor: activeFestival.theme.bannerBg,
                        color: activeFestival.theme.bannerFg,
                      }}
                    >
                      <span>{activeFestival.shortName} · Flat {activeFestival.discountPercent}% OFF</span>
                      <span className="font-mono px-1.5 py-0.5 text-[10px]" style={{ backgroundColor: activeFestival.theme.badgeBg, color: activeFestival.theme.badgeFg }}>
                        APPLY {activeFestival.promoCode}
                      </span>
                    </button>
                  )}

                  {promoExpanded && (
                    <form onSubmit={handleApplyCoupon} className="mt-3.5 pt-3.5 border-t border-[#d2cfca] flex gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder="Enter coupon code"
                        className="flex-1 border border-[#b8b5b0] bg-[#eceae7] px-3.5 py-2.5 text-[13px] font-bold outline-none focus:border-[#151919] uppercase"
                      />
                      <button
                        type="submit"
                        className="kb-btn kb-btn-solid px-5 h-[42px] text-[12px] justify-center"
                      >
                        <span>Apply</span>
                      </button>
                    </form>
                  )}

                  {appliedCoupon && (
                    <div className="mt-3 bg-[#e2ece7] border border-[#b8cfc4] p-3 flex items-center justify-between text-[13px] font-bold">
                      <span className="text-[#0fa958]">Applied: {appliedCoupon}</span>
                      <button
                        onClick={() => { setAppliedCoupon(""); setAppliedCustomOffer(null); toast.success("Coupon removed", { duration: 1500 }); }}
                        className="text-[#0fa958] font-bold hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>

                {/* Order Summary Box (Mobile — exact PC styling) */}
                <div className="border border-[#d2cfca] bg-[#e3e0dc]/55 p-5 sm:p-6 space-y-4">
                  <h3 className="font-bold text-[19px] text-[#151919] border-b border-[#d2cfca] pb-3">Order Summary</h3>
                  {renderOrderSummaryBreakdown({ totalLabel: "Total Payable" })}

                  {/* Inline Actual Proceed to Buy Button */}
                  <button
                    ref={inlineProceedRef}
                    onClick={handleProceedFromCart}
                    className="kb-btn kb-btn-solid w-full h-[50px] justify-center"
                  >
                    <span>Proceed to Buy</span>
                    <ChevronRight className="h-4 w-4 stroke-[2.5]" />
                  </button>
                </div>
              </div>

              {/* Related Products Section */}
              {relatedProducts.length > 0 && (
                <div className="pt-6 border-t border-[#d2cfca]">
                  <div className="flex items-end justify-between mb-5">
                    <div>
                      <div className="kb-label mb-1">
                        <span className="kb-square" />
                        <span>Trending</span>
                      </div>
                      <h3 className="bk text-xl sm:text-2xl text-[#151919] tracking-[-0.025em]">You May Also Like</h3>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                    {relatedProducts.map((prod) => (
                      <ProductCard key={prod.id} p={prod} />
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* DESKTOP ONLY Right Column: Sticky Promo & Order Summary Sidebar */}
            <div className="hidden lg:block lg:col-span-5 xl:col-span-4 mt-8 lg:mt-0 space-y-4 lg:sticky lg:top-24">
              {/* Promo Code Box */}
              <div ref={promoDesktopRef} className="border border-[#d2cfca] bg-[#eceae7] p-5">
                <div
                  onClick={() => {
                    const next = !promoExpanded;
                    setPromoExpanded(next);
                    if (next) scrollToSection(promoDesktopRef.current, { offset: 86, delayMs: 60 });
                  }}
                  className="flex items-center justify-between cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="text-[#151919] bg-[#e3e0dc] border border-[#d2cfca] p-2">
                      <Ticket className="h-4 w-4 stroke-[2]" />
                    </div>
                    <div>
                      <h4 className="text-[14px] font-bold text-[#151919]">Have a promo code?</h4>
                      <p className="text-[12px] text-[#565957] font-medium">Apply now to get instant savings</p>
                    </div>
                  </div>
                  <ChevronDown className={`h-4 w-4 text-[#565957] transition-transform duration-200 ${promoExpanded ? "rotate-180" : ""}`} />
                </div>

                {promoExpanded && activeFestival && !activeFestival.isPreview && !appliedCoupon && (
                  <button
                    type="button"
                    onClick={() => {
                      const code = activeFestival.promoCode;
                      setAppliedCoupon(code);
                      setAppliedCustomOffer({
                        id: `festival-${activeFestival.id}`,
                        title: activeFestival.name,
                        bannerText: activeFestival.headline,
                        enabled: true,
                        showInBanner: true,
                        hasCoupon: true,
                        couponCode: code,
                        discountType: "percentage",
                        discountValue: activeFestival.discountPercent,
                        prepaidOnly: false,
                        oncePerAccount: false,
                        startsAt: activeFestival.startsAt,
                        endsAt: activeFestival.endsAt,
                        createdAt: Date.now(),
                      });
                      setCouponInput("");
                      toast.success(`${activeFestival.shortName} coupon "${code}" applied: Flat ${activeFestival.discountPercent}% OFF!`);
                    }}
                    className="mt-3 w-full flex items-center justify-between px-3 py-2 text-[11px] font-bold uppercase tracking-wider cursor-pointer transition-opacity hover:opacity-90"
                    style={{
                      backgroundColor: activeFestival.theme.bannerBg,
                      color: activeFestival.theme.bannerFg,
                    }}
                  >
                    <span>{activeFestival.shortName} · Flat {activeFestival.discountPercent}% OFF</span>
                    <span className="font-mono px-1.5 py-0.5 text-[10px]" style={{ backgroundColor: activeFestival.theme.badgeBg, color: activeFestival.theme.badgeFg }}>
                      APPLY {activeFestival.promoCode}
                    </span>
                  </button>
                )}

                {promoExpanded && (
                  <form onSubmit={handleApplyCoupon} className="mt-3.5 pt-3.5 border-t border-[#d2cfca] flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="Enter coupon code"
                      className="flex-1 border border-[#b8b5b0] bg-[#eceae7] px-3.5 py-2.5 text-[13px] font-bold outline-none focus:border-[#151919] uppercase"
                    />
                    <button
                      type="submit"
                      className="kb-btn kb-btn-solid px-5 h-[42px] text-[12px] justify-center"
                    >
                      <span>Apply</span>
                    </button>
                  </form>
                )}

                {appliedCoupon && (
                  <div className="mt-3 bg-[#e2ece7] border border-[#b8cfc4] p-3 flex items-center justify-between text-[13px] font-bold">
                    <span className="text-[#0fa958]">Applied: {appliedCoupon}</span>
                    <button
                      onClick={() => { setAppliedCoupon(""); setAppliedCustomOffer(null); toast.success("Coupon removed", { duration: 1500 }); }}
                      className="text-[#0fa958] font-bold hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>

              {/* Order Summary Box (Desktop) */}
              <div className="border border-[#d2cfca] bg-[#e3e0dc]/55 p-5 sm:p-6 space-y-4">
                <h3 className="font-bold text-[19px] text-[#151919] border-b border-[#d2cfca] pb-3">Order Summary</h3>
                {renderOrderSummaryBreakdown({ totalLabel: "Total Payable" })}

                <button
                  onClick={handleProceedFromCart}
                  className="kb-btn kb-btn-solid w-full h-[50px] justify-center"
                >
                  <span>Proceed to Buy</span>
                  <ChevronRight className="h-4 w-4 stroke-[2.5]" />
                </button>

              </div>
            </div>
          </div>

          {/* Mobile Fixed Bottom Bar - Synchronized to ONLY show when inline button is scrolled away */}
          <div className={`lg:hidden fixed bottom-0 left-0 right-0 p-4 bg-[#eceae7] border-t border-[#d2cfca] z-50 flex items-center justify-between gap-4 transition-all duration-300 ${showStickyCart ? "translate-y-0 opacity-100" : "translate-y-full opacity-0 pointer-events-none"
            }`}>
            <div>
              <div className="text-[11px] uppercase font-bold text-[#565957]">Total Payable</div>
              <div className="font-bold text-[17px] text-[#151919]">{formatOrderTotal(total, shipping)}</div>
            </div>
            <button
              onClick={handleProceedFromCart}
              className="kb-btn kb-btn-solid flex-1 h-[48px] text-[13px] justify-center"
            >
              <span>Proceed to Buy</span>
              <ChevronRight className="h-4 w-4 stroke-[2.5]" />
            </button>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* PAGE 2: SELECT ADDRESS SCREEN (Clear, Prominent Order Summary) */}
      {/* ---------------------------------------------------- */}
      {step === "select_address" && (
        <div className="animate-in fade-in duration-200 pb-20 lg:pb-6">
          <div className="lg:grid lg:grid-cols-12 lg:gap-10 xl:gap-14 lg:items-start">
            {/* Left Column: Address & Delivery Estimate */}
            <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-4">
              {/* Header with Back button */}
              <div className="flex items-center gap-3 border-b border-[#d2cfca] pb-3">
                <button
                  onClick={handleBack}
                  className="p-1.5 hover:bg-[#e3e0dc] transition-colors cursor-pointer text-[#151919]"
                  aria-label="Back"
                >
                  <ArrowLeft className="h-5 w-5 stroke-[2.5]" />
                </button>
                <h1 className="text-[21px] sm:text-2xl font-bold text-[#151919]">Select Delivery Address</h1>
              </div>

              {/* Deliver to Card */}
              <div className="border border-[#d2cfca] bg-[#eceae7] p-5 sm:p-6">
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-[#151919] shrink-0" />
                    <h4 className="text-[15px] sm:text-[16px] font-bold text-[#151919] leading-snug">
                      Deliver to {contactName}{pincode ? `, ${pincode}` : ""}
                    </h4>
                  </div>
                  <span className="bg-[#e2ece7] border border-[#b8cfc4] text-[#0fa958] text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 shrink-0">
                    Saved Address
                  </span>
                </div>

                <div className="text-[14px] text-gray-700 space-y-1 pl-6 leading-relaxed font-medium">
                  <div className="text-[#151919] font-bold">{contactName}</div>
                  <div>
                    {[houseNo, roadName].map((s) => s.trim()).filter(Boolean).join(", ")}
                    {pincode ? (
                      <>
                        {" "}— <span className="font-bold text-[#151919]">{pincode}</span>
                      </>
                    ) : null}
                  </div>
                  <div>{[cityName, stateName].filter(Boolean).join(", ")}{(cityName || stateName) ? " · " : ""}{region.label}</div>
                  <div className="text-[#151919] font-mono font-semibold pt-0.5">
                    Phone: {contactPhone.trim().startsWith("+") ? contactPhone : region.dialCode !== "+" ? `${region.dialCode}-${contactPhone}` : contactPhone}
                  </div>
                </div>

                <button
                  onClick={() => setStep("address")}
                  className="kb-btn kb-btn-outline mt-5 w-full sm:w-auto sm:px-8 h-[46px] text-[12px] justify-center"
                >
                  <span>Change or Add New Address</span>
                </button>
              </div>

              {/* Delivery Estimate Box */}
              <div className="border border-[#d2cfca] bg-[#eceae7] p-4 sm:p-5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Truck className="h-5 w-5 text-[#4f7fae]" />
                  <div>
                    <h4 className="text-[14px] font-bold text-[#151919]">Estimated Delivery: {estimatedDeliveryDate}</h4>
                    <p className="text-[12px] text-[#565957] font-medium">Shipped with premium express courier</p>
                  </div>
                </div>
                <span className="text-[12px] font-bold text-[#0fa958] uppercase">Express</span>
              </div>
            </div>

            {/* Right Column: Sticky Order Summary */}
            <div className="lg:col-span-5 xl:col-span-4 mt-4 lg:mt-0 lg:sticky lg:top-24">
              <div className="border border-[#d2cfca] bg-[#e3e0dc]/55 p-5 sm:p-6 space-y-4">
                <h4 className="text-[19px] font-bold text-[#151919] border-b border-[#d2cfca] pb-3">Order Summary</h4>
                {renderOrderSummaryBreakdown({ totalLabel: "Total Payable" })}

                {/* In-page Actual Proceed to Pay Button */}
                <div className="pt-1">
                  <button
                    ref={inlineAddressProceedRef}
                    onClick={() => setStep("payment")}
                    className="kb-btn kb-btn-solid w-full h-[50px] justify-center"
                  >
                    <span>Proceed to Pay</span>
                    <ChevronRight className="h-4 w-4 stroke-[2.5]" />
                  </button>
                </div>

              </div>
            </div>
          </div>

          {/* Mobile Fixed Bottom Bar */}
          <div className={`lg:hidden fixed bottom-0 left-0 right-0 p-4 bg-[#eceae7] border-t border-[#d2cfca] z-50 flex items-center justify-between gap-4 transition-all duration-300 ${showStickyAddress ? "translate-y-0 opacity-100" : "translate-y-full opacity-0 pointer-events-none"
            }`}>
            <div>
              <div className="text-[11px] uppercase font-bold text-[#565957]">Total Payable</div>
              <div className="font-bold text-[17px] text-[#151919]">{formatOrderTotal(total, shipping)}</div>
            </div>
            <button
              onClick={() => setStep("payment")}
              className="kb-btn kb-btn-solid flex-1 h-[48px] text-[13px] justify-center"
            >
              <span>Proceed to Pay</span>
              <ChevronRight className="h-4 w-4 stroke-[2.5]" />
            </button>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* PAGE 3: PAYMENT SCREEN (Full-viewport balanced layout) */}
      {/* ---------------------------------------------------- */}
      {step === "payment" && (
        <div className="animate-in fade-in duration-200 pb-20 lg:pb-0">
          <div className="lg:grid lg:grid-cols-12 lg:gap-8 xl:gap-10 lg:items-start">
            {/* Left Column: Offers, Payment Options, Delivery Info */}
            <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-3">
              {/* Header with Back button */}
              <div className="flex items-center justify-between border-b border-[#d2cfca] pb-2.5">
                <div className="flex items-center gap-2.5">
                  <button
                    onClick={handleBack}
                    className="p-1.5 hover:bg-[#e3e0dc] transition-colors cursor-pointer text-[#151919]"
                    aria-label="Back to Address"
                  >
                    <ArrowLeft className="h-5 w-5 stroke-[2.5]" />
                  </button>
                  <h1 className="text-[20px] sm:text-[24px] font-bold text-[#151919]">
                    {paymentOption === "crypto"
                      ? `Crypto Order · ${formatOrderTotal(finalPayable, shipping)}`
                      : isIndia
                        ? `Pay ₹${paymentOption === "cod" ? "80" : finalPayable.toLocaleString("en-IN")}`
                        : `Pay ${formatOrderTotal(finalPayable, shipping)}`}
                  </h1>
                </div>
              </div>

              {/* Section: Select payment option */}
              {isIndia ? (
                <div className={`flex flex-col gap-2.5 ${paymentOption !== "crypto" ? "lg:flex-1" : ""}`}>
                  <h3 className="text-[12px] font-bold text-[#151919] uppercase tracking-wider pt-0.5">
                    Select payment option
                  </h3>

                  {/* Option 1: Prepaid (UPI/Cards/Netbanking) */}
                  <div
                    onClick={() => setPaymentOption("prepaid")}
                    className={`px-4 py-3.5 sm:px-5 sm:py-4 border transition-colors cursor-pointer flex flex-col justify-center ${paymentOption !== "crypto" ? "lg:flex-1" : ""} ${paymentOption === "prepaid" ? "border-[#151919] bg-[#eceae7] ring-1 ring-[#151919]" : "border-[#d2cfca] bg-[#eceae7] hover:border-[#151919]"
                      }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3.5">
                        <CreditCard className="h-5 w-5 text-[#151919] stroke-[2] shrink-0" />
                        <div className="leading-tight">
                          <div className="flex items-center gap-2">
                            <h4 className="text-[15px] font-bold text-[#151919]">UPI, Cards &amp; More</h4>
                            {!appliedCustomOffer ? (
                              <span className="bg-[#e2ece7] border border-[#b8cfc4] text-[#0fa958] text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5">5% OFF</span>
                            ) : (
                              <span className="bg-[#e3e0dc] border border-[#d2cfca] text-[#565957] text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5">Promo Active</span>
                            )}
                          </div>
                          <p className="text-[12px] text-[#565957] font-medium mt-0.5">
                            {!appliedCustomOffer
                              ? "Get 5% instant discount on all prepaid payments"
                              : "Active offer applied (5% prepaid discount doesn't stack)"}
                          </p>
                        </div>
                      </div>
                      <div className={`w-4 h-4 border flex items-center justify-center shrink-0 ${paymentOption === "prepaid" ? "border-[#151919] bg-black" : "border-gray-400"}`}>
                        {paymentOption === "prepaid" && <div className="w-2 h-2 bg-[#eceae7]" />}
                      </div>
                    </div>
                  </div>

                  {/* Option 2: Veloce Wallet */}
                  <div
                    onClick={() => {
                      if (walletBalance <= 0) {
                        toast.error("Your wallet balance is ₹0. Please select UPI, Cards, Crypto or COD.");
                        return;
                      }
                      setPaymentOption("wallet");
                    }}
                    className={`px-4 py-3.5 sm:px-5 sm:py-4 border transition-colors cursor-pointer flex items-center justify-between ${paymentOption !== "crypto" ? "lg:flex-1" : ""} ${walletBalance <= 0
                      ? "border-[#d2cfca] bg-[#e3e0dc]/55 opacity-60 cursor-not-allowed"
                      : paymentOption === "wallet"
                        ? "border-[#151919] bg-[#eceae7] ring-1 ring-[#151919]"
                        : "border-[#d2cfca] bg-[#eceae7] hover:border-[#151919]"
                      }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <Wallet className="h-5 w-5 text-[#151919] stroke-[2] shrink-0" />
                      <div className="leading-tight">
                        <div className="flex items-center gap-2">
                          <h4 className="text-[15px] font-bold text-[#151919]">Veloce Wallet</h4>
                          {walletBalance > 0 && paymentOption === "wallet" && finalPayable === 0 && (
                            <span className="bg-[#e2ece7] border border-[#b8cfc4] text-[#0fa958] text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5">100% Covered</span>
                          )}
                          {walletBalance > 0 && paymentOption === "wallet" && finalPayable > 0 && (
                            <span className="bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5">Split Pay</span>
                          )}
                        </div>
                        <p className="text-[12px] text-[#565957] font-mono font-semibold mt-0.5">
                          {walletBalance <= 0
                            ? "Balance: ₹0 (Insufficient)"
                            : paymentOption !== "wallet"
                              ? walletBalance >= total
                                ? `Balance: ₹${walletBalance} (Covers full order)`
                                : `Balance: ₹${walletBalance} (Split pay available)`
                              : finalPayable === 0
                                ? `Balance: ₹${walletBalance} (Full balance applied)`
                                : `Balance: ₹${walletBalance} (₹${walletUsed} applied + ₹${finalPayable} via Razorpay)`}
                        </p>
                      </div>
                    </div>
                    <div className={`w-4 h-4 border flex items-center justify-center shrink-0 ${paymentOption === "wallet" ? "border-[#151919] bg-black" : "border-gray-400"}`}>
                      {paymentOption === "wallet" && <div className="w-2 h-2 bg-[#eceae7]" />}
                    </div>
                  </div>

                  {/* Option 3: Cash on Delivery (India: ₹80 advance, no extra form required) */}
                  <div
                    onClick={() => setPaymentOption("cod")}
                    className={`px-4 py-3.5 sm:px-5 sm:py-4 border transition-colors cursor-pointer flex items-center justify-between ${paymentOption !== "crypto" ? "lg:flex-1" : ""} ${paymentOption === "cod" ? "border-[#151919] bg-[#eceae7] ring-1 ring-[#151919]" : "border-[#d2cfca] bg-[#eceae7] hover:border-[#151919]"
                      }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <Banknote className="h-5 w-5 text-[#151919] stroke-[2] shrink-0" />
                      <div className="leading-tight">
                        <h4 className="text-[15px] font-bold text-[#151919]">Cash on Delivery</h4>
                        <p className="text-[12px] text-[#565957] font-medium mt-0.5">Pay ₹80 advance, balance on delivery</p>
                      </div>
                    </div>
                    <div className={`w-4 h-4 border flex items-center justify-center shrink-0 ${paymentOption === "cod" ? "border-[#151919] bg-black" : "border-gray-400"}`}>
                      {paymentOption === "cod" && <div className="w-2 h-2 bg-[#eceae7]" />}
                    </div>
                  </div>

                  {/* Option 4: Cryptocurrency (expandable inline for India) */}
                  <div
                    ref={cryptoSectionRef}
                    onClick={() => {
                      const opening = paymentOption !== "crypto";
                      setPaymentOption("crypto");
                      if (opening) {
                        scrollToSection(cryptoSectionRef.current, { offset: 86, delayMs: 90 });
                      }
                    }}
                    className={`border transition-colors cursor-pointer flex flex-col justify-center ${paymentOption !== "crypto" ? "lg:flex-1" : ""} ${paymentOption === "crypto" ? "border-[#151919] bg-[#eceae7] ring-1 ring-[#151919]" : "border-[#d2cfca] bg-[#eceae7] hover:border-[#151919]"
                      }`}
                  >
                    <div className="px-4 py-3.5 sm:px-5 sm:py-4 flex items-center justify-between">
                      <div className="flex items-center gap-3.5">
                        <ShieldCheck className="h-5 w-5 text-[#4f7fae] stroke-[2] shrink-0" />
                        <div className="leading-tight">
                          <h4 className="text-[15px] font-bold text-[#151919]">Cryptocurrency</h4>
                          <p className="text-[12px] text-[#565957] font-medium mt-0.5">
                            Pay with USDT (TRC-20), Bitcoin (BTC), or Ethereum (ETH)
                          </p>
                        </div>
                      </div>
                      <div className={`w-4 h-4 border flex items-center justify-center shrink-0 ${paymentOption === "crypto" ? "border-[#151919] bg-black" : "border-gray-400"}`}>
                        {paymentOption === "crypto" && <div className="w-2 h-2 bg-[#eceae7]" />}
                      </div>
                    </div>

                    {paymentOption === "crypto" && (
                      <div className="px-4 pb-4 sm:px-5 sm:pb-5">
                        <CryptoGateway
                          coin={cryptoCoin}
                          onCoinChange={(c) => {
                            setCryptoCoin(c);
                            setCryptoVerifiedTxid(null);
                            setCryptoVerifiedMsg(null);
                            setCryptoErrorMsg(null);
                          }}
                          expectedUsd={finalPayable * 0.012}
                          isIndia={true}
                          items={lines.map((l) => ({
                            id: l.product.id,
                            qty: l.item.qty,
                            customName: l.item.customName,
                            patch: l.item.patch,
                          }))}
                          couponCode={appliedCoupon || undefined}
                          spinToken={readSpinToken(appliedCoupon)}
                          txid={cryptoTxid}
                          onTxidChange={(v) => {
                            setCryptoTxid(v);
                            setCryptoVerifiedTxid(null);
                            setCryptoVerifiedMsg(null);
                            setCryptoErrorMsg(null);
                          }}
                          verifiedTxid={cryptoVerifiedTxid}
                          verifiedMsg={cryptoVerifiedMsg}
                          errorMsg={cryptoErrorMsg}
                          onVerified={(id, msg) => {
                            setCryptoVerifiedTxid(id);
                            setCryptoVerifiedMsg(msg);
                          }}
                          onError={setCryptoErrorMsg}
                        />
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                /* INTERNATIONAL: Full Interactive Crypto-Only Payment Gateway */
                <div className="space-y-3 pt-1">
                  <CryptoGateway
                    coin={cryptoCoin}
                    onCoinChange={(c) => {
                      setCryptoCoin(c);
                      setCryptoVerifiedTxid(null);
                      setCryptoVerifiedMsg(null);
                      setCryptoErrorMsg(null);
                    }}
                    expectedUsd={
                      Math.max(0, finalPayable - shipping) * 2 * 0.012 +
                      INTL_SHIPPING_INR_BASE * 0.012
                    }
                    isIndia={false}
                    items={lines.map((l) => ({
                      id: l.product.id,
                      qty: l.item.qty,
                      customName: l.item.customName,
                      patch: l.item.patch,
                    }))}
                    couponCode={appliedCoupon || undefined}
                    spinToken={readSpinToken(appliedCoupon)}
                    txid={cryptoTxid}
                    onTxidChange={(v) => {
                      setCryptoTxid(v);
                      setCryptoVerifiedTxid(null);
                      setCryptoVerifiedMsg(null);
                      setCryptoErrorMsg(null);
                    }}
                    verifiedTxid={cryptoVerifiedTxid}
                    verifiedMsg={cryptoVerifiedMsg}
                    errorMsg={cryptoErrorMsg}
                    onVerified={(id, msg) => {
                      setCryptoVerifiedTxid(id);
                      setCryptoVerifiedMsg(msg);
                    }}
                    onError={setCryptoErrorMsg}
                  />

                  <p className="text-[11px] text-[#565957]">
                    International card payments are temporarily paused while export compliance is being completed. You can pay instantly using <strong>USDT (TRC-20)</strong>, <strong>BTC</strong>, and <strong>ETH</strong> with automatic on-chain verification.
                  </p>
                </div>
              )}

              {/* Deliver to card */}
              <div className="border border-[#d2cfca] bg-[#eceae7] px-4 py-3.5 flex items-center justify-between">
                <div className="flex items-center gap-2.5 min-w-0 pr-2">
                  <MapPin className="h-4 w-4 text-[#151919] shrink-0" />
                  <span className="text-[13.5px] font-semibold text-[#151919] truncate">
                    Deliver to {contactName || "Customer"}{pincode ? `, ${pincode}` : ""} ({region.label})
                  </span>
                </div>
                <button onClick={() => setStep("address")} className="text-[11.5px] font-bold text-[#4f7fae] hover:underline cursor-pointer uppercase shrink-0">
                  Edit
                </button>
              </div>
            </div>

            {/* Right Column: Sticky Price Details & Pay CTA */}
            <div className="lg:col-span-5 xl:col-span-4 mt-3 lg:mt-0 lg:sticky lg:top-20 space-y-3">
              <div className="border border-[#d2cfca] bg-[#e3e0dc]/65 p-5 sm:p-6 flex flex-col gap-5">
                <div className="space-y-4">
                  <div
                    onClick={() => setPriceExpanded(!priceExpanded)}
                    className="flex items-center justify-between cursor-pointer lg:cursor-default border-b border-[#d2cfca] pb-3"
                  >
                    <h4 className="text-[20px] sm:text-[22px] font-bold text-[#151919]">Price Details</h4>
                    <ChevronDown className={`h-4 w-4 text-[#565957] lg:hidden transition-transform duration-200 ${priceExpanded ? "rotate-180" : ""}`} />
                  </div>

                  <div className={`${priceExpanded ? "block" : "hidden lg:block"}`}>
                    {renderOrderSummaryBreakdown({ includePayment: true, totalLabel: "You Pay" })}
                  </div>
                </div>

                {/* In-page Actual Payment Button */}
                <button
                  ref={inlinePaymentPayRef}
                  disabled={isProcessing || (paymentOption === "crypto" && !cryptoVerifiedTxid)}
                  onClick={handlePlaceOrder}
                  className="kb-btn kb-btn-solid w-full h-[52px] justify-center disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  {isProcessing ? (
                    <span className="inline-flex items-center gap-2 font-bold">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Verifying...</span>
                    </span>
                  ) : (
                    <span>
                      {paymentOption === "crypto"
                        ? cryptoVerifiedTxid
                          ? `Confirm Paid Order · ${cryptoCoin}`
                          : `Verify ${cryptoCoin} TXID First`
                        : paymentOption === "prepaid"
                          ? `Pay ${formatOrderTotal(finalPayable, shipping)}`
                          : paymentOption === "wallet"
                            ? finalPayable > 0
                              ? `Pay Remaining ${formatINR(finalPayable)} via UPI/Cards`
                              : `Pay ${formatINR(basePayable)} with Wallet`
                            : "Pay ₹80 (COD Advance) & Confirm"}
                    </span>
                  )}
                </button>

              </div>
            </div>
          </div>

          {/* Mobile Fixed Bottom Bar */}
          <div className={`lg:hidden fixed bottom-0 left-0 right-0 p-3.5 bg-[#eceae7] border-t border-[#d2cfca] z-50 flex justify-center transition-all duration-300 ${showStickyPayment ? "translate-y-0 opacity-100" : "translate-y-full opacity-0 pointer-events-none"
            }`}>
            <button
              disabled={isProcessing || (paymentOption === "crypto" && !cryptoVerifiedTxid)}
              onClick={handlePlaceOrder}
              className="kb-btn kb-btn-solid max-w-md w-full h-[48px] justify-center disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {isProcessing ? (
                <span className="inline-flex items-center gap-2 font-bold">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Verifying...</span>
                </span>
              ) : (
                <span>
                  {paymentOption === "crypto"
                    ? cryptoVerifiedTxid
                      ? `Confirm Paid Order · ${cryptoCoin}`
                      : `Verify ${cryptoCoin} TXID First`
                    : paymentOption === "prepaid"
                      ? `Pay ${formatOrderTotal(finalPayable, shipping)}`
                      : paymentOption === "wallet"
                        ? finalPayable > 0
                          ? `Pay Remaining ${formatINR(finalPayable)} via UPI/Cards`
                          : `Pay ${formatINR(basePayable)} with Wallet`
                        : "Pay ₹80 (COD Advance) & Confirm"}
                </span>
              )}
            </button>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* FORM: ADD / EDIT ADDRESS SCREEN */}
      {/* ---------------------------------------------------- */}
      {step === "address" && (
        <div className="animate-in fade-in duration-200 pb-10">
          <div className="lg:grid lg:grid-cols-12 lg:gap-10 xl:gap-14 lg:items-start">
            <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-4">
              {/* Header with Back button */}
              <div className="flex items-center gap-2.5 border-b border-[#d2cfca] pb-3">
                <button
                  onClick={handleBack}
                  className="p-1.5 hover:bg-[#e3e0dc] transition-colors cursor-pointer text-[#151919]"
                  aria-label="Back"
                >
                  <ArrowLeft className="h-5 w-5 stroke-[2.5]" />
                </button>
                <h1 className="text-[21px] sm:text-2xl font-bold text-[#151919]">Delivery Address Details</h1>
              </div>

              {/* Location auto-detect status banner */}
              {pincodeStatus === "detecting" ? (
                <div className="bg-[#e3e0dc]/55 border border-[#d2cfca] p-3 text-[13px] font-semibold text-gray-700 flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-[#565957]" />
                  <span>Detecting location for {pincode}...</span>
                </div>
              ) : pincodeStatus === "valid" && cityName ? (
                <div className="bg-[#e2ece7] border border-[#b8cfc4] p-3 text-[13px] text-[#0fa958] font-bold flex items-center gap-2">
                  <MapPin className="h-4 w-4" />
                  <span>{[cityName, stateName].filter(Boolean).join(", ")} (Location Auto-detected)</span>
                </div>
              ) : pincodeStatus === "invalid" ? (
                <div className="bg-red-50 border border-red-200 p-3 text-[13px] text-[#b42318] font-semibold flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>Invalid {postalRule.label}. Please enter a valid {postalRule.label} for {region.label}.</span>
                </div>
              ) : isIndia ? (
                <div className="bg-[#e3e0dc]/55 border border-[#d2cfca] p-3 text-[13px] text-[#565957] font-medium flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-[#565957] shrink-0" />
                  <span>Enter 6-digit PIN code to auto-detect City and State</span>
                </div>
              ) : (
                <div className="bg-[#e3e0dc]/55 border border-[#d2cfca] p-3 text-[13px] text-gray-700 font-medium flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-[#4f7fae] shrink-0" />
                  <span>
                    Shipping to <strong>{region.label}</strong> · {region.shippingNote}
                  </span>
                </div>
              )}

              {/* Address Form */}
              <form onSubmit={handleSaveAddress} className="flex flex-col gap-3.5">
                {/* Region-aware Postal / PIN / ZIP Code Input */}
                <div>
                  <fieldset className={`border px-3.5 pb-2.5 pt-1 transition-colors ${addressErrors.pincode || pincodeStatus === "invalid" ? "border-[#4f7fae]" : "border-[#b8b5b0] focus-within:border-[#151919]"} bg-[#eceae7]`}>
                    <legend className="text-[11px] text-[#565957] font-bold px-1 uppercase">
                      {postalRule.label} {!postalRule.optional && <span className="text-[#4f7fae]">*</span>}
                    </legend>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        maxLength={postalRule.maxLength}
                        value={pincode}
                        onChange={(e) => {
                          const raw = postalRule.numericOnly
                            ? e.target.value.replace(/\D/g, "")
                            : e.target.value.toUpperCase();
                          setPincode(raw);
                        }}
                        placeholder={postalRule.placeholder}
                        className="w-full bg-transparent text-[14px] font-semibold text-[#151919] outline-none font-sans"
                      />
                      {isDetectingPincode && (
                        <Loader2 className="h-4 w-4 animate-spin text-[#7a7c7b] shrink-0" />
                      )}
                      {!isDetectingPincode && pincodeStatus === "valid" && (
                        <CheckCircle2 className="h-4 w-4 text-[#0fa958] shrink-0" />
                      )}
                    </div>
                  </fieldset>
                  {addressErrors.pincode ? (
                    <span className="text-[12px] text-[#4f7fae] font-semibold mt-1 block">{addressErrors.pincode}</span>
                  ) : pincodeStatus === "valid" && cityName ? (
                    <span className="text-[11px] text-[#0fa958] font-semibold mt-1 block">
                      Verified for {region.label}: {cityName}{stateName ? `, ${stateName}` : ""}
                    </span>
                  ) : pincodeStatus === "invalid" ? (
                    <span className="text-[12px] text-[#b42318] font-semibold mt-1 block">
                      Invalid {postalRule.label} for {region.label}
                    </span>
                  ) : null}
                </div>

                {/* 2-Column Grid: Address Line 1 & Line 2 (India vs International) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <fieldset className={`border px-3.5 pb-2.5 pt-1 transition-colors ${addressErrors.houseNo ? "border-[#4f7fae]" : "border-[#b8b5b0] focus-within:border-[#151919]"} bg-[#eceae7]`}>
                      <legend className="text-[11px] text-[#565957] font-bold px-1 uppercase">
                        {isIndia ? "House / Flat / Office No." : "Street Address"} <span className="text-[#4f7fae]">*</span>
                      </legend>
                      <input
                        type="text"
                        value={houseNo}
                        onChange={(e) => {
                          setHouseNo(e.target.value);
                          if (e.target.value.trim()) {
                            setAddressErrors((prev) => {
                              const copy = { ...prev };
                              delete copy.houseNo;
                              return copy;
                            });
                          }
                        }}
                        placeholder={region.streetPlaceholder}
                        className="w-full bg-transparent text-[14px] font-semibold text-[#151919] outline-none"
                      />
                    </fieldset>
                    {addressErrors.houseNo && (
                      <span className="text-[12px] text-[#4f7fae] font-semibold mt-1 block">{addressErrors.houseNo}</span>
                    )}
                  </div>

                  <div>
                    <fieldset className={`border px-3.5 pb-2.5 pt-1 transition-colors ${addressErrors.roadName ? "border-[#4f7fae]" : "border-[#b8b5b0] focus-within:border-[#151919]"} bg-[#eceae7]`}>
                      <legend className="text-[11px] text-[#565957] font-bold px-1 uppercase">
                        {isIndia ? "Road Name / Area / Colony" : "Apt / Suite / Floor (Optional)"} {isIndia && <span className="text-[#4f7fae]">*</span>}
                      </legend>
                      <input
                        type="text"
                        value={roadName}
                        onChange={(e) => {
                          setRoadName(e.target.value);
                          if (e.target.value.trim()) {
                            setAddressErrors((prev) => {
                              const copy = { ...prev };
                              delete copy.roadName;
                              return copy;
                            });
                          }
                        }}
                        placeholder={isIndia ? "MG Road, Indiranagar" : "e.g. Apt 4B, Floor 2"}
                        className="w-full bg-transparent text-[14px] font-semibold text-[#151919] outline-none"
                      />
                    </fieldset>
                    {addressErrors.roadName && (
                      <span className="text-[12px] text-[#4f7fae] font-semibold mt-1 block">{addressErrors.roadName}</span>
                    )}
                  </div>
                </div>

                {/* 2-Column Grid: City & State / Province */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <fieldset className={`border px-3.5 pb-2.5 pt-1 ${addressErrors.cityName ? "border-[#4f7fae]" : "border-[#b8b5b0]"} ${isIndia ? "bg-[#e3e0dc]/55" : "bg-[#eceae7] focus-within:border-[#151919]"}`}>
                      <legend className="text-[11px] text-[#565957] font-bold px-1 uppercase">
                        {isIndia ? "City / District" : "City"} {!isIndia && <span className="text-[#4f7fae]">*</span>}
                      </legend>
                      <input
                        type="text"
                        value={cityName}
                        onChange={(e) => {
                          setCityName(e.target.value);
                          if (e.target.value.trim()) {
                            setAddressErrors((prev) => {
                              const copy = { ...prev };
                              delete copy.cityName;
                              return copy;
                            });
                          }
                        }}
                        placeholder={region.cityPlaceholder}
                        className="w-full bg-transparent text-[14px] text-[#151919] outline-none font-semibold"
                      />
                    </fieldset>
                    {addressErrors.cityName && (
                      <span className="text-[12px] text-[#4f7fae] font-semibold mt-1 block">{addressErrors.cityName}</span>
                    )}
                  </div>

                  <div>
                    <fieldset className={`border border-[#b8b5b0] px-3.5 pb-2.5 pt-1 ${isIndia ? "bg-[#e3e0dc]/55" : "bg-[#eceae7] focus-within:border-[#151919]"}`}>
                      <legend className="text-[11px] text-[#565957] font-bold px-1 uppercase">
                        {isIndia ? "State" : "State / Province / Region"}
                      </legend>
                      <input
                        type="text"
                        value={stateName}
                        onChange={(e) => setStateName(e.target.value)}
                        placeholder={region.statePlaceholder}
                        className="w-full bg-transparent text-[14px] text-[#151919] outline-none font-semibold"
                      />
                    </fieldset>
                  </div>
                </div>

                {/* 2-Column Grid: Name & Phone */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <fieldset className={`border px-3.5 pb-2.5 pt-1 transition-colors ${addressErrors.contactName ? "border-[#4f7fae]" : "border-[#b8b5b0] focus-within:border-[#151919]"} bg-[#eceae7]`}>
                      <legend className="text-[11px] text-[#565957] font-bold px-1 uppercase">
                        Full Name <span className="text-[#4f7fae]">*</span>
                      </legend>
                      <input
                        type="text"
                        value={contactName}
                        onChange={(e) => {
                          setContactName(e.target.value);
                          if (e.target.value.trim()) {
                            setAddressErrors((prev) => {
                              const copy = { ...prev };
                              delete copy.contactName;
                              return copy;
                            });
                          }
                        }}
                        placeholder="e.g. Alessandro Vega"
                        className="w-full bg-transparent text-[14px] font-semibold text-[#151919] outline-none"
                      />
                    </fieldset>
                    {addressErrors.contactName && (
                      <span className="text-[12px] text-[#4f7fae] font-semibold mt-1 block">{addressErrors.contactName}</span>
                    )}
                  </div>

                  <div>
                    <fieldset className={`border px-3.5 pb-2.5 pt-1 transition-colors ${addressErrors.contactPhone ? "border-[#4f7fae]" : "border-[#b8b5b0] focus-within:border-[#151919]"} bg-[#eceae7]`}>
                      <legend className="text-[11px] text-[#565957] font-bold px-1 uppercase">
                        {isIndia
                          ? `Mobile Number (${region.dialCode})`
                          : region.dialCode !== "+"
                            ? `Phone Number (${region.dialCode})`
                            : "Phone Number (with country code)"}{" "}
                        <span className="text-[#4f7fae]">*</span>
                      </legend>
                      <input
                        type="tel"
                        maxLength={isIndia ? 10 : 18}
                        value={contactPhone}
                        onChange={(e) => {
                          const clean = isIndia
                            ? e.target.value.replace(/\D/g, "")
                            : e.target.value.replace(/[^\d+\-\s()]/g, "");
                          setContactPhone(clean);
                          const digits = clean.replace(/\D/g, "");
                          if (isIndia ? digits.length === 10 : digits.length >= 7 && digits.length <= 15) {
                            setAddressErrors((prev) => {
                              const copy = { ...prev };
                              delete copy.contactPhone;
                              return copy;
                            });
                          }
                        }}
                        placeholder={region.phonePlaceholder}
                        className="w-full bg-transparent text-[14px] font-semibold text-[#151919] outline-none font-mono"
                      />
                    </fieldset>
                    {addressErrors.contactPhone && (
                      <span className="text-[12px] text-[#4f7fae] font-semibold mt-1 block">{addressErrors.contactPhone}</span>
                    )}
                  </div>
                </div>

                {/* Save Address Button */}
                <div className="pt-2">
                  <button
                    type="submit"
                    className="kb-btn kb-btn-solid w-full sm:w-auto sm:px-10 h-[50px] justify-center"
                  >
                    <span>Save Address &amp; Continue</span>
                  </button>
                </div>
              </form>
            </div>

            {/* Right Column: Sticky Order Summary on Desktop */}
            <div className="hidden lg:block lg:col-span-5 xl:col-span-4 lg:sticky lg:top-24">
              <div className="border border-[#d2cfca] bg-[#e3e0dc]/55 p-6 space-y-4">
                <h4 className="text-[19px] font-bold text-[#151919] border-b border-[#d2cfca] pb-3">Order Summary</h4>
                {renderOrderSummaryBreakdown({ totalLabel: "Total Payable" })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
