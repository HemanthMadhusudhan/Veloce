import { useEffect } from "react";
import { useLocation } from "@tanstack/react-router";

declare global {
  interface Window {
    dataLayer?: any[];
    gtag?: (...args: any[]) => void;
    fbq?: any;
    _fbq?: any;
    clarity?: (...args: any[]) => void;
  }
}

const GA4_ID = (import.meta.env.VITE_GA4_MEASUREMENT_ID || "").trim();
const META_PIXEL_ID = (import.meta.env.VITE_META_PIXEL_ID || "").trim();
const CLARITY_ID = (import.meta.env.VITE_CLARITY_PROJECT_ID || "").trim();

let initialized = false;

function initGa4(id: string) {
  if (!id || document.getElementById("veloce-ga4")) return;
  const s = document.createElement("script");
  s.id = "veloce-ga4";
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  document.head.appendChild(s);

  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    window.dataLayer!.push(arguments);
  };
  window.gtag("js", new Date());
  window.gtag("config", id, { send_page_view: false });
}

function initMetaPixel(id: string) {
  if (!id || document.getElementById("veloce-meta-pixel")) return;
  const fbq: any = function () {
    fbq.callMethod ? fbq.callMethod.apply(fbq, arguments) : fbq.queue.push(arguments);
  };
  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = "2.0";
  fbq.queue = [];
  window.fbq = fbq;
  window._fbq = fbq;

  const s = document.createElement("script");
  s.id = "veloce-meta-pixel";
  s.async = true;
  s.src = "https://connect.facebook.net/en_US/fbevents.js";
  document.head.appendChild(s);

  window.fbq("init", id);
}

function initClarity(id: string) {
  if (!id || document.getElementById("veloce-clarity")) return;
  window.clarity =
    window.clarity ||
    function () {
      ((window.clarity as any).q = (window.clarity as any).q || []).push(arguments);
    };
  const s = document.createElement("script");
  s.id = "veloce-clarity";
  s.async = true;
  s.src = `https://www.clarity.ms/tag/${encodeURIComponent(id)}`;
  document.head.appendChild(s);
}

/**
 * Env-gated analytics loader for GA4, Meta Pixel, and Microsoft Clarity.
 * Zero scripts load until VITE_GA4_MEASUREMENT_ID / VITE_META_PIXEL_ID / VITE_CLARITY_PROJECT_ID are configured.
 */
export function AnalyticsScripts() {
  const location = useLocation();

  useEffect(() => {
    if (typeof window === "undefined" || initialized) return;
    initialized = true;
    if (/^G-[A-Z0-9]+$/i.test(GA4_ID)) initGa4(GA4_ID);
    if (/^\d{8,20}$/.test(META_PIXEL_ID)) initMetaPixel(META_PIXEL_ID);
    if (/^[a-z0-9]{6,20}$/i.test(CLARITY_ID)) initClarity(CLARITY_ID);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const path = location.pathname + (location.searchStr || "");
    if (window.gtag && GA4_ID) {
      window.gtag("event", "page_view", { page_path: path });
    }
    if (window.fbq && META_PIXEL_ID) {
      window.fbq("track", "PageView");
    }
  }, [location.pathname, location.searchStr]);

  return null;
}

export function trackViewContent(p: { id: string; name: string; price: number; category?: string }) {
  if (typeof window === "undefined") return;
  window.gtag?.("event", "view_item", {
    currency: "INR",
    value: p.price,
    items: [{ item_id: p.id, item_name: p.name, item_category: p.category, price: p.price }],
  });
  window.fbq?.("track", "ViewContent", {
    content_ids: [p.id],
    content_name: p.name,
    content_type: "product",
    value: p.price,
    currency: "INR",
  });
}

export function trackAddToCart(p: {
  id: string;
  name: string;
  price: number;
  qty: number;
  category?: string;
}) {
  if (typeof window === "undefined") return;
  window.gtag?.("event", "add_to_cart", {
    currency: "INR",
    value: p.price * p.qty,
    items: [
      { item_id: p.id, item_name: p.name, item_category: p.category, price: p.price, quantity: p.qty },
    ],
  });
  window.fbq?.("track", "AddToCart", {
    content_ids: [p.id],
    content_name: p.name,
    content_type: "product",
    value: p.price * p.qty,
    currency: "INR",
  });
}

export function trackBeginCheckout(valueInr: number, itemCount: number) {
  if (typeof window === "undefined") return;
  window.gtag?.("event", "begin_checkout", { currency: "INR", value: valueInr, num_items: itemCount });
  window.fbq?.("track", "InitiateCheckout", {
    value: valueInr,
    currency: "INR",
    num_items: itemCount,
  });
}

export function trackPurchase(orderId: string, valueInr: number, itemCount: number) {
  if (typeof window === "undefined") return;
  window.gtag?.("event", "purchase", {
    transaction_id: orderId,
    currency: "INR",
    value: valueInr,
    num_items: itemCount,
  });
  window.fbq?.("track", "Purchase", {
    value: valueInr,
    currency: "INR",
    num_items: itemCount,
  });
}
