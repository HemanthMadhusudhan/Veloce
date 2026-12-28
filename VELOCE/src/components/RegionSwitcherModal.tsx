import { useMemo, useState } from "react";
import { Globe, X, Check, Search } from "lucide-react";
import { LANGUAGES, useRegion } from "@/lib/region";

export function RegionSwitcherModal() {
  const { lang, isIndia, regionModalOpen, closeRegionModal, setLang, t } = useRegion();
  const [query, setQuery] = useState("");

  // India: show all Indian languages (separate group) + Worldwide languages.
  // Rest of World: show only English + Hindi merged inside the single global list (no separate Indian section).
  const availableLanguages = useMemo(() => {
    if (isIndia) return LANGUAGES;
    return LANGUAGES.filter((l) => l.group === "world" || l.code === "en" || l.code === "hi");
  }, [isIndia]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return availableLanguages;
    return availableLanguages.filter(
      (l) =>
        l.label.toLowerCase().includes(q) ||
        l.native.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q),
    );
  }, [availableLanguages, query]);

  if (!regionModalOpen) return null;

  const indian = isIndia ? filtered.filter((l) => l.group === "indian") : [];
  const world = isIndia ? filtered.filter((l) => l.group === "world") : filtered;

  const renderGrid = (items: typeof LANGUAGES) => (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
      {items.map((l) => {
        const active = lang === l.code;
        return (
          <button
            key={l.code}
            type="button"
            onClick={() => setLang(l.code)}
            className={`px-3 py-2.5 border text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
              active
                ? "border-[#151919] bg-[#151919] text-[#eceae7]"
                : "border-[#d2cfca] bg-transparent text-[#151919] hover:border-[#151919]"
            }`}
          >
            <div className="min-w-0">
              <div className="text-[12.5px] font-bold truncate">{l.native}</div>
              <div
                className={`text-[9.5px] uppercase tracking-[0.08em] truncate ${
                  active ? "text-[#eceae7]/75" : "text-[#565957]"
                }`}
              >
                {l.label}
              </div>
            </div>
            {active && <Check className="h-3.5 w-3.5 shrink-0" />}
          </button>
        );
      })}
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-[300] flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t("region.title")}
      onClick={closeRegionModal}
    >
      <div
        className="w-full max-w-[680px] bg-[#eceae7] text-[#151919] border border-[#d2cfca] shadow-2xl overflow-hidden flex flex-col max-h-[86vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header — Language Only (Region & Currency are strictly auto-detected by location) */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-[#d2cfca] shrink-0">
          <div className="flex items-center gap-2.5">
            <Globe className="h-4 w-4 text-[#4f7fae]" />
            <h2 className="text-[13px] font-extrabold uppercase tracking-[0.08em]">
              {t("region.title")}
            </h2>
            <span className="text-[10px] font-mono text-[#565957] border border-[#d2cfca] px-1.5 py-0.5">
              {availableLanguages.length}
            </span>
          </div>
          <button
            type="button"
            onClick={closeRegionModal}
            aria-label="Close"
            className="h-8 w-8 flex items-center justify-center border border-[#d2cfca] hover:border-[#151919] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search */}
        <div className="px-5 sm:px-6 pt-4 pb-3 border-b border-[#d2cfca] shrink-0">
          <div className="relative">
            <Search className="h-4 w-4 text-[#565957] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                isIndia
                  ? "Search language (e.g. Kannada, Hindi, Tamil, Spanish, Japanese)..."
                  : "Search language (e.g. Spanish, French, Hindi, Arabic, Japanese)..."
              }
              className="w-full h-10 pl-9 pr-9 border border-[#b8b5b0] bg-[#eceae7] focus:border-[#151919] text-[13px] font-medium text-[#151919] placeholder:text-[#7a7c7b] outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#565957] hover:text-[#151919] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Language Lists */}
        <div className="p-5 sm:p-6 space-y-6 overflow-y-auto flex-1">
          {isIndia && indian.length > 0 && (
            <div className="space-y-2.5">
              <div className="kb-label">
                <span className="kb-square" />
                <span>Indian Languages ({indian.length})</span>
              </div>
              {renderGrid(indian)}
            </div>
          )}

          {world.length > 0 && (
            <div className="space-y-2.5">
              <div className="kb-label">
                <span className="kb-square" />
                <span>
                  {isIndia
                    ? `Worldwide Languages (${world.length})`
                    : `Languages (${world.length})`}
                </span>
              </div>
              {renderGrid(world)}
            </div>
          )}

          {availableLanguages.length > 0 && indian.length === 0 && world.length === 0 && (
            <div className="py-10 text-center text-[13px] text-[#565957] font-medium">
              No language matched "{query}".
            </div>
          )}
        </div>

        {/* Footer CTA */}
        <div className="px-5 sm:px-6 py-4 border-t border-[#d2cfca] shrink-0">
          <button
            type="button"
            onClick={closeRegionModal}
            className="kb-btn kb-btn-solid w-full h-[46px] text-[12px] justify-center"
          >
            <span>{t("region.done")}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
