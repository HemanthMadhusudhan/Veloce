import { useMemo, useState } from "react";
import {
  Calendar,
  Clock,
  Copy,
  Flame,
  Pencil,
  Plus,
  Power,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  getOfferStatus,
  useSalesOffers,
  type SaleOfferDiscountType,
  type SaleOfferItem,
  type SaleOfferStatus,
} from "@/lib/sales-offers";

type DraftOffer = {
  id?: string;
  title: string;
  bannerText: string;
  badge: string;
  link: string;
  enabled: boolean;
  showInBanner: boolean;
  announceWhenUpcoming: boolean;
  startsAtInput: string;
  endsAtInput: string;
  hasCoupon: boolean;
  couponCode: string;
  discountType: SaleOfferDiscountType;
  discountValue: string;
  maxDiscount: string;
  minOrderValue: string;
  prepaidOnly: boolean;
  oncePerAccount: boolean;
};

const EMPTY_DRAFT: DraftOffer = {
  title: "",
  bannerText: "",
  badge: "LIVE SALE",
  link: "/shop",
  enabled: true,
  showInBanner: true,
  announceWhenUpcoming: true,
  startsAtInput: "",
  endsAtInput: "",
  hasCoupon: true,
  couponCode: "",
  discountType: "percentage",
  discountValue: "15",
  maxDiscount: "",
  minOrderValue: "",
  prepaidOnly: true,
  oncePerAccount: false,
};

function toLocalDatetimeInput(ts?: number | null): string {
  if (!ts || !Number.isFinite(ts)) return "";
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function parseDatetimeInput(val: string): number | null {
  if (!val.trim()) return null;
  const ms = new Date(val).getTime();
  return Number.isFinite(ms) ? ms : null;
}

function offerToDraft(offer: SaleOfferItem): DraftOffer {
  return {
    id: offer.id,
    title: offer.title,
    bannerText: offer.bannerText,
    badge: offer.badge || "",
    link: offer.link || "",
    enabled: offer.enabled,
    showInBanner: offer.showInBanner,
    announceWhenUpcoming: Boolean(offer.announceWhenUpcoming),
    startsAtInput: toLocalDatetimeInput(offer.startsAt),
    endsAtInput: toLocalDatetimeInput(offer.endsAt),
    hasCoupon: offer.hasCoupon,
    couponCode: offer.couponCode || "",
    discountType: offer.discountType || "percentage",
    discountValue: offer.discountValue ? String(offer.discountValue) : "",
    maxDiscount: offer.maxDiscount ? String(offer.maxDiscount) : "",
    minOrderValue: offer.minOrderValue ? String(offer.minOrderValue) : "",
    prepaidOnly: Boolean(offer.prepaidOnly),
    oncePerAccount: Boolean(offer.oncePerAccount),
  };
}

function formatDateTimeShort(ts?: number | null): string {
  if (!ts) return "—";
  return new Date(ts).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatCountdown(targetMs: number): string {
  const diff = Math.max(0, targetMs - Date.now());
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff / 3600000) % 24);
  const mins = Math.floor((diff / 60000) % 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

const STATUS_BADGE: Record<SaleOfferStatus, { label: string; cls: string }> = {
  active: { label: "LIVE NOW", cls: "border-emerald-300 bg-emerald-50 text-emerald-700" },
  upcoming: { label: "UPCOMING", cls: "border-amber-300 bg-amber-50 text-amber-800" },
  expired: { label: "EXPIRED", cls: "border-neutral-300 bg-neutral-100 text-neutral-500" },
  disabled: { label: "DISABLED", cls: "border-rose-200 bg-rose-50 text-rose-600" },
};

const QUICK_LINKS = [
  { label: "All Shop", value: "/shop" },
  { label: "26/27", value: "/new-kits" },
  { label: "Player Version", value: "/player-version" },
  { label: "Football", value: "/shop/football" },
  { label: "Cricket", value: "/shop/cricket" },
];

const inputCls =
  "w-full rounded-none border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-black outline-none focus:border-black transition-colors";

export function SalesOffersTab() {
  const { offers, saveOffers, removeOffer, loaded, saving } = useSalesOffers();
  const [filter, setFilter] = useState<SaleOfferStatus | "all">("all");
  const [editorOpen, setEditorOpen] = useState(false);
  const [draft, setDraft] = useState<DraftOffer>(EMPTY_DRAFT);
  const [submitting, setSubmitting] = useState(false);

  const counts = useMemo(() => {
    const now = Date.now();
    const map: Record<SaleOfferStatus | "all", number> = {
      all: offers.length,
      active: 0,
      upcoming: 0,
      expired: 0,
      disabled: 0,
    };
    offers.forEach((o) => {
      map[getOfferStatus(o, now)]++;
    });
    return map;
  }, [offers]);

  const filteredOffers = useMemo(() => {
    const now = Date.now();
    return offers.filter((o) => (filter === "all" ? true : getOfferStatus(o, now) === filter));
  }, [offers, filter]);

  const openCreate = (preset?: "live" | "upcoming") => {
    if (preset === "upcoming") {
      const tomorrow = new Date(Date.now() + 24 * 3600000);
      tomorrow.setMinutes(0, 0, 0);
      const ends = new Date(tomorrow.getTime() + 72 * 3600000);
      setDraft({
        ...EMPTY_DRAFT,
        title: "Upcoming Weekend Drop Sale",
        bannerText: "UPCOMING MATCHDAY SALE — EXTRA 15% OFF PREPAID ORDERS",
        badge: "UPCOMING",
        startsAtInput: toLocalDatetimeInput(tomorrow.getTime()),
        endsAtInput: toLocalDatetimeInput(ends.getTime()),
        announceWhenUpcoming: true,
        couponCode: "MATCH15",
        discountType: "percentage",
        discountValue: "15",
      });
    } else {
      setDraft({ ...EMPTY_DRAFT });
    }
    setEditorOpen(true);
  };

  const openEdit = (offer: SaleOfferItem) => {
    setDraft(offerToDraft(offer));
    setEditorOpen(true);
  };

  const handleSaveDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = draft.title.trim();
    const bannerText = draft.bannerText.trim() || title;
    const couponCode = draft.couponCode.trim().toUpperCase();
    const discountValue = Number(draft.discountValue) || 0;
    const maxDiscount = Number(draft.maxDiscount) || undefined;
    const minOrderValue = Number(draft.minOrderValue) || undefined;
    const startsAt = parseDatetimeInput(draft.startsAtInput);
    const endsAt = parseDatetimeInput(draft.endsAtInput);

    if (!title) {
      toast.error("Please enter a sale or offer title");
      return;
    }
    if (draft.showInBanner && !bannerText) {
      toast.error("Please enter announcement banner text");
      return;
    }
    if (startsAt && endsAt && endsAt <= startsAt) {
      toast.error("End date & time must be after start date & time");
      return;
    }
    if (draft.hasCoupon) {
      if (!couponCode || !/^[A-Z0-9_-]{3,24}$/.test(couponCode)) {
        toast.error("Coupon code must be 3–24 characters (letters, numbers, - or _)");
        return;
      }
      if (discountValue <= 0) {
        toast.error("Discount value must be greater than 0");
        return;
      }
      if (draft.discountType === "percentage" && discountValue > 90) {
        toast.error("Percentage discount cannot exceed 90%");
        return;
      }
      const duplicate = offers.find(
        (o) => o.id !== draft.id && o.hasCoupon && o.couponCode?.toUpperCase() === couponCode,
      );
      if (duplicate) {
        toast.error(`Coupon code "${couponCode}" is already used by "${duplicate.title}"`);
        return;
      }
    }

    const nextItem: SaleOfferItem = {
      id: draft.id || `offer-${Date.now()}`,
      title,
      bannerText,
      badge: draft.badge.trim() || undefined,
      link: draft.link.trim() || undefined,
      enabled: draft.enabled,
      showInBanner: draft.showInBanner,
      announceWhenUpcoming: draft.announceWhenUpcoming,
      startsAt,
      endsAt,
      hasCoupon: draft.hasCoupon,
      couponCode: draft.hasCoupon ? couponCode : undefined,
      discountType: draft.discountType,
      discountValue: draft.hasCoupon ? discountValue : 0,
      maxDiscount: draft.hasCoupon && draft.discountType === "percentage" ? maxDiscount : undefined,
      minOrderValue: draft.hasCoupon ? minOrderValue : undefined,
      prepaidOnly: draft.hasCoupon ? draft.prepaidOnly : false,
      oncePerAccount: draft.hasCoupon ? draft.oncePerAccount : false,
      createdAt: draft.id
        ? offers.find((o) => o.id === draft.id)?.createdAt || Date.now()
        : Date.now(),
    };

    setSubmitting(true);
    try {
      const nextList = draft.id
        ? offers.map((o) => (o.id === draft.id ? nextItem : o))
        : [nextItem, ...offers];
      await saveOffers(nextList);
      toast.success(draft.id ? "Sale / offer updated!" : "Sale / offer created!");
      setEditorOpen(false);
    } catch (err: any) {
      toast.error(err?.message || "Failed to save offer. Check Supabase site_settings permissions.");
    } finally {
      setSubmitting(false);
    }
  };

  const toggleEnabled = async (offer: SaleOfferItem) => {
    try {
      await saveOffers(
        offers.map((o) => (o.id === offer.id ? { ...o, enabled: !o.enabled } : o)),
      );
      toast.success(offer.enabled ? `"${offer.title}" disabled` : `"${offer.title}" enabled`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to toggle offer");
    }
  };

  const handleDelete = async (offer: SaleOfferItem) => {
    if (!confirm(`Delete "${offer.title}"?`)) return;
    try {
      await removeOffer(offer.id);
      toast.success("Offer deleted");
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete offer");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold">Sales, Offers & Upcoming Campaigns</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Schedule upcoming sales, announce live deals in the top ticker banner, and manage checkout coupon codes.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => openCreate("upcoming")}
            className="inline-flex items-center gap-2 rounded-none border border-black bg-white px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.2em] text-black hover:bg-neutral-50 transition-colors cursor-pointer"
          >
            <Calendar className="h-3.5 w-3.5" /> Schedule Upcoming Sale
          </button>
          <button
            type="button"
            onClick={() => openCreate("live")}
            className="inline-flex items-center gap-2 rounded-none bg-black px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.2em] text-white hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> New Offer
          </button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Total Offers" value={counts.all} />
        <StatCard label="Live Now" value={counts.active} accent="text-emerald-600" />
        <StatCard label="Upcoming Scheduled" value={counts.upcoming} accent="text-amber-600" />
        <StatCard label="Expired / Off" value={counts.expired + counts.disabled} accent="text-neutral-500" />
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-3">
        {(["all", "active", "upcoming", "expired", "disabled"] as const).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em] border transition cursor-pointer ${
              filter === key
                ? "border-black bg-black text-white"
                : "border-gray-300 bg-white text-neutral-600 hover:border-black hover:text-black"
            }`}
          >
            {key === "active" ? "Live" : key} · {counts[key]}
          </button>
        ))}
      </div>

      {/* Offers List */}
      {!loaded && offers.length === 0 ? (
        <div className="border border-dashed border-gray-300 p-10 text-center text-xs text-muted-foreground">
          Loading sales & offers...
        </div>
      ) : filteredOffers.length === 0 ? (
        <div className="border border-dashed border-gray-300 p-10 text-center space-y-3">
          <div className="text-sm font-semibold text-black">
            {offers.length === 0
              ? "No sales or offers configured yet"
              : `No ${filter} offers found`}
          </div>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            Create a live offer or schedule an upcoming sale with a start/end window and optional coupon code.
          </p>
          <button
            type="button"
            onClick={() => openCreate("upcoming")}
            className="inline-flex items-center gap-2 bg-black px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.2em] text-white cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Create First Offer
          </button>
        </div>
      ) : (
        <div className="grid gap-4">
          {filteredOffers.map((offer) => {
            const st = getOfferStatus(offer);
            const badge = STATUS_BADGE[st];
            return (
              <div
                key={offer.id}
                className="border border-gray-300 bg-white p-5 transition-colors hover:border-black"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.18em] ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                      {offer.badge && (
                        <span className="bg-red-600 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
                          {offer.badge}
                        </span>
                      )}
                      {offer.showInBanner && (
                        <span className="border border-gray-300 bg-gray-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-700">
                          Banner Ticker
                        </span>
                      )}
                      {st === "upcoming" && offer.startsAt && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700">
                          <Clock className="h-3 w-3" /> Starts in {formatCountdown(offer.startsAt)}
                        </span>
                      )}
                      {st === "active" && offer.endsAt && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                          <Clock className="h-3 w-3" /> Ends in {formatCountdown(offer.endsAt)}
                        </span>
                      )}
                    </div>

                    <h3 className="font-display text-lg font-bold text-black">{offer.title}</h3>

                    {offer.bannerText && (
                      <div className="border border-neutral-200 bg-[#0c0f17] px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-neutral-200 flex flex-wrap items-center gap-2">
                        <Flame className="h-3.5 w-3.5 text-red-500 shrink-0" />
                        <span>{offer.bannerText}</span>
                        {offer.hasCoupon && offer.couponCode && (
                          <span className="ml-auto inline-flex items-center gap-1 border border-white/25 bg-white/15 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                            CODE: {offer.couponCode}
                          </span>
                        )}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-1 text-xs text-neutral-600">
                      {offer.hasCoupon && offer.couponCode ? (
                        <>
                          <span className="inline-flex items-center gap-1.5 font-mono font-bold text-black">
                            <Tag className="h-3.5 w-3.5 text-red-600" />
                            {offer.couponCode}
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(offer.couponCode!);
                                toast.success(`Copied ${offer.couponCode}`);
                              }}
                              className="text-neutral-400 hover:text-black cursor-pointer"
                              title="Copy code"
                            >
                              <Copy className="h-3 w-3" />
                            </button>
                          </span>
                          <span className="font-semibold text-emerald-700">
                            {offer.discountType === "percentage"
                              ? `${offer.discountValue}% OFF`
                              : `₹${offer.discountValue} OFF`}
                            {offer.maxDiscount ? ` (Max ₹${offer.maxDiscount})` : ""}
                          </span>
                          {offer.minOrderValue ? <span>Min order ₹{offer.minOrderValue}</span> : null}
                          {offer.prepaidOnly && (
                            <span className="border border-neutral-300 px-1.5 py-0.5 text-[10px] font-bold uppercase">
                              Prepaid Only
                            </span>
                          )}
                          {offer.oncePerAccount && (
                            <span className="border border-neutral-300 px-1.5 py-0.5 text-[10px] font-bold uppercase">
                              1× Per Account
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-neutral-500">Announcement only (no coupon code)</span>
                      )}
                    </div>

                    {(offer.startsAt || offer.endsAt || offer.link) && (
                      <div className="flex flex-wrap gap-x-5 gap-y-1 text-[11px] text-neutral-500">
                        {offer.startsAt && <span>Starts: {formatDateTimeShort(offer.startsAt)}</span>}
                        {offer.endsAt && <span>Ends: {formatDateTimeShort(offer.endsAt)}</span>}
                        {offer.link && <span>Link: {offer.link}</span>}
                        {st === "upcoming" && (
                          <span>
                            Pre-launch banner: {offer.announceWhenUpcoming ? "Visible" : "Hidden until start"}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => toggleEnabled(offer)}
                      className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider cursor-pointer ${
                        offer.enabled
                          ? "border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                          : "border-gray-300 bg-white text-neutral-600 hover:border-black"
                      }`}
                    >
                      <Power className="h-3.5 w-3.5" />
                      {offer.enabled ? "On" : "Off"}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(offer)}
                      className="inline-flex items-center gap-1 border border-gray-300 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-black hover:border-black cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleDelete(offer)}
                      className="inline-flex items-center gap-1 border border-gray-300 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-red-600 hover:border-red-600 cursor-pointer"
                      aria-label="Delete offer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Slide-Over Modal */}
      {editorOpen && (
        <div
          className="fixed inset-0 z-[120] flex justify-end bg-black/50 backdrop-blur-xs"
          onClick={() => setEditorOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="h-full w-full max-w-xl overflow-y-auto border-l border-gray-300 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-gray-200 pb-4">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.26em] text-red-600">
                  {draft.id ? "Edit Campaign" : "New Campaign"}
                </div>
                <h3 className="font-display text-xl font-bold">
                  {draft.id ? draft.title || "Edit Sale / Offer" : "Add Sale or Offer"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="border border-gray-300 p-2 hover:border-black cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveDraft} className="mt-5 space-y-5 text-sm">
              {/* Live Ticker Preview */}
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-neutral-500">
                  Top Bar Live Preview
                </div>
                <div className="flex min-h-[34px] items-center gap-2 overflow-hidden bg-[#0c0f17] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-neutral-200">
                  {draft.badge.trim() && (
                    <span className="shrink-0 rounded bg-red-600 px-1.5 py-0.5 text-[9px] font-black tracking-wider text-white">
                      {draft.badge.trim()}
                    </span>
                  )}
                  <Flame className="h-3 w-3 shrink-0 fill-red-500 text-red-500" />
                  <span className="truncate">
                    {draft.bannerText.trim() || draft.title.trim() || "YOUR ANNOUNCEMENT TEXT HERE"}
                  </span>
                  {draft.hasCoupon && draft.couponCode.trim() && (
                    <span className="ml-auto inline-flex shrink-0 items-center gap-1 rounded border border-white/25 bg-white/15 px-1.5 py-0.5 font-mono text-[9px] tracking-widest text-white">
                      <Tag className="h-2.5 w-2.5 text-amber-300" />
                      CODE: <strong className="text-amber-300">{draft.couponCode.trim().toUpperCase()}</strong>
                    </span>
                  )}
                </div>
              </div>

              {/* Basic Details */}
              <div className="space-y-3 border border-gray-200 p-4">
                <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-black">
                  1. Campaign Details
                </div>
                <Field label="Campaign Title *">
                  <input
                    value={draft.title}
                    onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                    placeholder="e.g. World Cup Launch Sale"
                    className={inputCls}
                  />
                </Field>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field label="Banner Badge (Optional)">
                    <input
                      value={draft.badge}
                      onChange={(e) => setDraft({ ...draft, badge: e.target.value.toUpperCase() })}
                      placeholder="e.g. LIVE SALE, UPCOMING"
                      className={`${inputCls} font-bold uppercase`}
                    />
                  </Field>
                  <Field label="Click Destination (Optional)">
                    <input
                      value={draft.link}
                      onChange={(e) => setDraft({ ...draft, link: e.target.value })}
                      placeholder="/shop or /new-kits"
                      className={`${inputCls} font-mono text-xs`}
                    />
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {QUICK_LINKS.map((ql) => (
                        <button
                          key={ql.value}
                          type="button"
                          onClick={() => setDraft({ ...draft, link: ql.value })}
                          className={`border px-1.5 py-0.5 text-[10px] cursor-pointer ${
                            draft.link === ql.value
                              ? "border-black bg-black text-white"
                              : "border-gray-300 text-neutral-600 hover:border-black"
                          }`}
                        >
                          {ql.label}
                        </button>
                      ))}
                    </div>
                  </Field>
                </div>
                <Field label="Top Banner Announcement Text *">
                  <input
                    value={draft.bannerText}
                    onChange={(e) => setDraft({ ...draft, bannerText: e.target.value })}
                    placeholder="e.g. MATCHDAY SALE LIVE — EXTRA 15% OFF PREPAID ORDERS"
                    className={inputCls}
                  />
                </Field>
                <div className="flex flex-wrap gap-4 pt-1">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.enabled}
                      onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })}
                      className="h-4 w-4 accent-black"
                    />
                    Enable Campaign
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.showInBanner}
                      onChange={(e) => setDraft({ ...draft, showInBanner: e.target.checked })}
                      className="h-4 w-4 accent-black"
                    />
                    Show in Top Ticker Banner
                  </label>
                </div>
              </div>

              {/* Schedule */}
              <div className="space-y-3 border border-gray-200 p-4">
                <div className="flex items-center justify-between">
                  <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-black">
                    2. Schedule (For Upcoming & Timed Sales)
                  </div>
                  {(draft.startsAtInput || draft.endsAtInput) && (
                    <button
                      type="button"
                      onClick={() => setDraft({ ...draft, startsAtInput: "", endsAtInput: "" })}
                      className="text-[10px] font-bold uppercase text-red-600 hover:underline cursor-pointer"
                    >
                      Clear Dates
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field label="Starts At (Leave blank = Live now)">
                    <input
                      type="datetime-local"
                      value={draft.startsAtInput}
                      onChange={(e) => setDraft({ ...draft, startsAtInput: e.target.value })}
                      className={inputCls}
                    />
                  </Field>
                  <Field label="Ends At (Leave blank = No expiry)">
                    <input
                      type="datetime-local"
                      value={draft.endsAtInput}
                      onChange={(e) => setDraft({ ...draft, endsAtInput: e.target.value })}
                      className={inputCls}
                    />
                  </Field>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.announceWhenUpcoming}
                    onChange={(e) => setDraft({ ...draft, announceWhenUpcoming: e.target.checked })}
                    className="h-4 w-4 accent-black"
                  />
                  Announce in banner while still Upcoming (coupon activates at Starts At)
                </label>
              </div>

              {/* Coupon & Rules */}
              <div className="space-y-3 border border-gray-200 p-4">
                <div className="flex items-center justify-between">
                  <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-black">
                    3. Checkout Coupon & Rules
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.hasCoupon}
                      onChange={(e) => setDraft({ ...draft, hasCoupon: e.target.checked })}
                      className="h-4 w-4 accent-black"
                    />
                    Attach Coupon Code
                  </label>
                </div>

                {draft.hasCoupon && (
                  <>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <Field label="Coupon Code *">
                        <div className="flex gap-1.5">
                          <input
                            value={draft.couponCode}
                            onChange={(e) =>
                              setDraft({ ...draft, couponCode: e.target.value.toUpperCase().replace(/\s+/g, "") })
                            }
                            placeholder="e.g. VELOCE15"
                            className={`${inputCls} font-mono font-bold uppercase`}
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setDraft({
                                ...draft,
                                couponCode: `VEL${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
                              })
                            }
                            className="shrink-0 border border-gray-300 px-2.5 text-[10px] font-bold uppercase hover:border-black cursor-pointer"
                          >
                            Gen
                          </button>
                        </div>
                      </Field>
                      <Field label="Discount Type">
                        <select
                          value={draft.discountType}
                          onChange={(e) =>
                            setDraft({ ...draft, discountType: e.target.value as SaleOfferDiscountType })
                          }
                          className={inputCls}
                        >
                          <option value="percentage">Percentage (% OFF)</option>
                          <option value="fixed">Flat Amount (₹ OFF)</option>
                        </select>
                      </Field>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <Field label={draft.discountType === "percentage" ? "Discount % *" : "Discount ₹ *"}>
                        <input
                          type="number"
                          min="1"
                          max={draft.discountType === "percentage" ? "90" : undefined}
                          value={draft.discountValue}
                          onChange={(e) => setDraft({ ...draft, discountValue: e.target.value })}
                          className={inputCls}
                        />
                      </Field>
                      {draft.discountType === "percentage" && (
                        <Field label="Max Discount ₹ (Opt)">
                          <input
                            type="number"
                            min="0"
                            value={draft.maxDiscount}
                            onChange={(e) => setDraft({ ...draft, maxDiscount: e.target.value })}
                            placeholder="e.g. 500"
                            className={inputCls}
                          />
                        </Field>
                      )}
                      <Field label="Min Order ₹ (Opt)">
                        <input
                          type="number"
                          min="0"
                          value={draft.minOrderValue}
                          onChange={(e) => setDraft({ ...draft, minOrderValue: e.target.value })}
                          placeholder="e.g. 999"
                          className={inputCls}
                        />
                      </Field>
                    </div>

                    <div className="flex flex-wrap gap-4 pt-1">
                      <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={draft.prepaidOnly}
                          onChange={(e) => setDraft({ ...draft, prepaidOnly: e.target.checked })}
                          className="h-4 w-4 accent-black"
                        />
                        Prepaid Only (UPI / Cards)
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={draft.oncePerAccount}
                          onChange={(e) => setDraft({ ...draft, oncePerAccount: e.target.checked })}
                          className="h-4 w-4 accent-black"
                        />
                        Once Per Account
                      </label>
                    </div>
                  </>
                )}
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 bg-black py-3 text-xs font-bold uppercase tracking-[0.22em] text-white hover:bg-neutral-800 disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? "Saving..." : draft.id ? "Save Changes" : "Publish Offer"}
                </button>
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="border border-gray-300 px-5 py-3 text-xs font-bold uppercase tracking-[0.2em] hover:border-black cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value, accent = "text-black" }: { label: string; value: number; accent?: string }) {
  return (
    <div className="border border-gray-300 bg-white p-4">
      <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">{label}</div>
      <div className={`mt-1 font-mono text-2xl font-bold ${accent}`}>{value}</div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <div className="mb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
        {label}
      </div>
      {children}
    </label>
  );
}
