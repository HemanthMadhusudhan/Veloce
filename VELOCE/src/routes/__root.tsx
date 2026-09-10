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

import { SupportBot } from "@/components/SupportBot";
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
        {!isChunkError && (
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
      { title: "Buy Football Jerseys Online India | 1:1 Authentic Player & Fan Kits — Veloce Wear" },
      {
        name: "description",
        content:
          "Buy 1:1 authentic football jerseys online in India at Veloce Wear. Official club kits (Real Madrid, Barcelona, Arsenal, Man Utd, Man City, Liverpool, Bayern), retro jerseys, F1 tees & cricket gear. Cash on Delivery & Free Express Shipping PAN India.",
      },
      {
        name: "keywords",
        content:
          "football jerseys india, buy football jersey online india, authentic football jerseys india, cheap football jerseys india, real madrid jersey india, barcelona jersey india, arsenal jersey india, manchester united jersey, retro football jerseys india, world cup jerseys india, player version jerseys india, custom football jersey printing india, f1 t shirts india, cricket jerseys india",
      },
      { name: "author", content: "Veloce Wear" },
      { name: "robots", content: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" },
      { name: "theme-color", content: "#ffffff" },
      { property: "og:site_name", content: "Veloce Wear" },
      { property: "og:locale", content: "en_IN" },
      { property: "og:title", content: "Buy Football Jerseys Online India | 1:1 Authentic Player & Fan Kits — Veloce Wear" },
      {
        property: "og:description",
        content:
          "India's #1 destination for 1:1 authentic football jerseys, vintage retro kits, Formula 1 merchandise, and cricket apparel. Free Express Shipping & COD available across India.",
      },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "https://velocewear.shop/logo.png" },
      { property: "og:url", content: "https://velocewear.shop" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@velocewear" },
      { name: "twitter:image", content: "https://velocewear.shop/logo.png" },
      { name: "twitter:title", content: "Buy Football Jerseys Online India | 1:1 Authentic Player & Fan Kits — Veloce Wear" },
      {
        name: "twitter:description",
        content:
          "Shop 1:1 authentic football jerseys, retro kits, F1 tees, and cricket apparel online in India. Cash on Delivery & Free express delivery across all pin codes.",
      },
      { name: "google-site-verification", content: "oPzpm4BDpj02pakSqCyZa4EDEF5TlkRyLNyesRTQUI4" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.ico", sizes: "48x48" },
      { rel: "icon", href: "/favicon-48x48.png", type: "image/png", sizes: "48x48" },
      { rel: "icon", href: "/favicon-96x96.png", type: "image/png", sizes: "96x96" },
      { rel: "icon", href: "/favicon-192x192.png", type: "image/png", sizes: "192x192" },
      { rel: "apple-touch-icon", href: "/favicon-192x192.png", sizes: "192x192" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "preload",
        as: "style",
        href: "https://fonts.googleapis.com/css2?family=Caveat:wght@600;700&family=Outfit:wght@400;500;600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap",
      },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Caveat:wght@600;700&family=Outfit:wght@400;500;600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap",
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
  
  const organizationData = {
    "@context": "https://schema.org",
    "@type": ["Organization", "OnlineStore", "ClothingStore"],
    "name": "Veloce Wear",
    "legalName": "Veloce Wear Sportswear India",
    "url": "https://velocewear.shop",
    "logo": "https://velocewear.shop/logo.png",
    "image": "https://velocewear.shop/logo.png",
    "description": "India's premier online sports apparel store for 1:1 authentic football jerseys, retro classics, Formula 1 teamwear, and cricket jerseys with Cash on Delivery & Free express delivery across India.",
    "priceRange": "₹₹",
    "currenciesAccepted": "INR",
    "paymentAccepted": "Cash on Delivery, UPI, Google Pay, PhonePe, Paytm, Credit Card, Debit Card, Net Banking, Veloce Wallet",
    "telephone": "+91-8000000000",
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
      "@type": "Country",
      "name": "India"
    },
    "knowsAbout": [
      "Football Jerseys India",
      "Club Football Kits",
      "Retro Football Jerseys",
      "Player Version Matchday Jerseys",
      "Custom Name and Number Printing",
      "Formula 1 Merchandise India",
      "Cricket Jerseys India"
    ],
    "contactPoint": {
      "@type": "ContactPoint",
      "contactType": "Customer Support",
      "email": "help@velocewear.shop",
      "telephone": "+91-8000000000",
      "availableLanguage": ["English", "Hindi"]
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
    "alternateName": ["Veloce Wear India", "Veloce Football Jerseys", "Veloce Sportswear"],
    "url": "https://velocewear.shop",
    "description": "Buy 1:1 authentic football jerseys, retro kits, F1 shirts, and sports apparel online in India.",
    "potentialAction": {
      "@type": "SearchAction",
      "target": "https://velocewear.shop/search?q={search_term_string}",
      "query-input": "required name=search_term_string"
    }
  };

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

  if (location.pathname.startsWith('/shop')) {
    breadcrumbData.itemListElement.push({
      "@type": "ListItem",
      "position": 2,
      "name": "Shop",
      "item": "https://velocewear.shop/shop"
    });
  }

  return (
    <html lang="en">
      <head>
        <HeadContent />
        <link rel="canonical" href={currentUrl} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationData) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteData) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbData) }} />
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

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={location.pathname}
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
      <CatalogProvider>
        <ShopProvider>
          <SiteImagesProvider>
            <TeamsProvider>
              <ScrollToTop />
              <AnimatedRouteContent />
              <SupportBot />
              <Toaster duration={1500} />
            </TeamsProvider>
          </SiteImagesProvider>
        </ShopProvider>
      </CatalogProvider>
    </QueryClientProvider>
  );
}
