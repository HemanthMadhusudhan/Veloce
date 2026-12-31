import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useShop } from "@/lib/store";
import { formatOrderId } from "@/lib/format";
import { useCatalog } from "@/lib/catalog-store";
import { SiteChrome } from "@/components/chrome";
import { ProductCardMedia } from "@/components/ProductCard";
import {
  createRazorpayOrder,
  verifyRazorpayPayment,
  creditVerifiedWalletTopup,
} from "@/lib/razorpay";
import {
  User,
  Package,
  PackageSearch,
  Heart,
  NotebookTabs,
  SlidersHorizontal,
  Wallet,
  Gift,
  ArrowLeft,
  ShieldCheck,
  Mail,
  MessageCircle,
  RefreshCw,
} from "lucide-react";
import { type AppUser, supabase } from "@/integrations/supabase/client";
import { ReferralCard } from "@/components/ReferralCard";
import { toast } from "sonner";

export const Route = createFileRoute("/profile")({
  validateSearch: (search: Record<string, unknown>): { tab?: string; orderId?: string } => {
    return {
      tab: typeof search.tab === "string" ? search.tab : undefined,
      orderId: typeof search.orderId === "string" ? search.orderId : undefined,
    };
  },
  head: () => ({ meta: [{ title: "My Account — Veloce Wear" }] }),
  component: () => (
    <SiteChrome>
      <ProfilePage />
    </SiteChrome>
  ),
});

type Address = {
  name: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  pincode: string;
};

const ADDR_KEY = "veloce wear.profile.address.v1";
const DEFAULT_ADDR: Address = {
  name: "",
  phone: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  pincode: "",
};

const STATUS_BADGE_CLASSES =
  "inline-block text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 border border-[#b8cfc4] bg-[#e2ece7] text-[#0fa958]";

function ProfilePage() {
  const nav = useNavigate();
  const { userEmail, signOut, orders, profile, updateProfile, addWalletBalance, authLoading, isAdmin, wishlist } =
    useShop();
  const { getById } = useCatalog();
  const search = Route.useSearch() as { tab?: string; orderId?: string };
  const rawTab = search.tab || (search.orderId ? "orders" : "menu");
  const desktopTab = rawTab === "menu" ? "overview" : rawTab;

  const setTab = (newTab: string) => {
    setViewingOrder(null);
    if (newTab !== rawTab) {
      nav({ to: `/profile?tab=${newTab}` });
    }
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  };

  const [addr, setAddr] = useState<Address>(DEFAULT_ADDR);
  const [saved, setSaved] = useState(false);
  const [viewingOrder, setViewingOrder] = useState<any>(null);

  useEffect(() => {
    if (search.orderId && orders.length > 0) {
      const targetId = search.orderId.toLowerCase();
      const found = orders.find(
        (o) =>
          o.id === search.orderId ||
          o.id?.toLowerCase() === targetId ||
          (o.id && targetId && o.id.toLowerCase().includes(targetId)),
      );
      if (found) setViewingOrder(found);
    }
  }, [search.orderId, orders]);

  const greetingName =
    profile?.fullName?.trim().split(/\s+/)[0] ||
    addr.name.trim().split(/\s+/)[0] ||
    (userEmail ? userEmail.split("@")[0] : "Member");

  useEffect(() => {
    if (!authLoading && !userEmail) nav({ to: "/login", replace: true });
  }, [userEmail, nav, authLoading]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(ADDR_KEY);
      if (raw) {
        setAddr({ ...DEFAULT_ADDR, ...JSON.parse(raw) });
      } else if (profile) {
        setAddr({
          name: profile.fullName ?? "",
          phone: profile.phone ?? "",
          line1: profile.addressLine1 ?? "",
          line2: profile.addressLine2 ?? "",
          city: profile.city ?? "",
          state: profile.state ?? "",
          pincode: profile.postalCode ?? "",
        });
      }
    } catch {}
  }, [profile]);

  if (authLoading || !userEmail) return null;

  const myOrders = orders.filter(
    (o) => !o.customer?.email || o.customer.email.toLowerCase() === userEmail.toLowerCase(),
  );
  const walletBalance = profile?.walletBalance || 0;
  const hasAddress = Boolean(addr.line1 || addr.city || addr.pincode);

  const saveAddress = async () => {
    localStorage.setItem(ADDR_KEY, JSON.stringify(addr));
    if (profile) {
      try {
        await updateProfile({
          fullName: addr.name,
          phone: addr.phone,
          addressLine1: addr.line1,
          addressLine2: addr.line2,
          city: addr.city,
          state: addr.state,
          postalCode: addr.pincode,
        });
      } catch (e) {
        console.error("Failed to sync profile to Supabase:", e);
      }
    }
    setSaved(true);
    toast.success("Changes saved", { duration: 1800 });
    setTimeout(() => setSaved(false), 1800);
  };

  const handleLogout = () => {
    signOut();
    nav({ to: "/", replace: true });
  };

  const menuItems: { id: string; label: string; icon: typeof User; to?: string }[] = [
    { id: "overview", label: "Account Overview", icon: User },
    { id: "orders", label: "My Orders", icon: Package },
    { id: "track", label: "Track Order", icon: PackageSearch, to: "/track-order" },
    { id: "wishlist", label: "Wishlist", icon: Heart, to: "/wishlist" },
    { id: "address", label: "Addresses", icon: NotebookTabs },
    { id: "wallet", label: "Veloce Wallet", icon: Wallet },
    { id: "referrals", label: "Refer & Earn", icon: Gift },
    { id: "settings", label: "Account Settings", icon: SlidersHorizontal },
  ];

  const renderMenuList = (isDesktop: boolean) => (
    <div className="flex flex-col">
      <nav className="flex flex-col">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const active = isDesktop ? desktopTab === item.id : rawTab === item.id || (rawTab === "menu" && item.id === "overview");
          const rowClass = `w-full flex items-center gap-4 px-5 py-4 text-left text-[15px] transition-colors cursor-pointer ${
            active
              ? "bg-[#eceae7] font-bold text-[#151919] border-y border-[#d2cfca] border-l-[3px] border-l-black pl-[17px]"
              : "bg-transparent font-semibold text-[#151919] border-y border-transparent hover:bg-[#e3e0dc]/55"
          }`;

          if (item.to) {
            return (
              <Link key={item.id} to={item.to as never} className={rowClass}>
                <Icon className="h-[22px] w-[22px] stroke-[1.7] shrink-0 text-[#151919]" />
                <span>{item.label}</span>
              </Link>
            );
          }

          return (
            <button key={item.id} onClick={() => setTab(item.id)} className={rowClass}>
              <Icon className="h-[22px] w-[22px] stroke-[1.7] shrink-0 text-[#151919]" />
              <span>{item.label}</span>
            </button>
          );
        })}

        {isAdmin && (
          <Link
            to="/admin"
            className="w-full flex items-center gap-4 px-5 py-4 text-left text-[15px] font-bold text-[#4f7fae] hover:bg-red-50 transition-colors"
          >
            <ShieldCheck className="h-[22px] w-[22px] stroke-[1.8] shrink-0" />
            <span>Admin Dashboard</span>
          </Link>
        )}
      </nav>

      <div className="px-5 pt-7 space-y-6">
        <button
          onClick={() => setTab("support")}
          className="block text-[15px] font-bold text-[#151919] hover:underline cursor-pointer text-left"
        >
          Need Help?
        </button>

        <button
          onClick={handleLogout}
          className="block text-[13px] font-bold uppercase tracking-wider text-[#151919] underline underline-offset-4 hover:opacity-70 cursor-pointer text-left"
        >
          Logout
        </button>
      </div>
    </div>
  );

  const renderSection = (section: string) => {
    if (section === "overview") {
      return (
        <div className="space-y-8">
          <div>
            <h2 className="text-2xl font-bold text-[#151919] tracking-tight">Account Overview</h2>
            <p className="text-[14px] text-[#565957] mt-1">{userEmail}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 border border-[#d2cfca] divide-y sm:divide-y-0 sm:divide-x divide-gray-200">
            <button
              onClick={() => setTab("orders")}
              className="p-5 text-left hover:bg-[#e3e0dc]/55 transition-colors cursor-pointer"
            >
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#565957]">Orders</div>
              <div className="text-2xl font-bold font-mono text-[#151919] mt-1">{myOrders.length}</div>
            </button>
            <button
              onClick={() => setTab("wallet")}
              className="p-5 text-left hover:bg-[#e3e0dc]/55 transition-colors cursor-pointer"
            >
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#565957]">Wallet Balance</div>
              <div className="text-2xl font-bold font-mono text-[#151919] mt-1">
                ₹{walletBalance.toLocaleString("en-IN")}
              </div>
            </button>
            <Link to="/wishlist" className="p-5 text-left hover:bg-[#e3e0dc]/55 transition-colors block">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#565957]">Wishlist</div>
              <div className="text-2xl font-bold font-mono text-[#151919] mt-1">{wishlist.length}</div>
            </Link>
          </div>

          {/* Latest Order */}
          <div className="border-t border-[#d2cfca] pt-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-bold uppercase tracking-wider text-[#151919]">Recent Orders</h3>
              {myOrders.length > 0 && (
                <button
                  onClick={() => setTab("orders")}
                  className="text-[13px] font-bold text-[#151919] underline underline-offset-4 cursor-pointer"
                >
                  View All
                </button>
              )}
            </div>
            {myOrders.length === 0 ? (
              <div className="border border-[#d2cfca] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-[14px] text-[#565957]">You haven't placed any orders yet.</p>
                <Link
                  to="/shop"
                  className="kb-btn kb-btn-solid px-6 h-[44px] text-[12px] justify-center"
                >
                  <span>Shop Now</span>
                </Link>
              </div>
            ) : (
              <div className="border border-[#d2cfca] divide-y divide-gray-200">
                {myOrders.slice(0, 3).map((o: any) => (
                  <div key={o.id} className="p-4 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="font-mono font-bold text-[14px] text-[#151919]">{formatOrderId(o.id)}</div>
                      <div className="text-[12px] text-[#565957] mt-0.5">
                        {new Date(o.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </div>
                    </div>
                    <span className={STATUS_BADGE_CLASSES}>{o.status || "PENDING"}</span>
                    <div className="flex items-center gap-4">
                      <span className="font-mono font-bold text-[14px] text-[#151919]">
                        ₹{(o.total || 0).toLocaleString("en-IN")}
                      </span>
                      <button
                        onClick={() => {
                          setTab("orders");
                          setViewingOrder(o);
                        }}
                        className="text-[13px] font-bold text-[#151919] underline underline-offset-4 cursor-pointer"
                      >
                        Details
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Saved Address Preview */}
          <div className="border-t border-[#d2cfca] pt-6 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-bold uppercase tracking-wider text-[#151919]">Default Address</h3>
              <button
                onClick={() => setTab("address")}
                className="text-[13px] font-bold text-[#151919] underline underline-offset-4 cursor-pointer"
              >
                {hasAddress ? "Edit" : "Add"}
              </button>
            </div>
            {hasAddress ? (
              <div className="text-[14px] text-gray-700 leading-relaxed">
                <p className="font-bold text-[#151919]">{addr.name || greetingName}</p>
                <p>
                  {addr.line1}
                  {addr.line2 ? `, ${addr.line2}` : ""}
                </p>
                <p>
                  {addr.city}
                  {addr.state ? `, ${addr.state}` : ""} — {addr.pincode}
                </p>
                {addr.phone && <p className="font-mono text-[#151919] mt-1">+91-{addr.phone}</p>}
              </div>
            ) : (
              <p className="text-[14px] text-[#565957]">No saved delivery address yet.</p>
            )}
          </div>

          {/* Rewards Link */}
          <div className="border-t border-[#d2cfca] pt-6 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Gift className="h-5 w-5 text-[#4f7fae] shrink-0" />
              <div>
                <div className="text-[14px] font-bold text-[#151919]">Spin & Win Rewards</div>
                <div className="text-[13px] text-[#565957]">Daily reward wheel & instant coupons</div>
              </div>
            </div>
            <button
              onClick={() => window.dispatchEvent(new CustomEvent("open-fortune-spin"))}
              className="border border-[#b8b5b0] px-4 py-2 text-[12px] font-bold uppercase tracking-wider text-[#151919] hover:border-[#151919] transition-colors cursor-pointer whitespace-nowrap"
            >
              Spin Now
            </button>
          </div>
        </div>
      );
    }

    if (section === "orders") {
      if (viewingOrder) {
        return (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d2cfca] pb-4">
              <button
                onClick={() => setViewingOrder(null)}
                className="inline-flex items-center gap-2 text-[13px] font-bold uppercase tracking-wider text-[#151919] hover:underline cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4 stroke-[2.5]" /> Back to My Orders
              </button>
              <div className="flex items-center gap-3">
                <Link
                  to="/track-order"
                  search={{ orderId: formatOrderId(viewingOrder.id) }}
                  className="inline-flex items-center gap-1.5 border border-[#151919] bg-[#151919] text-[#eceae7] px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider hover:bg-[#151919]/85 transition-colors"
                >
                  <PackageSearch className="h-3.5 w-3.5" />
                  <span>Track Order</span>
                </Link>
                <span className={STATUS_BADGE_CLASSES}>{viewingOrder.status || "PENDING"}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 border border-[#d2cfca] divide-y sm:divide-y-0 sm:divide-x divide-gray-200 text-[13px]">
              <div className="p-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#565957]">Order Number</div>
                <div className="font-mono font-bold text-[#151919] mt-0.5">{formatOrderId(viewingOrder.id)}</div>
              </div>
              <div className="p-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#565957]">Date Ordered</div>
                <div className="font-bold text-[#151919] mt-0.5">
                  {new Date(viewingOrder.createdAt).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </div>
              </div>
              <div className="p-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#565957]">Total Amount</div>
                <div className="font-mono font-bold text-[#151919] mt-0.5">
                  ₹{(viewingOrder.total || 0).toLocaleString("en-IN")}
                </div>
              </div>
            </div>

            <div className="border border-[#d2cfca] divide-y divide-gray-200">
              {viewingOrder.items?.map((it: any, i: number) => {
                const p = getById ? getById(it.id) : null;
                return (
                  <div key={i} className="group flex gap-4 p-4">
                    <div className="w-[84px] h-[96px] bg-[#e3e0dc] overflow-hidden shrink-0">
                      {p ? (
                        <ProductCardMedia
                          product={p}
                          sizes="84px"
                          loading="eager"
                          fetchPriority="high"
                          hoverBackdropClass="bg-[#e3e0dc]"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[#7a7c7b]">
                          <Package className="w-6 h-6" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <h4 className="text-[14px] font-bold text-[#151919] leading-snug">{p?.name || it.id}</h4>
                        <p className="text-[13px] text-[#565957] mt-1">
                          Size: <strong className="text-[#151919]">{it.size}</strong>
                          <span className="mx-2 text-gray-300">|</span>
                          Qty: <strong className="text-[#151919]">{it.qty}</strong>
                        </p>
                        {(it.customName || it.customNumber) && (
                          <p className="mt-1.5 inline-flex items-center gap-1.5 bg-[#151919] text-[#eceae7] px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.06em]">
                            Print: {it.customName || "PLAYER"}
                            {it.customNumber ? ` #${it.customNumber}` : ""}
                          </p>
                        )}
                      </div>
                      <p className="text-[14px] font-bold font-mono text-[#151919] mt-2">
                        ₹{(((p?.price || it.price || 999) + (it.customName ? 100 : 0)) * it.qty).toLocaleString("en-IN")}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="border border-[#d2cfca] p-5 space-y-2 text-[14px]">
                <h4 className="text-[12px] font-bold uppercase tracking-wider text-[#151919] border-b border-[#d2cfca] pb-2">
                  Order Summary
                </h4>
                <div className="flex justify-between text-[#565957]">
                  <span>Subtotal</span>
                  <span className="font-mono text-[#151919]">
                    ₹{(viewingOrder.subtotal || viewingOrder.total || 0).toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex justify-between text-[#565957]">
                  <span>Shipping</span>
                  {viewingOrder.shipping > 0 ? (
                    <span className="font-mono font-bold text-[#151919]">
                      ₹{Number(viewingOrder.shipping).toLocaleString("en-IN")}
                    </span>
                  ) : (
                    <span className="font-bold text-[#0fa958]">FREE</span>
                  )}
                </div>
                <div className="border-t border-[#d2cfca] pt-2 flex justify-between font-bold text-[#151919]">
                  <span>Total</span>
                  <span className="font-mono">₹{(viewingOrder.total || 0).toLocaleString("en-IN")}</span>
                </div>
              </div>

              {viewingOrder.customer && (
                <div className="border border-[#d2cfca] p-5 space-y-1 text-[14px] text-gray-700">
                  <h4 className="text-[12px] font-bold uppercase tracking-wider text-[#151919] border-b border-[#d2cfca] pb-2 mb-2">
                    Shipping Address
                  </h4>
                  <p className="font-bold text-[#151919]">{viewingOrder.customer.name}</p>
                  <p>{viewingOrder.customer.address}</p>
                  <p>
                    {viewingOrder.customer.city}
                    {viewingOrder.customer.state ? `, ${viewingOrder.customer.state}` : ""}
                    {viewingOrder.customer.pincode ? ` ${viewingOrder.customer.pincode}` : ""}
                  </p>
                  <p className="font-mono text-[#151919] pt-1">
                    Phone:{" "}
                    {viewingOrder.customer.phone?.trim().startsWith("+")
                      ? viewingOrder.customer.phone
                      : `+91-${viewingOrder.customer.phone}`}
                  </p>
                </div>
              )}
            </div>
          </div>
        );
      }

      return (
        <div className="space-y-6">
          <h2 className="text-2xl font-bold text-[#151919] tracking-tight">My Orders</h2>
          {myOrders.length === 0 ? (
            <div className="border border-[#d2cfca] py-14 px-6 text-center">
              <Package className="w-10 h-10 text-gray-300 mx-auto mb-3 stroke-[1.5]" />
              <h3 className="text-[16px] font-bold text-[#151919]">No orders placed yet</h3>
              <p className="text-[14px] text-[#565957] mt-1 mb-6">Explore our matchwear and jerseys collection.</p>
              <Link
                to="/shop"
                className="kb-btn kb-btn-solid px-7 h-[46px] text-[12px] justify-center"
              >
                <span>Start Shopping</span>
              </Link>
            </div>
          ) : (
            <div className="border border-[#d2cfca] divide-y divide-gray-200">
              {myOrders.map((o: any) => (
                <div key={o.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-mono font-bold text-[15px] text-[#151919]">{formatOrderId(o.id)}</span>
                      <span className={STATUS_BADGE_CLASSES}>{o.status || "PENDING"}</span>
                    </div>
                    <div className="text-[13px] text-[#565957]">
                      {new Date(o.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}{" "}
                      · {o.items?.length || 0} {o.items?.length === 1 ? "item" : "items"}
                    </div>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-5">
                    <span className="font-mono font-bold text-[15px] text-[#151919]">
                      ₹{(o.total || 0).toLocaleString("en-IN")}
                    </span>
                    <button
                      onClick={() => setViewingOrder(o)}
                      className="border border-[#b8b5b0] px-4 py-2 text-[12px] font-bold uppercase tracking-wider text-[#151919] hover:border-[#151919] transition-colors cursor-pointer"
                    >
                      View Details
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    if (section === "wallet") {
      return (
        <div className="space-y-6">
          <h2 className="text-2xl font-bold text-[#151919] tracking-tight">Veloce Wallet</h2>
          <WalletTab profile={profile} addWalletBalance={addWalletBalance} />
        </div>
      );
    }

    if (section === "address") {
      return (
        <div className="space-y-6">
          <h2 className="text-2xl font-bold text-[#151919] tracking-tight">Addresses</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl">
            <div>
              <label className="text-[11px] font-bold text-[#565957] uppercase tracking-wider">Full Name *</label>
              <input
                value={addr.name}
                onChange={(e) => setAddr({ ...addr, name: e.target.value })}
                placeholder="Enter full name"
                className="mt-1.5 w-full border border-[#b8b5b0] px-3.5 py-2.5 text-[14px] font-medium text-[#151919] focus:outline-none focus:border-[#151919]"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-[#565957] uppercase tracking-wider">Phone Number *</label>
              <input
                value={addr.phone}
                onChange={(e) => setAddr({ ...addr, phone: e.target.value })}
                placeholder="10-digit mobile number"
                className="mt-1.5 w-full border border-[#b8b5b0] px-3.5 py-2.5 text-[14px] font-medium text-[#151919] font-mono focus:outline-none focus:border-[#151919]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-[11px] font-bold text-[#565957] uppercase tracking-wider">Address Line 1 *</label>
              <input
                value={addr.line1}
                onChange={(e) => setAddr({ ...addr, line1: e.target.value })}
                placeholder="House / Flat / Street"
                className="mt-1.5 w-full border border-[#b8b5b0] px-3.5 py-2.5 text-[14px] font-medium text-[#151919] focus:outline-none focus:border-[#151919]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-[11px] font-bold text-[#565957] uppercase tracking-wider">Address Line 2</label>
              <input
                value={addr.line2}
                onChange={(e) => setAddr({ ...addr, line2: e.target.value })}
                placeholder="Landmark, Area (optional)"
                className="mt-1.5 w-full border border-[#b8b5b0] px-3.5 py-2.5 text-[14px] font-medium text-[#151919] focus:outline-none focus:border-[#151919]"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-[#565957] uppercase tracking-wider">City *</label>
              <input
                value={addr.city}
                onChange={(e) => setAddr({ ...addr, city: e.target.value })}
                placeholder="City"
                className="mt-1.5 w-full border border-[#b8b5b0] px-3.5 py-2.5 text-[14px] font-medium text-[#151919] focus:outline-none focus:border-[#151919]"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-[#565957] uppercase tracking-wider">Pincode *</label>
              <input
                value={addr.pincode}
                onChange={(e) => setAddr({ ...addr, pincode: e.target.value })}
                placeholder="Pincode"
                className="mt-1.5 w-full border border-[#b8b5b0] px-3.5 py-2.5 text-[14px] font-medium text-[#151919] font-mono focus:outline-none focus:border-[#151919]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-[11px] font-bold text-[#565957] uppercase tracking-wider">State *</label>
              <input
                value={addr.state}
                onChange={(e) => setAddr({ ...addr, state: e.target.value })}
                placeholder="State"
                className="mt-1.5 w-full border border-[#b8b5b0] px-3.5 py-2.5 text-[14px] font-medium text-[#151919] focus:outline-none focus:border-[#151919]"
              />
            </div>
            <div className="sm:col-span-2 pt-2">
              <button
                onClick={saveAddress}
                className="kb-btn kb-btn-solid w-full sm:w-auto sm:px-10 h-[48px] text-[13px] justify-center"
              >
                <span>{saved ? "Saved ✓" : "Save Address"}</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (section === "settings") {
      return (
        <div className="space-y-6 max-w-xl">
          <h2 className="text-2xl font-bold text-[#151919] tracking-tight">Account Settings</h2>
          <div className="space-y-4">
            <div>
              <label className="text-[11px] font-bold text-[#565957] uppercase tracking-wider">Full Name</label>
              <input
                value={addr.name}
                onChange={(e) => setAddr({ ...addr, name: e.target.value })}
                placeholder="Enter full name"
                className="mt-1.5 w-full border border-[#b8b5b0] px-3.5 py-2.5 text-[14px] font-medium text-[#151919] focus:outline-none focus:border-[#151919]"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-[#565957] uppercase tracking-wider">Email Address</label>
              <input
                value={userEmail}
                disabled
                className="mt-1.5 w-full border border-[#d2cfca] bg-[#e3e0dc] px-3.5 py-2.5 text-[14px] font-medium text-[#565957] cursor-not-allowed"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-[#565957] uppercase tracking-wider">Phone Number</label>
              <input
                value={addr.phone}
                onChange={(e) => setAddr({ ...addr, phone: e.target.value })}
                placeholder="10-digit mobile number"
                className="mt-1.5 w-full border border-[#b8b5b0] px-3.5 py-2.5 text-[14px] font-medium text-[#151919] font-mono focus:outline-none focus:border-[#151919]"
              />
            </div>
            <div className="pt-2">
              <button
                onClick={saveAddress}
                className="kb-btn kb-btn-solid w-full sm:w-auto sm:px-10 h-[48px] text-[13px] justify-center"
              >
                <span>{saved ? "Saved ✓" : "Save Changes"}</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (section === "referrals" && profile?.id) {
      return (
        <div className="space-y-6">
          <h2 className="text-2xl font-bold text-[#151919] tracking-tight">Refer &amp; Earn</h2>
          <ReferralCard userId={profile.id} />
        </div>
      );
    }

    if (section === "support") {
      return (
        <div className="space-y-6">
          <h2 className="text-2xl font-bold text-[#151919] tracking-tight">Need Help?</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 border border-[#d2cfca] divide-y sm:divide-y-0 sm:divide-x divide-gray-200">
            <div className="p-5 space-y-2.5">
              <Mail className="h-5 w-5 text-[#151919]" />
              <h3 className="text-[14px] font-bold text-[#151919]">Email Support</h3>
              <p className="text-[13px] text-[#565957]">Sizing help, order tracking & returns.</p>
              <a href="mailto:velocewears@gmail.com" className="inline-block text-[13px] font-bold text-[#151919] underline">
                velocewears@gmail.com
              </a>
            </div>
            <div className="p-5 space-y-2.5">
              <MessageCircle className="h-5 w-5 text-[#151919]" />
              <h3 className="text-[14px] font-bold text-[#151919]">Telegram</h3>
              <p className="text-[13px] text-[#565957]">Mon–Sat, 10am–8pm IST.</p>
              <a
                href="https://t.me/Velocewear"
                target="_blank"
                rel="noreferrer"
                className="inline-block text-[13px] font-bold text-[#151919] underline"
              >
                @Velocewear →
              </a>
            </div>
            <div className="p-5 space-y-2.5">
              <RefreshCw className="h-5 w-5 text-[#151919]" />
              <h3 className="text-[14px] font-bold text-[#151919]">Returns & Exchanges</h3>
              <p className="text-[13px] text-[#565957]">4-day easy replacement policy.</p>
              <Link
                to="/info/$page"
                params={{ page: "returns" }}
                className="inline-block text-[13px] font-bold text-[#151919] underline"
              >
                View Policy →
              </Link>
            </div>
          </div>
        </div>
      );
    }

    return null;
  };

  return (
    <div className="w-full min-h-[75vh] bg-[#eceae7] font-sans text-[#151919]">
      {/* ======================================================== */}
      {/* DESKTOP (lg+) — CLEAN PUMA-STYLE 2-COLUMN LAYOUT */}
      {/* ======================================================== */}
      <div className="hidden lg:block mx-auto max-w-6xl px-8 pt-6 pb-20">
        <div className="pb-6 mb-2 border-b border-[#d2cfca]">
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#151919]">
            Hello, {greetingName}
          </h1>
        </div>

        <div className="grid grid-cols-12 pt-6 items-start">
          <aside className="col-span-3 pr-4">{renderMenuList(true)}</aside>
          <main className="col-span-9 border-l border-[#d2cfca] pl-10 min-w-0 min-h-[420px]">
            {renderSection(desktopTab)}
          </main>
        </div>
      </div>

      {/* ======================================================== */}
      {/* MOBILE (< lg) — EXACT REFERENCE LAYOUT */}
      {/* ======================================================== */}
      <div className="lg:hidden w-full bg-[#eceae7] pb-16">
        {rawTab === "menu" ? (
          <div>
            <div className="px-5 py-6 border-b border-[#d2cfca]">
              <h1 className="font-display text-2xl font-bold tracking-tight text-[#151919]">
                Hello, {greetingName}
              </h1>
            </div>
            <div className="pt-2">{renderMenuList(false)}</div>
          </div>
        ) : (
          <div>
            <div className="px-5 py-4 border-b border-[#d2cfca]">
              <button
                onClick={() => {
                  if (viewingOrder) setViewingOrder(null);
                  else setTab("menu");
                }}
                className="inline-flex items-center gap-2 text-[14px] font-bold text-[#151919] cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4 stroke-[2.5]" />
                <span>Back to Account</span>
              </button>
            </div>
            <div className="px-5 py-6">{renderSection(rawTab)}</div>
          </div>
        )}
      </div>
    </div>
  );
}

declare global {
  interface Window {
    Razorpay: any;
  }
}

const loadRazorpay = () => {
  return new Promise((resolve) => {
    if (window.Razorpay) {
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

function WalletTab({
  profile,
  addWalletBalance,
}: {
  profile: AppUser | null;
  addWalletBalance: (amt: number, desc: string) => Promise<void>;
}) {
  const [amount, setAmount] = useState("500");
  const [loading, setLoading] = useState(false);
  const [txns, setTxns] = useState<any[]>([]);

  useEffect(() => {
    if (!profile?.id) return;
    supabase
      .from("wallet_transactions")
      .select("*")
      .eq("user_id", profile.id)
      .order("created_at", { ascending: false })
      .limit(20)
      .then(({ data, error }) => {
        if (!error && data) setTxns(data);
      });
  }, [profile?.id]);

  const handleAddMoney = async () => {
    const amtNum = parseInt(amount);
    if (!amtNum || amtNum < 1) return toast.error("Minimum amount is ₹1");
    if (amtNum > 5000) return toast.error("Maximum add amount is ₹5,000");
    if ((profile?.walletBalance || 0) + amtNum > 5000)
      return toast.error("Maximum wallet balance allowed is ₹5,000");

    setLoading(true);
    try {
      const res = await loadRazorpay();
      if (!res) throw new Error("Razorpay SDK failed to load");

      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData?.session?.access_token;
      if (!accessToken) {
        toast.error("Please sign in to add money to your wallet");
        return;
      }

      const orderData = await createRazorpayOrder({
        data: {
          mode: "wallet_topup",
          topupAmountInr: amtNum,
          isIndia: true,
          accessToken,
          receipt: "wallet_" + Date.now(),
        },
      });

      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: orderData.amount,
        currency: orderData.currency,
        name: "Veloce Wear Wallet",
        description: "Add money to wallet",
        order_id: orderData.order_id,
        handler: async function (response: any) {
          try {
            await verifyRazorpayPayment({
              data: {
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                expectedAmountPaise: orderData.amount,
              },
            });
            const creditRes = await creditVerifiedWalletTopup({
              data: {
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                accessToken,
              },
            });
            toast.success(`Successfully added ₹${creditRes.creditedInr} to your wallet!`);
            window.location.reload();
          } catch {
            toast.error("Payment verification failed");
          }
        },
        prefill: {
          name: profile?.fullName || "",
          email: profile?.email || "",
          contact: profile?.phone || "",
        },
        theme: { color: "#181818" },
      };

      const rzp1 = new window.Razorpay(options);
      rzp1.on("payment.failed", function (response: any) {
        toast.error(response.error.description);
      });
      rzp1.open();
    } catch (err: any) {
      toast.error(err.message || "Failed to initiate payment");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-5 space-y-4">
        <div className="border border-[#d2cfca] p-5 bg-[#e3e0dc]/55">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#565957]">Available Balance</div>
          <div className="font-mono text-3xl font-bold text-[#151919] mt-1">
            ₹{(profile?.walletBalance || 0).toLocaleString("en-IN")}
          </div>
        </div>

        <div className="border border-[#d2cfca] p-5 space-y-4 bg-[#eceae7]">
          <h3 className="text-[12px] font-bold uppercase tracking-wider text-[#151919]">Add Money</h3>
          <div className="grid grid-cols-3 gap-2">
            {["200", "500", "1000"].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setAmount(preset)}
                className={`py-2.5 text-[13px] font-bold border transition-colors cursor-pointer ${
                  amount === preset
                    ? "bg-[#151919] border-[#181818] text-white"
                    : "border-[#b8b5b0] text-[#151919] hover:border-[#151919] bg-[#eceae7]"
                }`}
              >
                +₹{preset}
              </button>
            ))}
          </div>

          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="500"
            className="w-full border border-[#b8b5b0] px-3.5 py-2.5 text-[14px] font-bold text-[#151919] font-mono focus:outline-none focus:border-[#151919]"
          />

          <button
            onClick={handleAddMoney}
            disabled={loading}
            className="kb-btn kb-btn-solid w-full h-[46px] text-[13px] justify-center disabled:opacity-50"
          >
            <span>{loading ? "Processing..." : `ADD ₹${amount || 0} TO WALLET`}</span>
          </button>
        </div>
      </div>

      <div className="lg:col-span-7 border border-[#d2cfca] bg-[#eceae7]">
        <div className="px-5 py-3.5 border-b border-[#d2cfca] bg-[#e3e0dc]/55">
          <h3 className="text-[12px] font-bold uppercase tracking-wider text-[#151919]">Recent Transactions</h3>
        </div>
        {txns.length === 0 ? (
          <div className="p-10 text-[14px] text-[#565957] text-center">No transactions yet</div>
        ) : (
          <div className="divide-y divide-gray-200">
            {txns.map((t) => (
              <div key={t.id} className="flex justify-between items-center px-5 py-3.5">
                <div className="pr-3 min-w-0">
                  <div className="font-bold text-[14px] text-[#151919] line-clamp-1">
                    {t.description || "Wallet Update"}
                  </div>
                  <div className="text-[12px] text-[#565957] mt-0.5">
                    {new Date(t.created_at).toLocaleDateString("en-IN")}
                  </div>
                </div>
                <span
                  className={`font-bold font-mono text-[14px] whitespace-nowrap ${
                    t.type === "credit" ? "text-[#0fa958]" : "text-[#151919]"
                  }`}
                >
                  {t.type === "credit" ? "+" : "-"}₹{t.amount}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
