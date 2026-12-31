import { createServerFn } from "@tanstack/react-start";
import { findFestivalCoupon, type FestivalGlobalOverride } from "./festivals";
import { getPatchFee, MYSTERY_BOX_PRICE_MAP } from "./addons";

export type SpinTokenPayload = {
  code: string;
  label: string;
  percent: number;
  exp: number;
  sig: string;
};

export type CartItemPricingInput = {
  id: string;
  qty: number;
  customName?: string;
  patch?: string;
};

export type ServerOrderMode = "prepaid" | "cod" | "wallet_split" | "crypto" | "wallet_topup";

const CUSTOM_PRINT_INR = 100;
const COD_ADVANCE_INR = 80;
const PREPAID_DISCOUNT_RATE = 0.05; // 5% prepaid discount
const INTL_SHIPPING_INR = 167; // ~$2 USD equivalent base

const SPIN_PRIZES = [
  { label: "10% OFF", percent: 10, color: "#111111", textColor: "#FFFFFF", weight: 30 },
  { label: "20% OFF", percent: 20, color: "#FFFFFF", textColor: "#111111", weight: 30 },
  { label: "30% OFF", percent: 30, color: "#111111", textColor: "#FFFFFF", weight: 5 },
  { label: "40% OFF", percent: 40, color: "#FFFFFF", textColor: "#111111", weight: 1 },
  { label: "15% OFF", percent: 15, color: "#111111", textColor: "#FFFFFF", weight: 14 },
  { label: "NO LUCK", percent: 0, color: "#FFFFFF", textColor: "#111111", weight: 20 },
];

function getEnvVar(viteKey: string, serverKey: string): string {
  const proc = (typeof process !== "undefined" ? process.env : {}) || {};
  const metaEnv = (typeof import.meta !== "undefined" ? (import.meta as any).env : {}) || {};
  return String(proc[serverKey] || metaEnv[serverKey] || metaEnv[viteKey] || "").trim();
}

function getSigningSecret(): string {
  return (
    getEnvVar("VELOCE_SIGNING_SECRET", "VELOCE_SIGNING_SECRET") ||
    getEnvVar("RAZORPAY_KEY_SECRET", "RAZORPAY_KEY_SECRET")
  );
}

export function getSupabaseServerConfig(): {
  url: string;
  key: string;
  anonKey: string;
  isServiceRole: boolean;
} {
  const url = getEnvVar("VITE_SUPABASE_URL", "SUPABASE_URL").replace(/\/+$/, "");
  const serviceKey = getEnvVar("SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_SERVICE_ROLE_KEY");
  const anonKey = getEnvVar("VITE_SUPABASE_ANON_KEY", "SUPABASE_ANON_KEY");
  if (serviceKey) return { url, key: serviceKey, anonKey: anonKey || serviceKey, isServiceRole: true };
  return { url, key: anonKey, anonKey, isServiceRole: false };
}

function bytesToHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function hmacSignHex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return bytesToHex(sig);
}

async function hmacVerifyHex(secret: string, message: string, sigHex: string): Promise<boolean> {
  if (!secret || !/^[0-9a-f]{64}$/i.test(sigHex)) return false;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );
  const pairs = sigHex.match(/[\da-f]{2}/gi);
  if (!pairs || pairs.length !== 32) return false;
  const sigBuf = new Uint8Array(pairs.map((h) => parseInt(h, 16)));
  return crypto.subtle.verify("HMAC", key, sigBuf, enc.encode(message));
}

export async function verifySpinToken(token?: SpinTokenPayload | null): Promise<number> {
  if (!token || !token.code || !token.sig) return 0;
  const pct = Number(token.percent);
  const exp = Number(token.exp);
  if (!Number.isFinite(pct) || pct <= 0 || pct > 40) return 0;
  if (!Number.isFinite(exp) || Date.now() > exp) return 0;
  const secret = getSigningSecret();
  if (!secret) return 0;
  const msg = `${token.code}|${pct}|${exp}`;
  const valid = await hmacVerifyHex(secret, msg, token.sig);
  return valid ? pct : 0;
}

export const spinFortuneWheel = createServerFn({ method: "POST" }).handler(async () => {
  const totalWeight = SPIN_PRIZES.reduce((sum, p) => sum + p.weight, 0);
  const randBytes = new Uint32Array(1);
  crypto.getRandomValues(randBytes);
  let randomVal = (randBytes[0] / 0xffffffff) * totalWeight;
  let winIndex = 0;
  for (let i = 0; i < SPIN_PRIZES.length; i++) {
    randomVal -= SPIN_PRIZES[i].weight;
    if (randomVal <= 0) {
      winIndex = i;
      break;
    }
  }

  const chosen = SPIN_PRIZES[winIndex];
  if (chosen.percent <= 0) {
    return {
      winIndex,
      label: chosen.label,
      code: "NONE",
      percent: 0,
      exp: 0,
      sig: "",
    };
  }

  const codeBytes = new Uint8Array(4);
  crypto.getRandomValues(codeBytes);
  const code =
    "VL-" +
    Array.from(codeBytes)
      .map((b) => b.toString(36).toUpperCase().padStart(2, "0"))
      .join("")
      .slice(0, 6);
  const exp = Date.now() + 24 * 60 * 60 * 1000;
  const secret = getSigningSecret();
  const sig = secret ? await hmacSignHex(secret, `${code}|${chosen.percent}|${exp}`) : "";

  return {
    winIndex,
    label: chosen.label,
    code,
    percent: chosen.percent,
    exp,
    sig,
  };
});

async function fetchSiteSetting<T>(url: string, key: string, settingKey: string): Promise<T | null> {
  try {
    const res = await fetch(
      `${url}/rest/v1/site_settings?key=eq.${encodeURIComponent(settingKey)}&select=value&limit=1`,
      { headers: { apikey: key, Authorization: `Bearer ${key}` } },
    );
    if (!res.ok) return null;
    const rows = await res.json();
    return Array.isArray(rows) && rows[0] ? (rows[0].value as T) : null;
  } catch {
    return null;
  }
}

async function fetchVerifiedUser(
  url: string,
  anonOrServiceKey: string,
  accessToken?: string,
): Promise<{ id: string; email?: string } | null> {
  if (!accessToken || !url || !anonOrServiceKey) return null;
  try {
    const res = await fetch(`${url}/auth/v1/user`, {
      headers: {
        apikey: anonOrServiceKey,
        Authorization: `Bearer ${accessToken}`,
      },
    });
    if (!res.ok) return null;
    const user = await res.json();
    return user?.id ? { id: String(user.id), email: user.email ? String(user.email) : undefined } : null;
  } catch {
    return null;
  }
}

export async function computeServerOrderPricing(params: {
  items: CartItemPricingInput[];
  couponCode?: string;
  isIndia: boolean;
  mode: ServerOrderMode;
  accessToken?: string;
  spinToken?: SpinTokenPayload | null;
}): Promise<{
  subtotal: number;
  discount: number;
  prepaidDiscount: number;
  shipping: number;
  totalBeforeWallet: number;
  walletUsed: number;
  payableInr: number;
  hasCustomOffer: boolean;
  userId: string | null;
}> {
  const { url, key, anonKey } = getSupabaseServerConfig();
  if (!url || !key) {
    throw new Error("Database configuration missing on server");
  }

  if (!Array.isArray(params.items) || params.items.length === 0) {
    throw new Error("Cart is empty");
  }

  const sanitizedItems = params.items.slice(0, 50).map((it) => {
    const id = String(it.id || "").trim();
    const qty = Math.floor(Number(it.qty) || 0);
    if (!id || qty < 1 || qty > 50) {
      throw new Error("Invalid cart item");
    }
    return {
      id,
      qty,
      customName: it.customName ? String(it.customName).trim().slice(0, 24) : "",
      patch: it.patch ? String(it.patch).trim().slice(0, 60) : "",
    };
  });

  const dbIds = Array.from(
    new Set(sanitizedItems.map((i) => i.id).filter((id) => !MYSTERY_BOX_PRICE_MAP[id])),
  );
  const priceMap = new Map<string, number>();
  for (const [boxId, boxPrice] of Object.entries(MYSTERY_BOX_PRICE_MAP)) {
    priceMap.set(boxId, boxPrice);
  }
  if (dbIds.length > 0) {
    const inList = dbIds.map((id) => `"${encodeURIComponent(id)}"`).join(",");
    const prodRes = await fetch(
      `${url}/rest/v1/products?select=id,price&id=in.(${inList})`,
      { headers: { apikey: key, Authorization: `Bearer ${key}` } },
    );
    if (!prodRes.ok) {
      throw new Error("Could not verify product prices on server");
    }
    const prodRows: { id: string; price: number }[] = await prodRes.json();
    for (const r of prodRows) {
      priceMap.set(String(r.id), Number(r.price));
    }
  }

  let subtotal = 0;
  for (const item of sanitizedItems) {
    const unitPrice = priceMap.get(item.id);
    if (!Number.isFinite(unitPrice) || (unitPrice ?? 0) <= 0) {
      throw new Error("One or more products could not be verified");
    }
    subtotal += (unitPrice! + (item.customName ? CUSTOM_PRINT_INR : 0) + getPatchFee(item.patch)) * item.qty;
  }

  const verifiedUser = await fetchVerifiedUser(url, anonKey, params.accessToken);
  const userId = verifiedUser?.id ?? null;

  let discount = 0;
  let hasCustomOffer = false;
  const code = String(params.couponCode || "").trim().toUpperCase();

  if (code) {
    const now = Date.now();
    // 1. Admin-configured sales_offers in site_settings
    const salesOffers = await fetchSiteSetting<any[]>(url, key, "sales_offers");
    const matchedOffer = Array.isArray(salesOffers)
      ? salesOffers.find((o) => {
          if (!o || o.enabled === false || !o.hasCoupon) return false;
          if (String(o.couponCode || "").trim().toUpperCase() !== code) return false;
          if (o.startsAt && now < Number(o.startsAt)) return false;
          if (o.endsAt && now > Number(o.endsAt)) return false;
          if (o.prepaidOnly && params.mode === "cod") return false;
          if (o.minOrderValue && subtotal < Number(o.minOrderValue)) return false;
          return true;
        })
      : null;

    if (matchedOffer) {
      let alreadyUsed = false;
      if (matchedOffer.oncePerAccount && userId && params.accessToken) {
        try {
          const ordRes = await fetch(
            `${url}/rest/v1/orders?user_id=eq.${encodeURIComponent(userId)}&status=neq.cancelled&select=payment,customer`,
            {
              headers: {
                apikey: anonKey,
                Authorization: `Bearer ${params.accessToken}`,
              },
            },
          );
          if (ordRes.ok) {
            const ordRows: any[] = await ordRes.json();
            alreadyUsed = ordRows.some(
              (o) =>
                String(o?.payment?.coupon || o?.customer?.coupon || "")
                  .trim()
                  .toUpperCase() === code,
            );
          }
        } catch {}
      }
      if (!alreadyUsed) {
        hasCustomOffer = true;
        if (matchedOffer.discountType === "fixed") {
          discount = Math.min(subtotal, Math.round(Number(matchedOffer.discountValue) || 0));
        } else {
          const pct = Math.max(0, Math.min(90, Number(matchedOffer.discountValue) || 0));
          const raw = Math.round(subtotal * (pct / 100));
          const maxD = Number(matchedOffer.maxDiscount) || 0;
          discount = maxD > 0 ? Math.min(subtotal, raw, maxD) : Math.min(subtotal, raw);
        }
      }
    } else {
      // 2. Active 7-day Festival coupon (global override or automatic schedule)
      const override = await fetchSiteSetting<FestivalGlobalOverride>(url, key, "festival_override");
      const fest = findFestivalCoupon(code, now, params.isIndia, override);
      if (fest.valid && fest.discountPercent) {
        hasCustomOffer = true;
        discount = Math.min(subtotal, Math.round(subtotal * (fest.discountPercent / 100)));
      } else if (code.startsWith("VEL-699-")) {
        // 3. One-time coupon table check
        const cRes = await fetch(
          `${url}/rest/v1/one_time_coupons?code=eq.${encodeURIComponent(code)}&select=code,is_used&limit=1`,
          { headers: { apikey: key, Authorization: `Bearer ${key}` } },
        );
        if (cRes.ok) {
          const cRows: any[] = await cRes.json();
          if (cRows[0] && cRows[0].is_used === false) {
            discount = Math.min(subtotal, 699);
          }
        }
      } else if (code === "FIRST50" && userId && params.accessToken) {
        // 4. First order check against DB
        const ordRes = await fetch(
          `${url}/rest/v1/orders?user_id=eq.${encodeURIComponent(userId)}&select=id&limit=1`,
          {
            headers: {
              apikey: anonKey,
              Authorization: `Bearer ${params.accessToken}`,
            },
          },
        );
        if (ordRes.ok) {
          const ordRows: any[] = await ordRes.json();
          if (Array.isArray(ordRows) && ordRows.length === 0) {
            discount = Math.round(subtotal * 0.5);
          }
        }
      } else if (params.spinToken && params.spinToken.code.toUpperCase() === code) {
        // 5. Server-signed Fortune Wheel spin token
        const verifiedPct = await verifySpinToken(params.spinToken);
        if (verifiedPct > 0) {
          discount = Math.round(subtotal * (verifiedPct / 100));
        }
      }
    }
  }

  const afterDiscount = Math.max(0, subtotal - discount);
  const shipping = params.isIndia ? 0 : INTL_SHIPPING_INR;
  const total = afterDiscount + shipping;
  const prepaidDiscount =
    params.mode === "prepaid" && !hasCustomOffer
      ? Math.round((subtotal - discount) * PREPAID_DISCOUNT_RATE)
      : 0;
  const totalBeforeWallet = Math.max(0, total - prepaidDiscount);

  let walletUsed = 0;
  if (params.mode === "wallet_split") {
    if (!userId || !params.accessToken) {
      throw new Error("Please sign in to pay with your Veloce Wallet");
    }
    const wRes = await fetch(
      `${url}/rest/v1/users?id=eq.${encodeURIComponent(userId)}&select=wallet_balance&limit=1`,
      {
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${params.accessToken}`,
        },
      },
    );
    if (!wRes.ok) {
      throw new Error("Could not verify wallet balance");
    }
    const wRows: any[] = await wRes.json();
    const dbWallet = Math.max(0, Number(wRows?.[0]?.wallet_balance) || 0);
    walletUsed = Math.min(dbWallet, totalBeforeWallet);
  }

  const payableInr =
    params.mode === "cod"
      ? COD_ADVANCE_INR
      : Math.max(0, totalBeforeWallet - walletUsed);

  return {
    subtotal,
    discount,
    prepaidDiscount,
    shipping,
    totalBeforeWallet,
    walletUsed,
    payableInr,
    hasCustomOffer,
    userId,
  };
}

export const createRazorpayOrder = createServerFn({ method: "POST" })
  .validator(
    (data: {
      mode: ServerOrderMode;
      items?: CartItemPricingInput[];
      topupAmountInr?: number;
      couponCode?: string;
      isIndia?: boolean;
      accessToken?: string;
      spinToken?: SpinTokenPayload | null;
      receipt?: string;
    }) => data,
  )
  .handler(async ({ data }) => {
    const isIndia = data.isIndia !== false;
    if (!isIndia) {
      throw new Error("Razorpay checkout is only available for India orders");
    }

    const mode: ServerOrderMode =
      data.mode === "cod" || data.mode === "wallet_split" || data.mode === "wallet_topup"
        ? data.mode
        : "prepaid";

    let amountPaise = 0;
    let prepaidDiscount = 0;
    let discount = 0;
    let walletUsed = 0;
    let notes: Record<string, string> = { purpose: mode };

    if (mode === "wallet_topup") {
      const { url, anonKey } = getSupabaseServerConfig();
      const verifiedUser = await fetchVerifiedUser(url, anonKey, data.accessToken);
      if (!verifiedUser) {
        throw new Error("Please sign in to add money to your wallet");
      }
      const amtInr = Math.floor(Number(data.topupAmountInr) || 0);
      if (!Number.isFinite(amtInr) || amtInr < 1 || amtInr > 5000) {
        throw new Error("Wallet top-up amount must be between ₹1 and ₹5,000");
      }
      const wRes = await fetch(
        `${url}/rest/v1/users?id=eq.${encodeURIComponent(verifiedUser.id)}&select=wallet_balance&limit=1`,
        {
          headers: {
            apikey: anonKey,
            Authorization: `Bearer ${data.accessToken}`,
          },
        },
      );
      if (wRes.ok) {
        const wRows: any[] = await wRes.json();
        const curBal = Math.max(0, Number(wRows?.[0]?.wallet_balance) || 0);
        if (curBal + amtInr > 5000) {
          throw new Error("Maximum wallet balance allowed is ₹5,000");
        }
      }
      amountPaise = amtInr * 100;
      notes = { purpose: "wallet_topup", user_id: verifiedUser.id };
    } else {
      const pricing = await computeServerOrderPricing({
        items: data.items || [],
        couponCode: data.couponCode,
        isIndia: true,
        mode,
        accessToken: data.accessToken,
        spinToken: data.spinToken,
      });
      amountPaise = Math.round(pricing.payableInr * 100);
      prepaidDiscount = pricing.prepaidDiscount;
      discount = pricing.discount;
      walletUsed = pricing.walletUsed;
      if (pricing.userId) {
        notes.user_id = pricing.userId;
      }
    }

    if (!Number.isFinite(amountPaise) || amountPaise < 100) {
      throw new Error("Invalid payable order amount");
    }

    const receipt = String(data.receipt || `rcpt_${Date.now().toString(36)}`).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40);

    const keyId = getEnvVar("VITE_RAZORPAY_KEY_ID", "RAZORPAY_KEY_ID");
    const keySecret = getEnvVar("RAZORPAY_KEY_SECRET", "RAZORPAY_KEY_SECRET");

    if (!keyId || !keySecret) {
      throw new Error("Payment gateway is not configured on the server");
    }

    const auth = btoa(`${keyId}:${keySecret}`);

    const res = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${auth}`,
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: "INR",
        receipt,
        notes,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error("Razorpay API Error:", errText);
      throw new Error("Failed to initialize payment order on server");
    }

    const order = await res.json();
    if (!order?.id) {
      throw new Error("Invalid response from payment gateway");
    }

    return {
      order_id: String(order.id),
      amount: Number(order.amount),
      currency: String(order.currency),
      prepaidDiscount,
      discount,
      walletUsed,
    };
  });

export const verifyRazorpayPayment = createServerFn({ method: "POST" })
  .validator(
    (data: {
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature: string;
      expectedAmountPaise: number;
    }) => data,
  )
  .handler(async ({ data }) => {
    const orderId = String(data.razorpay_order_id || "").trim();
    const paymentId = String(data.razorpay_payment_id || "").trim();
    const signature = String(data.razorpay_signature || "").trim();
    const expectedAmountPaise = Math.round(Number(data.expectedAmountPaise));

    if (!orderId || !paymentId || !/^[0-9a-f]{64}$/i.test(signature)) {
      throw new Error("Invalid payment verification payload");
    }
    if (!Number.isFinite(expectedAmountPaise) || expectedAmountPaise < 100) {
      throw new Error("Invalid expected payment amount");
    }

    const keyId = getEnvVar("VITE_RAZORPAY_KEY_ID", "RAZORPAY_KEY_ID");
    const keySecret = getEnvVar("RAZORPAY_KEY_SECRET", "RAZORPAY_KEY_SECRET");

    if (!keyId || !keySecret) {
      throw new Error("Razorpay credentials missing on server");
    }

    // 1. Constant-time HMAC-SHA256 signature verification
    const body = `${orderId}|${paymentId}`;
    const isValid = await hmacVerifyHex(keySecret, body, signature);
    if (!isValid) {
      throw new Error("Payment signature mismatch");
    }

    // 2. FAIL-CLOSED: verify both order amount and payment status/amount directly with Razorpay API
    const auth = btoa(`${keyId}:${keySecret}`);
    const [orderRes, payRes] = await Promise.all([
      fetch(`https://api.razorpay.com/v1/orders/${encodeURIComponent(orderId)}`, {
        headers: { Authorization: `Basic ${auth}` },
      }),
      fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`, {
        headers: { Authorization: `Basic ${auth}` },
      }),
    ]);

    if (!orderRes.ok || !payRes.ok) {
      throw new Error("Could not confirm payment status with gateway");
    }

    const rzpOrder = await orderRes.json();
    const pay = await payRes.json();

    if (pay.order_id !== orderId) {
      throw new Error("Payment order mismatch");
    }
    if (pay.status !== "captured" && pay.status !== "authorized") {
      throw new Error("Payment is not completed");
    }
    const authoritativeAmount = Math.round(Number(rzpOrder.amount));
    if (
      !Number.isFinite(authoritativeAmount) ||
      Math.round(Number(pay.amount)) < authoritativeAmount ||
      authoritativeAmount < expectedAmountPaise
    ) {
      throw new Error("Paid amount does not match order total");
    }

    return {
      success: true,
      verified: true,
      paymentId,
      orderId,
      amountPaise: authoritativeAmount,
    };
  });

export const creditVerifiedWalletTopup = createServerFn({ method: "POST" })
  .validator(
    (data: {
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature: string;
      accessToken: string;
    }) => data,
  )
  .handler(async ({ data }) => {
    const orderId = String(data.razorpay_order_id || "").trim();
    const paymentId = String(data.razorpay_payment_id || "").trim();
    const signature = String(data.razorpay_signature || "").trim();
    if (!orderId || !paymentId || !/^[0-9a-f]{64}$/i.test(signature)) {
      throw new Error("Invalid payment verification payload");
    }

    const { url, key, anonKey, isServiceRole } = getSupabaseServerConfig();
    const keyId = getEnvVar("VITE_RAZORPAY_KEY_ID", "RAZORPAY_KEY_ID");
    const keySecret = getEnvVar("RAZORPAY_KEY_SECRET", "RAZORPAY_KEY_SECRET");
    if (!keyId || !keySecret) {
      throw new Error("Razorpay credentials missing on server");
    }

    const caller = await fetchVerifiedUser(url, anonKey, data.accessToken);
    if (!caller) {
      throw new Error("Authentication required");
    }

    const isValid = await hmacVerifyHex(keySecret, `${orderId}|${paymentId}`, signature);
    if (!isValid) {
      throw new Error("Payment signature mismatch");
    }

    const auth = btoa(`${keyId}:${keySecret}`);
    const [orderRes, payRes] = await Promise.all([
      fetch(`https://api.razorpay.com/v1/orders/${encodeURIComponent(orderId)}`, {
        headers: { Authorization: `Basic ${auth}` },
      }),
      fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`, {
        headers: { Authorization: `Basic ${auth}` },
      }),
    ]);
    if (!orderRes.ok || !payRes.ok) {
      throw new Error("Could not verify top-up payment with gateway");
    }

    const rzpOrder = await orderRes.json();
    const pay = await payRes.json();

    if (
      pay.order_id !== orderId ||
      (pay.status !== "captured" && pay.status !== "authorized") ||
      rzpOrder?.notes?.purpose !== "wallet_topup" ||
      rzpOrder?.notes?.user_id !== caller.id
    ) {
      throw new Error("Wallet top-up verification mismatch");
    }

    const creditedInr = Math.round(Number(rzpOrder.amount) / 100);
    if (!Number.isFinite(creditedInr) || creditedInr < 1 || creditedInr > 5000) {
      throw new Error("Invalid top-up amount");
    }
    if (Math.round(Number(pay.amount)) < Math.round(Number(rzpOrder.amount))) {
      throw new Error("Paid amount is less than top-up order total");
    }

    if (!isServiceRole) {
      throw new Error(
        "Wallet top-up crediting requires SUPABASE_SERVICE_ROLE_KEY configured in Cloudflare Worker secrets.",
      );
    }

    // Anti-replay: reject if this payment ID was already credited
    const desc = `Added money via Razorpay (${paymentId})`;
    const dupRes = await fetch(
      `${url}/rest/v1/wallet_transactions?description=eq.${encodeURIComponent(desc)}&select=id&limit=1`,
      { headers: { apikey: key, Authorization: `Bearer ${key}` } },
    );
    if (dupRes.ok) {
      const dups = await dupRes.json();
      if (Array.isArray(dups) && dups.length > 0) {
        throw new Error("This payment has already been credited to your wallet");
      }
    }

    const rpcRes = await fetch(`${url}/rest/v1/rpc/update_wallet_balance`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: key,
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({ p_user_id: caller.id, p_amount: creditedInr }),
    });
    if (!rpcRes.ok) {
      throw new Error("Failed to credit wallet balance");
    }

    await fetch(`${url}/rest/v1/wallet_transactions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: key,
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        user_id: caller.id,
        amount: creditedInr,
        type: "credit",
        description: desc,
      }),
    });

    return { success: true, creditedInr };
  });
