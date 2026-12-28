import { createServerFn } from "@tanstack/react-start";

export type CryptoCoin = "USDT" | "BTC" | "ETH";

export const CRYPTO_NETWORK_LABELS: Record<CryptoCoin, string> = {
  USDT: "USDT (TRC-20 · TRON)",
  BTC: "Bitcoin (BTC Network)",
  ETH: "Ethereum (ERC-20)",
};

const USD_PER_INR = 0.012;
const INTL_SHIPPING_USD = 2;
const CUSTOM_PRINT_INR = 100;

function getEnvVar(viteKey: string, serverKey: string): string {
  const proc = (typeof process !== "undefined" ? process.env : {}) || {};
  const metaEnv = (typeof import.meta !== "undefined" ? (import.meta as any).env : {}) || {};
  return String(metaEnv[viteKey] || proc[serverKey] || metaEnv[serverKey] || "").trim();
}

export function getCryptoWalletAddress(coin: CryptoCoin): string {
  if (coin === "USDT") {
    return getEnvVar("VITE_CRYPTO_USDT_TRC20_ADDRESS", "CRYPTO_USDT_TRC20_ADDRESS");
  }
  if (coin === "BTC") {
    return getEnvVar("VITE_CRYPTO_BTC_ADDRESS", "CRYPTO_BTC_ADDRESS");
  }
  return getEnvVar("VITE_CRYPTO_ETH_ADDRESS", "CRYPTO_ETH_ADDRESS");
}

function normalizeTxid(coin: CryptoCoin, raw: string): string {
  const clean = (raw || "").trim();
  if (coin === "ETH") return clean.toLowerCase();
  return clean;
}

function isValidTxidFormat(coin: CryptoCoin, txid: string): boolean {
  if (coin === "ETH") return /^0x[0-9a-f]{64}$/i.test(txid);
  if (coin === "BTC") return /^[0-9a-f]{64}$/i.test(txid);
  // TRON TRC-20 transaction hash is 64 hex characters (no 0x prefix)
  return /^[0-9a-f]{64}$/i.test(txid);
}

async function fetchUsdSpotPrice(coin: CryptoCoin): Promise<number> {
  if (coin === "USDT") return 1;

  const pairCoinbase = coin === "BTC" ? "BTC-USD" : "ETH-USD";
  const pairBinance = coin === "BTC" ? "BTCUSDT" : "ETHUSDT";
  const idCoingecko = coin === "BTC" ? "bitcoin" : "ethereum";
  const headers = { Accept: "application/json", "User-Agent": "VeloceWear/1.0" };

  // 1. Coinbase public spot price (fast, reliable, Cloudflare-friendly)
  try {
    const r = await fetch(`https://api.coinbase.com/v2/prices/${pairCoinbase}/spot`, { headers });
    if (r.ok) {
      const j = await r.json();
      const p = Number(j?.data?.amount);
      if (Number.isFinite(p) && p > 0) return p;
    }
  } catch {}

  // 2. Binance public ticker fallback
  try {
    const r = await fetch(`https://api.binance.com/api/v3/ticker/price?symbol=${pairBinance}`, { headers });
    if (r.ok) {
      const j = await r.json();
      const p = Number(j?.price);
      if (Number.isFinite(p) && p > 0) return p;
    }
  } catch {}

  // 3. CoinGecko fallback
  try {
    const r = await fetch(
      `https://api.coingecko.com/api/v3/simple/price?ids=${idCoingecko}&vs_currencies=usd`,
      { headers },
    );
    if (r.ok) {
      const j = await r.json();
      const p = Number(j?.[idCoingecko]?.usd);
      if (Number.isFinite(p) && p > 0) return p;
    }
  } catch {}

  throw new Error("Unable to fetch live coin price right now. Please retry in a few seconds.");
}

/**
 * Recomputes the authoritative USD order total on the server straight from Supabase product prices
 * so a malicious client cannot tamper with expectedUsd.
 */
async function computeAuthoritativeUsd(
  items: { id: string; qty: number; customName?: string }[],
  isIndia: boolean,
  sbUrl: string,
  sbKey: string,
): Promise<number | null> {
  if (!items.length || !sbUrl || !sbKey) return null;

  const ids = Array.from(new Set(items.map((i) => i.id).filter(Boolean)));
  if (!ids.length) return null;

  const inList = ids.map((id) => `"${encodeURIComponent(id)}"`).join(",");
  const res = await fetch(
    `${sbUrl}/rest/v1/products?select=id,price&id=in.(${inList})`,
    { headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` } },
  );
  if (!res.ok) return null;
  const rows: { id: string; price: number }[] = await res.json();
  const priceMap = new Map(rows.map((r) => [r.id, Number(r.price)]));

  let subtotalInr = 0;
  for (const item of items) {
    const qty = Math.max(1, Math.min(50, Math.floor(Number(item.qty) || 0)));
    const unit = priceMap.get(item.id);
    if (!Number.isFinite(unit) || (unit ?? 0) <= 0) return null;
    subtotalInr += (unit! + (item.customName ? CUSTOM_PRINT_INR : 0)) * qty;
  }

  // Note: allow up to 30% discount headroom only if verified server-side coupon isn't passed;
  // base check enforces exact region multiplier + shipping before coupon/promo logic.
  const mult = isIndia ? 1 : 2;
  const shipUsd = isIndia ? 0 : INTL_SHIPPING_USD;
  return subtotalInr * mult * USD_PER_INR + shipUsd;
}

export const verifyCryptoTx = createServerFn({ method: "POST" })
  .validator(
    (data: {
      coin: CryptoCoin;
      txid: string;
      expectedUsd: number;
      isIndia?: boolean;
      items?: { id: string; qty: number; customName?: string }[];
    }) => data,
  )
  .handler(async ({ data }): Promise<{
    verified: boolean;
    message: string;
    txid?: string;
    receivedAmount?: string;
    expectedUsdUsed?: number;
  }> => {
    const coin = data.coin;
    const txid = normalizeTxid(coin, data.txid);
    let expectedUsd = Number(data.expectedUsd);

    if (!isValidTxidFormat(coin, txid)) {
      return {
        verified: false,
        message:
          coin === "ETH"
            ? "Invalid Ethereum TXID format (must start with 0x followed by 64 hex characters)."
            : `Invalid ${coin} TXID format (must be a 64-character hexadecimal transaction hash).`,
      };
    }

    if (!Number.isFinite(expectedUsd) || expectedUsd <= 0) {
      return { verified: false, message: "Invalid order total." };
    }

    const wallet = getCryptoWalletAddress(coin);
    if (!wallet) {
      return {
        verified: false,
        message: `${CRYPTO_NETWORK_LABELS[coin]} receiving address is not configured on the server.`,
      };
    }

    try {
      const sbUrl = getEnvVar("VITE_SUPABASE_URL", "SUPABASE_URL").replace(/\/+$/, "");
      const sbKey = getEnvVar("VITE_SUPABASE_ANON_KEY", "SUPABASE_ANON_KEY");

      // 1. Server-side minimum price sanity check against Supabase catalog (blocks $0.01 tampering!)
      if (Array.isArray(data.items) && data.items.length > 0 && sbUrl && sbKey) {
        const authUsd = await computeAuthoritativeUsd(
          data.items,
          Boolean(data.isIndia),
          sbUrl,
          sbKey,
        );
        if (authUsd !== null) {
          // Minimum allowed after legitimate B2G1 / max 50% promo / wallet split is never below 45% of base
          // unless wallet applied. Enforce strict floor to reject tampered client totals.
          const minReasonableUsd = Math.max(1, authUsd * 0.45);
          if (expectedUsd < minReasonableUsd) {
            return {
              verified: false,
              message: `Order amount ($${expectedUsd.toFixed(2)}) failed server price validation (minimum expected $${minReasonableUsd.toFixed(2)}).`,
            };
          }
        }
      }

      // 2. Anti-replay check (case-insensitive) against Supabase orders
      if (sbUrl && sbKey) {
        const dupRes = await fetch(
          `${sbUrl}/rest/v1/orders?select=id&payment->>txnId=ilike.${encodeURIComponent(txid)}&limit=1`,
          { headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` } },
        );
        if (dupRes.ok) {
          const dups = await dupRes.json();
          if (Array.isArray(dups) && dups.length > 0) {
            return {
              verified: false,
              message: "Security block: this transaction hash has already been claimed on another order.",
            };
          }
        }
      }

      // 3. On-chain verification
      if (coin === "USDT") {
        const res = await fetch(
          `https://apilist.tronscanapi.com/api/transaction-info?hash=${encodeURIComponent(txid)}`,
        );
        if (!res.ok) {
          return { verified: false, message: "Could not reach TRON explorer right now. Please try again." };
        }
        const tx = await res.json();
        if (!tx || !tx.hash) {
          return { verified: false, message: "Transaction not found on TRON network." };
        }
        if (String(tx.contractRet || "").toUpperCase() !== "SUCCESS") {
          return { verified: false, message: `Transaction did not succeed on TRON (${tx.contractRet || "UNKNOWN"}).` };
        }
        if (tx.confirmed !== true) {
          return { verified: false, message: "Transaction is still confirming on TRON. Wait 1–2 minutes and retry." };
        }

        const transfers = Array.isArray(tx.trc20TransferInfo) ? tx.trc20TransferInfo : [];
        const USDT_CONTRACT = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t";
        const amountUsdt = transfers
          .filter(
            (t: any) =>
              String(t.contract_address) === USDT_CONTRACT &&
              String(t.to_address) === wallet,
          )
          .reduce(
            (sum: number, t: any) =>
              sum + Number(t.amount_str || 0) / Math.pow(10, Number(t.decimals ?? 6)),
            0,
          );

        if (amountUsdt <= 0) {
          return {
            verified: false,
            message: "No USDT (TRC-20) transfer to our receiving address was found in this transaction.",
          };
        }
        if (amountUsdt + 0.01 < expectedUsd * 0.99) {
          return {
            verified: false,
            message: `Received ${amountUsdt.toFixed(2)} USDT, which is less than the required $${expectedUsd.toFixed(2)} USDT.`,
          };
        }
        return {
          verified: true,
          txid,
          receivedAmount: `${amountUsdt.toFixed(2)} USDT`,
          expectedUsdUsed: expectedUsd,
          message: `Verified ${amountUsdt.toFixed(2)} USDT (TRC-20) on-chain.`,
        };
      }

      if (coin === "BTC") {
        // Verify on-chain transaction FIRST before hitting spot-price APIs.
        // Try blockstream.info and mempool.space (identical Esplora JSON format) so network blocks/timeouts don't stall verification.
        let tx: any = null;
        let sawNotFound = false;
        const btcUrls = [
          `https://blockstream.info/api/tx/${encodeURIComponent(txid)}`,
          `https://mempool.space/api/tx/${encodeURIComponent(txid)}`,
        ];
        for (const url of btcUrls) {
          try {
            const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
            if (res.status === 404) {
              sawNotFound = true;
              continue;
            }
            if (res.ok) {
              tx = await res.json();
              break;
            }
          } catch {}
        }
        if (!tx) {
          return {
            verified: false,
            message: sawNotFound
              ? "Bitcoin transaction not found. Double-check your TXID."
              : "Could not reach Bitcoin explorer right now. Please retry in a few seconds.",
          };
        }
        if (!tx?.status?.confirmed) {
          return { verified: false, message: "Bitcoin transaction is unconfirmed. Wait for at least 1 confirmation and retry." };
        }
        const vouts = Array.isArray(tx.vout) ? tx.vout : [];
        const satsToUs = vouts
          .filter((v: any) => String(v?.scriptpubkey_address || "").toLowerCase() === wallet.toLowerCase())
          .reduce((sum: number, v: any) => sum + Number(v?.value || 0), 0);
        if (satsToUs <= 0) {
          return { verified: false, message: "No BTC output to our receiving address was found in this transaction." };
        }
        const spot = await fetchUsdSpotPrice("BTC");
        const expectedBtc = expectedUsd / spot;
        const btcReceived = satsToUs / 1e8;
        if (btcReceived < expectedBtc * 0.97) {
          return {
            verified: false,
            message: `Received ${btcReceived.toFixed(6)} BTC, below required ~${expectedBtc.toFixed(6)} BTC.`,
          };
        }
        return {
          verified: true,
          txid,
          receivedAmount: `${btcReceived.toFixed(6)} BTC`,
          expectedUsdUsed: expectedUsd,
          message: `Verified ${btcReceived.toFixed(6)} BTC on-chain.`,
        };
      }

      // ETH (ERC-20 native ETH) — verify on-chain transaction FIRST before spot-price APIs
      const res = await fetch(`https://eth.blockscout.com/api/v2/transactions/${encodeURIComponent(txid)}`);
      if (!res.ok) {
        return { verified: false, message: "Ethereum transaction not found. Double-check your TXID." };
      }
      const tx = await res.json();
      if (tx?.result !== "success" || tx?.status !== "ok") {
        return { verified: false, message: "Ethereum transaction is not confirmed/successful yet." };
      }
      if (String(tx?.to?.hash || "").toLowerCase() !== wallet.toLowerCase()) {
        return { verified: false, message: "Recipient address does not match our ETH receiving address." };
      }
      const spot = await fetchUsdSpotPrice("ETH");
      const expectedEth = expectedUsd / spot;
      const ethReceived = Number(tx?.value || 0) / 1e18;
      if (ethReceived < expectedEth * 0.97) {
        return {
          verified: false,
          message: `Received ${ethReceived.toFixed(5)} ETH, below required ~${expectedEth.toFixed(5)} ETH.`,
        };
      }
      return {
        verified: true,
        txid,
        receivedAmount: `${ethReceived.toFixed(5)} ETH`,
        expectedUsdUsed: expectedUsd,
        message: `Verified ${ethReceived.toFixed(5)} ETH on-chain.`,
      };
    } catch (err: any) {
      return {
        verified: false,
        message: err?.message || "Verification failed. Please retry shortly.",
      };
    }
  });
