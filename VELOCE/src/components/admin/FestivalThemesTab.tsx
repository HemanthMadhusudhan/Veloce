import { useMemo } from "react";
import { Calendar, Eye, EyeOff, Globe, RotateCcw, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useFestival } from "@/components/FestivalProvider";
import {
  FESTIVALS,
  formatFestivalCountdown,
  getUpcomingFestivalWindows,
  type FestivalScope,
} from "@/lib/festivals";

const SCOPE_LABEL: Record<FestivalScope, string> = {
  india: "India",
  international: "International",
  global: "Global",
};

function fmtDate(ts: number): string {
  return new Date(ts).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function FestivalThemesTab() {
  const {
    activeFestival,
    scheduledFestival,
    globalOverride,
    previewFestivalId,
    now,
    setPreviewFestival,
    activateGlobalFestival,
    clearGlobalFestival,
    savingOverride,
  } = useFestival();

  const upcoming = useMemo(() => getUpcomingFestivalWindows(now), [now]);

  const handleGoLive = async (festivalId: string, name: string) => {
    try {
      await activateGlobalFestival(festivalId);
      setPreviewFestival(null);
      toast.success(`${name} is now LIVE globally for 7 days!`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to activate festival globally");
    }
  };

  const handleResetAuto = async () => {
    try {
      await clearGlobalFestival();
      setPreviewFestival(null);
      toast.success("Returned to automatic festival calendar.");
    } catch (err: any) {
      toast.error(err?.message || "Failed to clear festival override");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Status Card */}
      <div className="border border-gray-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-gray-500">
              <Sparkles className="h-3.5 w-3.5 text-black" />
              <span>Automatic 7-Day Festival Themes &amp; Coupons</span>
            </div>
            <h2 className="text-xl font-bold text-black">
              {activeFestival ? activeFestival.name : "No Festival Active Today"}
            </h2>
            {activeFestival ? (
              <p className="text-sm text-gray-600">
                Promo{" "}
                <span className="font-mono font-bold text-black bg-gray-100 px-1.5 py-0.5">
                  {activeFestival.promoCode}
                </span>{" "}
                · Flat <strong>{activeFestival.discountPercent}% OFF</strong> ·{" "}
                {fmtDate(activeFestival.startsAt)} – {fmtDate(activeFestival.endsAt)} (
                {formatFestivalCountdown(activeFestival.endsAt, now)})
                {activeFestival.isPreview && (
                  <span className="ml-2 border border-amber-400 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-800">
                    Private Preview Only
                  </span>
                )}
                {activeFestival.isGlobalOverride && (
                  <span className="ml-2 border border-emerald-400 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold uppercase text-emerald-800">
                    Global Override Live
                  </span>
                )}
              </p>
            ) : (
              <p className="text-sm text-gray-600">
                The site automatically switches theme, ambient effect, banner, and 7-day coupon when the next festival
                starts. Preview any theme below or force-launch one live for 7 days.
              </p>
            )}
            {scheduledFestival && (activeFestival?.isPreview || activeFestival?.isGlobalOverride) && (
              <p className="text-xs text-gray-500 pt-1">
                Scheduled today by calendar: <strong>{scheduledFestival.name}</strong> ({scheduledFestival.promoCode})
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {previewFestivalId && (
              <button
                type="button"
                onClick={() => {
                  setPreviewFestival(null);
                  toast.success("Exited theme preview");
                }}
                className="inline-flex items-center gap-1.5 border border-gray-300 bg-white px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-black hover:bg-gray-50 cursor-pointer"
              >
                <EyeOff className="h-3.5 w-3.5" />
                Exit Preview
              </button>
            )}
            {globalOverride && (
              <button
                type="button"
                disabled={savingOverride}
                onClick={handleResetAuto}
                className="inline-flex items-center gap-1.5 border border-black bg-black px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-neutral-800 disabled:opacity-50 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset to Auto Calendar
              </button>
            )}
          </div>
        </div>
      </div>

      {/* All 18 Festival Theme Cards */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold uppercase tracking-[0.1em] text-gray-700">
            All Festival Themes ({FESTIVALS.length})
          </h3>
          <span className="text-xs text-gray-500">
            Preview changes only your browser · Go Live applies to all visitors for 7 days
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {FESTIVALS.map((f) => {
            const win = upcoming.find((u) => u.festival.id === f.id);
            const isPreviewing = previewFestivalId === f.id;
            const isLiveOverride = globalOverride?.festivalId === f.id && Date.now() <= globalOverride.expiresAt;
            const isScheduledLive = win?.status === "live";

            return (
              <div
                key={f.id}
                className={`border bg-white overflow-hidden flex flex-col justify-between ${
                  isPreviewing || isLiveOverride
                    ? "border-black ring-1 ring-black"
                    : "border-gray-200"
                }`}
              >
                <div>
                  <div
                    className="px-4 py-2.5 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider"
                    style={{
                      backgroundColor: f.theme.bannerBg,
                      color: f.theme.bannerFg,
                      borderBottom: `2px solid ${f.theme.borderAccent}`,
                    }}
                  >
                    <span className="truncate">{f.shortName}</span>
                    <span
                      className="px-1.5 py-0.5 font-mono text-[10px]"
                      style={{ backgroundColor: f.theme.badgeBg, color: f.theme.badgeFg }}
                    >
                      {f.discountPercent}% OFF
                    </span>
                  </div>

                  <div className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-bold text-sm text-black">{f.name}</h4>
                      <span className="shrink-0 border border-gray-200 bg-gray-50 px-1.5 py-0.5 text-[10px] font-bold uppercase text-gray-600">
                        {SCOPE_LABEL[f.scope]}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-gray-600">
                      <span className="font-mono font-bold text-black bg-gray-100 px-1.5 py-0.5">
                        {f.promoCode}
                      </span>
                      <span className="capitalize">Effect: {f.effect}</span>
                      {(isScheduledLive || isLiveOverride) && (
                        <span className="border border-emerald-300 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold uppercase text-emerald-700">
                          LIVE
                        </span>
                      )}
                    </div>

                    {win && (
                      <div className="flex items-center gap-1.5 text-[11px] text-gray-500">
                        <Calendar className="h-3 w-3 shrink-0" />
                        <span>
                          {fmtDate(win.startsAt)} – {fmtDate(win.endsAt)} (7 days)
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-4 pb-4 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewFestival(isPreviewing ? null : f.id);
                      toast.success(
                        isPreviewing
                          ? `Closed ${f.shortName} preview`
                          : `Previewing ${f.name} theme (private to your browser)`,
                      );
                    }}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 border px-3 py-2 text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                      isPreviewing
                        ? "border-amber-500 bg-amber-50 text-amber-900"
                        : "border-gray-300 bg-white text-black hover:border-black"
                    }`}
                  >
                    {isPreviewing ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    {isPreviewing ? "Stop" : "Preview"}
                  </button>
                  <button
                    type="button"
                    disabled={savingOverride}
                    onClick={() => handleGoLive(f.id, f.name)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 bg-black px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-white hover:bg-neutral-800 disabled:opacity-50 cursor-pointer"
                  >
                    <Globe className="h-3.5 w-3.5" />
                    Go Live 7d
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
