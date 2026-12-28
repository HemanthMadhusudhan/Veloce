import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type SaleOfferDiscountType = "percentage" | "fixed";

export type SaleOfferStatus = "active" | "upcoming" | "expired" | "disabled";

export type SaleOfferItem = {
  id: string;
  title: string;
  bannerText: string;
  badge?: string;
  link?: string;
  enabled: boolean;
  showInBanner: boolean;
  announceWhenUpcoming?: boolean;
  startsAt?: number | null;
  endsAt?: number | null;
  hasCoupon: boolean;
  couponCode?: string;
  discountType?: SaleOfferDiscountType;
  discountValue?: number;
  maxDiscount?: number;
  minOrderValue?: number;
  prepaidOnly?: boolean;
  oncePerAccount?: boolean;
  createdAt: number;
};

const STORAGE_KEY = "veloce_sales_offers_v1";
const SETTINGS_KEY = "sales_offers";

function normalizeOffer(raw: Partial<SaleOfferItem>): SaleOfferItem {
  const couponCode = raw.couponCode?.trim().toUpperCase() || undefined;
  return {
    id: raw.id || `offer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: (raw.title || raw.bannerText || "Untitled Offer").trim(),
    bannerText: (raw.bannerText || raw.title || "").trim(),
    badge: raw.badge?.trim() || undefined,
    link: raw.link?.trim() || undefined,
    enabled: raw.enabled !== false,
    showInBanner: raw.showInBanner !== false,
    announceWhenUpcoming: Boolean(raw.announceWhenUpcoming),
    startsAt: typeof raw.startsAt === "number" && Number.isFinite(raw.startsAt) ? raw.startsAt : null,
    endsAt: typeof raw.endsAt === "number" && Number.isFinite(raw.endsAt) ? raw.endsAt : null,
    hasCoupon: Boolean(raw.hasCoupon && couponCode),
    couponCode,
    discountType: raw.discountType === "fixed" ? "fixed" : "percentage",
    discountValue:
      typeof raw.discountValue === "number" && Number.isFinite(raw.discountValue)
        ? Math.max(0, raw.discountValue)
        : 0,
    maxDiscount:
      typeof raw.maxDiscount === "number" && Number.isFinite(raw.maxDiscount) && raw.maxDiscount > 0
        ? raw.maxDiscount
        : undefined,
    minOrderValue:
      typeof raw.minOrderValue === "number" && Number.isFinite(raw.minOrderValue) && raw.minOrderValue > 0
        ? raw.minOrderValue
        : undefined,
    prepaidOnly: Boolean(raw.prepaidOnly),
    oncePerAccount: Boolean(raw.oncePerAccount),
    createdAt: typeof raw.createdAt === "number" && Number.isFinite(raw.createdAt) ? raw.createdAt : Date.now(),
  };
}

export function getOfferStatus(offer: SaleOfferItem, now = Date.now()): SaleOfferStatus {
  if (!offer.enabled) return "disabled";
  if (offer.endsAt && now > offer.endsAt) return "expired";
  if (offer.startsAt && now < offer.startsAt) return "upcoming";
  return "active";
}

let globalOffers: SaleOfferItem[] = (() => {
  if (typeof window !== "undefined") {
    try {
      const cached = localStorage.getItem(STORAGE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) return parsed.map(normalizeOffer);
      }
    } catch {
      // ignore invalid cache
    }
  }
  return [];
})();

let hasFetched = false;
let realtimeSubscribed = false;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((l) => l());
}

function persistLocal(items: SaleOfferItem[]) {
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage quota issues
    }
  }
}

async function fetchOffersFromSupabase() {
  try {
    const { data, error } = await supabase
      .from("site_settings")
      .select("value")
      .eq("key", SETTINGS_KEY)
      .maybeSingle();

    if (error) {
      console.warn("Failed to load sales_offers:", error.message);
      return;
    }

    if (Array.isArray(data?.value)) {
      globalOffers = data.value.map(normalizeOffer);
      persistLocal(globalOffers);
      notify();
    } else if (data === null) {
      // Key does not exist yet in site_settings; keep empty array
      globalOffers = [];
      persistLocal(globalOffers);
      notify();
    }
  } catch (err) {
    console.error("Failed to fetch sales_offers:", err);
  } finally {
    hasFetched = true;
    notify();
  }
}

export function useSalesOffers() {
  const [offers, setOffers] = useState<SaleOfferItem[]>(globalOffers);
  const [loaded, setLoaded] = useState<boolean>(hasFetched);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const handler = () => {
      setOffers([...globalOffers]);
      setLoaded(true);
    };
    listeners.add(handler);

    if (!hasFetched) {
      fetchOffersFromSupabase();
    }

    if (!realtimeSubscribed) {
      realtimeSubscribed = true;
      supabase
        .channel("public:site_settings_sales_offers")
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "site_settings", filter: `key=eq.${SETTINGS_KEY}` },
          () => {
            fetchOffersFromSupabase();
          },
        )
        .subscribe();
    }

    return () => {
      listeners.delete(handler);
    };
  }, []);

  // Re-evaluate schedules every 30s so scheduled upcoming offers go live / expire on time
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  const saveOffers = useCallback(async (nextOffers: SaleOfferItem[]) => {
    const normalized = nextOffers.map(normalizeOffer);
    const previous = globalOffers;
    globalOffers = normalized;
    persistLocal(normalized);
    notify();
    setSaving(true);

    try {
      const { error } = await supabase
        .from("site_settings")
        .upsert(
          {
            key: SETTINGS_KEY,
            value: normalized,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "key" },
        );
      if (error) throw new Error(error.message || "Failed to save sales & offers");
    } catch (err) {
      globalOffers = previous;
      persistLocal(previous);
      notify();
      throw err;
    } finally {
      setSaving(false);
    }
  }, []);

  const addOffer = useCallback(
    async (draft: Omit<SaleOfferItem, "id" | "createdAt"> & { id?: string; createdAt?: number }) => {
      const item = normalizeOffer({ ...draft, createdAt: draft.createdAt ?? Date.now() });
      await saveOffers([item, ...globalOffers]);
      return item;
    },
    [saveOffers],
  );

  const updateOffer = useCallback(
    async (id: string, patch: Partial<SaleOfferItem>) => {
      const next = globalOffers.map((o) => (o.id === id ? normalizeOffer({ ...o, ...patch, id }) : o));
      await saveOffers(next);
    },
    [saveOffers],
  );

  const removeOffer = useCallback(
    async (id: string) => {
      const next = globalOffers.filter((o) => o.id !== id);
      await saveOffers(next);
    },
    [saveOffers],
  );

  const activeOffers = useMemo(
    () => offers.filter((o) => getOfferStatus(o, now) === "active"),
    [offers, now],
  );

  const upcomingOffers = useMemo(
    () => offers.filter((o) => getOfferStatus(o, now) === "upcoming"),
    [offers, now],
  );

  const activeBannerItems = useMemo(
    () =>
      offers.filter((o) => {
        if (!o.showInBanner || !o.bannerText.trim()) return false;
        const st = getOfferStatus(o, now);
        return st === "active" || (st === "upcoming" && Boolean(o.announceWhenUpcoming));
      }),
    [offers, now],
  );

  const findCoupon = useCallback(
    (code: string): SaleOfferItem | undefined => {
      const target = code.trim().toUpperCase();
      if (!target) return undefined;
      return offers.find(
        (o) =>
          getOfferStatus(o, Date.now()) === "active" &&
          o.hasCoupon &&
          o.couponCode?.trim().toUpperCase() === target,
      );
    },
    [offers],
  );

  const refresh = useCallback(() => fetchOffersFromSupabase(), []);

  return {
    offers,
    activeOffers,
    upcomingOffers,
    activeBannerItems,
    findCoupon,
    saveOffers,
    addOffer,
    updateOffer,
    removeOffer,
    refresh,
    loaded,
    saving,
  };
}
