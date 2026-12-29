import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const RESEND_API_KEY = (Deno.env.get("RESEND_API_KEY") || "").trim();
const SUPABASE_URL = (Deno.env.get("SUPABASE_URL") || "").trim().replace(/\/+$/, "");
const SUPABASE_SERVICE_ROLE_KEY = (Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "").trim();
const ORDER_EMAIL_WEBHOOK_SECRET = (Deno.env.get("ORDER_EMAIL_WEBHOOK_SECRET") || "").trim();

const ALLOWED_ORIGINS = new Set([
  "https://velocewear.shop",
  "https://www.velocewear.shop",
  "http://localhost:5173",
  "http://localhost:3000",
  "http://127.0.0.1:5173",
]);

function getCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") || "";
  const allowOrigin = ALLOWED_ORIGINS.has(origin) ? origin : "https://velocewear.shop";
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-webhook-secret",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    Vary: "Origin",
  };
}

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeImageUrl(value: unknown): string {
  const raw = String(value ?? "").trim();
  if (raw.startsWith("https://") || raw.startsWith("http://")) {
    return escapeHtml(raw);
  }
  if (raw.startsWith("/")) {
    return escapeHtml(`https://velocewear.shop${raw}`);
  }
  return "https://velocewear.shop/logo.png";
}

function timingSafeEqual(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      headers: { "Content-Type": "application/json", ...corsHeaders },
      status: 405,
    });
  }

  try {
    if (!RESEND_API_KEY || RESEND_API_KEY.includes("placeholder")) {
      return new Response(JSON.stringify({ error: "Email service not configured" }), {
        headers: { "Content-Type": "application/json", ...corsHeaders },
        status: 500,
      });
    }

    const payload = await req.json();
    if (payload?.type !== "INSERT" || !payload?.record?.id) {
      return new Response(JSON.stringify({ error: "Ignored payload" }), {
        headers: { "Content-Type": "application/json", ...corsHeaders },
        status: 200,
      });
    }

    // Verify caller authenticity:
    // Path 1: Database webhook with matching secret header
    const providedSecret = (req.headers.get("x-webhook-secret") || "").trim();
    const webhookAuthorized = Boolean(
      ORDER_EMAIL_WEBHOOK_SECRET && timingSafeEqual(providedSecret, ORDER_EMAIL_WEBHOOK_SECRET),
    );

    // Fail closed: require service-role DB lookup so untrusted clients can NEVER relay arbitrary emails
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      if (!webhookAuthorized) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          headers: { "Content-Type": "application/json", ...corsHeaders },
          status: 401,
        });
      }
    }

    let order = payload.record;
    if (SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY) {
      const orderIdParam = String(payload.record.id).trim();
      const dbRes = await fetch(
        `${SUPABASE_URL}/rest/v1/orders?id=eq.${encodeURIComponent(orderIdParam)}&select=*&limit=1`,
        {
          headers: {
            apikey: SUPABASE_SERVICE_ROLE_KEY,
            Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
          },
        },
      );
      if (!dbRes.ok) {
        return new Response(JSON.stringify({ error: "Order lookup failed" }), {
          headers: { "Content-Type": "application/json", ...corsHeaders },
          status: 502,
        });
      }
      const rows = await dbRes.json();
      const dbOrder = Array.isArray(rows) ? rows[0] : null;
      if (!dbOrder) {
        return new Response(JSON.stringify({ error: "Order not found" }), {
          headers: { "Content-Type": "application/json", ...corsHeaders },
          status: 404,
        });
      }

      // If not invoked by the trusted DB webhook, require the order to be fresh (<= 15 min)
      // and owned by the caller JWT when user_id is present.
      if (!webhookAuthorized) {
        const createdMs = new Date(dbOrder.created_at || 0).getTime();
        if (!Number.isFinite(createdMs) || Date.now() - createdMs > 15 * 60 * 1000) {
          return new Response(JSON.stringify({ error: "Order confirmation window expired" }), {
            headers: { "Content-Type": "application/json", ...corsHeaders },
            status: 403,
          });
        }

        if (dbOrder.user_id) {
          const authHeader = req.headers.get("authorization") || "";
          const token = authHeader.replace(/^Bearer\s+/i, "").trim();
          if (!token) {
            return new Response(JSON.stringify({ error: "Unauthorized" }), {
              headers: { "Content-Type": "application/json", ...corsHeaders },
              status: 401,
            });
          }
          const userRes = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
            headers: {
              apikey: SUPABASE_SERVICE_ROLE_KEY,
              Authorization: `Bearer ${token}`,
            },
          });
          if (!userRes.ok) {
            return new Response(JSON.stringify({ error: "Unauthorized" }), {
              headers: { "Content-Type": "application/json", ...corsHeaders },
              status: 401,
            });
          }
          const caller = await userRes.json();
          if (caller?.id !== dbOrder.user_id) {
            return new Response(JSON.stringify({ error: "Forbidden" }), {
              headers: { "Content-Type": "application/json", ...corsHeaders },
              status: 403,
            });
          }
        }
      }

      // Always trust the DB row, never client-supplied email/amounts/items
      order = dbOrder;
    }

    const rawEmail = String(order?.customer?.email || "").trim();
    if (!rawEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
      return new Response(JSON.stringify({ error: "No valid customer email found in order" }), {
        headers: { "Content-Type": "application/json", ...corsHeaders },
        status: 400,
      });
    }

    const customerName = escapeHtml(order.customer?.name || "Valued Fan");
    const subtotal = Number(order.subtotal || order.total || 0);
    const discount = Number(order.discount || 0);
    const total = Number(order.total || 0);
    const items = Array.isArray(order.items) ? order.items : [];
    const orderIdRaw =
      order.orderNumber ||
      (order.id
        ? String(order.id).startsWith("VEL-")
          ? String(order.id)
          : "VEL-" + String(order.id).split("-")[0].toUpperCase()
        : `VEL-${Date.now().toString(36).toUpperCase()}`);
    const orderId = escapeHtml(orderIdRaw);

    let paymentMode = "Online Prepaid (UPI / Cards / Netbanking)";
    if (order.payment?.mode === "cod" || order.payment?.method === "cod") {
      const codDue = Number(order.payment?.codDue ?? subtotal - discount - 80);
      paymentMode = `Cash on Delivery (₹80 Advance Paid · Balance ₹${Math.max(0, codDue).toLocaleString("en-IN")} Due on Delivery)`;
    } else if (order.payment?.mode === "wallet" || order.payment?.method === "wallet") {
      paymentMode = "Store Wallet (Full Payment)";
    } else if (order.payment?.method === "crypto") {
      paymentMode = `Cryptocurrency (${escapeHtml(order.payment?.vpa || "On-Chain Verified")})`;
    }

    const rawPhone = String(order.customer?.phone || "").trim();
    const formattedPhone = escapeHtml(rawPhone.startsWith("+") ? rawPhone : `+91-${rawPhone}`);
    const shippingAmount = Number(order.shipping || 0);

    const itemsHtml = items
      .map((item: any) => {
        const itemName = escapeHtml(item?.name || "Veloce Matchwear");
        const itemImg = safeImageUrl(item?.image || item?.images?.[0]);
        const itemPrice = Number(item?.price || Math.round(total / (items.length || 1)));
        const itemQty = Math.max(1, Number(item?.qty || 1));
        const itemSize = escapeHtml(item?.size || "M");
        const customInfo =
          item?.customName || item?.customNumber
            ? `<div style="font-size: 11px; color: #d32f2f; margin-top: 2px;">Custom: ${escapeHtml(item?.customName || "")} ${item?.customNumber ? "#" + escapeHtml(item.customNumber) : ""}</div>`
            : "";

        return `
        <tr>
          <td style="padding: 12px; border-bottom: 1px solid #e5e5e5; width: 70px; vertical-align: middle;">
            <img src="${itemImg}" alt="${itemName}" style="width: 60px; height: 60px; border-radius: 8px; object-fit: contain; background: #f7f7f7; display: block; border: 1px solid #eee;" />
          </td>
          <td style="padding: 12px; border-bottom: 1px solid #e5e5e5; vertical-align: middle;">
            <p style="margin: 0; font-weight: 700; font-size: 14px; color: #111;">${itemName}</p>
            <p style="margin: 3px 0 0; font-size: 12px; color: #666;">Size: <strong>${itemSize}</strong> · Qty: <strong>${itemQty}</strong></p>
            ${customInfo}
          </td>
          <td style="padding: 12px; border-bottom: 1px solid #e5e5e5; text-align: right; vertical-align: middle; font-weight: 700; color: #000; font-size: 14px;">
            ₹${(itemPrice * itemQty).toLocaleString("en-IN")}
          </td>
        </tr>
      `;
      })
      .join("");

    const addressHtml = escapeHtml(order.customer?.address || "");
    const cityHtml = escapeHtml(order.customer?.city || "");
    const stateHtml = order.customer?.state ? `, ${escapeHtml(order.customer.state)}` : "";
    const pincodeHtml = escapeHtml(order.customer?.pincode || "");

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f4f4f5; margin: 0; padding: 20px; }
          .container { max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.06); border: 1px solid #e4e4e7; }
          .header { background: #000000; padding: 24px; text-align: center; color: #ffffff; }
          .header h1 { margin: 8px 0 0; font-size: 22px; letter-spacing: 2px; font-weight: 900; }
          .content { padding: 28px 24px; }
          .greeting { font-size: 20px; font-weight: 800; color: #18181b; margin: 0 0 8px; }
          .order-badge { display: inline-block; background: #f4f4f5; border: 1px solid #e4e4e7; padding: 6px 12px; border-radius: 8px; font-family: monospace; font-weight: 700; font-size: 13px; margin: 10px 0 16px; color: #18181b; }
          .table { width: 100%; border-collapse: collapse; margin-top: 16px; }
          .total-row td { padding: 8px 12px; text-align: right; font-size: 13px; color: #52525b; }
          .grand-total td { padding: 14px 12px 6px; text-align: right; font-weight: 800; font-size: 17px; color: #09090b; border-top: 2px solid #18181b; }
          .footer { text-align: center; padding: 20px; font-size: 11px; color: #a1a1aa; border-top: 1px solid #f4f4f5; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <img src="https://velocewear.shop/logo.png" alt="Veloce Wear" style="height: 36px; display: inline-block;" />
            <h1>VELOCE WEAR</h1>
            <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 2px; color: #a1a1aa; margin-top: 2px;">Four Worlds. One Atelier.</div>
          </div>
          
          <div class="content">
            <h2 class="greeting">Thank you for your order, ${customerName}!</h2>
            <p style="margin: 0; font-size: 14px; color: #52525b; line-height: 1.5;">
              Your order has been confirmed and is being prepared for dispatch with express tracking.
            </p>

            <div class="order-badge">ORDER ID: ${orderId}</div>

            <table class="table">
              <thead>
                <tr style="background: #fafafa; border-bottom: 2px solid #e5e5e5;">
                  <th style="padding: 10px 12px; text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: #71717a;" colspan="2">Item Details</th>
                  <th style="padding: 10px 12px; text-align: right; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: #71717a;">Total</th>
                </tr>
              </thead>
              <tbody>
                ${itemsHtml}
              </tbody>
              <tfoot>
                <tr class="total-row">
                  <td colspan="2">Subtotal</td>
                  <td style="font-weight: 600; color: #18181b;">₹${subtotal.toLocaleString("en-IN")}</td>
                </tr>
                ${
                  discount > 0
                    ? `
                <tr class="total-row">
                  <td colspan="2" style="color: #15803d; font-weight: 600;">Promo / Discount</td>
                  <td style="color: #15803d; font-weight: 700;">- ₹${discount.toLocaleString("en-IN")}</td>
                </tr>`
                    : ""
                }
                <tr class="total-row">
                  <td colspan="2">Shipping</td>
                  <td style="color: ${shippingAmount > 0 ? "#18181b" : "#15803d"}; font-weight: 700;">${shippingAmount > 0 ? `₹${shippingAmount.toLocaleString("en-IN")}` : "FREE"}</td>
                </tr>
                <tr class="grand-total">
                  <td colspan="2">Amount Paid</td>
                  <td>₹${total.toLocaleString("en-IN")}</td>
                </tr>
              </tfoot>
            </table>

            <table style="width: 100%; margin-top: 24px; border-collapse: separate; border-spacing: 10px 0;">
              <tr>
                <td style="width: 50%; vertical-align: top; background: #fafafa; border: 1px solid #e5e5e5; border-radius: 12px; padding: 14px; font-size: 12px; color: #3f3f46;">
                  <div style="font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; color: #71717a; margin-bottom: 6px;">Shipping Address</div>
                  <strong>${customerName}</strong><br/>
                  ${addressHtml}<br/>
                  ${cityHtml}${stateHtml} ${pincodeHtml}<br/>
                  Phone: ${formattedPhone}
                </td>
                <td style="width: 50%; vertical-align: top; background: #fafafa; border: 1px solid #e5e5e5; border-radius: 12px; padding: 14px; font-size: 12px; color: #3f3f46;">
                  <div style="font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; color: #71717a; margin-bottom: 6px;">Payment Method</div>
                  <strong>${paymentMode}</strong>
                </td>
              </tr>
            </table>
          </div>

          <div class="footer">
            <p style="margin: 0 0 4px;">Need help with your order? Contact us at support@velocewear.shop</p>
            <p style="margin: 0;">© 2026 Veloce Wear. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: "orders@velocewear.shop",
        to: [rawEmail],
        bcc: ["hemanthmadhusudhan@gmail.com"],
        subject: `Order Confirmation #${orderIdRaw.replace(/[\r\n]+/g, " ")}`,
        html,
      }),
    });

    const data = await res.json();

    return new Response(JSON.stringify({ ok: res.ok }), {
      headers: { "Content-Type": "application/json", ...corsHeaders },
      status: res.ok ? 200 : 400,
    });
  } catch (error) {
    console.error("send-order-email error:", error);
    return new Response(JSON.stringify({ error: "Internal email error" }), {
      headers: { "Content-Type": "application/json", ...corsHeaders },
      status: 500,
    });
  }
});
