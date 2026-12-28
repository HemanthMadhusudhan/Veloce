import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Package,
  Boxes,
  LayoutGrid,
  Timer,
  Search,
  Trash2,
  Plus,
  AlertCircle,
  RotateCcw,
  Pencil,
  X,
  ClipboardList,
  Image as ImageIcon,
  Users,
  Shield,
  ShieldOff,
  Ban,
  CheckCircle2,
  User,
  Wallet,
  Video,
  GripVertical,
  Sparkles,
  Tag,
  Flame,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import { SalesOffersTab } from "@/components/admin/SalesOffersTab";
import { FestivalThemesTab } from "@/components/admin/FestivalThemesTab";
import { SiteChrome } from "@/components/chrome";
import { useCatalog } from "@/lib/catalog-store";
import { CATEGORY_LABEL, type Category, type Product } from "@/lib/catalog";
import { DEFAULT_DROPS, useDrops, type Drop } from "@/lib/drops";

import { formatOrderId } from "@/lib/format";
import { formatINR } from "@/lib/format";
import { useShop, type OrderStatus } from "@/lib/store";
import { useHomepageFeatured, type HomepageFeaturedCategories } from "@/lib/homepage-featured";
import {
  useSiteImages,
  uploadSiteImageFile,
  uploadProductImageFile,
  SITE_IMAGE_META,
  type SiteImageSlot,
} from "@/lib/site-images";
import {
  listUsers,
  setUserRole,
  deleteUser,
  setUserDisabled,
  updateUserProfile,
} from "@/lib/admin-users.functions";
import { useServerFn } from "@tanstack/react-start";
import { ImageCropper } from "@/components/ImageCropper";
import { VideoCropper } from "@/components/VideoCropper";
import { useTeams, type TeamData } from "@/lib/teams";
import { TEAM_LOGOS, f1Teams, basketballTeams, cricketTeams, footballTeams, worldCupTeams, allLogoEntries } from "@/lib/logos";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Admin — Veloce Wear" }, { name: "robots", content: "noindex" }] }),
  component: () => (
    <SiteChrome>
      <AdminGate />
    </SiteChrome>
  ),
});

function AdminGate() {
  const { isAdmin } = useShop();
  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-md px-6 py-24 text-center">
        <div className="text-[10px] uppercase tracking-[0.28em] text-brand">Restricted</div>
        <h1 className="mt-2 font-display text-3xl font-bold">Admin sign-in required</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This area is only visible to authorised operators.
        </p>
        <Link
          to="/login"
          className="mt-6 inline-block rounded-none bg-black px-6 py-3 text-xs font-semibold uppercase tracking-[0.24em] text-white"
        >
          Sign in
        </Link>
      </div>
    );
  }
  return <Admin />;
}

type Tab =
  | "products"
  | "inventory"
  | "orders"
  | "users"
  | "images"
  | "featuredSections"
  | "categories"
  | "drops"
  | "teams"
  | "newKits"
  | "playerVersions"
  | "salesOffers"
  | "festivals";

function Admin() {
  const [tab, setTab] = useState<Tab>("products");
  const { products } = useCatalog();

  return (
    <div className="mx-auto max-w-[1440px] px-3.5 sm:px-6 lg:px-10 pt-3 sm:pt-5 pb-16">
      <div className="flex flex-col gap-1 sm:gap-1.5 pb-3">
        <div className="kb-label">
          <span className="kb-square" />
          <span>Atelier Control</span>
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="bk text-[26px] sm:text-[40px] lg:text-[46px] tracking-[-0.03em] leading-none text-[#151919]">
            Admin Panel
          </h1>
          <span className="font-mono text-[11px] sm:text-xs font-bold uppercase text-[#565957]">
            {products.length} Products Live
          </span>
        </div>
      </div>

      <div className="sticky top-14 sm:top-[70px] z-30 -mx-3.5 px-3.5 sm:mx-0 sm:px-0 bg-[#eceae7] border-y border-[#d2cfca] py-2 flex items-center gap-1.5 sm:gap-2 overflow-x-auto flex-nowrap sm:flex-wrap no-scrollbar">
        <TabBtn
          active={tab === "products"}
          onClick={() => setTab("products")}
          icon={<Package className="h-3.5 w-3.5" />}
        >
          Products
        </TabBtn>
        <TabBtn
          active={tab === "salesOffers"}
          onClick={() => setTab("salesOffers")}
          icon={<Tag className="h-3.5 w-3.5 text-red-500" />}
        >
          Sales & Offers
        </TabBtn>
        <TabBtn
          active={tab === "festivals"}
          onClick={() => setTab("festivals")}
          icon={<Sparkles className="h-3.5 w-3.5 text-amber-600" />}
        >
          Festivals & Themes
        </TabBtn>
        <TabBtn
          active={tab === "featuredSections"}
          onClick={() => setTab("featuredSections")}
          icon={<Sparkles className="h-3.5 w-3.5" />}
        >
          Homepage Sections
        </TabBtn>
        <TabBtn
          active={tab === "inventory"}
          onClick={() => setTab("inventory")}
          icon={<Boxes className="h-3.5 w-3.5" />}
        >
          Inventory
        </TabBtn>
        <TabBtn
          active={tab === "orders"}
          onClick={() => setTab("orders")}
          icon={<ClipboardList className="h-3.5 w-3.5" />}
        >
          Orders
        </TabBtn>
        <TabBtn
          active={tab === "users"}
          onClick={() => setTab("users")}
          icon={<Users className="h-3.5 w-3.5" />}
        >
          Users
        </TabBtn>
        <TabBtn
          active={tab === "images"}
          onClick={() => setTab("images")}
          icon={<ImageIcon className="h-3.5 w-3.5" />}
        >
          Site Images
        </TabBtn>
        <TabBtn
          active={tab === "categories"}
          onClick={() => setTab("categories")}
          icon={<LayoutGrid className="h-3.5 w-3.5" />}
        >
          Categories
        </TabBtn>
        <TabBtn
          active={tab === "teams"}
          onClick={() => setTab("teams")}
          icon={<Users className="h-3.5 w-3.5" />}
        >
          Teams
        </TabBtn>
        <TabBtn
          active={tab === "newKits"}
          onClick={() => setTab("newKits")}
          icon={<Package className="h-3.5 w-3.5" />}
        >
          26/27
        </TabBtn>
        <TabBtn
          active={tab === "playerVersions"}
          onClick={() => setTab("playerVersions")}
          icon={<Sparkles className="h-3.5 w-3.5" />}
        >
          Player Versions
        </TabBtn>
      </div>

      <div className="mt-5 sm:mt-6">
        {tab === "products" && <ProductsTab />}
        {tab === "salesOffers" && <SalesOffersTab />}
        {tab === "festivals" && <FestivalThemesTab />}
        {tab === "featuredSections" && <FeaturedSectionsTab />}
        {tab === "inventory" && <InventoryTab />}
        {tab === "orders" && <OrdersTab />}
        {tab === "users" && <UsersTab />}
        {tab === "images" && <SiteImagesTab />}
        {tab === "categories" && <CategoriesTab />}
        {tab === "newKits" && <NewKitsTab />}
        {tab === "playerVersions" && <PlayerVersionsTab />}
        {tab === "teams" && <TeamsTab />}
      </div>
    </div>
  );
}

function TabBtn({
  active,
  onClick,
  icon,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 sm:gap-2 rounded-none px-3.5 py-2 sm:px-4 sm:py-2.5 text-[11px] sm:text-[12px] font-extrabold uppercase tracking-[0.06em] whitespace-nowrap shrink-0 transition cursor-pointer ${active ? "bg-[#151919] text-[#eceae7]" : "border border-[#d2cfca] bg-[#eceae7] text-[#151919] hover:border-[#151919]"}`}
    >
      {icon}
      {children}
    </button>
  );
}

type ImageFilter = "all" | "none" | "invalid" | "broken" | "one" | "two" | "three" | "fourPlus";
type ProductSort = "default" | "img-asc" | "img-desc" | "issues-first" | "price-asc" | "price-desc" | "name-asc";

function isValidImageUrl(raw: unknown): boolean {
  if (typeof raw !== "string") return false;
  const u = raw.trim();
  if (!u || u.length < 4) return false;
  if (u === "/logo.png" || u.endsWith("/logo.png")) return false;
  if (/\s/.test(u)) return false;
  if (u.startsWith("data:image/")) return true;
  if (u.startsWith("/")) return true;
  try {
    const parsed = new URL(u);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function getProductImageStats(p: Product, brokenMap: Record<string, string[]>) {
  const rawList = Array.isArray(p.images) ? p.images : [];
  const validUrls: string[] = [];
  const invalidUrls: string[] = [];
  for (const item of rawList) {
    if (typeof item === "string" && item.trim() === "") continue;
    if (isValidImageUrl(item)) {
      validUrls.push(String(item).trim());
    } else {
      invalidUrls.push(String(item || "(empty)"));
    }
  }
  const brokenUrls = (brokenMap[p.id] || []).filter((u) => validUrls.includes(u));
  const count = validUrls.length;
  const hasInvalid = invalidUrls.length > 0;
  const hasBroken = brokenUrls.length > 0;
  const issueScore = (hasBroken ? 100 : 0) + (hasInvalid ? 50 : 0) + (count === 0 ? 40 : count === 1 ? 10 : 0);
  return { count, validUrls, invalidUrls, brokenUrls, hasInvalid, hasBroken, issueScore };
}

function ImageHealthBadge({
  stats,
}: {
  stats: ReturnType<typeof getProductImageStats>;
}) {
  if (stats.hasBroken) {
    return (
      <span
        title={`Broken image(s):\n${stats.brokenUrls.join("\n")}`}
        className="inline-flex items-center gap-1 border border-red-300 bg-red-50 text-[#b42318] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] whitespace-nowrap"
      >
        <AlertTriangle className="h-3 w-3 shrink-0" />
        Broken ({stats.brokenUrls.length}) · {stats.count} img
      </span>
    );
  }
  if (stats.hasInvalid) {
    return (
      <span
        title={`Invalid image URL(s):\n${stats.invalidUrls.join("\n")}`}
        className="inline-flex items-center gap-1 border border-red-300 bg-red-50 text-[#b42318] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] whitespace-nowrap"
      >
        <AlertTriangle className="h-3 w-3 shrink-0" />
        Invalid ({stats.invalidUrls.length}) · {stats.count} img
      </span>
    );
  }
  if (stats.count === 0) {
    return (
      <span className="inline-flex items-center gap-1 border border-red-300 bg-red-50 text-[#b42318] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] whitespace-nowrap">
        0 Images
      </span>
    );
  }
  if (stats.count === 1) {
    return (
      <span className="inline-flex items-center gap-1 border border-amber-300 bg-amber-50 text-amber-800 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] whitespace-nowrap">
        1 Image
      </span>
    );
  }
  if (stats.count === 2) {
    return (
      <span className="inline-flex items-center gap-1 border border-[#b8b5b0] bg-[#e3e0dc] text-[#151919] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] whitespace-nowrap">
        2 Images
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 border border-[#b8cfc4] bg-[#e2ece7] text-[#0fa958] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] whitespace-nowrap">
      {stats.count} Images
    </span>
  );
}

function ProductsTab() {
  const { products, updateProduct, addProduct, removeProduct } = useCatalog();
  const { combinedFootball, combinedWC, combinedF1, combinedB, combinedCricketIPL, combinedCricketInt } = useTeams();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<Category | "all">("all");
  const [imgFilter, setImgFilter] = useState<ImageFilter>("all");
  const [sortBy, setSortBy] = useState<ProductSort>("default");
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);

  // Live broken-image tracking (updated by active scan + inline <img> onError)
  const [brokenMap, setBrokenMap] = useState<Record<string, string[]>>({});
  const [scanning, setScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState<{ done: number; total: number }>({ done: 0, total: 0 });
  const [hasScanned, setHasScanned] = useState(false);
  const cancelScanRef = useRef(false);

  const markBroken = (productId: string, url: string) => {
    setBrokenMap((prev) => {
      const existing = prev[productId] || [];
      if (existing.includes(url)) return prev;
      return { ...prev, [productId]: [...existing, url] };
    });
  };

  const scanAllImages = async () => {
    if (scanning) {
      cancelScanRef.current = true;
      return;
    }
    cancelScanRef.current = false;
    setScanning(true);

    // Build deduplicated list of valid URLs -> product IDs
    const urlToIds = new Map<string, string[]>();
    for (const p of products) {
      const stats = getProductImageStats(p, {});
      for (const u of stats.validUrls) {
        const arr = urlToIds.get(u) || [];
        arr.push(p.id);
        urlToIds.set(u, arr);
      }
    }

    const entries = Array.from(urlToIds.entries());
    setScanProgress({ done: 0, total: entries.length });
    const nextBroken: Record<string, string[]> = {};

    const probeUrl = (url: string) =>
      new Promise<boolean>((resolve) => {
        const img = new window.Image();
        let settled = false;
        const done = (ok: boolean) => {
          if (settled) return;
          settled = true;
          window.clearTimeout(timer);
          img.onload = null;
          img.onerror = null;
          resolve(ok);
        };
        const timer = window.setTimeout(() => done(false), 8000);
        img.onload = () => done(img.naturalWidth > 0);
        img.onerror = () => done(false);
        img.src = url;
      });

    const BATCH = 12;
    let completed = 0;
    for (let i = 0; i < entries.length; i += BATCH) {
      if (cancelScanRef.current) break;
      const chunk = entries.slice(i, i + BATCH);
      await Promise.all(
        chunk.map(async ([url, ids]) => {
          const ok = await probeUrl(url);
          if (!ok) {
            for (const id of ids) {
              const arr = nextBroken[id] || [];
              if (!arr.includes(url)) arr.push(url);
              nextBroken[id] = arr;
            }
          }
          completed += 1;
        }),
      );
      setScanProgress({ done: completed, total: entries.length });
    }

    setBrokenMap(nextBroken);
    setHasScanned(true);
    setScanning(false);
    const affectedCount = Object.keys(nextBroken).length;
    if (cancelScanRef.current) {
      toast.info(`Scan stopped at ${completed}/${entries.length} images.`);
    } else if (affectedCount > 0) {
      toast.error(`Scan complete: ${affectedCount} product(s) have broken images.`);
      setImgFilter("broken");
      setSortBy("issues-first");
    } else {
      toast.success(`All ${entries.length} product image URLs loaded cleanly.`);
    }
  };

  const searchOptions = useMemo(() => {
    let list: [string, string][] = [
      ...combinedFootball,
      ...combinedWC,
      ...combinedF1,
      ...combinedB,
      ...combinedCricketIPL,
      ...combinedCricketInt,
    ];
    if (cat === "f1") list = combinedF1;
    else if (cat === "basketball") list = combinedB;
    else if (cat === "cricket") list = [...combinedCricketIPL, ...combinedCricketInt];
    else if (cat === "football") list = combinedFootball;
    else if (cat === "worldcup") list = combinedWC;

    if (!q) return [];
    return list.filter(([t]) => t.toLowerCase().includes(q.toLowerCase()));
  }, [cat, q, combinedFootball, combinedWC, combinedF1, combinedB, combinedCricketIPL, combinedCricketInt]);

  // Base filtered by category & search (for accurate image audit counts)
  const baseList = useMemo(() => {
    const query = q.trim().toLowerCase();
    return products.filter((p) => {
      if (cat !== "all" && p.category !== cat) return false;
      if (
        query &&
        !(
          p.name.toLowerCase().includes(query) ||
          (p.team || "").toLowerCase().includes(query)
        )
      ) {
        return false;
      }
      return true;
    });
  }, [products, q, cat]);

  const statsMap = useMemo(() => {
    const m = new Map<string, ReturnType<typeof getProductImageStats>>();
    for (const p of baseList) {
      m.set(p.id, getProductImageStats(p, brokenMap));
    }
    return m;
  }, [baseList, brokenMap]);

  const counts = useMemo(() => {
    const c = { all: baseList.length, none: 0, invalid: 0, broken: 0, one: 0, two: 0, three: 0, fourPlus: 0 };
    for (const p of baseList) {
      const s = statsMap.get(p.id)!;
      if (s.count === 0) c.none += 1;
      if (s.hasInvalid) c.invalid += 1;
      if (s.hasBroken) c.broken += 1;
      if (s.count === 1) c.one += 1;
      else if (s.count === 2) c.two += 1;
      else if (s.count === 3) c.three += 1;
      else if (s.count >= 4) c.fourPlus += 1;
    }
    return c;
  }, [baseList, statsMap]);

  const list = useMemo(() => {
    const filtered = baseList.filter((p) => {
      const s = statsMap.get(p.id)!;
      if (imgFilter === "none") return s.count === 0;
      if (imgFilter === "invalid") return s.hasInvalid;
      if (imgFilter === "broken") return s.hasBroken;
      if (imgFilter === "one") return s.count === 1;
      if (imgFilter === "two") return s.count === 2;
      if (imgFilter === "three") return s.count === 3;
      if (imgFilter === "fourPlus") return s.count >= 4;
      return true;
    });

    if (sortBy === "default") return filtered;
    const out = filtered.slice();
    out.sort((a, b) => {
      const sa = statsMap.get(a.id)!;
      const sb = statsMap.get(b.id)!;
      if (sortBy === "img-asc") return sa.count - sb.count || a.name.localeCompare(b.name);
      if (sortBy === "img-desc") return sb.count - sa.count || a.name.localeCompare(b.name);
      if (sortBy === "issues-first") return sb.issueScore - sa.issueScore || sa.count - sb.count;
      if (sortBy === "price-asc") return a.price - b.price;
      if (sortBy === "price-desc") return b.price - a.price;
      if (sortBy === "name-asc") return a.name.localeCompare(b.name);
      return 0;
    });
    return out;
  }, [baseList, statsMap, imgFilter, sortBy]);

  const filterChips: { id: ImageFilter; label: string; count: number; alert?: boolean }[] = [
    { id: "all", label: "All", count: counts.all },
    { id: "broken", label: hasScanned ? "Broken" : "Broken (scan)", count: counts.broken, alert: counts.broken > 0 },
    { id: "invalid", label: "Invalid URL", count: counts.invalid, alert: counts.invalid > 0 },
    { id: "none", label: "0 Images", count: counts.none, alert: counts.none > 0 },
    { id: "one", label: "1 Image", count: counts.one },
    { id: "two", label: "2 Images", count: counts.two },
    { id: "three", label: "3 Images", count: counts.three },
    { id: "fourPlus", label: "4+ Images", count: counts.fourPlus },
  ];

  return (
    <>
      {/* Top Action Bar (Mobile-friendly 2-button row) */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 mb-4">
        <div className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.08em] text-[#565957]">
          Showing <span className="text-[#151919] font-mono">{list.length}</span> of {baseList.length} products
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={scanAllImages}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-none border border-[#151919] bg-[#eceae7] px-3.5 sm:px-4 py-2.5 text-[11px] sm:text-[12px] font-extrabold uppercase tracking-[0.06em] text-[#151919] hover:bg-[#151919] hover:text-[#eceae7] transition-colors cursor-pointer whitespace-nowrap"
          >
            {scanning ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
                <span>Stop ({scanProgress.done}/{scanProgress.total})</span>
              </>
            ) : (
              <>
                <ImageIcon className="h-3.5 w-3.5 shrink-0" />
                <span>Scan Images</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-none bg-[#151919] px-4 sm:px-5 py-2.5 text-[11px] sm:text-[12px] font-extrabold uppercase tracking-[0.06em] text-[#eceae7] hover:bg-[#4f7fae] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-4 w-4 shrink-0" /> New
          </button>
        </div>
      </div>

      {adding && (
        <NewProductRow
          onSave={async (p) => {
            await addProduct(p);
            toast.success("New product added successfully!");
            setAdding(false);
          }}
          onCancel={() => setAdding(false)}
        />
      )}

      {/* Search + Category + Sort Controls */}
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3">
        <div className="relative col-span-2 sm:w-80">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#565957]" />
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setSearchOpen(true);
            }}
            onFocus={() => { if (q) setSearchOpen(true); }}
            onBlur={() => setTimeout(() => setSearchOpen(false), 200)}
            placeholder="Search name or team"
            className="w-full rounded-none border border-[#b8b5b0] bg-[#eceae7] py-2.5 pl-10 pr-4 text-[13px] text-[#151919] placeholder:text-[#7a7c7b] outline-none focus:border-[#151919] transition-colors"
          />
          {searchOpen && searchOptions.length > 0 && (
            <div className="absolute z-50 mt-1 max-h-60 w-full overflow-y-auto rounded-none border border-[#d2cfca] bg-[#eceae7] shadow-lg">
              {searchOptions.map(([t, logo]) => (
                <div
                  key={t}
                  onMouseDown={(e) => { e.preventDefault(); setQ(t); setSearchOpen(false); }}
                  className="flex cursor-pointer items-center gap-3 px-4 py-2.5 text-[13px] hover:bg-[#e3e0dc] border-b border-[#d2cfca] last:border-0"
                >
                  <img src={logo} alt="" className="h-5 w-5 object-contain" />
                  <span>{t}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <select
          value={cat}
          onChange={(e) => setCat(e.target.value as Category | "all")}
          className="rounded-none border border-[#b8b5b0] bg-[#eceae7] px-3 py-2.5 text-[12px] sm:text-[13px] font-semibold text-[#151919] outline-none focus:border-[#151919] transition-colors"
        >
          <option value="all">All Categories</option>
          <option value="football">Football</option>
          <option value="worldcup">World Cup</option>
          <option value="cricket">Cricket</option>
        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as ProductSort)}
          aria-label="Sort products"
          className="rounded-none border border-[#b8b5b0] bg-[#eceae7] px-3 py-2.5 text-[12px] sm:text-[13px] font-semibold text-[#151919] outline-none focus:border-[#151919] transition-colors"
        >
          <option value="default">Sort: Default</option>
          <option value="img-asc">Images: Low → High</option>
          <option value="img-desc">Images: High → Low</option>
          <option value="issues-first">Broken / Invalid First</option>
          <option value="price-asc">Price: Low → High</option>
          <option value="price-desc">Price: High → Low</option>
          <option value="name-asc">Name: A → Z</option>
        </select>
      </div>

      {/* Image Audit Filter Chips (Scrollable strip on mobile) */}
      <div className="mt-3 flex items-center gap-1.5 sm:gap-2 overflow-x-auto flex-nowrap sm:flex-wrap pb-1 no-scrollbar">
        {filterChips.map((chip) => {
          const active = imgFilter === chip.id;
          return (
            <button
              key={chip.id}
              type="button"
              onClick={() => setImgFilter(chip.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 border text-[11px] font-bold uppercase tracking-[0.06em] whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? "border-[#151919] bg-[#151919] text-[#eceae7]"
                  : chip.alert
                    ? "border-red-300 bg-red-50 text-[#b42318] hover:border-[#b42318]"
                    : "border-[#d2cfca] bg-[#eceae7] text-[#151919] hover:border-[#151919]"
              }`}
            >
              <span>{chip.label}</span>
              <span
                className={`font-mono text-[10px] px-1 ${
                  active ? "text-[#eceae7]/80" : chip.alert ? "text-[#b42318]" : "text-[#565957]"
                }`}
              >
                {chip.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* MOBILE CARD LIST (< md) — Clean touch-friendly layout */}
      <div className="mt-4 md:hidden space-y-2.5">
        {list.map((p) => {
          const stats = statsMap.get(p.id)!;
          const thumb = stats.validUrls[0];
          const isBrokenThumb = thumb ? stats.brokenUrls.includes(thumb) : false;
          return (
            <div key={p.id} className="border border-[#d2cfca] bg-[#eceae7] p-3 space-y-3">
              <div className="flex gap-3">
                <div className="h-16 w-14 shrink-0 bg-[#e3e0dc] border border-[#d2cfca] flex items-center justify-center overflow-hidden">
                  {thumb && !isBrokenThumb ? (
                    <img
                      src={thumb}
                      alt=""
                      loading="lazy"
                      onError={() => markBroken(p.id, thumb)}
                      className="h-full w-full object-contain p-1"
                    />
                  ) : (
                    <AlertTriangle className="h-5 w-5 text-[#b42318]" />
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="text-[13px] font-bold text-[#151919] leading-snug line-clamp-2">
                    {p.name}
                  </div>
                  <div className="text-[11px] font-medium text-[#565957] truncate">
                    {p.team} · {CATEGORY_LABEL[p.category]}
                  </div>
                  <div className="pt-0.5">
                    <ImageHealthBadge stats={stats} />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[#d2cfca]">
                <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-[#565957]">
                  <span>₹</span>
                  <input
                    type="number"
                    value={p.price}
                    onChange={(e) => updateProduct(p.id, { price: Number(e.target.value) })}
                    className="w-24 rounded-none border border-[#b8b5b0] bg-white px-2.5 py-1.5 text-left font-mono text-[13px] font-bold text-[#151919]"
                  />
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditing(p.id)}
                    className="inline-flex items-center gap-1 border border-[#151919] px-3 py-1.5 text-[11px] font-bold uppercase text-[#151919] hover:bg-[#151919] hover:text-[#eceae7] transition-colors cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => confirm(`Remove ${p.name}?`) && removeProduct(p.id)}
                    className="inline-flex items-center gap-1 border border-[#d2cfca] px-3 py-1.5 text-[11px] font-bold uppercase text-[#b42318] hover:border-[#b42318] transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </div>
            </div>
          );
        })}
        {list.length === 0 && (
          <div className="border border-[#d2cfca] p-8 text-center text-xs text-[#565957] font-medium">
            No products match this filter.
          </div>
        )}
      </div>

      {/* DESKTOP TABLE (>= md) */}
      <div className="mt-4 hidden md:block rounded-none border border-[#d2cfca] overflow-x-auto bg-[#eceae7]">
        <table className="w-full text-sm">
          <thead className="bg-[#e3e0dc] border-b border-[#d2cfca] text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-[#565957]">
            <tr>
              <th className="px-4 py-3 text-left">Product</th>
              <th className="px-4 py-3 text-left">Category</th>
              <th className="px-4 py-3 text-left">Images</th>
              <th className="px-4 py-3 text-right">Price</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#d2cfca]">
            {list.map((p) => {
              const stats = statsMap.get(p.id)!;
              const thumb = stats.validUrls[0];
              const isBrokenThumb = thumb ? stats.brokenUrls.includes(thumb) : false;
              return (
                <tr key={p.id} className="hover:bg-[#e3e0dc]/40 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-11 w-9 shrink-0 bg-[#e3e0dc] border border-[#d2cfca] flex items-center justify-center overflow-hidden">
                        {thumb && !isBrokenThumb ? (
                          <img
                            src={thumb}
                            alt=""
                            loading="lazy"
                            onError={() => markBroken(p.id, thumb)}
                            className="h-full w-full object-contain p-0.5"
                          />
                        ) : (
                          <AlertTriangle className="h-4 w-4 text-[#b42318]" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-[#151919] max-w-[340px]">{p.name}</div>
                        <div className="text-[11px] text-[#565957]">{p.team}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs font-medium text-[#565957] whitespace-nowrap">
                    {CATEGORY_LABEL[p.category]}
                    {p.series ? " · Legends" : ""}
                  </td>
                  <td className="px-4 py-3">
                    <ImageHealthBadge stats={stats} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <input
                      type="number"
                      value={p.price}
                      onChange={(e) => updateProduct(p.id, { price: Number(e.target.value) })}
                      className="w-24 rounded-none border border-[#b8b5b0] bg-white px-2.5 py-1 text-right font-mono text-xs font-bold text-[#151919]"
                    />
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="flex justify-end gap-3">
                      <button
                        type="button"
                        onClick={() => setEditing(p.id)}
                        className="text-[#565957] hover:text-[#151919] flex items-center gap-1 text-xs font-bold cursor-pointer"
                        aria-label="Edit"
                      >
                        <Pencil className="h-3.5 w-3.5" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => confirm(`Remove ${p.name}?`) && removeProduct(p.id)}
                        className="text-[#565957] hover:text-[#b42318] flex items-center gap-1 text-xs font-bold cursor-pointer"
                        aria-label="Delete"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {list.length === 0 && (
              <tr>
                <td colSpan={5} className="p-8 text-center text-xs text-[#565957]">
                  No products match this filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {editing &&
        (() => {
          const p = products.find((x) => x.id === editing);
          if (!p) return null;
          return (
            <EditProductDrawer
              product={p}
              onClose={() => setEditing(null)}
              onSave={async (patch) => {
                await updateProduct(p.id, patch);
                setEditing(null);
              }}
            />
          );
        })()}
    </>
  );
}

function EditProductDrawer({
  product,
  onClose,
  onSave,
}: {
  product: Product;
  onClose: () => void;
  onSave: (patch: Partial<Product>) => Promise<void>;
}) {
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [f, setF] = useState({
    name: product.name || "",
    team: product.team || "",
    driver: product.driver || "",
    player: product.player || "",
    tag: product.tag || "",
    price: product.price,
    compareAt: product.compareAt ?? 0,
    stock: product.stock ?? 0,
    badge: product.badge ?? "",
    material: product.material || "",
    description: product.description || "",
    colors: (product.colors || []).join(", "),
    sizes: (product.sizes || []).join(", "),
    images: [...(product.images || [])],
    rating: product.rating ?? 4.8,
    reviews: product.reviews ?? 0,
    stockBySize: product.stockBySize ? { ...product.stockBySize } : {},
    category: product.category,
    series: product.series || "",
    zone: product.zone || "",
  });
  const [cropImageUrl, setCropImageUrl] = useState<string | null>(null);
  const [imageUploading, setImageUploading] = useState(false);

  const handleCropComplete = async (croppedImageUrl: string) => {
    setCropImageUrl(null);
    setImageUploading(true);
    toast.loading("Uploading cropped image...", { id: "prod-img-upload" });
    try {
      const publicUrl = await uploadProductImageFile(product.id || f.name, croppedImageUrl);
      setF((s) => ({ ...s, images: [...s.images, publicUrl] }));
      toast.success("Image uploaded successfully!", { id: "prod-img-upload" });
    } catch (err: any) {
      console.error("Image upload failed:", err);
      setF((s) => ({ ...s, images: [...s.images, croppedImageUrl] }));
      toast.error(err.message || "Upload failed, saved as local image", { id: "prod-img-upload" });
    } finally {
      setImageUploading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex justify-end bg-background/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="h-full w-full max-w-lg overflow-y-auto border-l border-[#d2cfca] bg-[#eceae7] p-4 sm:p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase tracking-[0.28em] text-brand">Editing</div>
            <div className="font-display text-xl font-semibold">{product.name}</div>
          </div>
          <button onClick={onClose} className="rounded-none border border-gray-300 p-2">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-6 space-y-4 text-sm">
          <Field label="Name">
            <input
              value={f.name}
              onChange={(e) => setF({ ...f, name: e.target.value })}
              className={inputCls}
            />
          </Field>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Field label="Category">
              <select
                value={f.category}
                onChange={(e) => setF({ ...f, category: e.target.value as any })}
                className={inputCls}
              >
                <option value="football">Football</option>
                <option value="worldcup">World Cup</option>
                <option value="cricket">Cricket</option>
              </select>
            </Field>
            {f.category !== "accessories" && (
              <>
                <Field label="Team">
                  <TeamCombobox
                    value={f.team}
                    onChange={(v) => setF({ ...f, team: v })}
                    category={f.category}
                  />
                </Field>
                <Field label={f.category === "f1" ? "Driver Name" : "Player Name"}>
                  <input
                    value={f.category === "f1" ? f.driver : f.player}
                    onChange={(e) => {
                      if (f.category === "f1") {
                        setF({ ...f, driver: e.target.value });
                      } else {
                        setF({ ...f, player: e.target.value });
                      }
                    }}
                    className={inputCls}
                    placeholder={`Optional ${f.category === "f1" ? "driver" : "player"} name`}
                  />
                </Field>
              </>
            )}
            <Field label="Tag">
              <input
                value={f.tag}
                onChange={(e) => setF({ ...f, tag: e.target.value.toUpperCase() })}
                className={`${inputCls} font-bold uppercase`}
              />
            </Field>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Field label="Price ₹">
              <input
                type="number"
                value={f.price ?? ""}
                onChange={(e) => setF({ ...f, price: e.target.value === "" ? ("" as any) : Number(e.target.value) })}
                className={inputCls}
              />
            </Field>
            <Field label="Compare At ₹">
              <input
                type="number"
                value={f.compareAt ?? ""}
                onChange={(e) => setF({ ...f, compareAt: e.target.value === "" ? ("" as any) : Number(e.target.value) })}
                className={inputCls}
              />
            </Field>
            <Field label="Stock">
              <input
                type="number"
                value={f.stock ?? ""}
                onChange={(e) => setF({ ...f, stock: e.target.value === "" ? ("" as any) : Number(e.target.value) })}
                className={inputCls}
              />
            </Field>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {f.category !== "accessories" ? (
              <Field label="Sizes (comma separated)">
                <input
                  value={f.sizes}
                  onChange={(e) => setF({ ...f, sizes: e.target.value })}
                  className={inputCls}
                />
              </Field>
            ) : (
              <div />
            )}
            <Field label="Colors (comma separated)">
              <input
                value={f.colors}
                onChange={(e) => setF({ ...f, colors: e.target.value })}
                className={inputCls}
              />
            </Field>
          </div>
          
          {f.category !== "accessories" && f.sizes && (
            <div className="rounded-lg border border-border/50 p-4 bg-muted/20">
              <div className="mb-3 text-[10px] uppercase tracking-[0.2em] font-bold text-foreground">Stock by Size</div>
              <div className="grid grid-cols-2 gap-2">
                {f.sizes.split(",").map((s) => s.trim()).filter(Boolean).map((s) => (
                  <label key={s} className="flex items-center gap-2 text-xs font-mono">
                    <span className="w-8 text-right font-bold text-muted-foreground">{s}</span>
                    <input
                      type="number"
                      value={f.stockBySize[s] ?? 0}
                      onChange={(e) => {
                        const newStockBySize = {
                          ...f.stockBySize,
                          [s]: Math.max(0, Number(e.target.value))
                        };
                        const total = Object.values(newStockBySize).reduce((a, b) => a + b, 0);
                        setF(prev => ({
                          ...prev,
                          stock: total,
                          stockBySize: newStockBySize
                        }));
                      }}
                      className={inputCls}
                    />
                  </label>
                ))}
              </div>
            </div>
          )}

          <Field label="Material">
            <input
              value={f.material}
              onChange={(e) => setF({ ...f, material: e.target.value })}
              className={inputCls}
            />
          </Field>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Field label="Badge">
              <input
                value={f.badge}
                onChange={(e) => setF({ ...f, badge: e.target.value })}
                className={inputCls}
              />
            </Field>
            <Field label="Rating (0-5)">
              <input
                type="number"
                step="0.1"
                min="0"
                max="5"
                value={f.rating ?? ""}
                onChange={(e) => setF({ ...f, rating: e.target.value === "" ? ("" as any) : Number(e.target.value) })}
                className={inputCls}
              />
            </Field>
          </div>
          <Field label="Description">
            <textarea
              rows={4}
              value={f.description}
              onChange={(e) => setF({ ...f, description: e.target.value })}
              className={inputCls}
            />
          </Field>

          <div>
            <div className="mb-2 text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
              Images (Drag or use buttons to reorder)
            </div>
            <div className="flex flex-wrap gap-2">
              {f.images.map((u, i) => (
                <div key={i} className="relative group">
                  <img src={u} alt="" className="h-24 w-20 shrink-0 rounded object-cover" />
                  <button
                    type="button"
                    onClick={() => setF(s => ({ ...s, images: s.images.filter((_, idx) => idx !== i) }))}
                    className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-white shadow opacity-0 group-hover:opacity-100 transition-opacity md:opacity-100"
                  >
                    <X className="h-3 w-3" />
                  </button>
                  <div className="absolute bottom-1 flex w-full justify-between px-1 opacity-0 group-hover:opacity-100 transition-opacity md:opacity-100">
                    <button
                      type="button"
                      onClick={() => {
                        if (i === 0) return;
                        const imgs = [...f.images];
                        [imgs[i - 1], imgs[i]] = [imgs[i], imgs[i - 1]];
                        setF(s => ({ ...s, images: imgs }));
                      }}
                      className="flex h-6 w-6 items-center justify-center rounded bg-black/70 text-white hover:bg-black"
                    >
                      <span className="text-[10px]">◀</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (i === f.images.length - 1) return;
                        const imgs = [...f.images];
                        [imgs[i], imgs[i + 1]] = [imgs[i + 1], imgs[i]];
                        setF(s => ({ ...s, images: imgs }));
                      }}
                      className="flex h-6 w-6 items-center justify-center rounded bg-black/70 text-white hover:bg-black"
                    >
                      <span className="text-[10px]">▶</span>
                    </button>
                  </div>
                </div>
              ))}
              <label className="flex h-24 w-20 cursor-pointer flex-col items-center justify-center gap-1 rounded border border-dashed border-gray-300 text-[9px] uppercase tracking-[0.18em] text-muted-foreground hover:border-black hover:text-black">
                <Plus className="h-4 w-4" /> Upload
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={async (e) => {
                    const files = Array.from(e.target.files ?? []);
                    if (files.length > 0) {
                      const url = await fileToDataUrl(files[0]);
                      setCropImageUrl(url);
                    }
                    e.target.value = "";
                  }}
                />
              </label>
              <button
                type="button"
                onClick={async () => {
                  const u = prompt("Paste a product image URL");
                  if (u && u.trim()) {
                    setF((s) => ({ ...s, images: [...s.images, u.trim()] }));
                    toast.success("Image URL added!");
                  }
                }}
                className="flex h-24 w-20 flex-col items-center justify-center gap-1 rounded border border-dashed border-gray-300 text-[9px] uppercase tracking-[0.18em] text-muted-foreground hover:border-black hover:text-black cursor-pointer"
              >
                <ImageIcon className="h-4 w-4" /> URL
              </button>
            </div>
          </div>
        </div>
        {err && (
          <div className="mt-4 rounded-none border border-brand/40 bg-brand/10 px-3 py-2 text-xs text-brand">
            {err}
          </div>
        )}
        <div className="mt-6 flex gap-2">
          <button
            disabled={loading}
            onClick={async () => {
              setLoading(true);
              setErr(null);
              try {
                const parsedSizes = f.category === "accessories"
                  ? []
                  : f.sizes
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean);

                // Build clean stockBySize object
                const cleanStockBySize: Record<string, number> = {};
                let computedTotal = 0;
                if (parsedSizes.length > 0) {
                  parsedSizes.forEach((s) => {
                    const count = Number(f.stockBySize[s] ?? 0);
                    cleanStockBySize[s] = Math.max(0, count);
                    computedTotal += cleanStockBySize[s];
                  });
                }

                let finalStock = Number(f.stock) || 0;
                if (parsedSizes.length > 0) {
                  if (computedTotal > 0) {
                    finalStock = computedTotal;
                  } else if (finalStock > 0) {
                    const perSize = Math.floor(finalStock / parsedSizes.length);
                    parsedSizes.forEach((s) => {
                      cleanStockBySize[s] = perSize;
                    });
                    const remainder = finalStock - perSize * parsedSizes.length;
                    if (remainder > 0 && parsedSizes[0]) {
                      cleanStockBySize[parsedSizes[0]] += remainder;
                    }
                  }
                }

                await onSave({
                  name: f.name,
                  team: f.team,
                  tag: f.tag,
                  player: f.category !== "f1" ? (f.player || undefined) : undefined,
                  driver: f.category === "f1" ? (f.driver || undefined) : undefined,
                  price: Number(f.price) || 0,
                  compareAt: f.compareAt ? Number(f.compareAt) : undefined,
                  stock: finalStock,
                  badge: f.badge || undefined,
                  material: f.material,
                  description: f.description,
                  colors: f.colors
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean),
                  sizes: parsedSizes.length > 0 ? parsedSizes : ["One Size"],
                  images: f.images
                    .map((s) => s.trim())
                    .filter(Boolean),
                  rating: Number(f.rating) || 5,
                  reviews: Number(f.reviews) || 0,
                  stockBySize: Object.keys(cleanStockBySize).length > 0 ? cleanStockBySize : undefined,
                  category: f.category,
                  series: (f.series as any) || undefined,
                  zone: (f.zone as any) || undefined,
                });
                toast.success("Product updated successfully!");
                onClose();
              } catch (e) {
                const msg = e instanceof Error ? e.message : "Failed to save changes";
                setErr(msg);
                toast.error(msg);
              } finally {
                setLoading(false);
              }
            }}
            className="flex-1 rounded-none bg-black py-3 text-xs font-semibold uppercase tracking-[0.24em] text-white disabled:opacity-50"
          >
            {loading ? "Saving..." : "Save changes"}
          </button>
          <button
            onClick={onClose}
            className="rounded-none border border-gray-300 px-5 py-3 text-xs uppercase tracking-[0.24em]"
          >
            Cancel
          </button>
        </div>
      </div>
      {cropImageUrl && (
        <ImageCropper
          imageUrl={cropImageUrl}
          onCropComplete={handleCropComplete}
          onCancel={() => setCropImageUrl(null)}
        />
      )}
    </div>
  );
}

const inputCls =
  "w-full rounded-none border border-gray-300 bg-white px-4 py-3 text-[14px] text-black outline-none focus:border-black transition-colors";
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <div className="mb-1 text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
        {label}
      </div>
      {children}
    </label>
  );
}

/* ---------- SITE IMAGES TAB ---------- */
function SiteImagesTab() {
  const { get, getDefault, set, overrides, reset } = useSiteImages();
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-xs text-muted-foreground">
          Replace any homepage or editorial image with your own. Paste an image URL — hosted
          uploads, CDN, or a data URL. Leave blank to restore the shipped default. Product images
          are managed per-product from the Products tab.
        </p>
        <button
          onClick={reset}
          className="inline-flex items-center gap-2 rounded-none border border-gray-300 px-4 py-2 text-[11px] uppercase tracking-[0.22em] text-muted-foreground hover:text-brand"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset all
        </button>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {SITE_IMAGE_META.map(({ slot, label, description }) => (
          <SiteImageRow
            key={slot}
            slot={slot}
            label={label}
            description={description}
            current={get(slot)}
            defaultUrl={getDefault(slot)}
            overridden={!!overrides[slot]}
            onSave={(url) => set(slot, url)}
          />
        ))}
      </div>
    </>
  );
}

function isVideoUrl(url?: string): boolean {
  if (!url) return false;
  return (
    url.endsWith(".mp4") ||
    url.endsWith(".webm") ||
    url.endsWith(".ogg") ||
    url.includes("player.vimeo.com") ||
    url.includes("youtube.com/embed") ||
    url.startsWith("data:video/")
  );
}

function SiteImageRow({
  slot,
  label,
  description,
  current,
  defaultUrl,
  overridden,
  onSave,
}: {
  slot: SiteImageSlot;
  label: string;
  description: string;
  current: string;
  defaultUrl: string;
  overridden: boolean;
  onSave: (url: string | null) => void;
}) {
  const [draft, setDraft] = useState(overridden ? current : "");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [cropImageUrl, setCropImageUrl] = useState<string | null>(null);
  const [cropVideoUrl, setCropVideoUrl] = useState<string | null>(null);

  const onFile = async (f: File | null) => {
    if (!f) return;
    if (f.type.startsWith("video/") || f.name.endsWith(".mp4") || f.name.endsWith(".webm") || f.name.endsWith(".mov")) {
      const videoBlobUrl = URL.createObjectURL(f);
      setCropVideoUrl(videoBlobUrl);
      return;
    }
    try {
      const dataUrl = await fileToDataUrl(f);
      setCropImageUrl(dataUrl);
    } catch (err: any) {
      setUploadError(err.message || "Failed to read file");
    }
  };

  const handleVideoCropComplete = async (videoFile: File) => {
    setCropVideoUrl(null);
    setUploading(true);
    setUploadError(null);
    try {
      const publicUrl = await uploadSiteImageFile(slot, videoFile);
      setDraft(publicUrl);
      onSave(publicUrl);
    } catch (err: any) {
      setUploadError(err.message || "Video upload failed");
      console.error("Video upload error:", err);
    } finally {
      setUploading(false);
    }
  };

  const handleCropComplete = async (croppedDataUrl: string) => {
    setCropImageUrl(null);
    setUploading(true);
    setUploadError(null);
    try {
      const res = await fetch(croppedDataUrl);
      const blob = await res.blob();
      const file = new File([blob], "cropped.webp", { type: "image/webp" });
      const publicUrl = await uploadSiteImageFile(slot, file);
      setDraft(publicUrl);
      onSave(publicUrl);
    } catch (err: any) {
      setUploadError(err.message || "Upload failed");
      console.error("File upload error:", err);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="rounded-none border border-gray-300 p-4">
      <div className="flex items-start gap-4">
        <div className="relative h-24 w-32 shrink-0 overflow-hidden rounded-none border border-border/40 bg-surface">
          {isVideoUrl(current) ? (
            <video
              src={current}
              muted
              autoPlay
              loop
              playsInline
              className="h-full w-full object-cover"
            />
          ) : current ? (
            <img src={current} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-[10px] uppercase tracking-widest text-muted-foreground/50">
              Empty
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <div className="font-display text-sm font-semibold">{label}</div>
            {overridden && (
              <span className="rounded-none border border-brand/50 bg-brand/10 px-2 py-0.5 text-[9px] uppercase tracking-[0.2em] text-brand">
                Custom
              </span>
            )}
          </div>
          <div className="mt-0.5 text-[11px] text-muted-foreground">{description}</div>
          <div className="mt-0.5 font-mono text-[10px] text-muted-foreground/70">slot: {slot}</div>
        </div>
      </div>
      <div className="mt-3 space-y-2">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="https://… or paste an image URL"
          className={inputCls + " font-mono text-xs"}
        />
        {uploadError && <div className="text-xs text-red-400">{uploadError}</div>}
        <div className="flex flex-wrap items-center gap-2">
          <label
            className={`inline-flex cursor-pointer items-center gap-2 rounded-none border border-gray-300 px-3 py-1.5 text-[11px] uppercase tracking-[0.2em] text-muted-foreground hover:text-black ${uploading ? "pointer-events-none opacity-50" : ""}`}
          >
            {uploading ? "Uploading…" : "Upload file"}
            <input
              type="file"
              accept="image/*,video/*"
              hidden
              onChange={(e) => onFile(e.target.files?.[0] ?? null)}
              disabled={uploading}
            />
          </label>
          <button
            onClick={() => onSave(draft || null)}
            className="rounded-none bg-black px-4 py-1.5 text-[11px] uppercase tracking-[0.2em] text-white"
          >
            Save
          </button>
          <button
            onClick={() => {
              setDraft("");
              onSave(null);
            }}
            disabled={!overridden}
            className="rounded-none border border-gray-300 px-3 py-1.5 text-[11px] uppercase tracking-[0.2em] text-muted-foreground disabled:opacity-40"
          >
            Reset
          </button>
          <a
            href={defaultUrl}
            target="_blank"
            rel="noreferrer"
            className="ml-auto text-[10px] uppercase tracking-[0.2em] text-muted-foreground hover:text-black"
          >
            Default ↗
          </a>
        </div>
      </div>
      {cropImageUrl && (
        <ImageCropper
          imageUrl={cropImageUrl}
          onCropComplete={handleCropComplete}
          onCancel={() => setCropImageUrl(null)}
        />
      )}
      {cropVideoUrl && (
        <VideoCropper
          videoUrl={cropVideoUrl}
          onCropComplete={handleVideoCropComplete}
          onCancel={() => setCropVideoUrl(null)}
        />
      )}
    </div>
  );
}

/* ---------- ORDERS TAB ---------- */
const STATUS_STYLE: Record<OrderStatus, string> = {
  awaiting_payment: "bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-500/40",
  pending: "bg-amber-500/20 text-amber-300 border-amber-500/40",
  processing: "bg-sky-500/20 text-sky-300 border-sky-500/40",
  shipped: "bg-indigo-500/20 text-indigo-300 border-indigo-500/40",
  delivered: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
  cancelled: "bg-rose-500/20 text-rose-300 border-rose-500/40",
};
function OrdersTab() {
  const { orders: storeOrders, updateOrderStatus, removeOrder } = useShop();
  const { getById } = useCatalog();
  const [filter, setFilter] = useState<OrderStatus | "all">("all");
  const [q, setQ] = useState("");
  const [liveOrders, setLiveOrders] = useState<typeof storeOrders | null>(null);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const fetchLiveOrders = async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) {
        console.error("Failed to load live orders:", error);
        setFetchError(error.message || "Could not load orders from database.");
        return;
      }
      if (data) {
        setLiveOrders(
          data.map((r: any) => ({
            id: r.id,
            createdAt: new Date(r.created_at).getTime(),
            items: r.items || [],
            total: Number(r.total || 0),
            subtotal: Number(r.subtotal || 0),
            discount: Number(r.discount || 0),
            shipping: Number(r.shipping || 0),
            tax: Number(r.tax || 0),
            status: r.status as OrderStatus,
            customer: r.customer || {},
            payment: r.payment || {},
          }))
        );
      }
    } catch (e: any) {
      console.error("Failed to load live orders:", e);
      setFetchError(e?.message || "Could not load orders from database.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLiveOrders();
    const channel = supabase
      .channel("admin_orders_live_sync")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => {
        fetchLiveOrders();
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const orders = liveOrders !== null ? liveOrders : storeOrders;

  const filtered = orders.filter((o) => {
    if (filter !== "all" && o.status !== filter) return false;
    if (!q.trim()) return true;
    const query = q.toLowerCase();
    const orderId = (o.id || "").toLowerCase();
    const name = (o.customer?.name || "").toLowerCase();
    const email = (o.customer?.email || "").toLowerCase();
    const phone = (o.customer?.phone || "").toLowerCase();
    const city = (o.customer?.city || "").toLowerCase();
    return orderId.includes(query) || name.includes(query) || email.includes(query) || phone.includes(query) || city.includes(query);
  });

  const stats: Record<OrderStatus | "all", number> = {
    all: orders.length,
    awaiting_payment: orders.filter((o) => o.status === "awaiting_payment").length,
    pending: orders.filter((o) => o.status === "pending").length,
    processing: orders.filter((o) => o.status === "processing").length,
    shipped: orders.filter((o) => o.status === "shipped").length,
    delivered: orders.filter((o) => o.status === "delivered").length,
    cancelled: orders.filter((o) => o.status === "cancelled").length,
  };

  const statuses: (OrderStatus | "all")[] = [
    "all",
    "awaiting_payment",
    "pending",
    "processing",
    "shipped",
    "delivered",
    "cancelled",
  ];

  return (
    <>
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="relative flex-1 min-w-[200px] sm:flex-none">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search order ID, name, email, phone, city"
            className="w-full sm:w-80 rounded-none border border-[#b8b5b0] bg-[#eceae7] py-2.5 pl-9 pr-4 text-xs outline-none focus:border-[#151919]"
          />
        </div>
        <button
          onClick={fetchLiveOrders}
          disabled={loading}
          className="ml-auto inline-flex items-center gap-2 rounded-none border border-gray-300 px-4 py-2 text-[11px] uppercase tracking-[0.22em] text-muted-foreground hover:text-black disabled:opacity-50"
        >
          <RotateCcw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> {loading ? "Syncing…" : "Refresh"}
        </button>
      </div>

      {fetchError && (
        <div className="mb-4 rounded-none border border-red-300 bg-red-50 px-4 py-2.5 text-xs font-semibold text-[#b42318]">
          Failed to sync orders from Supabase: {fetchError}
        </div>
      )}

      <div className="flex gap-1.5 sm:gap-2 overflow-x-auto flex-nowrap sm:flex-wrap pb-1 no-scrollbar">
        {statuses.map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`rounded-none border px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] whitespace-nowrap shrink-0 cursor-pointer ${filter === s ? "border-[#151919] bg-[#151919] text-[#eceae7]" : "border-[#d2cfca] text-[#565957] hover:border-[#151919]"}`}
          >
            {s.replace("_", " ")} · {stats[s]}
          </button>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="mt-10 rounded-none border border-dashed border-gray-300 p-10 text-center text-sm text-muted-foreground">
          {orders.length === 0 ? "No orders yet. Place one from the storefront and it will appear here." : "No orders match the current filter or search criteria."}
        </div>
      )}

      <div className="mt-6 grid gap-3">
        {filtered.map((o: any) => (
          <div key={o.id} className="rounded-none border border-gray-300 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs">{formatOrderId(o.id)}</span>
                  <span
                    className={`rounded-none border px-2 py-0.5 text-[9px] uppercase tracking-[0.22em] ${STATUS_STYLE[o.status as OrderStatus] || ""}`}
                  >
                    {o.status}
                  </span>
                </div>
                <div className="mt-1 text-[11px] text-muted-foreground">
                  {new Date(o.createdAt).toLocaleString()} · {o.customer?.name || "—"} ·{" "}
                  {o.customer?.email || "no email"} · {o.customer?.phone || "no phone"}
                  <br />
                  {o.customer?.address || "—"}, {o.customer?.city || "—"}, {o.customer?.state || "—"} -{" "}
                  {o.customer?.pincode || "—"}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={o.status}
                  onChange={(e) => updateOrderStatus(o.id, e.target.value as OrderStatus)}
                  className="rounded-none border border-gray-300 bg-transparent px-3 py-1.5 text-[11px] uppercase tracking-[0.2em]"
                >
                  <option value="awaiting_payment">Awaiting payment</option>
                  <option value="pending">Pending</option>
                  <option value="processing">Processing</option>
                  <option value="shipped">Shipped</option>
                  <option value="delivered">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                </select>
                <button
                  onClick={() => confirm(`Delete order ${formatOrderId(o.id)}?`) && removeOrder(o.id)}
                  className="text-muted-foreground hover:text-brand"
                  aria-label="Delete order"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="mt-3 grid gap-2 border-t border-border/40 pt-3">
              {(o.items || []).map((it: any, i: number) => {
                const p = getById(it.id);
                return (
                  <div key={i} className="flex items-center gap-3 text-xs">
                    {p?.images[0] && (
                      <img src={p.images[0]} alt="" className="h-10 w-8 rounded object-cover" />
                    )}
                    <div className="min-w-0 flex-1 truncate">
                      <div>
                        {p?.name ?? it.id} · {it.size} · {it.color}
                      </div>
                      {(it.customName || it.customNumber) && (
                        <div className="font-mono text-[10px] text-brand uppercase tracking-wider font-semibold">
                          Print: {it.customName || "NO NAME"} #{it.customNumber || "00"}
                        </div>
                      )}
                    </div>
                    <div className="text-muted-foreground">× {it.qty}</div>
                    <div className="w-20 text-right font-mono">
                      {formatINR(((p?.price ?? it.price ?? 0) + (it.customName ? 100 : 0)) * it.qty)}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-3 flex justify-end gap-6 border-t border-border/40 pt-3 text-xs">
              <div>
                <span className="text-muted-foreground">Subtotal</span>{" "}
                <span className="font-mono">{formatINR(o.subtotal)}</span>
              </div>
              {o.discount > 0 && (
                <div className="text-brand">
                  <span>{o.payment?.coupon || o.customer?.coupon || "Discount"}</span>{" "}
                  <span className="font-mono">−{formatINR(o.discount)}</span>
                </div>
              )}
              <div>
                <span className="text-muted-foreground">Ship</span>{" "}
                <span className="font-mono">
                  {o.shipping === 0 ? "Free" : formatINR(o.shipping)}
                </span>
              </div>

              <div className="font-semibold">
                <span>Total</span> <span className="font-mono">{formatINR(o.total)}</span>
              </div>
            </div>
            {o.payment && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-none border border-border/40 bg-gray-50 px-3 py-2 text-[11px]">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span className="uppercase tracking-[0.22em] text-brand font-bold">
                    {o.payment.method} {o.payment.mode === "cod" ? "(COD - ₹80 Prepaid)" : ""}
                  </span>
                  {o.payment.vpa && (
                    <span>
                      <span className="text-muted-foreground">VPA</span>{" "}
                      <span className="font-mono">{o.payment.vpa}</span>
                    </span>
                  )}
                  {o.payment.txnId && (
                    <span>
                      <span className="text-muted-foreground">Txn ID</span>{" "}
                      <span className="font-mono">{o.payment.txnId}</span>
                    </span>
                  )}
                  <span>
                    <span className="text-muted-foreground">Paid</span>{" "}
                    <span className="font-mono">{formatINR(o.payment.paidNow ?? o.total)}</span>
                  </span>
                  {(o.payment.codDue ?? 0) > 0 && (
                    <span className="text-amber-800 font-semibold">
                      <span className="text-muted-foreground font-normal">COD due</span>{" "}
                      <span className="font-mono">{formatINR(o.payment.codDue)}</span>
                    </span>
                  )}
                </div>
                {o.status === "awaiting_payment" && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => updateOrderStatus(o.id, "processing")}
                      className="rounded-none border border-emerald-500/50 bg-emerald-500/15 px-3 py-1 uppercase tracking-[0.2em] text-emerald-300 hover:bg-emerald-500/25"
                    >
                      Mark paid
                    </button>
                    <button
                      onClick={() => updateOrderStatus(o.id, "cancelled")}
                      className="rounded-none border border-rose-500/50 bg-rose-500/10 px-3 py-1 uppercase tracking-[0.2em] text-rose-300 hover:bg-rose-500/20"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  );
}

function TeamCombobox({ value, onChange, category }: { value: string, onChange: (v: string) => void, category: Category }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const { combinedFootball, combinedWC, combinedF1, combinedB, combinedCricketIPL, combinedCricketInt } = useTeams();
  
  const options = useMemo(() => {
    let list: [string, string][] = [
      ...combinedFootball,
      ...combinedWC,
      ...combinedF1,
      ...combinedB,
      ...combinedCricketIPL,
      ...combinedCricketInt,
    ];
    if (category === "f1") list = combinedF1;
    else if (category === "basketball") list = combinedB;
    else if (category === "cricket") list = [...combinedCricketIPL, ...combinedCricketInt];
    else if (category === "football") list = combinedFootball;
    else if (category === "worldcup") list = combinedWC;

    // Deduplicate by team name
    const seen = new Set<string>();
    const uniqueList = list.filter(([t]) => {
      const lower = t.toLowerCase();
      if (seen.has(lower)) return false;
      seen.add(lower);
      return true;
    });

    if (!search) return uniqueList;
    return uniqueList.filter(([t]) => t.toLowerCase().includes(search.toLowerCase()));
  }, [category, search, combinedFootball, combinedWC, combinedF1, combinedB, combinedCricketIPL, combinedCricketInt]);

  return (
    <div className="relative w-full">
      <input
        type="text"
        value={open ? search : value}
        onChange={(e) => {
          setSearch(e.target.value);
          onChange(e.target.value);
          setOpen(true);
        }}
        onFocus={() => { setOpen(true); setSearch(value); }}
        onBlur={() => setTimeout(() => setOpen(false), 200)}
        placeholder="Type or select a team..."
        className="w-full rounded-none border border-gray-300 bg-white px-4 py-3 text-[14px] text-black outline-none focus:border-black transition-colors"
      />
      {open && (
        <div className="absolute z-50 mt-1 max-h-60 w-full overflow-y-auto rounded-none border border-gray-300 bg-white shadow-lg">
          {options.length === 0 ? (
            <div className="p-4 text-[13px] text-gray-500 text-center">No matching logos. You can still use this custom name.</div>
          ) : (
            options.map(([t, logo]) => (
              <div
                key={t}
                onMouseDown={(e) => { e.preventDefault(); onChange(t); setOpen(false); }}
                className="flex cursor-pointer items-center gap-3 px-4 py-3 text-[14px] hover:bg-gray-50 border-b border-gray-100 last:border-0"
              >
                <img src={logo} alt="" className="h-6 w-6 object-contain" />
                <span>{t}</span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function NewProductRow({
  onSave,
  onCancel,
}: {
  onSave: (p: Product) => Promise<void>;
  onCancel: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [f, setF] = useState({
    id: "",
    name: "",
    team: "",
    driver: "",
    player: "",
    category: "football" as Category,
    
    series: "" as "" | "legends",
    price: "" as any,
    compareAt: [4599, 5999, 3599, 3499, 5499, 4499, 3999, 4999][Math.floor(Math.random() * 8)],
    stock: 10 + Math.floor(Math.random() * 41),
    tag: "FOOTBALL",
    badge: "VELOCE",
    material: "Premium cotton",
    description: "",
    colors: "Default",
    sizes: "S, M, L, XL",
    images: [] as string[],
    rating: Number((4.0 + Math.random() * 1).toFixed(1)),
    reviews: Math.floor(Math.random() * 200) + 10,
  });
  const [cropImageUrl, setCropImageUrl] = useState<string | null>(null);
  const [imageUploading, setImageUploading] = useState(false);

  const addFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const url = await fileToDataUrl(files[0]);
    setCropImageUrl(url);
  };

  const handleCropComplete = async (croppedImageUrl: string) => {
    setCropImageUrl(null);
    setImageUploading(true);
    toast.loading("Uploading cropped image...", { id: "new-prod-img-upload" });
    try {
      const publicUrl = await uploadProductImageFile(f.name || "new-product", croppedImageUrl);
      setF((s) => ({ ...s, images: [...s.images, publicUrl] }));
      toast.success("Image uploaded successfully!", { id: "new-prod-img-upload" });
    } catch (err: any) {
      console.error("Image upload failed:", err);
      setF((s) => ({ ...s, images: [...s.images, croppedImageUrl] }));
      toast.error(err.message || "Upload failed, saved as local image", { id: "new-prod-img-upload" });
    } finally {
      setImageUploading(false);
    }
  };

  const removeImg = (i: number) =>
    setF((s) => ({ ...s, images: s.images.filter((_, idx) => idx !== i) }));
  const addUrl = async () => {
    const u = prompt("Paste a product image URL");
    if (u && u.trim()) {
      setF((s) => ({ ...s, images: [...s.images, u.trim()] }));
      toast.success("Image URL added!");
    }
  };
  const slug = (v: string) =>
    v
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

  return (
    <div className="mt-4 rounded-none border border-brand/40 bg-gray-50 p-5">
      <div className="mb-3 text-[10px] uppercase tracking-[0.24em] text-brand">New product</div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {/* ID is auto-generated on save */}
        <Field label="Name">
          <input
            value={f.name}
            onChange={(e) => setF({ ...f, name: e.target.value })}
            className={inputCls}
          />
        </Field>
        {f.category !== "accessories" && (
          <Field label="Team">
            <TeamCombobox
              value={f.team}
              onChange={(v) => setF({ ...f, team: v })}
              category={f.category}
            />
          </Field>
        )}
        <Field label="Category">
          <select
            value={f.category}
            onChange={(e) => setF({ ...f, category: e.target.value as Category, tag: e.target.value.toUpperCase() })}
            className={inputCls}
          >
            <option value="football">Football</option>
            <option value="worldcup">World Cup</option>
            <option value="cricket">Cricket</option>
          </select>
        </Field>
        
        <Field label="Special edition">
          <select
            value={f.series}
            onChange={(e) => setF({ ...f, series: e.target.value as "" | "legends" })}
            className={inputCls}
          >
            <option value="">— None —</option>
            <option value="legends">Legends Series</option>
          </select>
        </Field>
        {f.category !== "accessories" && (
          <Field label={f.category === "f1" ? "Driver Name" : "Player Name"}>
            <input
              value={f.category === "f1" ? f.driver : f.player}
              onChange={(e) => {
                if (f.category === "f1") {
                  setF({ ...f, driver: e.target.value });
                } else {
                  setF({ ...f, player: e.target.value });
                }
              }}
              className={inputCls}
              placeholder={`Optional ${f.category === "f1" ? "driver" : "player"} name`}
            />
          </Field>
        )}
        <Field label="Tag">
          <input
            value={f.tag}
            onChange={(e) => setF({ ...f, tag: e.target.value.toUpperCase() })}
            className={`${inputCls} font-bold uppercase`}
          />
        </Field>
        <Field label="Badge">
          <input
            value={f.badge}
            onChange={(e) => setF({ ...f, badge: e.target.value })}
            placeholder="e.g. New, Limited"
            className={inputCls}
          />
        </Field>
        <Field label="Price ₹">
          <input
            type="number"
            value={f.price ?? ""}
            onChange={(e) => setF({ ...f, price: e.target.value === "" ? ("" as any) : Number(e.target.value) })}
            className={inputCls}
          />
        </Field>
        <Field label="Compare ₹">
          <input
            type="number"
            value={f.compareAt ?? ""}
            onChange={(e) => setF({ ...f, compareAt: e.target.value === "" ? ("" as any) : Number(e.target.value) })}
            className={inputCls}
          />
        </Field>
        <Field label="Stock">
          <input
            type="number"
            value={f.stock ?? ""}
            onChange={(e) => setF({ ...f, stock: e.target.value === "" ? ("" as any) : Number(e.target.value) })}
            className={inputCls}
          />
        </Field>
        <Field label="Rating (0-5)">
          <input
            type="number"
            step="0.1"
            min="0"
            max="5"
            value={f.rating ?? ""}
            onChange={(e) => setF({ ...f, rating: e.target.value === "" ? ("" as any) : Number(e.target.value) })}
            className={inputCls}
          />
        </Field>
        <Field label="Reviews Count">
          <input
            type="number"
            min="0"
            value={f.reviews ?? ""}
            onChange={(e) => setF({ ...f, reviews: e.target.value === "" ? ("" as any) : Number(e.target.value) })}
            className={inputCls}
          />
        </Field>
        <Field label="Material">
          <input
            value={f.material}
            onChange={(e) => setF({ ...f, material: e.target.value })}
            className={inputCls}
          />
        </Field>
        <Field label="Colors (comma-sep)">
          <input
            value={f.colors}
            onChange={(e) => setF({ ...f, colors: e.target.value })}
            className={inputCls}
          />
        </Field>
        <Field label="Sizes (comma-sep)">
          <input
            value={f.sizes}
            onChange={(e) => setF({ ...f, sizes: e.target.value })}
            className={inputCls}
          />
        </Field>
      </div>
      <div className="mt-3">
        <Field label="Description">
          <textarea
            rows={3}
            value={f.description}
            onChange={(e) => setF({ ...f, description: e.target.value })}
            className={inputCls}
          />
        </Field>
      </div>
      <div className="mt-3">
        <div className="mb-2 text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
          Images
        </div>
        <div className="flex flex-wrap gap-2">
          {f.images.map((u, i) => (
            <div key={i} className="relative">
              <img src={u} alt="" className="h-20 w-16 rounded object-cover" />
              <button
                onClick={() => removeImg(i)}
                className="absolute -right-1 -top-1 rounded-none bg-background/90 p-0.5 shadow"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
          <label className="flex h-20 w-16 cursor-pointer flex-col items-center justify-center gap-1 rounded border border-dashed border-gray-300 text-[9px] uppercase tracking-[0.18em] text-muted-foreground hover:border-black hover:text-black">
            <Plus className="h-4 w-4" /> Upload
            <input
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                addFiles(e.target.files);
                e.target.value = "";
              }}
            />
          </label>
          <button
            type="button"
            onClick={addUrl}
            className="flex h-20 w-16 flex-col items-center justify-center gap-1 rounded border border-dashed border-gray-300 text-[9px] uppercase tracking-[0.18em] text-muted-foreground hover:border-black hover:text-black"
          >
            <ImageIcon className="h-4 w-4" /> URL
          </button>
        </div>
      </div>
      {cropImageUrl && (
        <ImageCropper
          imageUrl={cropImageUrl}
          onCropComplete={handleCropComplete}
          onCancel={() => setCropImageUrl(null)}
        />
      )}
      {err && (
        <div className="mt-3 rounded-none border border-brand/40 bg-brand/10 px-3 py-2 text-xs text-brand">
          {err}
        </div>
      )}
      <div className="mt-4 flex gap-2">
        <button
          disabled={loading}
          onClick={async () => {
            const baseId = f.id || slug(f.name);
            if (!baseId || !f.name || (f.category !== "accessories" && !f.team)) {
              alert(f.category === "accessories" ? "Name is required" : "Name and team are required");
              return;
            }
            if (f.images.length === 0) {
              alert("Add at least one image");
              return;
            }
            setLoading(true);
            setErr(null);
            try {
              const parsedSizes = f.category === "accessories"
                ? []
                : f.sizes.split(",").map((s) => s.trim()).filter(Boolean);

              await onSave({
                id: baseId,
                name: f.name,
                category: f.category,
                series: f.series || undefined,
                team: f.team,
                driver: f.category === "f1" ? f.driver || undefined : undefined,
                player: f.category !== "f1" ? f.player || undefined : undefined,
                tag: f.tag,
                price: Number(f.price) || 0,
                compareAt: f.compareAt ? Number(f.compareAt) : undefined,
                stock: Number(f.stock) || 0,
                badge: f.badge || undefined,
                colors: f.colors
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean),
                sizes: parsedSizes.length > 0 ? parsedSizes : ["One Size"],
                images: f.images,
                description: f.description || "Custom piece added via Admin.",
                material: f.material || "—",
                rating: Number(f.rating) || 5,
                reviews: Number(f.reviews) || 0,
              });
            } catch (e) {
              const msg = e instanceof Error ? e.message : "Failed to save product";
              setErr(msg);
              toast.error(msg);
            } finally {
              setLoading(false);
            }
          }}
          className="rounded-none bg-black px-5 py-2 text-[11px] uppercase tracking-[0.22em] text-white disabled:opacity-50"
        >
          {loading ? "Saving..." : "Save product"}
        </button>
        <button
          onClick={onCancel}
          className="rounded-none border border-gray-300 px-5 py-2 text-[11px] uppercase tracking-[0.22em]"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result || ""));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

/* ---------- INVENTORY TAB ---------- */
function InventoryTab() {
  const { products, updateProduct } = useCatalog();
  const low = products.filter((p) => p.stock < 10);

  const getSizeStock = (p: Product, size: string): number => {
    if (p.stockBySize && p.stockBySize[size] !== undefined) return p.stockBySize[size];
    // Fallback: distribute total stock evenly across sizes if stockBySize not set
    return p.sizes.length > 0 ? Math.floor(p.stock / p.sizes.length) : p.stock;
  };

  const updateSizeStock = (p: Product, size: string, newVal: number) => {
    const current = p.stockBySize || {};
    // Initialize all sizes if first time
    const updated: Record<string, number> = {};
    for (const s of p.sizes) {
      updated[s] = current[s] !== undefined ? current[s] : getSizeStock(p, s);
    }
    updated[size] = Math.max(0, newVal);
    const totalStock = Object.values(updated).reduce((a, b) => a + b, 0);
    updateProduct(p.id, { stockBySize: updated, stock: totalStock }).catch((err) => {
      alert(
        "Failed to update stock: " +
          err.message +
          "\n\nMake sure 'stock_by_size' column (type JSONB) exists in Supabase products table.",
      );
    });
  };

  return (
    <>
      {low.length > 0 && (
        <div className="mb-6 flex items-start gap-3 rounded-none border border-brand/40 bg-brand/10 p-4 text-xs">
          <AlertCircle className="h-4 w-4 text-brand" />
          <div>
            <b className="text-brand">Low stock alert · {low.length} items</b>
            <div className="text-muted-foreground">{low.map((p) => p.name).join(" · ")}</div>
          </div>
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((p) => (
          <div
            key={p.id}
            className={`rounded-none border p-4 ${p.stock < 10 ? "border-brand/60" : "border-gray-300"}`}
          >
            <div className="flex items-start gap-3">
              <img src={p.images[0]} alt="" className="h-14 w-11 rounded object-cover" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium">{p.name}</div>
                <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                  {CATEGORY_LABEL[p.category]}
                </div>
              </div>
              <div className="text-right">
                <div className="font-mono text-xs">{formatINR(p.price)}</div>
                <div className="mt-0.5 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                  Total: <span className="font-mono text-black">{p.stock}</span>
                </div>
              </div>
            </div>
            {p.sizes.length > 0 ? (
              <div className="mt-3 space-y-1.5">
                <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                  Stock by Size
                </div>
                <div className="grid gap-1.5">
                  {p.sizes.map((size) => {
                    const sizeVal = getSizeStock(p, size);
                    return (
                      <div
                        key={size}
                        className="flex items-center justify-between rounded-none border border-border/40 px-3 py-1.5"
                      >
                        <span className="text-xs font-medium w-10">{size}</span>
                        <div className="inline-flex items-center rounded-none border border-gray-300">
                          <button
                            onClick={() => updateSizeStock(p, size, sizeVal - 1)}
                            className="px-2.5 py-0.5 text-sm"
                          >
                            −
                          </button>
                          <span
                            className={`w-8 text-center font-mono text-xs ${sizeVal < 5 ? "text-brand" : ""}`}
                          >
                            {sizeVal}
                          </span>
                          <button
                            onClick={() => updateSizeStock(p, size, sizeVal + 1)}
                            className="px-2.5 py-0.5 text-sm"
                          >
                            +
                          </button>
                          <button
                            onClick={() => updateSizeStock(p, size, sizeVal + 10)}
                            className="border-l border-gray-300 px-2 py-0.5 text-[9px] uppercase tracking-[0.2em]"
                          >
                            +10
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="mt-3 flex items-center justify-between">
                <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                  Stock
                </div>
                <div className="inline-flex items-center rounded-none border border-gray-300">
                  <button
                    onClick={() =>
                      updateProduct(p.id, { stock: Math.max(0, p.stock - 1) }).catch((e) =>
                        alert(e.message),
                      )
                    }
                    className="px-3 py-1"
                  >
                    −
                  </button>
                  <span className="w-10 text-center font-mono text-sm">{p.stock}</span>
                  <button
                    onClick={() =>
                      updateProduct(p.id, { stock: p.stock + 1 }).catch((e) => alert(e.message))
                    }
                    className="px-3 py-1"
                  >
                    +
                  </button>
                  <button
                    onClick={() =>
                      updateProduct(p.id, { stock: p.stock + 10 }).catch((e) => alert(e.message))
                    }
                    className="border-l border-gray-300 px-3 py-1 text-[10px] uppercase tracking-[0.2em]"
                  >
                    +10
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  );
}

/* ---------- CATEGORIES TAB ---------- */
function CategoriesTab() {
  const { products } = useCatalog();
  const cats: Category[] = ["football", "f1", "basketball", "cricket", "worldcup"];
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {cats.map((c) => {
        const items = products.filter((p) => p.category === c);
        const stock = items.reduce((a, b) => a + b.stock, 0);
        return (
          <div key={c} className="rounded-none border border-gray-300 p-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[10px] uppercase tracking-[0.24em] text-brand">Category</div>
                <div className="mt-1 font-display text-2xl font-semibold">{CATEGORY_LABEL[c]}</div>
              </div>
              <div className="text-right">
                <div className="font-mono text-3xl">{items.length}</div>
                <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                  Products
                </div>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-border/40 pt-4 text-xs">
              <div>
                <div className="text-muted-foreground">Units in stock</div>
                <div className="mt-1 font-mono">{stock}</div>
              </div>
              <div>
                <div className="text-muted-foreground">Avg. price</div>
                <div className="mt-1 font-mono">
                  {items.length
                    ? formatINR(items.reduce((a, b) => a + b.price, 0) / items.length)
                    : "—"}
                </div>
              </div>
              <div>
                <div className="text-muted-foreground">Teams</div>
                <div className="mt-1 font-mono">{new Set(items.map((i) => i.team)).size}</div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ---------- DROPS TAB ---------- */
function toLocalInput(ts: number) {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function DropsTab() {
  const { products } = useCatalog();
  const { drops, setDrops } = useDrops();

  const update = (id: string, patch: Partial<Drop>) =>
    setDrops(drops.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const add = () =>
    setDrops([
      ...drops,
      {
        id: `drop-${Date.now()}`,
        name: "New Drop",
        eyebrow: "Capsule",
        productId: products[0]?.id ?? "",
        endsAt: Date.now() + 7 * 86400000,
      },
    ]);
  const remove = (id: string) => setDrops(drops.filter((x) => x.id !== id));

  return (
    <>
      <div className="mb-4 flex justify-end">
        <button
          onClick={add}
          className="inline-flex items-center gap-2 rounded-none bg-black px-4 py-2 text-[11px] uppercase tracking-[0.22em] text-white"
        >
          <Plus className="h-3.5 w-3.5" /> New drop
        </button>
      </div>
      <div className="grid gap-4">
        {drops.map((d) => {
          const p = products.find((x) => x.id === d.productId);
          const left = d.endsAt - Date.now();
          const days = Math.max(0, Math.floor(left / 86400000));
          const hours = Math.max(0, Math.floor((left / 3600000) % 24));
          return (
            <div
              key={d.id}
              className="grid gap-4 rounded-none border border-gray-300 p-5 md:grid-cols-[1fr_auto]"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                    Name
                  </label>
                  <input
                    value={d.name}
                    onChange={(e) => update(d.id, { name: e.target.value })}
                    className="mt-1 w-full rounded border border-gray-300 bg-transparent px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                    Eyebrow
                  </label>
                  <input
                    value={d.eyebrow}
                    onChange={(e) => update(d.id, { eyebrow: e.target.value })}
                    className="mt-1 w-full rounded border border-gray-300 bg-transparent px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                    Product
                  </label>
                  <select
                    value={d.productId}
                    onChange={(e) => update(d.id, { productId: e.target.value })}
                    className="mt-1 w-full rounded border border-gray-300 bg-transparent px-3 py-2 text-sm"
                  >
                    {products.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                    Ends at
                  </label>
                  <input
                    type="datetime-local"
                    value={toLocalInput(d.endsAt)}
                    onChange={(e) => update(d.id, { endsAt: new Date(e.target.value).getTime() })}
                    className="mt-1 w-full rounded border border-gray-300 bg-transparent px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2 text-[11px] text-muted-foreground">
                  {p ? (
                    <>
                      Preview: <b className="text-black">{p.name}</b> · {formatINR(p.price)} ·{" "}
                      {days}d {hours}h remaining
                    </>
                  ) : (
                    <span className="text-brand">Select a product</span>
                  )}
                </div>
              </div>
              <div className="flex md:flex-col items-start gap-2">
                <button
                  onClick={() => remove(d.id)}
                  className="inline-flex items-center gap-2 rounded-none border border-gray-300 px-3 py-1.5 text-[11px] uppercase tracking-[0.2em] text-muted-foreground hover:text-brand"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
/* ---------- USERS TAB ---------- */
type AdminUser = {
  id: string;
  email: string;
  emailVerified: boolean;
  createdAt: string;
  lastSignInAt: string | null;
  provider: string;
  roles: string[];
  disabled: boolean;
  fullName: string;
  phone: string;
  city: string;
  state: string;
  addressLine1: string;
  postalCode: string;
};

function UsersTab() {
  const list = useServerFn(listUsers);
  const setRole = useServerFn(setUserRole);
  const del = useServerFn(deleteUser);
  const setDisabled = useServerFn(setUserDisabled);
  const updProfile = useServerFn(updateUserProfile);

  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [editing, setEditing] = useState<AdminUser | null>(null);
  const [editingTab, setEditingTab] = useState<"profile" | "wallet">("profile");
  const { userId: myId, isOwner } = useShop();

  const reload = async () => {
    setErr(null);
    try {
      const { data: dbUsers, error: dbErr } = await supabase
        .from("users")
        .select("*")
        .order("created_at", { ascending: false });

      if (!dbErr && dbUsers) {
        setUsers(
          dbUsers.map((u: any) => ({
            id: u.id,
            email: u.email || "",
            emailVerified: true,
            createdAt: u.created_at || new Date().toISOString(),
            lastSignInAt: null,
            provider: "email",
            roles: u.role ? [u.role] : ["user"],
            disabled: u.disabled || false,
            fullName: u.full_name || "",
            phone: u.phone || "",
            city: u.city || "",
            state: u.state || "",
            addressLine1: u.address_line1 || "",
            postalCode: u.postal_code || "",
          }))
        );
        return;
      }

      const data = await list();
      setUsers(data as AdminUser[]);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to load users");
    }
  };

  useEffect(() => {
    reload();
    const channel = supabase
      .channel("admin_users_live_sync")
      .on("postgres_changes", { event: "*", schema: "public", table: "users" }, () => {
        reload();
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const doAction = async (id: string, fn: () => Promise<unknown>) => {
    setBusy(id);
    setErr(null);
    try {
      await fn();
      await reload();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Action failed");
    } finally {
      setBusy(null);
    }
  };

  const filtered = (users ?? []).filter((u) => {
    if (!q) return true;
    const s = q.toLowerCase();
    return u.email.toLowerCase().includes(s) || u.fullName.toLowerCase().includes(s);
  });

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search email or name"
            className="w-72 rounded-none border border-gray-300 bg-transparent py-2 pl-9 pr-4 text-xs outline-none focus:border-black"
          />
        </div>
        <button
          onClick={reload}
          className="ml-auto inline-flex items-center gap-2 rounded-none border border-gray-300 px-4 py-2 text-[11px] uppercase tracking-[0.22em] text-muted-foreground hover:text-black"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      {err && (
        <div className="mt-4 rounded-none border border-brand/40 bg-brand/10 px-3 py-2 text-xs text-brand">
          {err}
        </div>
      )}

      {users === null && !err && (
        <div className="mt-10 text-center text-xs text-muted-foreground">Loading users…</div>
      )}

      {users !== null && (
        <div className="mt-5 rounded-none border border-[#d2cfca] overflow-x-auto bg-[#eceae7]">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-gray-50 text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
              <tr>
                <th className="px-4 py-3 text-left">User</th>
                <th className="px-4 py-3 text-left">Provider</th>
                <th className="px-4 py-3 text-left">Roles</th>
                <th className="px-4 py-3 text-left">Verified</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => {
                const isAdmin = u.roles.includes("admin");
                const isMe = u.id === myId;
                const isTargetOwner = (u.email?.toLowerCase().trim() === import.meta.env.VITE_OWNER_EMAIL?.toLowerCase().trim()) || (isMe && isOwner);
                const b = busy === u.id;
                return (
                  <tr
                    key={u.id}
                    className={`border-t border-border/40 ${u.disabled ? "opacity-60" : ""}`}
                  >
                    <td className="px-4 py-3">
                      <div className="font-medium">
                        {u.email}
                        {isMe && <span className="ml-2 text-[10px] text-brand">(you)</span>}
                      </div>
                      <div className="text-[10px] text-muted-foreground">
                        {u.fullName || "—"} · {u.city || "no city"}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs capitalize text-muted-foreground">
                      {u.provider}
                    </td>
                    <td className="px-4 py-3">
                      {isTargetOwner ? (
                        <span className="inline-flex items-center gap-1 rounded-none border border-[#ffd700]/50 bg-[#ffd700]/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#ffd700]">
                          <Shield className="h-3 w-3" />
                          Owner
                        </span>
                      ) : isAdmin ? (
                        <span className="inline-flex items-center gap-1 rounded-none border border-brand/50 bg-brand/10 px-2 py-0.5 text-[10px] uppercase tracking-[0.2em] text-brand">
                          <Shield className="h-3 w-3" />
                          Admin
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-none border border-border bg-surface px-2 py-0.5 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                          <User className="h-3 w-3" />
                          Customer
                        </span>
                      )}
                      {u.disabled && (
                        <span className="ml-2 rounded-none border border-rose-500/50 bg-rose-500/10 px-2 py-0.5 text-[10px] uppercase tracking-[0.2em] text-rose-400">
                          Disabled
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {u.emailVerified ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      ) : (
                        <span className="text-[10px] uppercase tracking-[0.2em] text-amber-400">
                          Pending
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          disabled={b}
                          onClick={() => { setEditing(u); setEditingTab("profile"); }}
                          className="text-muted-foreground hover:text-black disabled:opacity-40"
                          aria-label="Edit"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          disabled={b || isMe || !isOwner || isTargetOwner}
                          onClick={() =>
                            doAction(u.id, () =>
                              setRole({ data: { userId: u.id, role: "admin", grant: !isAdmin } }),
                            )
                          }
                          className={`text-muted-foreground hover:text-brand disabled:opacity-40 ${!isOwner && "opacity-40 cursor-not-allowed"}`}
                          title={!isOwner ? "Only owner can manage roles" : isAdmin ? "Revoke admin" : "Make admin"}
                        >
                          {isAdmin ? (
                            <ShieldOff className="h-4 w-4" />
                          ) : (
                            <Shield className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          disabled={b || isMe || isTargetOwner}
                          onClick={() =>
                            doAction(u.id, () =>
                              setDisabled({ data: { userId: u.id, disabled: !u.disabled } }),
                            )
                          }
                          className="text-muted-foreground hover:text-amber-400 disabled:opacity-40"
                          title={isTargetOwner ? "Cannot disable owner" : u.disabled ? "Enable account" : "Disable account"}
                        >
                          <Ban className="h-4 w-4" />
                        </button>
                        <button
                          disabled={b}
                          onClick={() => { setEditing(u); setEditingTab("wallet"); }}
                          className="text-muted-foreground hover:text-green-500 disabled:opacity-40"
                          title="Manage Wallet Balance"
                        >
                          <Wallet className="h-4 w-4" />
                        </button>
                        <button
                          disabled={b || isMe || isTargetOwner}
                          onClick={() => {
                            if (confirm(`Permanently delete ${u.email}?`))
                              doAction(u.id, () => del({ data: { userId: u.id } }));
                          }}
                          className="text-muted-foreground hover:text-brand disabled:opacity-40"
                          title={isTargetOwner ? "Cannot delete owner" : "Delete account"}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-xs text-muted-foreground">
                    No users match.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <EditUserDrawer
          user={editing}
          defaultTab={editingTab}
          onClose={() => setEditing(null)}
          onSave={async (patch) => {
            try {
              await updProfile({ data: { userId: editing.id, ...patch } });
              setEditing(null);
              await reload();
            } catch (e) {
              setErr(e instanceof Error ? e.message : "Save failed");
            }
          }}
        />
      )}
    </>
  );
}

function EditUserDrawer({
  user,
  defaultTab = "profile",
  onClose,
  onSave,
}: {
  user: AdminUser;
  defaultTab?: "profile" | "wallet";
  onClose: () => void;
  onSave: (patch: {
    fullName: string;
    phone: string;
    addressLine1: string;
    city: string;
    state: string;
    postalCode: string;
  }) => void;
}) {
  const [tab, setTab] = useState(defaultTab);
  const [f, setF] = useState({
    fullName: user.fullName,
    phone: user.phone,
    addressLine1: user.addressLine1,
    city: user.city,
    state: user.state,
    postalCode: user.postalCode,
  });

  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [amt, setAmt] = useState("");
  const [desc, setDesc] = useState("Admin adjustment");
  const [walletLoading, setWalletLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    if (tab === "wallet") {
      supabase.from("users").select("wallet_balance").eq("id", user.id).single().then(({ data }) => {
        if (mounted) setWalletBalance(data?.wallet_balance || 0);
      });
    }
    return () => { mounted = false; };
  }, [tab, user.id]);

  const updateWallet = async (amount: number) => {
    if (!amount || amount === 0) return;
    setWalletLoading(true);
    try {
      const { error } = await supabase.rpc("update_wallet_balance", { p_user_id: user.id, p_amount: amount });
      if (error) throw error;
      await supabase.from("wallet_transactions").insert({
        user_id: user.id,
        amount: Math.abs(amount),
        type: amount >= 0 ? "credit" : "debit",
        description: desc
      });
      alert("Wallet updated successfully!");
      setAmt("");
      const { data } = await supabase.from("users").select("wallet_balance").eq("id", user.id).single();
      setWalletBalance(data?.wallet_balance || 0);
    } catch(e: any) {
      alert("Failed to update wallet: " + e.message);
    } finally {
      setWalletLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex justify-end bg-background/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="h-full w-full max-w-md overflow-y-auto border-l border-gray-300 bg-background p-6 shadow-2xl flex flex-col"
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="text-[10px] uppercase tracking-[0.28em] text-brand">
              Editing {tab === "profile" ? "profile" : "wallet"}
            </div>
            <div className="font-display text-lg font-semibold">{user.email}</div>
          </div>
          <button onClick={onClose} className="rounded-none border border-gray-300 p-2">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex border-b border-gray-200 mb-6">
          <button onClick={() => setTab("profile")} className={`pb-2 px-4 text-sm font-bold uppercase tracking-wider ${tab === "profile" ? "border-b-2 border-black text-black" : "text-gray-400 hover:text-gray-600"}`}>Profile</button>
          <button onClick={() => setTab("wallet")} className={`pb-2 px-4 text-sm font-bold uppercase tracking-wider ${tab === "wallet" ? "border-b-2 border-black text-black" : "text-gray-400 hover:text-gray-600"}`}>Wallet</button>
        </div>

        {tab === "profile" ? (
          <>
            <div className="space-y-4 text-sm flex-1">
              <Field label="Full name">
                <input
                  value={f.fullName}
                  onChange={(e) => setF({ ...f, fullName: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <Field label="Phone">
                <input
                  value={f.phone}
                  onChange={(e) => setF({ ...f, phone: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <Field label="Address">
                <input
                  value={f.addressLine1}
                  onChange={(e) => setF({ ...f, addressLine1: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="City">
                  <input
                    value={f.city}
                    onChange={(e) => setF({ ...f, city: e.target.value })}
                    className={inputCls}
                  />
                </Field>
                <Field label="State">
                  <input
                    value={f.state}
                    onChange={(e) => setF({ ...f, state: e.target.value })}
                    className={inputCls}
                  />
                </Field>
              </div>
              <Field label="Postal code">
                <input
                  value={f.postalCode}
                  onChange={(e) => setF({ ...f, postalCode: e.target.value })}
                  className={inputCls}
                />
              </Field>
            </div>
            <div className="mt-6 flex gap-2">
              <button
                onClick={() => onSave(f)}
                className="flex-1 rounded-none bg-black py-3 text-xs font-semibold uppercase tracking-[0.24em] text-white"
              >
                Save changes
              </button>
              <button
                onClick={onClose}
                className="rounded-none border border-gray-300 px-5 py-3 text-xs uppercase tracking-[0.24em]"
              >
                Cancel
              </button>
            </div>
          </>
        ) : (
          <div className="space-y-6 text-sm flex-1">
             <div className="bg-gray-50 p-6 border border-gray-200 rounded-xl flex flex-col items-center justify-center">
               <div className="text-gray-500 text-[10px] font-bold uppercase tracking-[0.2em] mb-2">Available Balance</div>
               <div className="text-4xl font-display font-black">{walletBalance !== null ? `₹${walletBalance.toLocaleString("en-IN")}` : "..."}</div>
             </div>
             
             <Field label="Amount (₹)">
               <input type="number" value={amt} onChange={e => setAmt(e.target.value)} className={inputCls} placeholder="e.g. 500" />
             </Field>
             <Field label="Description / Reason">
               <input type="text" value={desc} onChange={e => setDesc(e.target.value)} className={inputCls} />
             </Field>
             
             <div className="grid grid-cols-2 gap-3 mt-4">
               <button onClick={() => updateWallet(Number(amt))} disabled={walletLoading || !amt || isNaN(Number(amt))} className="bg-[#10b981] hover:bg-[#059669] text-white py-3 text-[11px] font-bold uppercase tracking-[0.2em] disabled:opacity-50 transition-colors">Add Funds</button>
               <button onClick={() => updateWallet(-Math.abs(Number(amt)))} disabled={walletLoading || !amt || isNaN(Number(amt))} className="bg-red-500 hover:bg-red-600 text-white py-3 text-[11px] font-bold uppercase tracking-[0.2em] disabled:opacity-50 transition-colors">Deduct Funds</button>
             </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- NEW KITS TAB ---------- */
import { useNewKits } from "@/lib/new-kits";

function NewKitsTab() {
  const { products } = useCatalog();
  const { newKitsIds, setNewKitsIds } = useNewKits();
  const [search, setSearch] = useState("");

  const selectedProducts = newKitsIds
    .map((id) => products.find((p) => p.id === id))
    .filter(Boolean) as import("@/lib/catalog").Product[];

  const availableProducts = products.filter(
    (p) => !newKitsIds.includes(p.id) && p.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="rounded-none border border-gray-300 p-6">
        <h2 className="font-display text-xl font-bold">Current 26/27</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          These appear in the mobile hamburger menu (maximum 100).
        </p>
        <div className="mt-4 space-y-2">
          {selectedProducts.map((p, i) => (
            <div
              key={p.id}
              className="flex items-center justify-between rounded-none border border-border/40 p-2 bg-gray-50"
            >
              <div className="flex items-center gap-3 text-sm">
                <span className="font-mono text-xs text-muted-foreground w-4">{i + 1}.</span>
                {p.images[0] && <img src={p.images[0]} className="h-10 w-8 rounded object-cover" />}
                <span className="font-medium truncate max-w-[150px]">{p.name}</span>
              </div>
              <button
                onClick={() => setNewKitsIds(selectedProducts.map(sp => sp.id).filter((id) => id !== p.id))}
                className="rounded-none bg-brand/10 p-2 text-brand hover:bg-brand/20 transition-colors"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
          {selectedProducts.length === 0 && (
            <div className="rounded-none border border-dashed border-gray-300 p-6 text-center text-xs text-muted-foreground">
              No kits selected.
            </div>
          )}
        </div>
      </div>

      <div className="rounded-none border border-gray-300 p-6 flex flex-col">
        <h2 className="font-display text-xl font-bold">Add Kits</h2>
        <p className="mt-1 text-xs text-muted-foreground mb-4">
          Select kits to feature in the side menu.
        </p>
        
        <div className="relative mb-4">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search kits..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-none border border-gray-300 bg-white py-2 pl-9 pr-4 text-sm outline-none focus:border-black"
          />
        </div>

        {selectedProducts.length >= 100 ? (
          <div className="mt-4 rounded border border-brand/50 bg-brand/10 p-3 text-xs text-brand">
            You have reached the maximum of 100 featured kits. Remove some to add others.
          </div>
        ) : (
          <div className="flex-1 min-h-0 h-[400px] overflow-y-auto pr-2 space-y-2">
            {availableProducts.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-none border border-border/40 p-2"
              >
                <div className="flex items-center gap-3 text-sm">
                  {p.images[0] && (
                    <img src={p.images[0]} className="h-10 w-8 rounded object-cover" />
                  )}
                  <div className="truncate w-[180px] text-xs">
                    <div className="font-medium truncate">{p.name}</div>
                    <div className="text-[10px] text-muted-foreground">{p.team}</div>
                  </div>
                </div>
                <button
                  onClick={() => setNewKitsIds([...selectedProducts.map(sp => sp.id), p.id])}
                  className="rounded-none bg-black px-3 py-1 text-[10px] uppercase tracking-wider text-white hover:bg-black/80 transition-colors"
                >
                  Add
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- PLAYER VERSIONS TAB ---------- */
import { usePlayerVersions } from "@/lib/player-versions";

function PlayerVersionsTab() {
  const { products } = useCatalog();
  const { playerVersionIds, setPlayerVersionIds } = usePlayerVersions();
  const [search, setSearch] = useState("");

  const selectedProducts = playerVersionIds
    .map((id) => products.find((p) => p.id === id))
    .filter(Boolean) as import("@/lib/catalog").Product[];

  const availableProducts = products.filter(
    (p) =>
      !playerVersionIds.includes(p.id) &&
      (p.name.toLowerCase().includes(search.toLowerCase()) ||
        (p.team && p.team.toLowerCase().includes(search.toLowerCase())) ||
        (p.tag && p.tag.toLowerCase().includes(search.toLowerCase())))
  );

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="rounded-none border border-gray-300 p-6">
        <h2 className="font-display text-xl font-bold">Current Player Version Kits</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          These appear on the /player-version page ({selectedProducts.length} selected).
        </p>
        <div className="mt-4 space-y-2 max-h-[500px] overflow-y-auto pr-1">
          {selectedProducts.map((p, i) => (
            <div
              key={p.id}
              className="flex items-center justify-between rounded-none border border-border/40 p-2 bg-gray-50"
            >
              <div className="flex items-center gap-3 text-sm">
                <span className="font-mono text-xs text-muted-foreground w-4">{i + 1}.</span>
                {p.images[0] && <img src={p.images[0]} className="h-10 w-8 rounded object-cover" />}
                <div className="truncate max-w-[170px] text-xs">
                  <div className="font-medium truncate">{p.name}</div>
                  <div className="text-[10px] text-muted-foreground">{p.team}</div>
                </div>
              </div>
              <button
                onClick={() => setPlayerVersionIds(selectedProducts.map((sp) => sp.id).filter((id) => id !== p.id))}
                className="rounded-none bg-brand/10 p-2 text-brand hover:bg-brand/20 transition-colors"
                title="Remove from Player Versions"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
          {selectedProducts.length === 0 && (
            <div className="rounded-none border border-dashed border-gray-300 p-6 text-center text-xs text-muted-foreground">
              No player version kits selected.
            </div>
          )}
        </div>
      </div>

      <div className="rounded-none border border-gray-300 p-6 flex flex-col">
        <h2 className="font-display text-xl font-bold">Add Player Version Kits</h2>
        <p className="mt-1 text-xs text-muted-foreground mb-4">
          Search and select kits to feature on the Player Version page.
        </p>

        <div className="relative mb-4">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search player edition kits by name or team..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-none border border-gray-300 bg-white py-2 pl-9 pr-4 text-sm outline-none focus:border-black"
          />
        </div>

        {selectedProducts.length >= 150 ? (
          <div className="mt-4 rounded border border-brand/50 bg-brand/10 p-3 text-xs text-brand">
            You have reached the maximum limit. Remove some kits to add others.
          </div>
        ) : (
          <div className="flex-1 min-h-0 h-[400px] overflow-y-auto pr-2 space-y-2">
            {availableProducts.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-none border border-border/40 p-2 hover:bg-neutral-50 transition"
              >
                <div className="flex items-center gap-3 text-sm">
                  {p.images[0] && (
                    <img src={p.images[0]} className="h-10 w-8 rounded object-cover" />
                  )}
                  <div className="truncate w-[180px] text-xs">
                    <div className="font-medium truncate">{p.name}</div>
                    <div className="text-[10px] text-muted-foreground">{p.team}</div>
                  </div>
                </div>
                <button
                  onClick={() => setPlayerVersionIds([...selectedProducts.map((sp) => sp.id), p.id])}
                  className="rounded-none bg-black px-3 py-1 text-[10px] uppercase tracking-wider text-white hover:bg-black/80 transition-colors"
                >
                  Add
                </button>
              </div>
            ))}
            {availableProducts.length === 0 && (
              <div className="rounded-none border border-dashed border-gray-300 p-6 text-center text-xs text-muted-foreground">
                No matching products found.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- TEAMS TAB ---------- */
function TeamsTab() {
  const { addTeam, removeTeam, hideStaticTeam, restoreStaticTeam, hiddenStaticTeams, combinedFootball, combinedWC, combinedF1, combinedB, combinedCricketIPL, combinedCricketInt } = useTeams();
  const [name, setName] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [category, setCategory] = useState<TeamData["category"]>("Football");
  const [search, setSearch] = useState("");

  const handleAdd = () => {
    if (!name || !logoUrl) return;
    addTeam({ name, logoUrl, category });
    setName("");
    setLogoUrl("");
  };

  const allActiveTeams = [
    ...combinedFootball.map(([n, url]) => ({ name: n, logoUrl: url, category: "Football" })),
    ...combinedWC.map(([n, url]) => ({ name: n, logoUrl: url, category: "World Cup" })),
    ...combinedF1.map(([n, url]) => ({ name: n, logoUrl: url, category: "F1" })),
    ...combinedB.map(([n, url]) => ({ name: n, logoUrl: url, category: "Basketball" })),
    ...combinedCricketIPL.map(([n, url]) => ({ name: n, logoUrl: url, category: "Cricket" })),
    ...combinedCricketInt.map(([n, url]) => ({ name: n, logoUrl: url, category: "Cricket" }))
  ];

  const handleDelete = (teamName: string) => {
    removeTeam(teamName);
    hideStaticTeam(teamName);
  };

  const filteredTeams = allActiveTeams.filter(t => t.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-bold font-display">Manage Teams</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Add new teams or hide existing ones from the navigation menus.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[300px_1fr] gap-6">
        <div className="space-y-4">
          <div className="space-y-4 border p-4 rounded-xl">
            <h3 className="font-bold">Add Team</h3>
            <input className="w-full border p-2 text-sm" placeholder="Team Name" value={name} onChange={e => setName(e.target.value)} />
            <input className="w-full border p-2 text-sm" placeholder="Logo URL (e.g. from espncdn)" value={logoUrl} onChange={e => setLogoUrl(e.target.value)} />
            <select className="w-full border p-2 text-sm" value={category} onChange={e => setCategory(e.target.value as any)}>
              <option value="Football">Football</option>
              <option value="World Cup">World Cup</option>
              <option value="F1">F1</option>
              <option value="Basketball">Basketball</option>
              <option value="Cricket">Cricket</option>
            </select>
            <button onClick={handleAdd} className="w-full bg-black text-white p-2 font-bold uppercase tracking-wider text-xs">Add Team</button>
          </div>
          
          {hiddenStaticTeams.length > 0 && (
             <div className="space-y-4 border p-4 rounded-xl bg-gray-50">
                <h3 className="font-bold text-sm">Hidden Default Teams ({hiddenStaticTeams.length})</h3>
                <div className="space-y-2">
                  {hiddenStaticTeams.map(t => (
                    <div key={t} className="flex items-center justify-between border p-2 rounded bg-white">
                      <span className="text-xs font-semibold">{t}</span>
                      <button onClick={() => restoreStaticTeam(t)} className="text-emerald-600 text-xs font-bold uppercase hover:underline">Restore</button>
                    </div>
                  ))}
                </div>
             </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold">Active Teams ({allActiveTeams.length})</h3>
            <input className="border p-2 text-sm rounded-lg w-64" placeholder="Search teams..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[600px] overflow-y-auto pr-2">
            {filteredTeams.map(t => (
              <div key={t.name + t.category} className="flex items-center justify-between border p-3 rounded-lg bg-white shadow-sm hover:shadow transition">
                <div className="flex items-center gap-3 overflow-hidden">
                  <img src={t.logoUrl} className="w-8 h-8 object-contain shrink-0" alt={t.name} />
                  <div className="min-w-0">
                    <div className="font-bold text-sm truncate">{t.name}</div>
                    <div className="text-[10px] text-muted-foreground uppercase tracking-widest">{t.category}</div>
                  </div>
                </div>
                <button onClick={() => handleDelete(t.name)} className="text-red-500 p-1.5 hover:bg-red-50 rounded shrink-0">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            {filteredTeams.length === 0 && <div className="text-sm text-muted-foreground col-span-full">No active teams found matching your search.</div>}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- HOMEPAGE FEATURED SECTIONS TAB ---------- */
function FeaturedSectionsTab() {
  const { products } = useCatalog();
  const { featured, updateCategoryFeatured } = useHomepageFeatured();
  const [selectedSport, setSelectedSport] = useState<keyof HomepageFeaturedCategories>("football");
  const [search, setSearch] = useState("");

  const currentIds = featured[selectedSport] || [];

  const selectedProducts = useMemo(() => {
    const productMap = new Map(products.map((p) => [p.id, p]));
    return currentIds.map((id) => productMap.get(id)).filter((p): p is Product => !!p);
  }, [products, currentIds]);

  const availableProducts = useMemo(() => {
    const selectedSet = new Set(currentIds);
    return products
      .filter((p) => {
        if (selectedSet.has(p.id)) return false;
        if (selectedSport === "football") {
          if (p.category !== "football" && p.category !== "worldcup") return false;
        } else if (selectedSport === "cricket") {
          if (p.category !== "cricket") return false;
        } else if (selectedSport === "f1") {
          if (p.category !== "f1") return false;
        } else if (selectedSport === "basketball") {
          if (p.category !== "basketball") return false;
        }
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          (p.team && p.team.toLowerCase().includes(q)) ||
          p.id.toLowerCase().includes(q)
        );
      })
      .slice(0, 50);
  }, [products, currentIds, selectedSport, search]);

  const handleAdd = (id: string) => {
    if (currentIds.length >= 15) {
      toast.error("Maximum 15 featured products allowed per category section.");
      return;
    }
    updateCategoryFeatured(selectedSport, [...currentIds, id]);
    toast.success("Product added to homepage section!");
  };

  const handleRemove = (id: string) => {
    updateCategoryFeatured(
      selectedSport,
      currentIds.filter((item) => item !== id)
    );
    toast.success("Product removed from homepage section.");
  };

  const sportLabels: Record<keyof HomepageFeaturedCategories, string> = {
    football: "Football Kits",
    cricket: "Cricket Kits",
    f1: "Formula 1 Store",
    basketball: "Basketball Kits",
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold">Homepage Category Sections</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Curate up to 15 featured kits per sport for the homepage Runway and Drop 01 sections.
        </p>
      </div>

      {/* Category selector pills */}
      <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-3">
        {(["football", "cricket"] as const).map((sport) => {
          const count = (featured[sport] || []).length;
          const isActive = selectedSport === sport;
          return (
            <button
              key={sport}
              onClick={() => {
                setSelectedSport(sport);
                setSearch("");
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
                isActive
                  ? "bg-black text-white"
                  : "border border-gray-300 text-black hover:border-black hover:bg-gray-50"
              }`}
            >
              <span>{sportLabels[sport]}</span>
              <span
                className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                  isActive ? "bg-white text-black" : "bg-black/10 text-black"
                }`}
              >
                {count > 0 ? `${count} curated` : "Auto"}
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Left Column: Curated Items */}
        <div className="rounded-none border border-gray-300 p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display text-base font-bold">
                Featured {sportLabels[selectedSport]} ({selectedProducts.length}/15)
              </h3>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {selectedProducts.length === 0
                  ? "Currently using top catalog items. Add products below to handpick."
                  : "These exact items are displayed on the homepage in this order."}
              </p>
            </div>
            {selectedProducts.length > 0 && (
              <button
                onClick={() => updateCategoryFeatured(selectedSport, [])}
                className="text-[11px] font-bold text-red-600 uppercase tracking-wider hover:underline"
              >
                Reset to Auto
              </button>
            )}
          </div>

          <div className="space-y-2 max-h-[500px] overflow-y-auto pr-2">
            {selectedProducts.map((p, idx) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-none border border-gray-200 p-3 bg-white hover:border-black transition"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs text-muted-foreground w-4">{idx + 1}.</span>
                  {p.images[0] && (
                    <img src={p.images[0]} className="h-10 w-8 rounded object-cover" alt={p.name} />
                  )}
                  <div className="truncate max-w-[200px] text-xs">
                    <div className="font-semibold truncate">{p.name}</div>
                    <div className="text-[10px] text-muted-foreground">
                      {p.team || p.category} • ₹{p.price}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => handleRemove(p.id)}
                  className="p-1.5 text-neutral-400 hover:text-red-600 transition-colors"
                  title="Remove from homepage"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}

            {selectedProducts.length === 0 && (
              <div className="rounded-none border border-dashed border-gray-300 p-8 text-center text-xs text-muted-foreground">
                No custom products selected for {sportLabels[selectedSport]}.
                <div className="mt-1 font-medium text-black">The homepage will automatically display the top 4 kits.</div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Search & Add Products */}
        <div className="rounded-none border border-gray-300 p-6 flex flex-col">
          <h3 className="font-display text-base font-bold">Add {sportLabels[selectedSport]}</h3>
          <p className="mt-0.5 text-[11px] text-muted-foreground mb-4">
            Search products in the {sportLabels[selectedSport]} category to feature on the homepage.
          </p>

          <div className="relative mb-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder={`Search ${sportLabels[selectedSport]} by name or team...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-none border border-gray-300 bg-white py-2 pl-9 pr-4 text-xs outline-none focus:border-black"
            />
          </div>

          <div className="flex-1 min-h-0 h-[420px] overflow-y-auto pr-2 space-y-2">
            {availableProducts.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-none border border-gray-200 p-2.5 hover:bg-neutral-50 transition"
              >
                <div className="flex items-center gap-3">
                  {p.images[0] && (
                    <img src={p.images[0]} className="h-10 w-8 rounded object-cover" alt={p.name} />
                  )}
                  <div className="truncate max-w-[200px] text-xs">
                    <div className="font-medium truncate">{p.name}</div>
                    <div className="text-[10px] text-muted-foreground">
                      {p.team || p.category} • ₹{p.price}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => handleAdd(p.id)}
                  className="rounded-none bg-black px-3 py-1.5 text-[10px] uppercase font-bold tracking-wider text-white hover:bg-black/80 transition-colors"
                >
                  Feature
                </button>
              </div>
            ))}

            {availableProducts.length === 0 && (
              <div className="rounded-none border border-dashed border-gray-300 p-8 text-center text-xs text-muted-foreground">
                No matching {sportLabels[selectedSport]} found.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}




