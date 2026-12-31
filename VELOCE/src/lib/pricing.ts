import type { CartItem } from "./store";
import type { Product } from "./catalog";
import { getActiveCurrency, INTL_SHIPPING_INR_BASE } from "./format";
import { getPatchFee, MYSTERY_BOX_PRICE_MAP } from "./addons";

export type CartLine = {
  item: CartItem;
  product: Product;
  freeUnits: number;
  lineSubtotal: number; // pre-discount
  lineDiscount: number; // discount portion
};

export type CartTotals = {
  lines: CartLine[];
  itemCount: number;
  subtotal: number;
  discount: number;
  couponApplied: string | null;
  freeUnits: number;
  shipping: number;
  tax: number;
  total: number;
};

// India GST + shipping (INR)
const GST_RATE = 0;
const FREE_SHIPPING_THRESHOLD = 0;
const STANDARD_SHIPPING = 0;

export type CustomOfferDiscount = {
  code: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
  maxDiscount?: number;
};

export function computeCart(
  cart: CartItem[],
  lookup: (id: string) => Product | undefined,
  couponCode?: string,
  isFirstOrder?: boolean,
  customOffer?: CustomOfferDiscount | null,
  isIndiaOverride?: boolean,
): CartTotals {
  const enriched = cart
    .map((c) => {
      const p = lookup(c.id);
      if (!p) return null;
      const lockedPrice = MYSTERY_BOX_PRICE_MAP[c.id];
      return { item: c, product: lockedPrice ? { ...p, price: lockedPrice } : p };
    })
    .filter((x): x is { item: CartItem; product: Product } => !!x);

  const itemCount = enriched.reduce((a, b) => a + b.item.qty, 0);
  const subtotal = enriched.reduce(
    (a, b) =>
      a +
      (b.product.price + (b.item.customName ? 100 : 0) + getPatchFee(b.item.patch)) *
        b.item.qty,
    0,
  );

  // Check for unique Fortune Spin coupon codes
  let fortuneDiscount = 0;
  let spinFreeShipping = false;
  try {
    const savedPrize = localStorage.getItem("veloce_last_prize");
    if (savedPrize) {
      const prize = JSON.parse(savedPrize);
      if (prize.code === couponCode) {
        if (prize.label === "10% OFF") fortuneDiscount = 0.1;
        else if (prize.label === "15% OFF") fortuneDiscount = 0.15;
        else if (prize.label === "20% OFF") fortuneDiscount = 0.2;
        else if (prize.label === "30% OFF") fortuneDiscount = 0.3;
        else if (prize.label === "40% OFF") fortuneDiscount = 0.4;
        else if (prize.label === "FREE SHIP") spinFreeShipping = true;
      }
    }
  } catch (e) {}

  const freeCountByKey = new Map<string, number>();

  let discount = 0;
  let couponApplied: string | null = null;
  const normalizedCode = couponCode?.trim().toUpperCase();
  const customOfferMatches = Boolean(
    customOffer &&
      customOffer.discountValue > 0 &&
      (!normalizedCode || normalizedCode === customOffer.code.trim().toUpperCase()),
  );

  if (customOfferMatches && customOffer) {
    if (customOffer.discountType === "percentage") {
      const pctDiscount = Math.round(subtotal * (customOffer.discountValue / 100));
      discount =
        customOffer.maxDiscount && customOffer.maxDiscount > 0
          ? Math.min(subtotal, pctDiscount, customOffer.maxDiscount)
          : Math.min(subtotal, pctDiscount);
    } else {
      discount = Math.min(subtotal, Math.round(customOffer.discountValue));
    }
    couponApplied = customOffer.code.trim().toUpperCase() || normalizedCode || "OFFER";
    freeCountByKey.clear();
  } else if (couponCode?.startsWith("VEL-699-")) {
    discount = Math.min(subtotal, 699);
    couponApplied = couponCode;
    freeCountByKey.clear();
  } else if (couponCode === "FIRST50" && isFirstOrder) {
    discount = subtotal * 0.5;
    couponApplied = "FIRST50";
    freeCountByKey.clear();
  } else if (fortuneDiscount > 0) {
    discount = Math.round(subtotal * fortuneDiscount);
    couponApplied = couponCode!;
    freeCountByKey.clear();
  } else if (spinFreeShipping && couponCode) {
    couponApplied = couponCode;
    freeCountByKey.clear();
  } else {
    freeCountByKey.clear();
  }

  const lines: CartLine[] = enriched.map(({ item, product }) => {
    const k = `${item.id}|${item.size}|${item.color}`;
    const freeUnits = freeCountByKey.get(k) ?? 0;
    const unitPrice = product.price + (item.customName ? 100 : 0) + getPatchFee(item.patch);
    const lineSubtotal = unitPrice * item.qty;

    let lineDiscount = 0;
    if (customOfferMatches) {
      lineDiscount = subtotal > 0 ? Math.round((lineSubtotal / subtotal) * discount) : 0;
    } else if (couponApplied === "FIRST50") lineDiscount = lineSubtotal * 0.5;
    else if (couponApplied?.startsWith("VEL-699-")) {
      lineDiscount = subtotal > 0 ? (lineSubtotal / subtotal) * Math.min(subtotal, 699) : 0;
    }
    else if (fortuneDiscount > 0) lineDiscount = Math.round(lineSubtotal * fortuneDiscount);
    else lineDiscount = unitPrice * freeUnits;
    
    return { item, product, freeUnits, lineSubtotal, lineDiscount };
  });

  const appliedFreeUnits = Array.from(freeCountByKey.values()).reduce((a, b) => a + b, 0);
  const afterDiscount = Math.max(0, subtotal - discount);
  const isIndiaRegion =
    isIndiaOverride !== undefined ? isIndiaOverride : getActiveCurrency().code === "INR";
  // Free shipping across India only; flat $2 USD equivalent shipping for all other countries
  const shipping =
    subtotal === 0
      ? 0
      : isIndiaRegion
        ? 0
        : spinFreeShipping
          ? 0
          : Math.round(INTL_SHIPPING_INR_BASE);
  const tax = Math.round(afterDiscount * GST_RATE);
  const total = afterDiscount + shipping + tax;

  return {
    lines,
    itemCount,
    subtotal,
    discount,
    couponApplied,
    freeUnits: appliedFreeUnits,
    shipping,
    tax,
    total,
  };
}

export const PRICING = { GST_RATE, FREE_SHIPPING_THRESHOLD, STANDARD_SHIPPING };
