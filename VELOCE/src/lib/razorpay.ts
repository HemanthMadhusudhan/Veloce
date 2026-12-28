import { createServerFn } from "@tanstack/react-start";

function getEnvVar(viteKey: string, serverKey: string): string {
  const proc = (typeof process !== "undefined" ? process.env : {}) || {};
  const metaEnv = (typeof import.meta !== "undefined" ? (import.meta as any).env : {}) || {};
  return String(proc[serverKey] || metaEnv[serverKey] || metaEnv[viteKey] || "").trim();
}

export const createRazorpayOrder = createServerFn({ method: "POST" })
  .validator(
    (data: {
      amount: number;
      currency: string;
      receipt: string;
    }) => data,
  )
  .handler(async ({ data }) => {
    const amount = Math.round(Number(data.amount));
    const currency = (data.currency || "INR").toUpperCase();
    const receipt = String(data.receipt || `rcpt_${Date.now()}`).slice(0, 40);

    if (!Number.isFinite(amount) || amount < 100) {
      throw new Error("Invalid order amount");
    }
    if (currency !== "INR") {
      throw new Error("Only INR orders are supported on Razorpay");
    }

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
        amount,
        currency,
        receipt,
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
    };
  });

export const verifyRazorpayPayment = createServerFn({ method: "POST" })
  .validator(
    (data: {
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature: string;
      expectedAmountPaise?: number;
    }) => data,
  )
  .handler(async ({ data }) => {
    const orderId = String(data.razorpay_order_id || "").trim();
    const paymentId = String(data.razorpay_payment_id || "").trim();
    const signature = String(data.razorpay_signature || "").trim();

    if (!orderId || !paymentId || !/^[0-9a-f]{64}$/i.test(signature)) {
      throw new Error("Invalid payment verification payload");
    }

    const keyId = getEnvVar("VITE_RAZORPAY_KEY_ID", "RAZORPAY_KEY_ID");
    const keySecret = getEnvVar("RAZORPAY_KEY_SECRET", "RAZORPAY_KEY_SECRET");

    if (!keySecret) {
      throw new Error("Razorpay secret missing on server");
    }

    // 1. Constant-time HMAC-SHA256 signature verification (Edge/Cloudflare compatible)
    const body = `${orderId}|${paymentId}`;
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw",
      enc.encode(keySecret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"],
    );

    const pairs = signature.match(/[\da-f]{2}/gi);
    if (!pairs || pairs.length !== 32) {
      throw new Error("Malformed payment signature");
    }
    const sigBuf = new Uint8Array(pairs.map((h) => parseInt(h, 16)));
    const isValid = await crypto.subtle.verify("HMAC", key, sigBuf, enc.encode(body));

    if (!isValid) {
      throw new Error("Payment signature mismatch");
    }

    // 2. Also verify payment status & captured/authorized amount directly with Razorpay API
    if (keyId && data.expectedAmountPaise && data.expectedAmountPaise >= 100) {
      const auth = btoa(`${keyId}:${keySecret}`);
      const payRes = await fetch(
        `https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`,
        { headers: { Authorization: `Basic ${auth}` } },
      );
      if (payRes.ok) {
        const pay = await payRes.json();
        if (pay.order_id && pay.order_id !== orderId) {
          throw new Error("Payment order mismatch");
        }
        if (pay.status !== "captured" && pay.status !== "authorized") {
          throw new Error(`Payment not completed (status: ${pay.status})`);
        }
        if (Number(pay.amount) < Math.round(data.expectedAmountPaise)) {
          throw new Error("Paid amount is less than order total");
        }
      }
    }

    return { success: true, verified: true, paymentId, orderId };
  });
