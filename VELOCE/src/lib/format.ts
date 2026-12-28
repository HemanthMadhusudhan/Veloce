export type CurrencyCode = "INR" | "USD" | "GBP" | "EUR" | "AED" | "AUD" | "CAD";

export type CurrencyConfig = {
  code: CurrencyCode;
  locale: string;
  rateFromINR: number;
  decimals: number;
  priceMultiplier: number; // 1 for India, 2 (2x) for all other countries
};

/** Base INR equivalent of $2.00 USD flat international shipping (2 / 0.012) */
export const INTL_SHIPPING_USD = 2;
export const INTL_SHIPPING_INR_BASE = INTL_SHIPPING_USD / 0.012;

let activeCurrency: CurrencyConfig = {
  code: "INR",
  locale: "en-IN",
  rateFromINR: 1,
  decimals: 0,
  priceMultiplier: 1,
};

const formatters = new Map<string, Intl.NumberFormat>();

function getFormatter(cfg: CurrencyConfig): Intl.NumberFormat {
  const key = `${cfg.locale}|${cfg.code}|${cfg.decimals}`;
  let fmt = formatters.get(key);
  if (!fmt) {
    fmt = new Intl.NumberFormat(cfg.locale, {
      style: "currency",
      currency: cfg.code,
      minimumFractionDigits: cfg.decimals,
      maximumFractionDigits: cfg.decimals,
    });
    formatters.set(key, fmt);
  }
  return fmt;
}

export function setActiveCurrency(cfg: CurrencyConfig) {
  activeCurrency = cfg;
}

export function getActiveCurrency(): CurrencyConfig {
  return activeCurrency;
}

/**
 * Formats a base INR product price in the user's active region currency.
 * - India (INR): exact base price (1x)
 * - All other countries: 2x markup converted to local currency
 */
export function formatINR(n: number): string {
  const safe = Number.isFinite(n) ? n : 0;
  if (activeCurrency.code === "INR") {
    return getFormatter(activeCurrency).format(Math.round(safe));
  }
  const converted = safe * activeCurrency.priceMultiplier * activeCurrency.rateFromINR;
  const rounded = Math.max(0, Math.round(converted * 100) / 100);
  return getFormatter(activeCurrency).format(rounded);
}

/**
 * Formats a flat INR-equivalent amount (such as $2 international shipping)
 * WITHOUT applying the 200% product markup.
 */
export function formatFlatShippingINR(n: number): string {
  const safe = Number.isFinite(n) ? n : 0;
  if (activeCurrency.code === "INR") {
    return getFormatter(activeCurrency).format(Math.round(safe));
  }
  const converted = safe * activeCurrency.rateFromINR;
  const rounded = Math.max(0, Math.round(converted * 100) / 100);
  return getFormatter(activeCurrency).format(rounded);
}

/**
 * Formats an order total that mixes marked-up product INR (subtotal - discounts)
 * with flat international shipping INR (NOT multiplied by 2x).
 */
export function formatOrderTotal(totalWithShippingINR: number, shippingINR: number): string {
  const safeTotal = Number.isFinite(totalWithShippingINR) ? totalWithShippingINR : 0;
  const safeShip = Number.isFinite(shippingINR) ? shippingINR : 0;
  if (activeCurrency.code === "INR") {
    return getFormatter(activeCurrency).format(Math.round(Math.max(0, safeTotal)));
  }
  const productPart = Math.max(0, safeTotal - safeShip);
  const converted =
    productPart * activeCurrency.priceMultiplier * activeCurrency.rateFromINR +
    safeShip * activeCurrency.rateFromINR;
  const rounded = Math.max(0, Math.round(converted * 100) / 100);
  return getFormatter(activeCurrency).format(rounded);
}

export function formatOrderId(id: string): string {
  if (!id) return "";
  return `VEL-${id.substring(0, 5).toUpperCase()}`;
}
