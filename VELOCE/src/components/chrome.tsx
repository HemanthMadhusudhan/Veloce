import { Link, useNavigate, useLocation } from "@tanstack/react-router";
import { useEffect, useMemo, useState, useRef, type ReactNode } from "react";
import { Search, Heart, ShoppingBag, User, Menu, X, Trash2, Clock, TrendingUp, Minus, Plus, ChevronDown, ChevronRight, Truck, ShieldCheck, RefreshCw, Banknote, Settings, Home, Store, MoreHorizontal, MessageSquare, Sparkles, Wallet, LogIn, LogOut, ArrowLeft, Globe } from "lucide-react";
import { Logo } from "./Logo";
import { FortuneSpin } from "./FortuneSpin";
import { ProductCardMedia } from "./ProductCard";
import { useShop } from "@/lib/store";
import { TRENDING, ZONES } from "@/lib/catalog";
import { LEAGUES, FOOTBALL_QUICK_LINKS } from "@/lib/leagues";
import { useCatalog } from "@/lib/catalog-store";
import { formatINR, formatFlatShippingINR, formatOrderTotal } from "@/lib/format";
import { toast } from "sonner";
import { computeCart } from "@/lib/pricing";
import { TEAM_LOGOS, cricketTeams, cricketInternationalTeams, cricketIPLTeams, footballTeams, worldCupTeams, getShortTeamName } from "@/lib/logos";
import { useTeams } from "@/lib/teams";
import { useRegion } from "@/lib/region";
import { FestivalBanner } from "./FestivalLayer";

const NAV = [
  { label: "Cricket", to: "/shop/cricket" as const },
  { label: "Shop All", to: "/shop" as const },
];
const FOOTBALL_SUB = [
  { label: "All Football", to: "/shop/football" as const },
  { label: "FIFA World Cup", to: "/shop/worldcup" as const },
];

export function NikeSearchIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="5.8" />
      <line x1="14.8" y1="14.8" x2="19.5" y2="19.5" />
    </svg>
  );
}

export function NikeHeartIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
    </svg>
  );
}

export function NikeBagIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 8.5V6.5a3 3 0 0 1 6 0v2" />
      <path d="M5.5 8.5h13a1 1 0 0 1 1 1v8.5a3 3 0 0 1-3 3H7.5a3 3 0 0 1-3-3V9.5a1 1 0 0 1 1-1z" />
    </svg>
  );
}

export function NikeMenuIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
      <line x1="4" y1="8" x2="20" y2="8" />
      <line x1="4" y1="12" x2="20" y2="12" />
      <line x1="4" y1="16" x2="20" y2="16" />
    </svg>
  );
}

export function SiteNav() {
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { cart, wishlist, isAdmin, userEmail, signOut, openSearch } = useShop();
  const { region, langOption, showCricket, openRegionModal, t } = useRegion();
  const location = useLocation();
  const nav = useNavigate();
  const { getById } = useCatalog();
  const cartCount = cart.filter((x) => x.id && getById(x.id)).reduce((a, b) => a + b.qty, 0);

  const isHome = location.pathname === "/";
  const isTransparent = false;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <nav
        className={`fixed inset-x-0 top-0 z-50 flex flex-col w-full bg-[#eceae7] text-[#151919] transition-shadow duration-300 ${
          scrolled ? "shadow-[0_1px_0_rgba(21,25,25,0.12)]" : "shadow-none"
        }`}
      >
        <FestivalBanner />
        {/* Main Header */}
        <div className="flex w-full max-w-[1480px] mx-auto items-center justify-between px-4 sm:px-6 lg:px-10 h-14 sm:h-[70px] gap-2 xl:gap-4">
          {/* Left: Brand Logo */}
          <div className="flex items-center shrink-0">
            <Logo />
          </div>

          {/* Center: Desktop Navigation Bar (Bold, Direct Links — No Dropdowns) */}
          <div className="hidden lg:flex items-center justify-center gap-6 xl:gap-9 text-[13px] font-extrabold uppercase tracking-[0.05em] whitespace-nowrap min-w-0 px-4 text-[#151919]">
            <Link to="/shop" className="hover:text-[#4f7fae] transition-colors" activeProps={{ className: "underline underline-offset-4 decoration-[#4f7fae] decoration-2" }}>{t("nav.shop")}</Link>
            <Link to="/new-kits" className="hover:text-[#4f7fae] transition-colors" activeProps={{ className: "underline underline-offset-4 decoration-[#4f7fae] decoration-2" }}>{t("nav.newSeason")}</Link>
            <Link to="/shop/football" className="hover:text-[#4f7fae] transition-colors" activeProps={{ className: "underline underline-offset-4 decoration-[#4f7fae] decoration-2" }}>{t("nav.football")}</Link>
            {showCricket && (
              <Link to="/shop/cricket" className="hover:text-[#4f7fae] transition-colors" activeProps={{ className: "underline underline-offset-4 decoration-[#4f7fae] decoration-2" }}>{t("nav.cricket")}</Link>
            )}
            <Link to="/shop/worldcup" className="hover:text-[#4f7fae] transition-colors" activeProps={{ className: "underline underline-offset-4 decoration-[#4f7fae] decoration-2" }}>{t("nav.worldCup")}</Link>
            <Link to="/player-version" className="hover:text-[#4f7fae] transition-colors" activeProps={{ className: "underline underline-offset-4 decoration-[#4f7fae] decoration-2" }}>{t("nav.playerVersion")}</Link>
            <Link to="/customised" className="hover:text-[#4f7fae] transition-colors" activeProps={{ className: "underline underline-offset-4 decoration-[#4f7fae] decoration-2" }}>{t("nav.customised")}</Link>
          </div>

          {/* Right Utilities Container (Clean Minimal Icons — Same on All Pages) */}
          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            {/* Language Switcher (Region & currency are strictly auto-detected by location) */}
            <button
              type="button"
              onClick={openRegionModal}
              className="notranslate flex h-8 items-center gap-1.5 px-2.5 border border-[#d2cfca] hover:border-[#151919] text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#151919] transition-colors cursor-pointer shrink-0"
              aria-label="Select language"
              title={`Language: ${langOption.label}`}
            >
              <Globe className="h-3.5 w-3.5 text-[#4f7fae]" />
              <span>{langOption.code.split("-")[0].toUpperCase()}</span>
            </button>

            {/* Search Icon */}
            <button
              onClick={openSearch}
              className="flex h-9 w-9 items-center justify-center transition cursor-pointer shrink-0 text-[#151919] hover:text-[#4f7fae]"
              aria-label="Search store"
            >
              <NikeSearchIcon className="h-5 w-5 sm:h-[22px] sm:w-[22px]" />
            </button>

            {/* Desktop Wishlist Heart Icon (no count badge) */}
            <Link
              id="nav-wishlist-btn"
              to="/wishlist"
              className="relative hidden lg:flex h-9 w-9 items-center justify-center transition cursor-pointer shrink-0 text-[#151919] hover:text-[#4f7fae]"
              onClick={(e) => {
                if (!userEmail) {
                  e.preventDefault();
                  nav({ to: "/login" });
                }
              }}
              aria-label="Wishlist"
            >
              <NikeHeartIcon className="h-5.5 w-5.5 currentColor" />
            </Link>

            {/* Desktop Profile Icon */}
            <Link
              to={userEmail ? "/profile" : "/login"}
              className="hidden lg:flex h-9 w-9 items-center justify-center transition cursor-pointer shrink-0 text-[#151919] hover:text-[#4f7fae]"
              aria-label="Profile"
              title={userEmail ? "Account Profile" : "Log In"}
            >
              <User className="h-5 w-5 currentColor" />
            </Link>

            {/* Shopping Bag Icon (PC & Mobile) */}
            <button
              id="nav-bag-btn"
              onClick={() => {
                if (window.innerWidth >= 640 && !userEmail) {
                  nav({ to: "/login" });
                } else {
                  nav({ to: "/checkout" });
                }
              }}
              className="relative flex h-9 items-center gap-1 px-1.5 justify-center transition cursor-pointer shrink-0 text-[#151919] hover:text-[#4f7fae]"
              aria-label={`Bag, ${cartCount} items`}
            >
              <NikeBagIcon className="h-5 w-5 currentColor" />
              <span className="font-bold text-[12px] tracking-[0.12em] font-mono">
                ({cartCount})
              </span>
            </button>

            {/* Hamburger Drawer Trigger Icon (Mobile & Tablet) */}
            <button
              onClick={() => setDrawerOpen(true)}
              className="flex lg:hidden h-9 w-9 items-center justify-center transition cursor-pointer shrink-0 text-[#151919] hover:text-[#4f7fae]"
              aria-label="Open menu"
            >
              <NikeMenuIcon className="h-5.5 w-5.5 currentColor" />
            </button>
          </div>
        </div>
      </nav>

      {/* Slide-out Hamburger Drawer */}
      <SideDrawerMenu open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </>
  );
}

function IconChip({ children, onClick, label, className }: { children: ReactNode; onClick?: () => void; label: string; className?: string }) {
  const classes = `flex h-9 w-9 items-center justify-center rounded-full text-foreground/80 transition hover:bg-[#e3e0dc]/10 hover:text-foreground ${className ?? ""}`;
  if (onClick) {
    return (
      <button onClick={onClick} aria-label={label} className={classes}>
        {children}
      </button>
    );
  }
  return (
    <div aria-label={label} className={classes}>
      {children}
    </div>
  );
}
function Dot({ children }: { children: ReactNode }) {
  return <span className="pointer-events-none absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 font-mono text-[9px] font-bold text-white">{children}</span>;
}

function FootballMenu() {
  const [open, setOpen] = useState(false);
  const { combinedFootball, combinedWC } = useTeams();
  return (
    <div className="relative" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <Link to="/shop/football" preload="intent" className="flex items-center gap-1 uppercase tracking-wider transition-opacity hover:opacity-80">
        Football <ChevronDown className="h-3 w-3" />
      </Link>
      {open && (
        <div className="absolute left-0 top-full w-[950px] max-w-[92vw] pt-3 z-50">
          <div className="glass flex flex-col rounded-2xl p-6 shadow-2xl bg-[#eceae7] border border-border/40 max-h-[80vh] overflow-y-auto hide-scrollbar">
            <div className="grid grid-cols-12 gap-8">
              <div className="col-span-8">
                <div className="mb-4 text-[10px] uppercase tracking-[0.28em] font-bold text-brand">Football Clubs</div>
                <div className="grid grid-cols-5 gap-x-4 gap-y-6">
                  {combinedFootball.map(([t, logo]) => (
                    <Link key={t} to="/shop/football" search={{ team: t } as never} onClick={() => setOpen(false)} className="flex flex-col items-center gap-2 group cursor-pointer w-full max-w-[80px] mx-auto">
                      <div className="w-16 h-16 rounded-full bg-[#eceae7] border border-border/40 flex items-center justify-center p-3 shadow-sm hover:shadow-md hover:border-[#151919] transition-all">
                        <img src={logo} alt={t} loading="lazy" referrerPolicy="no-referrer" className="max-w-full max-h-full object-contain filter drop-shadow-md group-hover:scale-110 transition-transform duration-300" />
                      </div>
                      <span className="text-[10px] text-center font-medium text-[#151919] leading-tight group-hover:font-bold truncate w-full block" title={t}>
                        {getShortTeamName(t)}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
              <div className="col-span-4 pl-8 border-l border-border/40">
                <div className="mb-4 text-[10px] uppercase tracking-[0.28em] font-bold text-brand">National Teams</div>
                <div className="grid grid-cols-3 gap-x-4 gap-y-6">
                  {combinedWC.map(([t, logo]) => (
                    <Link key={t} to="/shop/football" search={{ team: t } as never} onClick={() => setOpen(false)} className="flex flex-col items-center gap-2 group cursor-pointer w-full max-w-[80px] mx-auto">
                      <div className="w-16 h-16 rounded-full bg-[#eceae7] border border-border/40 flex items-center justify-center p-3 shadow-sm hover:shadow-md hover:border-[#151919] transition-all">
                        <img src={logo} alt={t} loading="lazy" referrerPolicy="no-referrer" className="max-w-full max-h-full object-contain filter drop-shadow-md group-hover:scale-110 transition-transform duration-300" />
                      </div>
                      <span className="text-[10px] text-center font-medium text-[#151919] leading-tight group-hover:font-bold truncate w-full block" title={t}>
                        {getShortTeamName(t)}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function WorldCupMenu() {
  const [open, setOpen] = useState(false);
  const { combinedWC } = useTeams();
  return (
    <div className="relative" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <Link to="/shop/worldcup" className="flex items-center gap-1 uppercase tracking-wider transition-opacity hover:opacity-80">
        World Cup <ChevronDown className="h-3 w-3" />
      </Link>
      {open && (
        <div className="absolute left-1/2 -translate-x-1/2 top-full w-[800px] max-w-[92vw] pt-3 z-50">
          <div className="glass flex flex-col gap-6 rounded-2xl p-6 shadow-2xl bg-[#eceae7] border border-border/40">
            <div className="text-[15px] font-bold tracking-tight text-[#151919] flex items-center justify-between">
               <span>FIFA World Cup Teams</span>
            </div>
            <div className="grid grid-cols-6 gap-x-4 gap-y-6">
              {combinedWC.map(([t, logo]) => (
                <Link key={t} to="/shop/worldcup" search={{ team: t } as never} onClick={() => setOpen(false)} className="flex flex-col items-center gap-2 group cursor-pointer w-full max-w-[80px] mx-auto">
                  <div className="w-16 h-16 rounded-full bg-[#eceae7] border border-border/40 flex items-center justify-center p-3 shadow-sm hover:shadow-md hover:border-[#151919] transition-all">
                    <img src={logo} alt={t} loading="lazy" referrerPolicy="no-referrer" className="max-w-full max-h-full object-contain filter drop-shadow-md group-hover:scale-110 transition-transform duration-300" />
                  </div>
                  <span className="text-[10px] text-center font-medium text-[#151919] leading-tight group-hover:font-bold truncate w-full block" title={t}>
                    {getShortTeamName(t)}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function CricketMenu() {
  const [open, setOpen] = useState(false);
  const { combinedCricketIPL, combinedCricketInt } = useTeams();
  return (
    <div className="relative" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <Link to="/shop/cricket" className="flex items-center gap-1 uppercase tracking-wider transition-opacity hover:opacity-80">
        Cricket <ChevronDown className="h-3 w-3" />
      </Link>
      {open && (
        <div className="absolute left-1/2 -translate-x-1/2 top-full w-[900px] max-w-[92vw] pt-3 z-50">
          <div className="glass flex flex-col rounded-2xl p-6 shadow-2xl bg-[#eceae7] border border-border/40 max-h-[80vh] overflow-y-auto hide-scrollbar">
            <div className="grid grid-cols-12 gap-8">
              <div className="col-span-7 flex flex-col">
                <div className="mb-4 text-[10px] uppercase tracking-[0.28em] font-bold text-brand">Cricket Jerseys</div>
                <div className="grid grid-cols-4 gap-x-4 gap-y-6">
                  {combinedCricketIPL.map(([t, logo]) => (
                    <Link key={t} to="/shop/cricket" search={{ team: t } as never} onClick={() => setOpen(false)} className="flex flex-col items-center gap-2 group cursor-pointer w-full max-w-[80px] mx-auto">
                      <div className="w-16 h-16 rounded-full bg-[#eceae7] border border-border/40 flex items-center justify-center p-3 shadow-sm hover:shadow-md hover:border-[#151919] transition-all">
                        <img src={logo} alt={t} loading="lazy" referrerPolicy="no-referrer" className="max-w-full max-h-full object-contain filter drop-shadow-md group-hover:scale-110 transition-transform duration-300" />
                      </div>
                      <span className="text-[10px] text-center font-medium text-[#151919] leading-tight group-hover:font-bold truncate w-full block" title={t}>
                        {getShortTeamName(t)}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
              <div className="col-span-5 flex flex-col pl-8 border-l border-border/40">
                <div className="mb-4 text-[10px] uppercase tracking-[0.28em] font-bold text-brand">National Teams</div>
                <div className="grid grid-cols-3 gap-x-4 gap-y-6">
                  {combinedCricketInt.map(([t, logo]) => (
                    <Link key={t} to="/shop/cricket" search={{ team: t } as never} onClick={() => setOpen(false)} className="flex flex-col items-center gap-2 group cursor-pointer w-full max-w-[80px] mx-auto">
                      <div className="w-16 h-16 rounded-full bg-[#eceae7] border border-border/40 flex items-center justify-center p-3 shadow-sm hover:shadow-md hover:border-[#151919] transition-all">
                        <img src={logo} alt={t} loading="lazy" referrerPolicy="no-referrer" className="max-w-full max-h-full object-contain filter drop-shadow-md group-hover:scale-110 transition-transform duration-300" />
                      </div>
                      <span className="text-[10px] text-center font-medium text-[#151919] leading-tight group-hover:font-bold truncate w-full block" title={t}>
                        {getShortTeamName(t)}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function PerksStrip() {
  const perks = [
    { icon: RefreshCw, label: "4-DAY EASY EXCHANGE" },
    { icon: ShieldCheck, label: "Match-Grade" },
    { icon: Banknote, label: "COD AVAILABLE" },
    { icon: Truck, label: "FREE SHIPPING ON ALL ORDERS" },
  ];
  return (
    <section className="mx-auto mt-6 sm:mt-20 max-w-7xl px-5 sm:px-6">
      <div className="grid grid-cols-2 gap-3 rounded-2xl border border-border/50 bg-surface/40 p-4 sm:grid-cols-4 sm:gap-6 sm:p-6">
        {perks.map((p) => (
          <div key={p.label} className="flex items-center gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand/15 text-brand">
              <p.icon className="h-4 w-4" />
            </span>
            <div className="min-w-0 text-[11px] font-medium uppercase tracking-[0.18em] text-foreground/90 sm:text-[12px]">{p.label}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function SiteFooter() {
  const [openAccordion, setOpenAccordion] = useState<string | null>(null);
  const { region, showCricket, isIndia, t } = useRegion();
  const location = useLocation();
  const isHome = location.pathname === "/";

  const toggleAccordion = (title: string) => {
    setOpenAccordion(openAccordion === title ? null : title);
  };

  const footerData: { title: string; links: [string, string][] }[] = [
    {
      title: "SHOP",
      links: [
        [t("nav.shop"), "/shop"],
        ["Under ₹799", "/under-799"],
        ["Under ₹899", "/under-899"],
        ["Under ₹1,399", "/under-1399"],
        ["Shop by Team", "/teams"],
        [t("nav.newSeason"), "/new-kits"],
        [t("nav.football"), "/shop/football"],
        ...(showCricket ? [[t("nav.cricket"), "/shop/cricket"] as [string, string]] : []),
        [t("nav.worldCup"), "/shop/worldcup"],
        [t("nav.playerVersion"), "/player-version"],
        [t("nav.customised"), "/customised"],
        ["Mystery Boxes", "/mystery-box"],
      ],
    },
    {
      title: "HELP & SUPPORT",
      links: [
        ["Track Order", "/track-order"],
        ["Shipping Policy", "/info/shipping"],
        ["Returns & Exchange", "/info/returns"],
        ["FAQ", "/info/faq"],
        ["Contact Us", "/info/contact"],
      ],
    },
    {
      title: "ACCOUNT",
      links: [
        ["My Account", "/profile"],
        ["My Orders", "/profile?tab=orders"],
        ["Wishlist", "/wishlist"],
        ["Shopping Bag", "/checkout"],
        ["Sign In", "/login"],
      ],
    },
    {
      title: "COMPANY",
      links: [
        ["About Veloce", "/info/about"],
        ["The Journal", "/info/journal"],
        ["Sustainability", "/info/sustainability"],
        ["Careers", "/info/careers"],
      ],
    },
  ];

  return (
    <footer
      className={`mt-0 ${
        isHome
          ? "bg-[#151919] text-[#eceae7]"
          : "bg-[#eceae7] text-[#151919] border-t border-[#d2cfca]"
      }`}
    >
      <div className="mx-auto max-w-[1440px]">
        {/* Mobile Brand Header + Accordions */}
        <div className="sm:hidden">
          <div className={`px-6 py-8 border-b ${isHome ? "border-white/10" : "border-[#d2cfca]"}`}>
            <div className="flex items-center gap-3">
              <img
                src={isHome ? "/brand-mark-light.webp" : "/brand-mark-dark.webp"}
                alt="Veloce Wear emblem"
                className="h-9 w-9 object-contain shrink-0"
              />
              <Logo light={isHome} />
            </div>
            <p className={`mt-3 max-w-xs text-[13px] leading-relaxed ${isHome ? "text-[#a9a7a3]" : "text-[#565957]"}`}>
              {isIndia
                ? "match-grade football & cricket kits built for the street and the pitch."
                : "match-grade football & world cup kits built for the street and the pitch."}
            </p>
            <div
              className={`notranslate mt-4 inline-flex items-center gap-2 border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${
                isHome ? "border-white/15 text-[#eceae7]/80" : "border-[#d2cfca] text-[#565957]"
              }`}
            >
              <Globe className="h-3 w-3 text-[#4f7fae]" />
              <span>
                {region.label} · {region.currency}
              </span>
            </div>
          </div>

          {footerData.map((col) => (
            <div key={col.title} className={isHome ? "border-b border-white/10" : "border-b border-[#d2cfca]"}>
              <button
                type="button"
                onClick={() => toggleAccordion(col.title)}
                className="w-full px-6 py-4 flex items-center justify-between font-extrabold text-[11px] uppercase tracking-[0.14em] cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <span className="inline-block w-2 h-2 bg-[#4f7fae] shrink-0" />
                  <span>{col.title}</span>
                </span>
                <ChevronDown className={`h-4 w-4 transition-transform ${openAccordion === col.title ? "rotate-180" : ""}`} />
              </button>
              {openAccordion === col.title && (
                <div className="px-6 pb-4 flex flex-col gap-3">
                  {col.links.map(([l, h]) => (
                    <a
                      key={l}
                      href={h}
                      className={`text-[13.5px] font-medium transition-colors ${
                        isHome ? "text-[#a9a7a3] hover:text-[#eceae7]" : "text-[#565957] hover:text-[#151919]"
                      }`}
                    >
                      {l}
                    </a>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Desktop Balanced 5-Column Grid (Brand + 4 Link Columns) */}
        <div className="hidden sm:grid gap-8 lg:gap-10 grid-cols-2 md:grid-cols-4 lg:grid-cols-12 px-6 lg:px-10 py-14 lg:py-16">
          <div className="col-span-2 md:col-span-4 lg:col-span-4 pr-0 lg:pr-8">
            <div className="flex items-center gap-3">
              <img
                src={isHome ? "/brand-mark-light.webp" : "/brand-mark-dark.webp"}
                alt="Veloce Wear emblem"
                className="h-10 w-10 object-contain shrink-0"
              />
              <Logo light={isHome} />
            </div>
            <p className={`mt-4 max-w-xs text-[13.5px] leading-relaxed ${isHome ? "text-[#a9a7a3]" : "text-[#565957]"}`}>
              {isIndia
                ? "match-grade football & cricket kits built for the street and the pitch."
                : "match-grade football & world cup kits built for the street and the pitch."}
            </p>
            <div
              className={`notranslate mt-5 inline-flex items-center gap-2 border px-3 py-1.5 text-[10.5px] font-bold uppercase tracking-[0.1em] ${
                isHome ? "border-white/15 text-[#eceae7]/85" : "border-[#d2cfca] text-[#565957]"
              }`}
            >
              <Globe className="h-3.5 w-3.5 text-[#4f7fae]" />
              <span>
                {region.label} · {region.currency}
              </span>
            </div>
          </div>

          {footerData.map((col) => (
            <div key={col.title} className="lg:col-span-2">
              <FooterCol title={col.title} links={col.links} light={!isHome} />
            </div>
          ))}
        </div>

        {/* Popular Teams Internal Links */}
        <div
          className={`px-6 lg:px-10 py-6 border-t ${
            isHome ? "border-white/10" : "border-[#d2cfca]"
          }`}
        >
          <div className={`text-[10px] font-bold uppercase tracking-[0.16em] mb-3 ${isHome ? "text-[#a9a7a3]" : "text-[#565957]"}`}>
            Popular Teams
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-[12px]">
            {[
              ["Real Madrid", "/teams/real-madrid"],
              ["Barcelona", "/teams/barcelona"],
              ["Man United", "/teams/manchester-united"],
              ["Man City", "/teams/manchester-city"],
              ["Arsenal", "/teams/arsenal"],
              ["Liverpool", "/teams/liverpool"],
              ["Chelsea", "/teams/chelsea"],
              ["Bayern Munich", "/teams/bayern-munich"],
              ["AC Milan", "/teams/ac-milan"],
              ["PSG", "/teams/psg"],
              ["Portugal", "/teams/portugal"],
              ["Argentina", "/teams/argentina"],
              ["Brazil", "/teams/brazil"],
              ["Spain", "/teams/spain"],
              ["Germany", "/teams/germany"],
              ["France", "/teams/france"],
              ...(showCricket
                ? ([
                    ["RCB", "/teams/rcb"],
                    ["Team India", "/teams/india-cricket"],
                    ["CSK", "/teams/csk"],
                  ] as const)
                : []),
            ].map(([label, href]) => (
              <a
                key={href}
                href={href}
                className={`transition-colors ${
                  isHome ? "text-[#a9a7a3] hover:text-[#eceae7]" : "text-[#565957] hover:text-[#151919]"
                }`}
              >
                {label}
              </a>
            ))}
          </div>
        </div>

        {/* Footer Bottom Legal Bar */}
        <div
          className={`flex flex-col items-start justify-between gap-4 px-6 lg:px-10 py-6 text-[12px] sm:flex-row sm:items-center border-t ${
            isHome ? "border-white/10 text-[#a9a7a3]" : "border-[#d2cfca] text-[#565957]"
          }`}
        >
          <div>© {new Date().getFullYear()} Veloce Wear. All rights reserved.</div>
          <div className="flex flex-wrap gap-6 uppercase tracking-[0.14em] text-[10.5px] font-bold">
            <a href="/info/privacy-policy" className={isHome ? "hover:text-[#eceae7] transition-colors" : "hover:text-[#151919] transition-colors"}>
              Privacy Policy
            </a>
            <a href="/info/terms-and-conditions" className={isHome ? "hover:text-[#eceae7] transition-colors" : "hover:text-[#151919] transition-colors"}>
              Terms
            </a>
            <a href="/info/cookies" className={isHome ? "hover:text-[#eceae7] transition-colors" : "hover:text-[#151919] transition-colors"}>
              Cookies
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links, light = false }: { title: string; links: [string, string][]; light?: boolean }) {
  return (
    <div>
      <div
        className={`mb-4 flex items-center gap-2 text-[11px] font-extrabold tracking-[0.14em] uppercase ${
          light ? "text-[#151919]" : "text-[#eceae7]"
        }`}
      >
        <span className="inline-block w-2 h-2 bg-[#4f7fae] shrink-0" />
        <span>{title}</span>
      </div>
      <ul className="space-y-2.5">
        {links.map(([l, h]) => (
          <li key={l}>
            <a
              href={h}
              className={`text-[13.5px] font-medium transition-colors ${
                light ? "text-[#565957] hover:text-[#151919]" : "text-[#a9a7a3] hover:text-[#eceae7]"
              }`}
            >
              {l}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function CartDrawer() {
  const nav = useNavigate();
  const { cart, cartOpen, closeCart, updateQty, removeFromCart, userId } = useShop();
  const { getById } = useCatalog();
  const totals = useMemo(() => computeCart(cart, getById), [cart, getById]);
  const { lines, subtotal, discount, freeUnits, shipping, tax, total, couponApplied } = totals;
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (cartOpen && scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [cartOpen]);

  if (!cartOpen) return null;
  return (
    <div className="fixed inset-0 z-[100] overflow-hidden" role="dialog">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm animate-in fade-in" onClick={closeCart} />
      <aside className="absolute right-0 top-0 flex h-full w-full max-w-[100vw] sm:max-w-md flex-col border-l border-border/60 bg-background shadow-2xl animate-in slide-in-from-right overflow-hidden">
        <div className="flex items-center justify-between border-b border-border/60 px-6 py-5">
          <div className="font-display text-lg font-semibold">Your Bag <span className="ml-2 font-mono text-xs text-muted-foreground">{lines.length} items</span></div>
          <button onClick={closeCart} aria-label="Close"><X className="h-5 w-5" /></button>
        </div>
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-6 py-4">
          {lines.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
              <ShoppingBag className="h-10 w-10 text-muted-foreground" />
              <div className="text-sm text-muted-foreground">Your bag is empty.</div>
              <Link to="/shop" onClick={closeCart} className="rounded-full bg-foreground px-5 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-background">Shop now</Link>
            </div>
          ) : (
            <ul className="divide-y divide-border/50">
              {lines.map(({ item, product, freeUnits: fu, lineSubtotal, lineDiscount }) => (
                <li key={item.id + item.size + item.color} className="flex gap-4 py-4">
                  <img src={product.images[0]} alt={product.name} loading="lazy" className="h-24 w-20 rounded-lg object-cover" />
                  <div className="flex flex-1 min-w-0 flex-col justify-between">
                    <div className="flex justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate font-display text-sm font-semibold">{product.name}</div>
                        <div className="text-[11px] text-muted-foreground">
                          {item.size} · {item.color}
                        </div>
                        {(item.customName || item.customNumber) && (
                          <div className="text-[10px] font-bold uppercase tracking-wider text-[#4f7fae] mt-0.5">
                            Print: {item.customName || "PLAYER"}{item.customNumber ? ` #${item.customNumber}` : ""}
                          </div>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono text-sm">{formatINR(lineSubtotal)}</div>
                        {lineDiscount > 0 && <div className="font-mono text-[10px] text-brand">−{formatINR(lineDiscount)}</div>}
                      </div>
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-full border border-border/70">
                        <button onClick={() => updateQty(item.id, item.size, item.color, item.qty - 1)} className="px-2 py-1"><Minus className="h-3 w-3" /></button>
                        <span className="w-6 text-center font-mono text-xs">{item.qty}</span>
                        <button 
                          onClick={() => {
                            const p = getById(item.id);
                            const available = p?.stockBySize?.[item.size] !== undefined ? p.stockBySize[item.size] : (p?.stock ?? 10);
                            if (item.qty >= available) {
                              toast.error(`Only ${available} items in stock for size ${item.size}`);
                              return;
                            }
                            updateQty(item.id, item.size, item.color, item.qty + 1, available);
                          }} 
                          disabled={(() => {
                            const p = getById(item.id);
                            const available = p?.stockBySize?.[item.size] !== undefined ? p.stockBySize[item.size] : (p?.stock ?? 10);
                            return item.qty >= available;
                          })()}
                          className="px-2 py-1 disabled:opacity-30 disabled:cursor-not-allowed"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <button onClick={() => removeFromCart(item.id, item.size, item.color)} className="text-muted-foreground hover:text-brand" aria-label="Remove"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
        {lines.length > 0 && (
          <div className="border-t border-border/60 px-6 py-5 space-y-3">
            <div className="space-y-1 text-xs">
              <Row k="Subtotal" v={formatINR(subtotal)} />
              {discount > 0 && <Row k={couponApplied ? `Discount (${couponApplied})` : "Discount"} v={`−${formatINR(discount)}`} accent />}
              <Row k="Shipping" v={shipping === 0 ? "Free" : formatFlatShippingINR(shipping)} />
              <div className="mt-2 flex items-center justify-between border-t border-border/50 pt-2 text-sm">
                <span className="font-display font-semibold">Total</span>
                <span className="font-mono">{formatOrderTotal(total, shipping)}</span>
              </div>
            </div>
            <button onClick={() => { closeCart(); nav({ to: userId ? "/checkout" : "/login" }); }} className="mt-2 w-full rounded-full bg-foreground py-3 text-xs font-semibold uppercase tracking-[0.24em] text-background transition hover:bg-brand hover:text-foreground">
              Checkout · {formatINR(total)}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
function Row({ k, v, accent }: { k: string; v: string; accent?: boolean }) {
  return <div className="flex justify-between"><span className="text-muted-foreground">{k}</span><span className={accent ? "text-brand font-mono" : "font-mono"}>{v}</span></div>;
}

export function SearchDialog() {
  const { searchOpen, closeSearch } = useShop();
  const { products } = useCatalog();
  const nav = useNavigate();
  const [q, setQ] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const ALL_SUGGESTIONS = useMemo(() => {
    const list: string[] = [];
    
    // 1. Add actual store product names from catalog
    products.forEach((p) => {
      if (p.name && !list.includes(p.name)) {
        list.push(p.name);
      }
    });

    // 2. Add product team names
    products.forEach((p) => {
      if (p.team && !list.includes(p.team)) {
        list.push(p.team);
      }
    });

    return list;
  }, [products]);

  const handleSuggestionClick = (suggestion: string) => {
    const matchingProduct = products.find(
      (p) => p.name.toLowerCase() === suggestion.toLowerCase()
    );
    if (matchingProduct) {
      go(matchingProduct.id);
    } else {
      setQ(suggestion);
      handleSearchSubmit(suggestion);
    }
  };

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQ("");
    }
  }, [searchOpen]);

  if (!searchOpen) return null;

  const go = (id: string) => {
    closeSearch();
    nav({ to: "/product/$id", params: { id } });
  };

  const handleSearchSubmit = (searchWord?: string) => {
    const term = (searchWord || q).trim();
    if (!term) return;
    closeSearch();
    nav({ to: "/search", search: { q: term } as any });
  };

  const results = q.trim()
    ? products.filter(
        (p) =>
          p.name.toLowerCase().includes(q.toLowerCase()) ||
          p.category.toLowerCase().includes(q.toLowerCase()) ||
          (p.team && p.team.toLowerCase().includes(q.toLowerCase())) ||
          (p.driver && p.driver.toLowerCase().includes(q.toLowerCase()))
      )
    : [];

  const topSuggestions = ALL_SUGGESTIONS.filter((s) =>
    !q.trim() ? true : s.toLowerCase().includes(q.toLowerCase())
  ).slice(0, 8);

  const renderHighlightedText = (text: string, query: string) => {
    if (!query.trim()) return <span className="font-normal text-neutral-800">{text}</span>;
    const idx = text.toLowerCase().indexOf(query.toLowerCase());
    if (idx === -1) return <span className="font-normal text-neutral-800">{text}</span>;
    const match = text.slice(idx, idx + query.length);
    const before = text.slice(0, idx);
    const after = text.slice(idx + query.length);

    return (
      <span className="text-base">
        {before && <span className="font-normal text-neutral-700">{before}</span>}
        <strong className="font-extrabold text-[#151919]">{match}</strong>
        {after && <span className="font-normal text-neutral-700">{after}</span>}
      </span>
    );
  };

  return (
    <div className="fixed inset-0 z-[300] flex flex-col bg-[#eceae7] font-sans animate-in fade-in duration-150" role="dialog">
      {/* Top Search Bar Row (Matching Nike Image 2 & Image 3 Target) */}
      <div className="w-full max-w-4xl mx-auto flex items-center gap-3 px-4 sm:px-6 py-3 sm:py-4 border-b border-[#151919]/5">
        <div className="flex-1 flex items-center bg-[#e3e0dc] rounded-full px-3.5 py-2 border border-transparent focus-within:border-[#151919]/20 focus-within:bg-[#eceae7] transition-all shadow-2xs">
          <Search className="h-4.5 w-4.5 text-neutral-800 mr-2.5 shrink-0 stroke-[2]" />
          <input
            ref={inputRef}
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSearchSubmit();
            }}
            placeholder="Search"
            className="w-full bg-transparent text-sm sm:text-base text-[#151919] outline-none placeholder:text-[#565957] font-medium"
          />
          {q && (
            <button
              onClick={() => setQ("")}
              className="p-1 rounded-full text-neutral-400 hover:text-[#151919] hover:bg-neutral-200 transition cursor-pointer shrink-0"
              aria-label="Clear search"
            >
              <X className="h-4 w-4 stroke-[2]" />
            </button>
          )}
        </div>

        <button
          onClick={closeSearch}
          className="text-sm font-bold text-[#151919] hover:opacity-70 transition cursor-pointer shrink-0 ml-1"
        >
          Cancel
        </button>
      </div>

      {/* Top Suggestions & Results Container */}
      <div className="flex-1 max-w-4xl w-full mx-auto px-5 sm:px-6 py-5 overflow-y-auto">
        {/* Top Suggestions List */}
        <div className="mb-6">
          <div className="text-xs font-semibold text-[#565957] mb-3">
            Top Suggestions
          </div>
          <div className="flex flex-col gap-3">
            {topSuggestions.map((s) => (
              <button
                key={s}
                onClick={() => {
                  setQ(s);
                  handleSearchSubmit(s);
                }}
                className="text-left py-1 hover:text-[#4f7fae] transition cursor-pointer"
              >
                {renderHighlightedText(s, q)}
              </button>
            ))}
          </div>
        </div>

        {/* Results Grid */}
        {q.trim() && (
          <div className="mt-6 border-t border-neutral-100 pt-6">
            <div className="text-xs font-bold text-neutral-400 uppercase tracking-wider mb-3">
              Products ({results.length})
            </div>

            {results.length === 0 ? (
              <div className="py-6 text-[#565957] text-sm">
                No products found for "{q}".
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {results.slice(0, 8).map((p) => (
                  <button
                    key={p.id}
                    onClick={() => go(p.id)}
                    className="group flex flex-col text-left cursor-pointer"
                  >
                    <div className="aspect-square w-full rounded-xl bg-[#e3e0dc]/55 p-2 border border-[#151919]/5 mb-2 overflow-hidden">
                      <img
                        src={p.images[0]}
                        alt={p.name}
                        className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                      />
                    </div>
                    <span className="text-xs font-bold text-[#151919] truncate">{p.name}</span>
                    <span className="text-xs font-mono font-bold text-[#4f7fae]">{formatINR(p.price)}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function PopupModals() {
  const { cartPopupItem, setCartPopupItem, wishlistPopupItem, setWishlistPopupItem } = useShop();
  const { products } = useCatalog();
  const nav = useNavigate();

  if (!cartPopupItem && !wishlistPopupItem) return null;

  const close = () => {
    setCartPopupItem(null);
    setWishlistPopupItem(null);
  };

  const isCart = !!cartPopupItem;
  const item = cartPopupItem || wishlistPopupItem;
  if (!item) return null;

  const product = products.find((p) => p.id === item.id);
  if (!product) return null;

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-sm bg-[#eceae7] text-[#151919] font-sans shadow-2xl overflow-hidden relative">
        <div className="flex items-center justify-between p-5 pb-3">
          <h2 className="text-[21px] font-bold">{isCart ? "Added to cart" : "Added to wishlist"}</h2>
          <button onClick={close} className="text-[#151919] hover:opacity-70 p-1">
            <X className="h-5 w-5 stroke-[2.5]" />
          </button>
        </div>
        
        <div className="p-5 pt-3">
          <div className="group flex gap-4">
            <div className="w-[100px] h-[100px] shrink-0 bg-[#e3e0dc] overflow-hidden">
              <ProductCardMedia
                product={product}
                sizes="100px"
                loading="eager"
                fetchPriority="high"
                hoverBackdropClass="bg-[#e3e0dc]"
              />
            </div>
            <div className="flex flex-col text-[14px] leading-tight">
              <span className="font-bold mb-1">{product.name}</span>
              <span className="text-[#565957] mb-0.5">Color: {'color' in item ? (item as import("@/lib/store").CartItem).color || "Default" : "Default"}</span>
              <span className="text-[#565957] mb-1">Size: {'size' in item ? (item as import("@/lib/store").CartItem).size : "S"}</span>
              {'customName' in item && ((item as import("@/lib/store").CartItem).customName || (item as import("@/lib/store").CartItem).customNumber) && (
                <span className="inline-flex items-center gap-1 self-start bg-[#151919] text-[#eceae7] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] mb-1.5">
                  Print: {(item as import("@/lib/store").CartItem).customName || "PLAYER"}
                  {(item as import("@/lib/store").CartItem).customNumber ? ` #${(item as import("@/lib/store").CartItem).customNumber}` : ""}
                </span>
              )}
              <div className="flex items-baseline flex-wrap gap-1.5 font-sans">
                <span className="font-bold text-[#151919]">
                  {formatINR(product.price + ('customName' in item && (item as import("@/lib/store").CartItem).customName ? 100 : 0))}
                </span>
                {product.compareAt && product.compareAt > product.price && (
                  <>
                    <span className="text-[13px] text-[#7a7c7b] line-through">
                      {formatINR(product.compareAt)}
                    </span>
                    <span className="text-[12px] font-bold text-[#4f7fae]">
                      Save {Math.round((1 - product.price / product.compareAt) * 100)}%
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
          
          <div className="mt-6 border-t border-[#d2cfca] pt-6">
            {isCart ? (
              <button onClick={() => { close(); nav({ to: "/checkout" }); }} className="kb-btn kb-btn-solid w-full h-[50px] justify-center">
                <span>VIEW CART ({cartPopupItem.qty}) &amp; CHECKOUT</span>
              </button>
            ) : (
              <Link to="/wishlist" onClick={close} className="kb-btn kb-btn-solid w-full h-[50px] justify-center">
                <span>VIEW WISHLIST</span>
              </Link>
            )}
            
            {isCart && (
              <p className="text-[12px] text-[#565957] mt-4 leading-relaxed">
                By continuing, I confirm that I have read and accept the{" "}
                <Link
                  to="/info/$page"
                  params={{ page: "terms-and-conditions" }}
                  onClick={close}
                  className="underline hover:text-[#151919]"
                >
                  Terms and Conditions
                </Link>{" "}
                and the{" "}
                <Link
                  to="/info/$page"
                  params={{ page: "privacy-policy" }}
                  onClick={close}
                  className="underline hover:text-[#151919]"
                >
                  Privacy Policy
                </Link>
                .
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function SiteChrome({ children }: { children: ReactNode }) {
  const location = useLocation();
  const isHome = location.pathname === "/";
  const [spinOpen, setSpinOpen] = useState(false);

  useEffect(() => {
    const handleOpenSpin = () => setSpinOpen(true);
    window.addEventListener("open-fortune-spin", handleOpenSpin);
    return () => window.removeEventListener("open-fortune-spin", handleOpenSpin);
  }, []);

  return (
    <>
      <SiteNav />
      <main
        className={`w-full overflow-x-clip ${
          isHome
            ? "bg-[#eceae7] text-[#151919] pt-0 pb-0"
            : "bunto-page min-h-[calc(100vh-70px)] pt-[calc(56px+var(--festival-banner-h,0px))] sm:pt-[calc(70px+var(--festival-banner-h,0px))] pb-16 sm:pb-12"
        }`}
      >
        {children}
      </main>
      <SiteFooter />
      {/* <CartDrawer /> */}
      <SearchDialog />
      <PopupModals />
      <FortuneSpin open={spinOpen} onClose={() => setSpinOpen(false)} />
    </>
  );
}

export function SideDrawerMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const nav = useNavigate();
  const { userEmail, wishlist, cart, signOut, profile, openSearch, isAdmin, isOwner } = useShop();
  const { combinedFootball, combinedF1, combinedB, combinedCricketIPL, combinedWC } = useTeams();
  const [openCategory, setOpenCategory] = useState<string | null>(null);
  const { getById } = useCatalog();
  const cartCount = cart.filter((x) => x.id && getById(x.id)).reduce((a, b) => a + b.qty, 0);

  const toggleCategory = (cat: string) => {
    setOpenCategory((prev) => (prev === cat ? null : cat));
  };

  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
      const timer = setTimeout(() => {
        setOpenCategory(null);
      }, 300);
      return () => clearTimeout(timer);
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const handleNav = (to: string, search?: Record<string, any>) => {
    onClose();
    if (to === "__region__") {
      openRegionModal();
      return;
    }
    nav({ to: to as any, search: search as any });
  };

  const renderTeamGrid = (
    items: [string, string][],
    to: string,
    label?: string,
  ) => (
    <div>
      {label && (
        <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#7a7c7b] mb-3">
          {label}
        </div>
      )}
      <div className="grid grid-cols-3 gap-3">
        {items.map(([t, logo]) => (
          <button
            key={t}
            onClick={() => handleNav(to, { team: t })}
            className="flex flex-col items-center gap-1.5 group cursor-pointer"
          >
            <div className="w-14 h-14 bg-[#eceae7] border border-[#d2cfca] flex items-center justify-center p-2 group-hover:border-[#151919] transition-colors overflow-hidden">
              <img
                src={logo}
                alt={t}
                className="max-w-full max-h-full object-contain group-hover:scale-105 transition-transform"
              />
            </div>
            <span className="text-[11px] font-semibold text-center text-[#151919] leading-tight truncate w-full">
              {getShortTeamName(t)}
            </span>
          </button>
        ))}
      </div>
    </div>
  );

  const cricketInternationalItems: [string, string][] = [
    ["India", "https://flagcdn.com/w80/in.png"],
    ["Australia", "https://flagcdn.com/w80/au.png"],
    ["England (Cricket)", "https://flagcdn.com/w80/gb-eng.png"],
    ["South Africa", "https://flagcdn.com/w80/za.png"],
    ["New Zealand", "https://flagcdn.com/w80/nz.png"],
    ["West Indies", "https://flagcdn.com/w80/jm.png"],
    ["Sri Lanka", "https://flagcdn.com/w80/lk.png"],
  ];

  const { region, langOption, showCricket, openRegionModal, t } = useRegion();
  const primaryRows: {
    label: string;
    category?: string;
    to?: string;
    search?: Record<string, any>;
  }[] = [
    { label: t("nav.newSeason"), to: "/new-kits" },
    { label: t("nav.shop"), to: "/shop" },
    { label: t("nav.football"), category: "football" },
    ...(showCricket ? [{ label: t("nav.cricket"), category: "cricket" }] : []),
    { label: t("nav.worldCup"), category: "worldcup" },
    { label: t("nav.playerVersion"), to: "/player-version" },
    { label: t("nav.customised"), to: "/customised" },
    { label: `${region.label} · ${region.currency} (${region.symbol})`, to: "__region__" },
  ];

  const activeCategoryTitle: Record<string, string> = {
    football: "Football",
    cricket: "Cricket",
    worldcup: "World Cup",
  };

  return (
    <div
      className={`fixed inset-0 z-[250] flex justify-end transition-visibility duration-300 ${
        open ? "visible pointer-events-auto" : "invisible pointer-events-none"
      }`}
      role="dialog"
      aria-modal="true"
    >
      {/* Dark overlay */}
      <div
        className={`fixed inset-0 bg-black/50 transition-opacity duration-300 ease-out will-change-opacity ${
          open ? "opacity-100" : "opacity-0"
        }`}
        onClick={onClose}
      />

      {/* Clean Minimal Drawer Panel */}
      <div
        className={`relative w-full max-w-[380px] h-full bg-[#eceae7] text-[#151919] flex flex-col z-10 border-l border-[#d2cfca] overflow-y-auto transform transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Top Header: Close on Left + Centered Veloce Logo */}
        <div className="relative flex items-center justify-center px-5 py-4 border-b border-gray-100 bg-[#eceae7] shrink-0">
          <button
            onClick={onClose}
            className="absolute left-4 p-1.5 text-[#151919] hover:opacity-60 transition cursor-pointer"
            aria-label="Close menu"
          >
            <X className="h-5 w-5 stroke-[2]" />
          </button>
          <button
            onClick={() => handleNav("/")}
            className="cursor-pointer"
            aria-label="Veloce Home"
          >
            <Logo className="h-5 w-auto text-[#151919]" />
          </button>
        </div>

        {/* Drill-down Category View */}
        {openCategory ? (
          <div className="flex-1 flex flex-col px-6 py-5 space-y-5">
            <button
              onClick={() => setOpenCategory(null)}
              className="inline-flex items-center gap-2 text-[14px] font-bold text-[#151919] hover:opacity-70 cursor-pointer self-start"
            >
              <ArrowLeft className="h-4 w-4 stroke-[2.2]" />
              <span>Back</span>
            </button>

            <div className="flex items-center justify-between border-b border-[#d2cfca] pb-3">
              <h2 className="text-[20px] font-bold text-[#151919]">
                {activeCategoryTitle[openCategory]}
              </h2>
              <button
                onClick={() =>
                  handleNav(
                    openCategory === "football"
                      ? "/shop/football"
                      : openCategory === "cricket"
                        ? "/shop/cricket"
                        : "/shop/worldcup",
                  )
                }
                className="text-[12px] font-bold uppercase tracking-wider text-[#151919] underline underline-offset-4 cursor-pointer"
              >
                View All
              </button>
            </div>

            {openCategory === "football" && (
              <div className="space-y-6 pb-6">
                {renderTeamGrid(combinedFootball, "/shop/football", "Clubs")}
                {renderTeamGrid(combinedWC, "/shop/football", "National Teams")}
              </div>
            )}
            {openCategory === "cricket" && (
              <div className="space-y-6 pb-6">
                {renderTeamGrid(combinedCricketIPL, "/shop/cricket", "IPL")}
                {renderTeamGrid(cricketInternationalItems, "/shop/cricket", "International")}
              </div>
            )}
            {openCategory === "worldcup" && (
              <div className="pb-6">{renderTeamGrid(combinedWC, "/shop/worldcup", "World Cup Teams")}</div>
            )}
          </div>
        ) : (
          <div className="flex-1 flex flex-col px-6 pt-4 pb-8">
            {/* Primary Bold Navigation Links */}
            <nav className="flex flex-col">
              {primaryRows.map((row) => (
                <button
                  key={row.label}
                  onClick={() => {
                    if (row.category) {
                      setOpenCategory(row.category);
                    } else if (row.to) {
                      handleNav(row.to, row.search);
                    }
                  }}
                  className="w-full flex items-center justify-between py-3.5 text-left text-[18px] font-bold text-[#151919] hover:opacity-65 transition-opacity cursor-pointer"
                >
                  <span>{row.label}</span>
                  <ChevronRight className="h-4.5 w-4.5 stroke-[2.2] text-[#151919] shrink-0" />
                </button>
              ))}
            </nav>

            {/* Secondary Hairline Utility Links */}
            <div className="mt-6 border-t border-[#d2cfca] divide-y divide-gray-200 text-[15px] text-neutral-800">
              <button
                onClick={() => handleNav(userEmail ? "/profile" : "/login")}
                className="w-full py-3.5 text-left hover:text-[#151919] transition cursor-pointer"
              >
                My Account
              </button>
              <button
                onClick={() => handleNav("/wishlist")}
                className="w-full py-3.5 text-left hover:text-[#151919] transition cursor-pointer"
              >
                Wishlist
              </button>
              <button
                onClick={() => handleNav(userEmail ? "/profile" : "/login", userEmail ? { tab: "orders" } : undefined)}
                className="w-full py-3.5 text-left hover:text-[#151919] transition cursor-pointer"
              >
                Check Order / Returns
              </button>
              <button
                onClick={() => handleNav("/profile", { tab: "support" })}
                className="w-full py-3.5 text-left hover:text-[#151919] transition cursor-pointer"
              >
                Help & Support
              </button>
              {isAdmin && (
                <button
                  onClick={() => handleNav("/admin")}
                  className="w-full py-3.5 text-left font-bold text-[#4f7fae] hover:opacity-80 transition cursor-pointer"
                >
                  Admin Dashboard
                </button>
              )}
              <div className="w-full py-3.5 flex items-center justify-between text-neutral-700 notranslate">
                <span>Region</span>
                <span className="font-semibold text-[#151919] text-[13px]">
                  {region.label} · {region.currency}
                </span>
              </div>
            </div>

            {/* Bottom Solid Action Button */}
            <div className="mt-6">
              {userEmail ? (
                <button
                  onClick={() => {
                    signOut();
                    onClose();
                  }}
                  className="kb-btn kb-btn-solid w-full h-[48px] text-[13px] justify-center"
                >
                  <span>Logout</span>
                </button>
              ) : (
                <button
                  onClick={() => handleNav("/login")}
                  className="kb-btn kb-btn-solid w-full h-[48px] text-[13px] justify-center"
                >
                  <span>Login</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function MobileTopNav() {
  const nav = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { cart, userEmail, isAdmin, openSearch } = useShop();
  const { getById } = useCatalog();
  const cartCount = cart.filter((x) => x.id && getById(x.id)).reduce((a, b) => a + b.qty, 0);
  const [adminMobilePopup, setAdminMobilePopup] = useState(true);

  return (
    <>
      <div className="sm:hidden sticky top-0 inset-x-0 z-[100] bg-[#eceae7] shadow-xs">
        {isAdmin && adminMobilePopup && (
           <div className="fixed inset-0 z-[200] bg-black/60 flex items-center justify-center p-4 backdrop-blur-sm">
             <div className="bg-[#151919] border border-border/20 rounded-2xl p-6 shadow-2xl max-w-sm w-full text-center">
                <h2 className="text-lg font-bold text-white mb-2">Desktop Recommended</h2>
                <p className="text-sm text-[#7a7c7b] mb-6">For the best experience while managing the store, please use a laptop or PC.</p>
                <button onClick={() => setAdminMobilePopup(false)} className="w-full bg-[#eceae7] text-[#151919] font-bold text-[13px] py-3 rounded-none uppercase tracking-widest active:scale-95 transition-transform">Continue anyway</button>
             </div>
           </div>
        )}

        {/* Main Mobile Navbar */}
        <div className="relative flex items-center justify-between bg-[#eceae7] px-4 py-2.5 border-b border-[#151919]/10">
          {/* Left: Brand Logo */}
          <div className="flex items-center">
            <Logo />
          </div>
          
          {/* Right: Search, Shopping Bag & Hamburger Menu */}
          <div className="flex items-center gap-1 z-10">
            <button
              onClick={openSearch}
              className="text-[#151919] active:scale-95 transition-transform p-1.5 cursor-pointer"
              aria-label="Search"
            >
              <NikeSearchIcon className="h-5.5 w-5.5 text-[#151919]" />
            </button>

            <button
              onClick={() => {
                if (window.innerWidth >= 640 && !userEmail) {
                  nav({ to: "/login" });
                } else {
                  nav({ to: "/checkout" });
                }
              }}
              className="relative text-[#151919] active:scale-95 transition-transform p-1.5 cursor-pointer"
              aria-label="Shopping Bag"
            >
              <NikeBagIcon className="h-5.5 w-5.5 text-[#151919]" />
              {cartCount > 0 && (
                <span className="absolute top-0.5 right-0.5 flex h-[16px] min-w-[16px] items-center justify-center rounded-full bg-[#4f7fae] px-1 text-[8.5px] font-bold text-white shadow-xs">
                  {cartCount}
                </span>
              )}
            </button>

            {/* Hamburger Drawer Trigger Icon on Right */}
            <button
              onClick={() => setDrawerOpen(true)}
              className="text-[#151919] active:scale-95 transition-transform p-1.5 cursor-pointer"
              aria-label="Open menu drawer"
            >
              <NikeMenuIcon className="h-6 w-6 text-[#151919]" />
            </button>
          </div>
        </div>
      </div>

      {/* Slide-out Mobile Hamburger Drawer */}
      <SideDrawerMenu open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </>
  );
}

export function PromoSlider() {
  const [index, setIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  
  const messages = [
    "FREE EXCHANGE AND RETURN",
    "COD AVAILABLE WITH MINIMAL PAYMENT",
    "500RS SIGNUP BONUS IN WALLET",
    "SECURED CHECKOUT AND PAYMENTS"
  ];

  useEffect(() => {
    if (isPaused) return;
    const timer = setInterval(() => {
      setIndex((i) => (i + 1) % messages.length);
    }, 3500);
    return () => clearInterval(timer);
  }, [isPaused]);

  return (
    <div 
      className="w-full bg-[#e3e0dc] text-[#151919] text-[10px] font-bold uppercase tracking-wider text-center py-1.5 overflow-hidden"
      onTouchStart={() => setIsPaused(true)}
      onTouchEnd={() => setTimeout(() => setIsPaused(false), 2000)}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div 
        key={index} 
        className="animate-in fade-in duration-700 md:animate-none md:fade-in-0"
      >
        {messages[index]}
      </div>
    </div>
  );
}


