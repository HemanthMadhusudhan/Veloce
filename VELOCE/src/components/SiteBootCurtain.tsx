import { useEffect, useState } from "react";
import { useFestival } from "@/components/FestivalProvider";
import { getFestivalAssetUrls } from "@/components/FestivalLayer";

function preloadImage(url: string): Promise<void> {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = "sync";
    img.onload = () => {
      if (typeof img.decode === "function") {
        img.decode().catch(() => {}).finally(() => resolve());
      } else {
        resolve();
      }
    };
    img.onerror = () => resolve();
    img.src = url;
    if (img.complete) {
      resolve();
    }
  });
}

function waitForWindowLoad(timeoutMs: number): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (document.readyState === "complete") return Promise.resolve();
  return new Promise((resolve) => {
    const timer = window.setTimeout(resolve, timeoutMs);
    const done = () => {
      window.clearTimeout(timer);
      resolve();
    };
    window.addEventListener("load", done, { once: true });
  });
}

/**
 * Full-screen editorial blur curtain held on initial site load until:
 * 1) festival preview + Supabase override resolve (zero old->new prop flash),
 * 2) active hero & festival prop WebPs decode, and
 * 3) window load completes (capped so slow networks never stall).
 *
 * Unmounts cleanly after fade-out and never re-appears on client navigation.
 */
export function SiteBootCurtain() {
  const { activeFestival, isReady } = useFestival();
  const [fading, setFading] = useState(false);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    if (!isReady || fading || gone) return;
    let cancelled = false;

    const finish = () => {
      if (cancelled) return;
      setFading(true);
      window.setTimeout(() => {
        if (!cancelled) setGone(true);
      }, 480);
    };

    const maxTimer = window.setTimeout(finish, 2400);

    const urls = new Set<string>();
    if (window.location.pathname === "/") {
      urls.add("/runway/hero-duo.webp");
    }
    if (activeFestival) {
      for (const u of getFestivalAssetUrls(activeFestival.id)) urls.add(u);
    }

    const preloadAll = Promise.all(Array.from(urls, preloadImage));
    Promise.all([preloadAll, waitForWindowLoad(2000)]).finally(() => {
      window.clearTimeout(maxTimer);
      // Let one paint frame flush decoded bitmaps beneath the blur before revealing
      requestAnimationFrame(() => requestAnimationFrame(finish));
    });

    return () => {
      cancelled = true;
      window.clearTimeout(maxTimer);
    };
  }, [isReady, activeFestival?.id, fading, gone]);

  if (gone) return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[999] flex flex-col items-center justify-center bg-[#eceae7]/80 backdrop-blur-xl transition-opacity duration-500 ${
        fading ? "opacity-0 pointer-events-none" : "opacity-100 boot-curtain-failsafe"
      }`}
    >
      <div className="flex flex-col items-center gap-4 select-none">
        <span className="bk text-[24px] sm:text-[28px] tracking-[-0.04em] text-[#151919] leading-none">
          VELOCE
        </span>
        <div className="relative h-[2px] w-28 overflow-hidden bg-[#151919]/15">
          <div className="h-full w-1/2 bg-[#151919] boot-bar-slide" />
        </div>
      </div>
    </div>
  );
}
