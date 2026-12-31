import { useEffect, useRef, useState } from "react";
import { scrollToSection } from "@/lib/scroll";
import {
  Check,
  Copy,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Clock,
  ExternalLink,
  ClipboardPaste,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  verifyCryptoTx,
  getCryptoWalletAddress,
  type CryptoCoin,
} from "@/lib/crypto";
import type { SpinTokenPayload } from "@/lib/razorpay";

const COIN_META: Record<
  CryptoCoin,
  { tab: string; networkWarn: string; explorerTxPrefix: string; decimals: number }
> = {
  USDT: {
    tab: "USDT · TRC-20",
    networkWarn: "Send only USDT on the TRON (TRC-20) network.",
    explorerTxPrefix: "https://tronscan.org/#/transaction/",
    decimals: 2,
  },
  BTC: {
    tab: "BTC · Bitcoin",
    networkWarn: "Send only BTC on the Bitcoin main network.",
    explorerTxPrefix: "https://mempool.space/tx/",
    decimals: 6,
  },
  ETH: {
    tab: "ETH · ERC-20",
    networkWarn: "Send only ETH on the Ethereum (ERC-20) network.",
    explorerTxPrefix: "https://etherscan.io/tx/",
    decimals: 5,
  },
};

export function CryptoGateway({
  coin,
  onCoinChange,
  expectedUsd,
  isIndia = false,
  items = [],
  couponCode,
  accessToken,
  spinToken,
  txid,
  onTxidChange,
  verifiedTxid,
  onVerified,
  onError,
  verifiedMsg,
  errorMsg,
}: {
  coin: CryptoCoin;
  onCoinChange: (c: CryptoCoin) => void;
  expectedUsd: number;
  isIndia?: boolean;
  items?: { id: string; qty: number; customName?: string; patch?: string }[];
  couponCode?: string;
  accessToken?: string;
  spinToken?: SpinTokenPayload | null;
  txid: string;
  onTxidChange: (v: string) => void;
  verifiedTxid: string | null;
  onVerified: (txid: string, msg: string) => void;
  onError: (msg: string | null) => void;
  verifiedMsg: string | null;
  errorMsg: string | null;
  compact?: boolean;
}) {
  const [spotPrices, setSpotPrices] = useState<{ BTC: number | null; ETH: number | null }>({
    BTC: null,
    ETH: null,
  });
  const [loadingRate, setLoadingRate] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [copiedAddr, setCopiedAddr] = useState(false);
  const [copiedAmt, setCopiedAmt] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(15 * 60);
  const rootRef = useRef<HTMLDivElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (verifiedMsg || errorMsg) {
      scrollToSection(statusRef.current, { offset: 110, block: "center", delayMs: 60 });
    }
  }, [verifiedMsg, errorMsg]);

  const fetchRates = async () => {
    setLoadingRate(true);
    try {
      const [btcRes, ethRes] = await Promise.allSettled([
        fetch("https://api.coinbase.com/v2/prices/BTC-USD/spot").then((r) => (r.ok ? r.json() : null)),
        fetch("https://api.coinbase.com/v2/prices/ETH-USD/spot").then((r) => (r.ok ? r.json() : null)),
      ]);
      let btc = btcRes.status === "fulfilled" ? Number(btcRes.value?.data?.amount) || null : null;
      let eth = ethRes.status === "fulfilled" ? Number(ethRes.value?.data?.amount) || null : null;
      if (!btc || !eth) {
        const res = await fetch(
          "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum&vs_currencies=usd",
        );
        if (res.ok) {
          const j = await res.json();
          btc = btc || Number(j?.bitcoin?.usd) || null;
          eth = eth || Number(j?.ethereum?.usd) || null;
        }
      }
      if (btc || eth) {
        setSpotPrices({ BTC: btc, ETH: eth });
        setSecondsLeft(15 * 60);
      }
    } catch {
      // Non-fatal: server checks live spot rate on verification
    } finally {
      setLoadingRate(false);
    }
  };

  useEffect(() => {
    fetchRates();
  }, []);

  useEffect(() => {
    if (verifiedTxid) return;
    const t = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, [verifiedTxid]);

  const address = getCryptoWalletAddress(coin);
  const meta = COIN_META[coin];
  const exactCoinAmount = (() => {
    if (coin === "USDT") return expectedUsd.toFixed(2);
    const rate = coin === "BTC" ? spotPrices.BTC : spotPrices.ETH;
    if (!rate) return null;
    return (expectedUsd / rate).toFixed(meta.decimals);
  })();

  const qrData = address
    ? coin === "BTC" && exactCoinAmount
      ? `bitcoin:${address}?amount=${exactCoinAmount}`
      : address
    : "";
  const qrUrl = qrData
    ? `https://api.qrserver.com/v1/create-qr-code/?size=180x180&margin=4&data=${encodeURIComponent(qrData)}`
    : "";

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  const copyText = (text: string, which: "addr" | "amt") => {
    navigator.clipboard?.writeText(text);
    if (which === "addr") {
      setCopiedAddr(true);
      toast.success(`${coin} address copied`);
      window.setTimeout(() => setCopiedAddr(false), 1600);
    } else {
      setCopiedAmt(true);
      toast.success(`${coin} amount copied`);
      window.setTimeout(() => setCopiedAmt(false), 1600);
    }
  };

  const handleVerify = async () => {
    if (!txid.trim()) return;
    setVerifying(true);
    onError(null);
    try {
      const res = await verifyCryptoTx({
        data: {
          coin,
          txid: txid.trim(),
          expectedUsd,
          isIndia,
          items,
          couponCode,
          accessToken,
          spinToken,
        },
      });
      if (res.verified) {
        onVerified(res.txid || txid.trim(), res.message);
        toast.success(res.message);
      } else {
        onError(res.message);
        toast.error(res.message);
      }
    } catch (err: any) {
      const msg = err?.message || "Verification failed. Please retry shortly.";
      onError(msg);
      toast.error(msg);
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div
      ref={rootRef}
      className="border border-[#d2cfca] bg-[#eceae7] text-[#151919] overflow-hidden"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Compact Header Bar (Homepage label + blue square) */}
      <div className="px-4 py-2.5 border-b border-[#d2cfca] flex items-center justify-between gap-3">
        <div className="kb-label">
          <span className="kb-square" />
          <span>Crypto Payment</span>
        </div>

        <div className="flex items-center gap-3 text-[11px] font-mono text-[#565957]">
          {!verifiedTxid && (
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3 text-[#4f7fae]" />
              {mins}:{secs}
            </span>
          )}
          <button
            type="button"
            onClick={fetchRates}
            disabled={loadingRate}
            className="inline-flex items-center gap-1 hover:text-[#151919] cursor-pointer transition-colors"
            title="Refresh live rate"
          >
            <RefreshCw className={`h-3 w-3 ${loadingRate ? "animate-spin" : ""}`} />
            <span className="font-sans text-[10px] font-bold uppercase tracking-[0.08em]">Rate</span>
          </button>
        </div>
      </div>

      {/* Minimal Underline Coin Tabs (Matches Homepage Runway Tabs) */}
      <div className="flex items-center gap-5 px-4 pt-3 border-b border-[#d2cfca]">
        {(["USDT", "BTC", "ETH"] as const).map((c) => {
          const active = coin === c;
          return (
            <button
              key={c}
              type="button"
              onClick={() => onCoinChange(c)}
              className={`pb-2.5 text-[11px] font-extrabold uppercase tracking-[0.08em] transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? "text-[#151919] border-b-[2px] border-[#4f7fae] -mb-px"
                  : "text-[#565957] hover:text-[#151919]"
              }`}
            >
              {COIN_META[c].tab}
            </button>
          );
        })}
      </div>

      {/* Compact Body */}
      <div className="p-4 space-y-3.5">
        {address ? (
          <div className="flex flex-col sm:flex-row gap-4 items-center sm:items-start">
            {/* Compact QR */}
            <div className="shrink-0 flex flex-col items-center">
              <div className="bg-white p-1.5 border border-[#d2cfca]">
                <img
                  src={qrUrl}
                  alt={`${coin} QR`}
                  className="h-[108px] w-[108px] object-contain"
                />
              </div>
              <span className="mt-1 text-[9px] font-bold uppercase tracking-[0.12em] text-[#565957]">
                Scan QR
              </span>
            </div>

            {/* Amount + Address + Subtle Network Line */}
            <div className="flex-1 w-full min-w-0 space-y-2.5">
              {/* Amount Row */}
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#d2cfca]">
                <div className="min-w-0">
                  <div className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-[#565957]">
                    Send Exact Amount
                  </div>
                  <div className="flex items-baseline gap-2 mt-0.5 flex-wrap">
                    <span className="font-mono text-[16px] font-extrabold text-[#151919]">
                      {exactCoinAmount ? `${exactCoinAmount} ${coin}` : `≈ $${expectedUsd.toFixed(2)} USD`}
                    </span>
                    <span className="font-mono text-[11px] text-[#565957]">
                      (${expectedUsd.toFixed(2)} USD)
                    </span>
                  </div>
                </div>
                {exactCoinAmount && (
                  <button
                    type="button"
                    onClick={() => copyText(exactCoinAmount, "amt")}
                    className="inline-flex items-center gap-1 h-7 px-2.5 border border-[#d2cfca] hover:border-[#151919] text-[10px] font-bold uppercase tracking-[0.1em] text-[#151919] cursor-pointer shrink-0 transition-colors"
                  >
                    {copiedAmt ? <Check className="h-3 w-3 text-[#0fa958]" /> : <Copy className="h-3 w-3" />}
                    {copiedAmt ? "Copied" : "Copy"}
                  </button>
                )}
              </div>

              {/* Address Row */}
              <div className="space-y-1">
                <div className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-[#565957]">
                  Receive Address
                </div>
                <div className="flex items-center gap-2">
                  <code className="flex-1 bg-[#e3e0dc]/70 border border-[#d2cfca] px-2.5 py-1.5 text-[11px] font-mono break-all select-all text-[#151919]">
                    {address}
                  </code>
                  <button
                    type="button"
                    onClick={() => copyText(address, "addr")}
                    className="inline-flex items-center gap-1 h-8 px-3 bg-[#151919] text-[#eceae7] text-[10px] font-bold uppercase tracking-[0.1em] cursor-pointer shrink-0 hover:opacity-85 transition-opacity"
                  >
                    {copiedAddr ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    {copiedAddr ? "Copied" : "Copy"}
                  </button>
                </div>
              </div>

              {/* Minimal Network Note */}
              <div className="text-[11px] text-[#565957]">
                <span className="font-bold text-[#151919]">Note:</span> {meta.networkWarn}
              </div>
            </div>
          </div>
        ) : (
          <div className="text-[12px] text-[#565957] py-2">
            Wallet address for <strong>{coin}</strong> is not configured yet in <code>.env</code>.
          </div>
        )}

        {/* Mobile-friendly TXID Paste & Verify Block */}
        <div ref={statusRef} className="pt-3.5 border-t border-[#d2cfca] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#151919]">
              Transaction Hash (TXID)
            </label>
            <div className="flex items-center gap-2">
              {txid && (
                <button
                  type="button"
                  onClick={() => onTxidChange("")}
                  className="inline-flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-[0.06em] text-[#565957] hover:text-[#151919] cursor-pointer"
                >
                  <X className="h-3 w-3" />
                  <span>Clear</span>
                </button>
              )}
              <button
                type="button"
                onClick={async () => {
                  try {
                    const clip = await navigator.clipboard.readText();
                    const cleaned = clip.replace(/\s+/g, "");
                    if (!cleaned) {
                      toast.error("Clipboard is empty. Copy the TXID from your wallet first.");
                      return;
                    }
                    onTxidChange(cleaned);
                    toast.success("TXID pasted");
                  } catch {
                    toast.error("Tap inside the box and long-press Paste.");
                  }
                }}
                className="inline-flex items-center gap-1 border border-[#151919] bg-[#eceae7] px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#151919] hover:bg-[#151919] hover:text-[#eceae7] transition-colors cursor-pointer"
              >
                <ClipboardPaste className="h-3 w-3" />
                <span>Paste</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-stretch gap-2.5">
            <textarea
              rows={2}
              value={txid}
              onChange={(e) => onTxidChange(e.target.value.replace(/\s+/g, ""))}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (txid.trim() && !verifying) handleVerify();
                }
              }}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              inputMode="text"
              placeholder={`Paste ${coin} transaction hash (TXID) here...`}
              className="w-full sm:flex-1 min-h-[68px] sm:min-h-[48px] bg-[#f4f3f1] border border-[#b8b5b0] focus:border-[#151919] px-3.5 py-2.5 text-[13.5px] sm:text-[12.5px] leading-relaxed font-mono text-[#151919] placeholder:text-[#7a7c7b] break-all resize-none outline-none transition-colors"
            />
            <button
              type="button"
              disabled={verifying || !txid.trim()}
              onClick={handleVerify}
              className="kb-btn kb-btn-solid w-full sm:w-auto h-12 sm:h-auto sm:min-h-[48px] px-6 text-[12px] justify-center shrink-0 disabled:opacity-45"
            >
              {verifying ? (
                <span className="inline-flex items-center gap-1.5">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Checking</span>
                </span>
              ) : (
                <span>Verify TXID</span>
              )}
            </button>
          </div>

          {verifiedMsg && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-[#0fa958] pt-0.5">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span>{verifiedMsg}</span>
              </div>
              {verifiedTxid && (
                <a
                  href={`${meta.explorerTxPrefix}${encodeURIComponent(verifiedTxid)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider underline text-[#151919]"
                >
                  Explorer <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          )}

          {errorMsg && (
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#b42318] pt-0.5">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
