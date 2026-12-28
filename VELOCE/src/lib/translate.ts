// Lightweight client-side Google Translate bridge for all 60+ languages.
// Never loaded when English is active; cleanly hides Google's banner UI via CSS.

const SCRIPT_ID = "veloce-google-translate-script";
const HOLDER_ID = "veloce_google_translate_el";

let initPromise: Promise<boolean> | null = null;

function setGoogTransCookie(targetCode: string | null) {
  if (typeof document === "undefined") return;
  const host = window.location.hostname;
  const expire = "expires=Thu, 01 Jan 1970 00:00:00 UTC";
  if (!targetCode || targetCode === "en") {
    document.cookie = `googtrans=; ${expire}; path=/;`;
    if (host && host !== "localhost" && !/^\d+\.\d+\.\d+\.\d+$/.test(host)) {
      document.cookie = `googtrans=; ${expire}; path=/; domain=.${host};`;
      document.cookie = `googtrans=; ${expire}; path=/; domain=${host};`;
    }
    return;
  }
  const value = `/en/${targetCode}`;
  document.cookie = `googtrans=${value}; path=/; SameSite=Lax`;
  if (host && host !== "localhost" && !/^\d+\.\d+\.\d+\.\d+$/.test(host)) {
    document.cookie = `googtrans=${value}; path=/; domain=.${host}; SameSite=Lax`;
  }
}

function ensureTranslateHolder(): HTMLElement | null {
  if (typeof document === "undefined") return null;
  let el = document.getElementById(HOLDER_ID);
  if (!el) {
    el = document.createElement("div");
    el.id = HOLDER_ID;
    el.style.display = "none";
    el.setAttribute("aria-hidden", "true");
    document.body.appendChild(el);
  }
  return el;
}

function triggerCombo(langCode: string): boolean {
  const combo = document.querySelector<HTMLSelectElement>(".goog-te-combo");
  if (!combo) return false;
  if (combo.value !== langCode) {
    combo.value = langCode;
    combo.dispatchEvent(new Event("change", { bubbles: true }));
  }
  return true;
}

function loadTranslateScript(includedLanguages: string): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (document.querySelector(".goog-te-combo")) return Promise.resolve(true);
  if (initPromise) return initPromise;

  initPromise = new Promise((resolve) => {
    ensureTranslateHolder();
    const w = window as any;
    w.veloceGoogleTranslateInit = () => {
      try {
        if (w.google?.translate?.TranslateElement) {
          new w.google.translate.TranslateElement(
            {
              pageLanguage: "en",
              includedLanguages,
              autoDisplay: false,
            },
            HOLDER_ID,
          );
        }
      } catch {}
      // Wait briefly for .goog-te-combo to mount
      let tries = 0;
      const timer = window.setInterval(() => {
        tries += 1;
        if (document.querySelector(".goog-te-combo") || tries > 30) {
          window.clearInterval(timer);
          resolve(Boolean(document.querySelector(".goog-te-combo")));
        }
      }, 100);
    };

    if (!document.getElementById(SCRIPT_ID)) {
      const s = document.createElement("script");
      s.id = SCRIPT_ID;
      s.src = "https://translate.google.com/translate_a/element.js?cb=veloceGoogleTranslateInit";
      s.async = true;
      s.onerror = () => {
        initPromise = null;
        resolve(false);
      };
      document.head.appendChild(s);
    }
  });

  return initPromise;
}

export async function applyPageTranslation(
  langCode: string,
  allCodes: string[],
  options?: { reloadOnReset?: boolean },
) {
  if (typeof window === "undefined") return;

  if (langCode === "en") {
    const hadCookie = document.cookie.includes("googtrans=") && !document.cookie.includes("googtrans=/en/en");
    setGoogTransCookie(null);
    const restored = triggerCombo("en");
    // Ensure Google-wrapped font tags clear completely if the page was previously translated
    if (options?.reloadOnReset && hadCookie && !restored) {
      window.location.reload();
    } else if (options?.reloadOnReset && document.documentElement.classList.contains("translated-ltr")) {
      window.location.reload();
    }
    return;
  }

  setGoogTransCookie(langCode);
  const included = allCodes.filter((c) => c !== "en").join(",");
  const ready = await loadTranslateScript(included);
  if (ready) {
    // Small tick so React finishes rendering updated lang attribute before Google walks DOM
    window.setTimeout(() => {
      triggerCombo(langCode);
    }, 80);
  }
}
