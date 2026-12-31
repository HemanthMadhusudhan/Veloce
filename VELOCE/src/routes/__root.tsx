import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  useLocation,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";

import appCss from "../styles.css?url";
import { ShopProvider } from "@/lib/store";
import { CatalogProvider } from "@/lib/catalog-store";
import { SiteImagesProvider } from "@/lib/site-images";
import { TeamsProvider } from "@/lib/teams";
import { RegionProvider, useRegion } from "@/lib/region";
import { RegionSwitcherModal } from "@/components/RegionSwitcherModal";
import { FestivalProvider } from "@/components/FestivalProvider";
import { FestivalAmbientCanvas } from "@/components/FestivalLayer";
import { SiteBootCurtain } from "@/components/SiteBootCurtain";
import { AnalyticsScripts } from "@/components/Analytics";

import { Toaster } from "@/components/ui/sonner";
import { NotFoundPage } from "@/components/NotFoundPage";

function NotFoundComponent() {
  return <NotFoundPage />;
}

function isChunkLoadError(error: any): boolean {
  if (!error) return false;
  const msg = (error?.message || error?.toString() || "").toLowerCase();
  const name = (error?.name || "").toLowerCase();
  return (
    msg.includes("mime type") ||
    msg.includes("text/html") ||
    msg.includes("dynamically imported module") ||
    msg.includes("failed to fetch") ||
    msg.includes("importing a module script failed") ||
    msg.includes("loading chunk") ||
    msg.includes("loading css chunk") ||
    name.includes("chunkloaderror")
  );
}

if (typeof window !== "undefined") {
  window.addEventListener("vite:preloadError", () => {
    const lastReload = sessionStorage.getItem("veloce_chunk_reload");
    const now = Date.now();
    if (!lastReload || now - Number(lastReload) > 10000) {
      sessionStorage.setItem("veloce_chunk_reload", String(now));
      window.location.reload();
    }
  });
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  const isChunkError = isChunkLoadError(error);

  useEffect(() => {
    if (typeof window !== "undefined" && isChunkError) {
      const lastReload = sessionStorage.getItem("veloce_chunk_reload");
      const now = Date.now();
      if (!lastReload || now - Number(lastReload) > 10000) {
        sessionStorage.setItem("veloce_chunk_reload", String(now));
        window.location.reload();
      }
    }
  }, [isChunkError]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          {isChunkError ? "Updating to latest version..." : "This page didn't load"}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {isChunkError
            ? "A new version of Veloce Wear was deployed. Refreshing your page..."
            : "Something went wrong on our end. You can try refreshing or head back home."}
        </p>
        {!isChunkError && import.meta.env.DEV && (
          <div className="mt-4 p-4 bg-red-500/10 border border-red-500/20 rounded-md text-left overflow-auto max-h-48 text-xs text-red-600 font-mono">
            <div className="font-bold">{error.name}: {error.message}</div>
            <div className="mt-2 whitespace-pre-wrap opacity-80">{error.stack}</div>
          </div>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              if (isChunkError) {
                window.location.reload();
              } else {
                router.invalidate();
                reset();
              }
            }}
            className="inline-flex items-center justify-center rounded-none bg-black px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-neutral-800 transition"
          >
            {isChunkError ? "Refresh Now" : "Try again"}
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-none border border-neutral-300 bg-white px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-black hover:bg-neutral-100 transition"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, maximum-scale=1" },
      { title: "Veloce Wear: Buy Football Jerseys Online from ₹799" },
      {
        name: "description",
        content:
          "Shop 26/27 club, World Cup & retro football jerseys from ₹799 at Veloce Wear. Player version kits, custom printing & free shipping across India.",
      },
      { name: "author", content: "Veloce Wear" },
      { name: "robots", content: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" },
      { name: "theme-color", content: "#ECEAE7" },
      { property: "og:site_name", content: "Veloce Wear" },
      { property: "og:locale", content: "en_IN" },
      { property: "og:locale:alternate", content: "en_US" },
      { property: "og:locale:alternate", content: "en_GB" },
      { property: "og:locale:alternate", content: "en_AU" },
      { property: "og:locale:alternate", content: "en_CA" },
      { property: "og:locale:alternate", content: "es_ES" },
      { property: "og:locale:alternate", content: "fr_FR" },
      { property: "og:locale:alternate", content: "de_DE" },
      { property: "og:locale:alternate", content: "pt_BR" },
      { property: "og:locale:alternate", content: "it_IT" },
      { property: "og:locale:alternate", content: "ar_AE" },
      { property: "og:locale:alternate", content: "hi_IN" },
      { property: "og:title", content: "Veloce Wear: Buy Football Jerseys Online from ₹799" },
      {
        property: "og:description",
        content:
          "Shop 26/27 club, World Cup & retro football jerseys from ₹799. Player version kits, custom printing, COD & free shipping across India.",
      },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "https://velocewear.shop/og-image.jpg" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:url", content: "https://velocewear.shop" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@velocewear" },
      { name: "twitter:image", content: "https://velocewear.shop/og-image.jpg" },
      { name: "twitter:title", content: "Veloce Wear: Buy Football Jerseys Online from ₹799" },
      {
        name: "twitter:description",
        content:
          "Shop 26/27 club, World Cup & retro football jerseys from ₹799 with free shipping across India.",
      },
      { name: "google-site-verification", content: "oPzpm4BDpj02pakSqCyZa4EDEF5TlkRyLNyesRTQUI4" },
      { name: "yandex-verification", content: "1860ac5e8938743b" },
      { name: "naver-site-verification", content: "3250b2c46f0f48439860f0771adfba6524743201" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon-light-32x32.png", type: "image/png", sizes: "32x32", media: "(prefers-color-scheme: light)" },
      { rel: "icon", href: "/favicon-light-48x48.png", type: "image/png", sizes: "48x48", media: "(prefers-color-scheme: light)" },
      { rel: "icon", href: "/favicon-light-96x96.png", type: "image/png", sizes: "96x96", media: "(prefers-color-scheme: light)" },
      { rel: "icon", href: "/favicon-light-192x192.png", type: "image/png", sizes: "192x192", media: "(prefers-color-scheme: light)" },
      { rel: "icon", href: "/favicon-dark-32x32.png", type: "image/png", sizes: "32x32", media: "(prefers-color-scheme: dark)" },
      { rel: "icon", href: "/favicon-dark-48x48.png", type: "image/png", sizes: "48x48", media: "(prefers-color-scheme: dark)" },
      { rel: "icon", href: "/favicon-dark-96x96.png", type: "image/png", sizes: "96x96", media: "(prefers-color-scheme: dark)" },
      { rel: "icon", href: "/favicon-dark-192x192.png", type: "image/png", sizes: "192x192", media: "(prefers-color-scheme: dark)" },
      { rel: "shortcut icon", href: "/favicon.ico", sizes: "48x48" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png", sizes: "180x180" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "preload",
        as: "style",
        href: "https://fonts.googleapis.com/css2?family=Archivo+Black&family=Archivo:wght@100..900&family=Bodoni+Moda:ital,opsz,wght@1,6..96,400..900&family=Inter:wght@200..700&family=JetBrains+Mono:wght@400;500;700&display=swap",
      },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Archivo+Black&family=Archivo:wght@100..900&family=Bodoni+Moda:ital,opsz,wght@1,6..96,400..900&family=Inter:wght@200..700&family=JetBrains+Mono:wght@400;500;700&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});


function RootShell({ children }: { children: ReactNode }) {
  const location = useLocation();
  const rawPath = location.pathname || "/";
  const canonicalPath = rawPath === "/" ? "" : rawPath.endsWith("/") ? rawPath.slice(0, -1) : rawPath;
  const currentUrl = `https://velocewear.shop${canonicalPath || "/"}`;

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.hostname === "www.velocewear.shop") {
      window.location.replace(`https://velocewear.shop${window.location.pathname}${window.location.search}`);
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const params = new URLSearchParams(window.location.search);
      const ref = params.get("ref")?.trim().toUpperCase();
      if (ref && /^VEL[A-F0-9]{6}$/.test(ref)) {
        localStorage.setItem("veloce_referral_code", ref);
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const syncFavicon = () => {
      const theme = mq.matches ? "dark" : "light";
      let link = document.querySelector<HTMLLinkElement>('link[rel="icon"][data-dynamic-favicon="true"]');
      if (!link) {
        link = document.createElement("link");
        link.rel = "icon";
        link.type = "image/png";
        link.sizes = "48x48";
        link.setAttribute("data-dynamic-favicon", "true");
        document.head.appendChild(link);
      }
      link.href = `/favicon-${theme}-48x48.png`;
    };
    syncFavicon();
    mq.addEventListener?.("change", syncFavicon);
    return () => mq.removeEventListener?.("change", syncFavicon);
  }, []);
  
  const isProductIdRoute = rawPath.startsWith("/product/");

  const organizationData = {
    "@context": "https://schema.org",
    "@type": ["Organization", "OnlineStore", "ClothingStore"],
    "name": "Veloce Wear",
    "legalName": "Veloce Wear",
    "url": "https://velocewear.shop",
    "logo": "https://velocewear.shop/logo.png",
    "image": "https://velocewear.shop/og-image.jpg",
    "description": "Worldwide online sportswear store for match-grade football jerseys, soccer kits, retro classics, World Cup shirts, and custom name & number printing with tracked international delivery.",
    "priceRange": "₹799–₹1399",
    "currenciesAccepted": "USD, EUR, GBP, INR, AUD, CAD, AED, USDT, BTC, ETH",
    "paymentAccepted": "Cryptocurrency (USDT TRC-20, Bitcoin, Ethereum), UPI, Credit Card, Debit Card, Net Banking, Cash on Delivery (India)",
    "address": {
      "@type": "PostalAddress",
      "streetAddress": "MG Road",
      "addressLocality": "Bengaluru",
      "addressRegion": "Karnataka",
      "postalCode": "560001",
      "addressCountry": "IN"
    },
    "openingHoursSpecification": {
      "@type": "OpeningHoursSpecification",
      "dayOfWeek": [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
        "Sunday"
      ],
      "opens": "00:00",
      "closes": "23:59"
    },
    "areaServed": {
      "@type": "AdministrativeArea",
      "name": "Worldwide"
    },
    "knowsAbout": [
      "Football Jerseys",
      "Soccer Jerseys",
      "Football Shirts",
      "Club Football Kits",
      "Retro Football Jerseys",
      "World Cup Jerseys",
      "Player Version Matchday Jerseys",
      "Custom Name and Number Printing",
      "Cricket Jerseys"
    ],
    "contactPoint": {
      "@type": "ContactPoint",
      "contactType": "Customer Support",
      "email": "help@velocewear.shop",
      "areaServed": "Worldwide",
      "availableLanguage": [
        "English",
        "Spanish",
        "French",
        "German",
        "Portuguese",
        "Italian",
        "Arabic",
        "Hindi",
        "Kannada",
        "Tamil",
        "Telugu",
        "Malayalam",
        "Dutch",
        "Japanese",
        "Korean"
      ]
    },
    "sameAs": [
      "https://t.me/Velocewear",
      "https://instagram.com/velocewear"
    ]
  };

  const websiteData = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "name": "Veloce Wear",
    "alternateName": ["Veloce Football Jerseys", "Veloce Soccer Kits", "Veloce Sportswear"],
    "url": "https://velocewear.shop",
    "inLanguage": "en",
    "description": "Buy match-grade football jerseys, soccer kits, retro shirts, and World Cup apparel online with worldwide tracked shipping.",
    "potentialAction": {
      "@type": "SearchAction",
      "target": "https://velocewear.shop/search?q={search_term_string}",
      "query-input": "required name=search_term_string"
    }
  };

  const hasRouteBreadcrumb =
    isProductIdRoute ||
    rawPath.startsWith("/football/") ||
    rawPath.startsWith("/worldcup/") ||
    rawPath.startsWith("/retro/") ||
    rawPath.startsWith("/cricket/") ||
    rawPath.startsWith("/badminton/") ||
    rawPath.startsWith("/teams") ||
    rawPath.startsWith("/blog/") ||
    rawPath === "/under-699" ||
    rawPath === "/under-799" ||
    rawPath === "/under-899" ||
    rawPath === "/under-1399";

  const breadcrumbData = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "Home",
        "item": "https://velocewear.shop"
      }
    ]
  };

  if (rawPath.startsWith('/shop')) {
    breadcrumbData.itemListElement.push({
      "@type": "ListItem",
      "position": 2,
      "name": "Shop",
      "item": "https://velocewear.shop/shop"
    });
  } else if (rawPath === '/new-kits') {
    breadcrumbData.itemListElement.push({
      "@type": "ListItem",
      "position": 2,
      "name": "26/27 Kits",
      "item": "https://velocewear.shop/new-kits"
    });
  } else if (rawPath === '/player-version') {
    breadcrumbData.itemListElement.push({
      "@type": "ListItem",
      "position": 2,
      "name": "Player Version",
      "item": "https://velocewear.shop/player-version"
    });
  } else if (rawPath === '/customised') {
    breadcrumbData.itemListElement.push({
      "@type": "ListItem",
      "position": 2,
      "name": "Customised Jerseys",
      "item": "https://velocewear.shop/customised"
    });
  }

  return (
    <html lang="en">
      <head>
        <HeadContent />
        {!isProductIdRoute && (
          <>
            <link rel="canonical" href={currentUrl} />
            <link rel="alternate" hrefLang="x-default" href={currentUrl} />
          </>
        )}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationData) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteData) }} />
        {!hasRouteBreadcrumb && (
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbData) }} />
        )}
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function ScrollToTop() {
  const location = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname, location.search]);
  return null;
}

function AnimatedRouteContent() {
  const location = useLocation();
  const { regionCode, lang } = useRegion();

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={`${location.pathname}-${regionCode}-${lang}`}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -4 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="w-full flex-1"
      >
        <Outlet />
      </motion.div>
    </AnimatePresence>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <RegionProvider>
        <FestivalProvider>
          <CatalogProvider>
            <ShopProvider>
              <SiteImagesProvider>
                <TeamsProvider>
                  <ScrollToTop />
                  <AnalyticsScripts />
                  <AnimatedRouteContent />
                  <FestivalAmbientCanvas />
                  <SiteBootCurtain />
                  <RegionSwitcherModal />
                  <Toaster duration={1500} />
                </TeamsProvider>
              </SiteImagesProvider>
            </ShopProvider>
          </CatalogProvider>
        </FestivalProvider>
      </RegionProvider>
    </QueryClientProvider>
  );
}
