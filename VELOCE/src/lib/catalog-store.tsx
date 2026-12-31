import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { type Category, type Product } from "./catalog";
import defaultProductsRaw from "./default-products.json";
import uniformImagesRaw from "./uniform-images.json";

const UNIFORM_IMG_MAP: Record<string, string[]> = uniformImagesRaw as Record<string, string[]>;

type Override = Partial<
  Pick<
    Product,
    | "price"
    | "compareAt"
    | "stock"
    | "stockBySize"
    | "badge"
    | "name"
    | "tag"
    | "images"
    | "description"
    | "team"
    | "colors"
    | "sizes"
    | "material"
    | "rating"
    | "reviews"
    | "category"
    | "driver"
    | "player"
  >
>;

type Ctx = {
  products: Product[];
  getById: (id: string) => Product | undefined;
  updateProduct: (id: string, patch: Override) => Promise<void>;
  addProduct: (p: Product) => Promise<void>;
  removeProduct: (id: string) => Promise<void>;
  refresh: () => Promise<void>;
  deductStock: (
    items: { id: string; size?: string; qty: number }[],
    options?: { skipRemote?: boolean },
  ) => Promise<void>;
};

const C = createContext<Ctx | null>(null);

const NATURAL_IMG_MAP: Record<string, string[]> = {};
(defaultProductsRaw as any[]).forEach((p) => {
  if (p.id && p.images && p.images.length > 0) {
    NATURAL_IMG_MAP[p.id] = p.images;
  }
});

import { generateProductSlug, slugify } from "./slugify";
import { getMysteryBoxAsProduct } from "./addons";

// Strip third-party sportswear brand names & restricted copy/authentic/original/official claims
const BRAND_NAME_RE = /\b(?:adidas|addidas|nike|puma|new\s+balance|kappa|umbro|macron|castore|joma|hummel|under\s+armour|reebok|asics|mizuno)\b/gi;
function sanitizeCopy(value: string | undefined | null): string {
  if (!value) return "";
  return value
    // Remove "PUMA x " / "x Nike " style collab prefixes
    .replace(/\b(?:adidas|addidas|nike|puma|new\s+balance|kappa|umbro|macron|castore|joma|hummel|under\s+armour|reebok|asics|mizuno)\s*x\s*/gi, "")
    .replace(/\s*x\s*(?:adidas|addidas|nike|puma|new\s+balance|kappa|umbro|macron|castore|joma|hummel|under\s+armour|reebok|asics|mizuno)\b/gi, "")
    .replace(BRAND_NAME_RE, "")
    .replace(/\b1:1\s*master\s*copy\b/gi, "Match-Grade")
    .replace(/\bmaster\s*copy\b/gi, "Match-Grade")
    .replace(/\bfirst\s*copy\b/gi, "Match-Grade")
    .replace(/\b100%\s*(?:authentic|authenticated|official|genuine|original)\b/gi, "Match-Grade")
    .replace(/\b1:1\s*(?:authentic|authenticated|official|genuine|original)\b/gi, "Match-Grade")
    .replace(/\bofficially\s+licensed\s+by\s+[^.]+\./gi, "Designed for dedicated supporters.")
    .replace(/\bofficially\s+licensed\b/gi, "match-grade")
    .replace(/\bofficially\s+inspired\b/gi, "match-inspired")
    .replace(/\bclub-certified\b/gi, "matchday-ready")
    .replace(/\bauthenticity\b/gi, "detail")
    .replace(/\bcertified\b/gi, "tested")
    .replace(/\breplicates?\b/gi, "echoes")
    .replace(/\b(?:authentic|authenticated|official|officially|licensed|genuine|replica|original)\b/gi, "")
    .replace(/\bcopy\b/gi, "")
    .replace(/\b1:1\b/g, "")
    .replace(/\bMatch-Grade\s+Match-Grade\b/gi, "Match-Grade")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([.,!?;:])/g, "$1")
    .replace(/^\s*[-–—·]+\s*/, "")
    .trim();
}

// Helper to map DB row to Product object
function mapDbRowToProduct(r: any): Product {
  const localImgs = NATURAL_IMG_MAP[r.id];
  const uniformImgs = UNIFORM_IMG_MAP[r.id];
  const fallbackImages = (Array.isArray(r.images) && r.images.length > 0)
    ? r.images
    : (localImgs && localImgs.length > 0 && localImgs[0].startsWith("/products/natural"))
      ? localImgs
      : (r.images || []);
  // Prefer normalized 640x800 #f3f2ef studio WebPs when available; keep any extra gallery images after them
  const images = uniformImgs && uniformImgs.length > 0
    ? [...uniformImgs, ...fallbackImages.slice(uniformImgs.length)]
    : fallbackImages;

  const rawName = r.name || "Jersey";
  const name = sanitizeCopy(rawName) || "Jersey";
  const slug = r.slug || generateProductSlug(rawName) || r.id;

  let parsedSizes: string[] = ["S", "M", "L", "XL"];
  if (Array.isArray(r.sizes) && r.sizes.length > 0) {
    parsedSizes = r.sizes;
  } else if (typeof r.sizes === "string" && r.sizes.trim()) {
    parsedSizes = r.sizes.split(",").map((s: string) => s.trim()).filter(Boolean);
  } else if (r.category === "accessories") {
    parsedSizes = [];
  }

  let parsedColors: string[] = ["Default"];
  if (Array.isArray(r.colors) && r.colors.length > 0) {
    parsedColors = r.colors.map((c: string) => sanitizeCopy(c) || c);
  } else if (typeof r.colors === "string" && r.colors.trim()) {
    parsedColors = r.colors.split(",").map((c: string) => sanitizeCopy(c.trim())).filter(Boolean);
  }

  return {
    id: r.id,
    slug: slug,
    name: name,
    category: r.category as Category,
    series: r.series || undefined,
    zone: r.zone || undefined,
    team: r.team,
    driver: r.driver || undefined,
    player: r.player || undefined,
    tag: r.tag,
    price: Number(r.price),
    compareAt: r.compare_at ? Number(r.compare_at) : undefined,
    badge: r.badge || undefined,
    colors: parsedColors,
    sizes: parsedSizes,
    images: images,
    description: r.description ? sanitizeCopy(r.description) : r.description,
    material: r.material,
    rating: Number(r.rating || 5),
    reviews: Number(r.reviews || 0),
    stock: Number(r.stock ?? 0),
    stockBySize: typeof r.stock_by_size === "object" && r.stock_by_size !== null ? r.stock_by_size : undefined,
    hasVideo: r.has_video || false,
    has360: r.has_360 || false,
  };
}

const REMOVED_CATEGORIES = new Set(["f1", "basketball", "accessories"]);
function isAllowedProduct(p: { category?: string } | null | undefined): boolean {
  if (!p?.category) return true;
  return !REMOVED_CATEGORIES.has(p.category.toLowerCase());
}

let cachedRaw = null;
if (typeof window !== "undefined") {
  try {
    const c = localStorage.getItem("veloce_products_cache_v16");
    if (c) cachedRaw = JSON.parse(c);
  } catch (e) {}
}

let LIVE: Product[] = (cachedRaw || defaultProductsRaw as any[])
  .map(mapDbRowToProduct)
  .filter(isAllowedProduct);
let listeners: (() => void)[] = [];

export function getLiveProducts(): Product[] {
  return LIVE;
}
export function getLiveProductBySlug(slug: string): Product | undefined {
  if (!slug) return undefined;
  const s = slug.toLowerCase();
  return LIVE.find(
    (p) =>
      p.id?.toLowerCase() === s ||
      p.slug?.toLowerCase() === s ||
      (p.name && slugify(p.name).toLowerCase() === s)
  );
}
export function getLiveProduct(id: string): Product | undefined {
  if (!id) return undefined;
  const target = id.toLowerCase();
  return LIVE.find(
    (p) =>
      p.id?.toLowerCase() === target ||
      p.slug?.toLowerCase() === target ||
      (p.name && slugify(p.name).toLowerCase() === target)
  );
}

// Helper to map Product object to DB row fields
function mapProductToDbRow(p: Product): any {
  return {
    id: p.id,
    slug: p.slug || generateProductSlug(p.name) || p.id,
    name: p.name,
    category: p.category,
    series: p.series || null,
    zone: p.zone || null,
    team: p.team,
    driver: p.driver || null,
    player: p.player || null,
    tag: p.tag,
    price: p.price,
    compare_at: p.compareAt || null,
    badge: p.badge || null,
    colors: p.colors,
    sizes: p.sizes,
    images: p.images,
    description: p.description,
    material: p.material,
    rating: p.rating,
    reviews: p.reviews,
    stock: p.stock,
    stock_by_size: p.stockBySize || null,
    has_video: p.hasVideo || false,
    has_360: p.has360 || false,
  };
}

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>(LIVE);
  const [loaded, setLoaded] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      const mapped = (data || []).map(mapDbRowToProduct).filter(isAllowedProduct);
      
      const demoProductRaw = defaultProductsRaw.find((p: any) => p.id === "demo-product-1rs");
      if (demoProductRaw && !mapped.some(p => p.id === "demo-product-1rs")) {
        const demo = mapDbRowToProduct(demoProductRaw);
        if (isAllowedProduct(demo)) mapped.push(demo);
      }

      setProducts(mapped);
      LIVE = mapped;
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem("veloce_products_cache_v16", JSON.stringify(mapped));
        } catch (e) {}
      }
      listeners.forEach((l) => l());
    } catch (e) {
      console.error("Failed to load products from Supabase:", e);
    }
  }, []);

  useEffect(() => {
    refresh().then(() => setLoaded(true));

    // Listen for Realtime stock & product updates across the whole site
    const channel = supabase
      .channel("public:products_stock_live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "products" },
        () => {
          refresh();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [refresh]);

  const updateProduct = useCallback(
    async (id: string, patch: Override) => {
      const current = LIVE.find((p) => p.id === id);
      const updatedProduct: Product = {
        ...(current || ({} as Product)),
        ...patch,
        id,
      } as Product;

      // Optimistic update
      setProducts((prev) =>
        prev.map((p) => (p.id === id ? updatedProduct : p))
      );
      LIVE = LIVE.map((p) =>
        p.id === id ? updatedProduct : p
      );
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem("veloce_products_cache_v16", JSON.stringify(LIVE));
        } catch (e) {}
      }
      listeners.forEach((l) => l());

      try {
        const dbPatch: any = {};
        if (patch.name !== undefined) dbPatch.name = patch.name;
        if (patch.price !== undefined) dbPatch.price = patch.price;
        if (patch.compareAt !== undefined) dbPatch.compare_at = patch.compareAt;
        if (patch.stock !== undefined) {
          dbPatch.stock = patch.stock;
          if (patch.stockBySize === undefined) {
            const existing = LIVE.find((p) => p.id === id);
            if (existing && existing.sizes && existing.sizes.length > 0) {
              const res: Record<string, number> = {};
              existing.sizes.forEach((s) => (res[s] = 0));
              for (let i = 0; i < patch.stock; i++) {
                res[existing.sizes[Math.floor(Math.random() * existing.sizes.length)]]++;
              }
              dbPatch.stock_by_size = res;
            }
          }
        }
        if (patch.stockBySize !== undefined) dbPatch.stock_by_size = patch.stockBySize;
        if (patch.badge !== undefined) dbPatch.badge = patch.badge;
        if (patch.tag !== undefined) dbPatch.tag = patch.tag;
        if (patch.images !== undefined) dbPatch.images = patch.images;
        if (patch.description !== undefined) dbPatch.description = patch.description;
        if (patch.team !== undefined) dbPatch.team = patch.team;
        if (patch.colors !== undefined) dbPatch.colors = patch.colors;
        if (patch.sizes !== undefined) dbPatch.sizes = patch.sizes;
        if (patch.material !== undefined) dbPatch.material = patch.material;
        if (patch.rating !== undefined) dbPatch.rating = patch.rating;
        if (patch.reviews !== undefined) dbPatch.reviews = patch.reviews;
        if (patch.category !== undefined) dbPatch.category = patch.category;
        if (patch.driver !== undefined) dbPatch.driver = patch.driver;
        if (patch.player !== undefined) dbPatch.player = patch.player;

        let { data, error } = await supabase.from("products").update(dbPatch).eq("id", id).select();
        if (error && (error.message?.includes("slug") || error.code === "PGRST204" || error.message?.includes("schema cache") || error.message?.includes("column"))) {
          const { slug, has_video, has_360, player, series, zone, ...fallbackPatch } = dbPatch;
          const retry = await supabase.from("products").update(fallbackPatch).eq("id", id).select();
          error = retry.error;
          data = retry.data;
        }

        // If product doesn't exist in DB yet (e.g. default catalog item), upsert the complete row
        if (!error && (!data || data.length === 0)) {
          const fullRow = mapProductToDbRow(updatedProduct);
          const upsertRes = await supabase.from("products").upsert(fullRow, { onConflict: "id" }).select();
          if (upsertRes.error) {
            const { slug, has_video, has_360, player, series, zone, ...fallbackRow } = fullRow;
            const retryUpsert = await supabase.from("products").upsert(fallbackRow, { onConflict: "id" }).select();
            if (retryUpsert.error) {
              error = retryUpsert.error;
            } else {
              error = null;
            }
          }
        }

        if (error) throw new Error(error.message || "Failed to update product");
        refresh(); // Refresh asynchronously to keep UI fast
      } catch (e: any) {
        console.error("Failed to update product in Supabase:", e);
        refresh(); // Revert on failure
        throw e instanceof Error ? e : new Error(e.message || "Failed to update product");
      }
    },
    [refresh],
  );

  const addProduct = useCallback(
    async (p: Product) => {
      // Ensure unique ID
      let candidateId = p.id || generateProductSlug(p.name);
      if (LIVE.some((item) => item.id === candidateId)) {
        let counter = 1;
        candidateId = `${p.id || generateProductSlug(p.name)}-${counter}`;
        while (LIVE.some((item) => item.id === candidateId)) {
          counter++;
          candidateId = `${p.id || generateProductSlug(p.name)}-${counter}`;
        }
      }
      p.id = candidateId;
      p.slug = candidateId;

      // Optimistic update
      setProducts((prev) => [p, ...prev]);
      LIVE = [p, ...LIVE];
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem("veloce_products_cache_v16", JSON.stringify(LIVE));
        } catch (e) {}
      }
      listeners.forEach((l) => l());

      try {
        if (p.stock > 0 && (!p.stockBySize || Object.keys(p.stockBySize).length === 0) && p.sizes && p.sizes.length > 0) {
          const res: Record<string, number> = {};
          p.sizes.forEach((s) => (res[s] = 0));
          for (let i = 0; i < p.stock; i++) {
            res[p.sizes[Math.floor(Math.random() * p.sizes.length)]]++;
          }
          p.stockBySize = res;
        }

        let dbRow = mapProductToDbRow(p);
        let insertRes = await supabase.from("products").insert(dbRow);
        
        // If unique constraint violation (duplicate key on products_pkey), append unique suffix and retry
        let attempts = 0;
        while (insertRes.error && (insertRes.error.code === "23505" || insertRes.error.message?.includes("products_pkey") || insertRes.error.message?.includes("duplicate key")) && attempts < 4) {
          attempts++;
          const newUniqueId = `${candidateId}-${Date.now().toString(36).slice(-4)}${Math.random().toString(36).slice(2, 4)}`;
          p.id = newUniqueId;
          p.slug = newUniqueId;
          dbRow = mapProductToDbRow(p);
          insertRes = await supabase.from("products").insert(dbRow);
        }

        let error = insertRes.error;

        // Resilient fallback if Supabase table lacks optional columns (like slug, has_video, has_360)
        if (error && (error.message?.includes("slug") || error.code === "PGRST204" || error.message?.includes("schema cache") || error.message?.includes("column"))) {
          const { slug, has_video, has_360, player, series, zone, ...fallbackRow } = dbRow;
          const retry = await supabase.from("products").insert(fallbackRow);
          error = retry.error;
        }

        if (error) throw new Error(error.message || "Failed to add product");
        refresh(); // Refresh asynchronously
      } catch (e: any) {
        console.error("Failed to add product to Supabase:", e);
        refresh(); // Revert on failure
        throw e instanceof Error ? e : new Error(e.message || "Failed to add product");
      }
    },
    [refresh],
  );

  const removeProduct = useCallback(
    async (id: string) => {
      // Optimistic update
      setProducts((prev) => prev.filter((p) => p.id !== id));
      LIVE = LIVE.filter((p) => p.id !== id);

      try {
        const { error } = await supabase.from("products").delete().eq("id", id);
        if (error) throw new Error(error.message || "Failed to remove product");
        refresh(); // Refresh asynchronously
      } catch (e: any) {
        console.error("Failed to remove product from Supabase:", e);
        refresh(); // Revert on failure
        throw e instanceof Error ? e : new Error(e.message || "Failed to remove product");
      }
    },
    [refresh],
  );

  const deductStock = useCallback(
    async (
      items: { id: string; size?: string; qty: number }[],
      options?: { skipRemote?: boolean },
    ) => {
      if (!items || items.length === 0) return;

      // Optimistically deduct in memory and update local cache
      setProducts((prev) =>
        prev.map((p) => {
          const matchingItems = items.filter((it) => it.id === p.id);
          if (matchingItems.length === 0) return p;

          const updatedStockBySize = { ...(p.stockBySize || {}) };
          let updatedTotalStock = p.stock;

          matchingItems.forEach((it) => {
            const size = it.size;
            const qty = it.qty || 1;
            if (size) {
              const currentSizeStock =
                updatedStockBySize[size] !== undefined
                  ? updatedStockBySize[size]
                  : updatedTotalStock;
              updatedStockBySize[size] = Math.max(0, currentSizeStock - qty);
            } else {
              updatedTotalStock = Math.max(0, updatedTotalStock - qty);
            }
          });

          if (Object.keys(updatedStockBySize).length > 0) {
            updatedTotalStock = Object.values(updatedStockBySize).reduce((a, b) => a + b, 0);
          }

          return {
            ...p,
            stock: updatedTotalStock,
            stockBySize: updatedStockBySize,
          };
        })
      );

      LIVE = LIVE.map((p) => {
        const matchingItems = items.filter((it) => it.id === p.id);
        if (matchingItems.length === 0) return p;

        const updatedStockBySize = { ...(p.stockBySize || {}) };
        let updatedTotalStock = p.stock;

        matchingItems.forEach((it) => {
          const size = it.size;
          const qty = it.qty || 1;
          if (size) {
            const currentSizeStock =
              updatedStockBySize[size] !== undefined
                ? updatedStockBySize[size]
                : updatedTotalStock;
            updatedStockBySize[size] = Math.max(0, currentSizeStock - qty);
          } else {
            updatedTotalStock = Math.max(0, updatedTotalStock - qty);
          }
        });

        if (Object.keys(updatedStockBySize).length > 0) {
          updatedTotalStock = Object.values(updatedStockBySize).reduce((a, b) => a + b, 0);
        }

        return {
          ...p,
          stock: updatedTotalStock,
          stockBySize: updatedStockBySize,
        };
      });

      listeners.forEach((l) => l());

      // Also persist to localStorage cache immediately
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem("veloce_products_cache_v16", JSON.stringify(LIVE));
        } catch (e) {}
      }

      if (options?.skipRemote) {
        refresh();
        return;
      }

      // Call atomic RPC function in Supabase
      let rpcSucceeded = false;
      try {
        const rpcPayload = items.map((it) => ({
          id: it.id,
          size: it.size || "",
          qty: it.qty || 1,
        }));
        const { error: rpcErr } = await supabase.rpc("deduct_product_stock", {
          p_items: rpcPayload,
        });
        if (!rpcErr) {
          rpcSucceeded = true;
        } else {
          console.log("deductStock RPC note:", rpcErr.message);
        }
      } catch (rpcErr) {
        console.log("deductStock RPC note:", rpcErr);
      }

      // Update directly in Supabase products table ONLY as fallback if RPC failed
      if (!rpcSucceeded) for (const it of items) {
        try {
          const { data: prodData } = await supabase
            .from("products")
            .select("stock, stock_by_size")
            .eq("id", it.id)
            .maybeSingle();

          if (prodData) {
            let currentStockBySize: Record<string, number> = prodData.stock_by_size || {};
            let currentTotalStock = Number(prodData.stock || 0);
            const size = it.size;
            const qty = it.qty || 1;

            if (size) {
              const currentSizeVal =
                currentStockBySize[size] !== undefined
                  ? currentStockBySize[size]
                  : currentTotalStock;
              const newSizeVal = Math.max(0, currentSizeVal - qty);
              currentStockBySize = {
                ...currentStockBySize,
                [size]: newSizeVal,
              };
              currentTotalStock = Object.values(currentStockBySize).reduce((a, b) => a + b, 0);
            } else {
              currentTotalStock = Math.max(0, currentTotalStock - qty);
            }

            await supabase
              .from("products")
              .update({
                stock: currentTotalStock,
                stock_by_size: currentStockBySize,
              })
              .eq("id", it.id);
          }
        } catch (err) {
          // ignore
        }
      }

      refresh();
    },
    [refresh]
  );

  const value: Ctx = {
    products,
    getById: (id) => products.find((p) => p.id === id) || getMysteryBoxAsProduct(id),
    updateProduct,
    addProduct,
    removeProduct,
    refresh,
    deductStock,
  };
  return <C.Provider value={value}>{children}</C.Provider>;
}

export function useCatalog() {
  const v = useContext(C);
  if (!v) throw new Error("useCatalog must be inside CatalogProvider");
  return v;
}

export function useProductsByCategory(cat?: Category): Product[] {
  const { products } = useCatalog();
  if (!cat) return products;
  return products.filter((p) => p.category === cat);
}
