import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { supabase } from "@/integrations/supabase/client";
import { useRegion } from "@/lib/region";
import {
  FESTIVALS,
  resolveActiveFestival,
  resolveScheduledFestival,
  findFestivalCoupon,
  type ActiveFestival,
  type FestivalGlobalOverride,
} from "@/lib/festivals";

const PREVIEW_KEY = "veloce_festival_preview_v1";
const DISMISS_KEY = "veloce_festival_banner_dismissed_v1";
const SETTINGS_KEY = "festival_override";
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

type FestivalContextValue = {
  activeFestival: ActiveFestival | null;
  scheduledFestival: ActiveFestival | null;
  globalOverride: FestivalGlobalOverride | null;
  previewFestivalId: string | null;
  bannerVisible: boolean;
  isReady: boolean;
  now: number;
  dismissBanner: () => void;
  setPreviewFestival: (festivalId: string | null) => void;
  activateGlobalFestival: (festivalId: string) => Promise<void>;
  clearGlobalFestival: () => Promise<void>;
  savingOverride: boolean;
  checkFestivalCoupon: (code: string) => ReturnType<typeof findFestivalCoupon>;
};

const FestivalContext = createContext<FestivalContextValue | null>(null);

export function FestivalProvider({ children }: { children: ReactNode }) {
  const { isIndia } = useRegion();
  const [now, setNow] = useState(() => Date.now());
  const [globalOverride, setGlobalOverride] = useState<FestivalGlobalOverride | null>(null);
  const [previewFestivalId, setPreviewFestivalId] = useState<string | null>(null);
  const [dismissedId, setDismissedId] = useState<string | null>(null);
  const [savingOverride, setSavingOverride] = useState(false);
  const [isReady, setIsReady] = useState(false);

  // Hydrate private admin preview & session dismissal on client
  useEffect(() => {
    try {
      const savedPreview = localStorage.getItem(PREVIEW_KEY);
      if (savedPreview && FESTIVALS.some((f) => f.id === savedPreview)) {
        setPreviewFestivalId(savedPreview);
      }
      const savedDismiss = sessionStorage.getItem(DISMISS_KEY);
      if (savedDismiss) setDismissedId(savedDismiss);
    } catch {
      // ignore storage restrictions
    }
  }, []);

  // Tick every 30s so countdowns and 7-day transitions update automatically
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  // Load optional global override from Supabase site_settings
  const loadOverride = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from("site_settings")
        .select("value")
        .eq("key", SETTINGS_KEY)
        .maybeSingle();
      if (error || !data?.value) {
        setGlobalOverride(null);
        return;
      }
      const v = data.value as Partial<FestivalGlobalOverride>;
      if (
        typeof v.festivalId === "string" &&
        typeof v.activatedAt === "number" &&
        typeof v.expiresAt === "number"
      ) {
        setGlobalOverride({
          festivalId: v.festivalId,
          activatedAt: v.activatedAt,
          expiresAt: v.expiresAt,
        });
      } else {
        setGlobalOverride(null);
      }
    } catch {
      // fallback cleanly to automatic calendar
    }
  }, []);

  useEffect(() => {
    let active = true;
    const safetyTimer = window.setTimeout(() => {
      if (active) setIsReady(true);
    }, 1500);

    loadOverride().finally(() => {
      if (active) {
        window.clearTimeout(safetyTimer);
        setIsReady(true);
      }
    });

    const channel = supabase
      .channel("public:site_settings_festival_override")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "site_settings", filter: `key=eq.${SETTINGS_KEY}` },
        () => {
          loadOverride();
        },
      )
      .subscribe();
    return () => {
      active = false;
      window.clearTimeout(safetyTimer);
      supabase.removeChannel(channel);
    };
  }, [loadOverride]);

  const scheduledFestival = useMemo(
    () => resolveScheduledFestival(now, isIndia),
    [now, isIndia],
  );

  // Hold activeFestival null until preview + Supabase override finish resolving so old/default props never flash
  const activeFestival = useMemo(
    () => (isReady ? resolveActiveFestival(now, isIndia, globalOverride, previewFestivalId) : null),
    [isReady, now, isIndia, globalOverride, previewFestivalId],
  );

  const dismissKey = activeFestival
    ? `${activeFestival.id}-${activeFestival.startsAt}-${activeFestival.isPreview ? "prev" : "live"}`
    : null;
  const bannerVisible = Boolean(activeFestival && dismissedId !== dismissKey);

  // Sync subtle CSS theme variables + banner height offset on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (!activeFestival) {
      root.removeAttribute("data-festival");
      root.style.setProperty("--festival-banner-h", "0px");
      root.style.removeProperty("--festival-accent");
      root.style.removeProperty("--festival-accent-soft");
      root.style.removeProperty("--festival-banner-bg");
      root.style.removeProperty("--festival-banner-fg");
      root.style.removeProperty("--festival-badge-bg");
      root.style.removeProperty("--festival-badge-fg");
      root.style.removeProperty("--festival-border");
      root.style.removeProperty("--festival-tint");
      return;
    }

    root.setAttribute("data-festival", activeFestival.id);
    root.style.setProperty("--festival-banner-h", bannerVisible ? "36px" : "0px");
    root.style.setProperty("--festival-accent", activeFestival.theme.accent);
    root.style.setProperty("--festival-accent-soft", activeFestival.theme.accentSoft);
    root.style.setProperty("--festival-banner-bg", activeFestival.theme.bannerBg);
    root.style.setProperty("--festival-banner-fg", activeFestival.theme.bannerFg);
    root.style.setProperty("--festival-badge-bg", activeFestival.theme.badgeBg);
    root.style.setProperty("--festival-badge-fg", activeFestival.theme.badgeFg);
    root.style.setProperty("--festival-border", activeFestival.theme.borderAccent);
    root.style.setProperty("--festival-tint", activeFestival.theme.tintOverlay);
  }, [activeFestival, bannerVisible]);

  const dismissBanner = useCallback(() => {
    if (!dismissKey) return;
    setDismissedId(dismissKey);
    try {
      sessionStorage.setItem(DISMISS_KEY, dismissKey);
    } catch {
      // ignore
    }
  }, [dismissKey]);

  const setPreviewFestival = useCallback((festivalId: string | null) => {
    setPreviewFestivalId(festivalId);
    setDismissedId(null);
    try {
      sessionStorage.removeItem(DISMISS_KEY);
      if (festivalId) localStorage.setItem(PREVIEW_KEY, festivalId);
      else localStorage.removeItem(PREVIEW_KEY);
    } catch {
      // ignore
    }
  }, []);

  const activateGlobalFestival = useCallback(async (festivalId: string) => {
    setSavingOverride(true);
    try {
      const start = Date.now();
      const payload: FestivalGlobalOverride = {
        festivalId,
        activatedAt: start,
        expiresAt: start + SEVEN_DAYS_MS - 1,
      };
      const { error } = await supabase.from("site_settings").upsert(
        {
          key: SETTINGS_KEY,
          value: payload,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "key" },
      );
      if (error) throw new Error(error.message);
      setGlobalOverride(payload);
      setDismissedId(null);
      try {
        sessionStorage.removeItem(DISMISS_KEY);
      } catch {
        // ignore
      }
    } finally {
      setSavingOverride(false);
    }
  }, []);

  const clearGlobalFestival = useCallback(async () => {
    setSavingOverride(true);
    try {
      const { error } = await supabase
        .from("site_settings")
        .delete()
        .eq("key", SETTINGS_KEY);
      if (error) throw new Error(error.message);
      setGlobalOverride(null);
    } finally {
      setSavingOverride(false);
    }
  }, []);

  const checkFestivalCoupon = useCallback(
    (code: string) => findFestivalCoupon(code, Date.now(), isIndia, globalOverride),
    [isIndia, globalOverride],
  );

  return (
    <FestivalContext.Provider
      value={{
        activeFestival,
        scheduledFestival,
        globalOverride,
        previewFestivalId,
        bannerVisible,
        isReady,
        now,
        dismissBanner,
        setPreviewFestival,
        activateGlobalFestival,
        clearGlobalFestival,
        savingOverride,
        checkFestivalCoupon,
      }}
    >
      {children}
    </FestivalContext.Provider>
  );
}

export function useFestival() {
  const ctx = useContext(FestivalContext);
  if (!ctx) {
    throw new Error("useFestival must be used within a FestivalProvider");
  }
  return ctx;
}
