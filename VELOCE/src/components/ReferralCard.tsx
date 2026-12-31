import { useEffect, useState } from "react";
import { Gift, Copy, Check, Share2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export function getReferralCode(userId: string): string {
  return "VEL" + userId.replace(/-/g, "").slice(0, 6).toUpperCase();
}

export function ReferralCard({ userId }: { userId: string }) {
  const code = getReferralCode(userId);
  const link = `https://velocewear.shop/login?ref=${code}`;
  const [copied, setCopied] = useState(false);
  const [stats, setStats] = useState({ pending: 0, credited: 0, earned: 0 });

  useEffect(() => {
    let mounted = true;
    supabase
      .from("referrals")
      .select("status, reward_inr")
      .eq("referrer_id", userId)
      .then(({ data, error }) => {
        if (!mounted || error || !Array.isArray(data)) return;
        let pending = 0;
        let credited = 0;
        let earned = 0;
        for (const r of data) {
          if (r.status === "credited") {
            credited += 1;
            earned += Number(r.reward_inr || 100);
          } else {
            pending += 1;
          }
        }
        setStats({ pending, credited, earned });
      });
    return () => {
      mounted = false;
    };
  }, [userId]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      toast.success("Referral link copied!");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Could not copy link");
    }
  };

  const shareLink = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Get ₹100 on Veloce Wear",
          text: `Shop match-grade football jerseys on Veloce Wear and get ₹100 wallet credit after your first delivered order using my link:`,
          url: link,
        });
        return;
      } catch {}
    }
    copyLink();
  };

  return (
    <div className="border border-[#d2cfca] bg-[#e3e0dc]/55 p-6 space-y-5">
      <div className="flex items-start gap-3">
        <div className="h-10 w-10 border border-[#151919]/20 bg-[#eceae7] flex items-center justify-center shrink-0">
          <Gift className="h-5 w-5 text-[#151919]" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-[#151919]">Give ₹100, Get ₹100</h3>
          <p className="text-xs text-[#565957] mt-1 leading-relaxed">
            Share your invite link with friends. Once their first order is delivered, you both automatically receive ₹100 in Veloce Wallet credit.
          </p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <div className="flex-1 h-11 border border-[#d2cfca] bg-[#eceae7] px-3 flex items-center font-mono text-xs text-[#151919] truncate">
          {link}
        </div>
        <button
          type="button"
          onClick={copyLink}
          className="h-11 px-4 bg-[#151919] text-[#eceae7] text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied" : "Copy"}
        </button>
        <button
          type="button"
          onClick={shareLink}
          className="h-11 px-4 border border-[#151919] text-[#151919] text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
        >
          <Share2 className="h-3.5 w-3.5" />
          Share
        </button>
      </div>

      <div className="grid grid-cols-3 gap-3 pt-1">
        <div className="border border-[#d2cfca] bg-[#eceae7] p-3 text-center">
          <div className="font-mono text-xl font-bold text-[#151919]">{stats.pending}</div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#565957] mt-0.5">Pending</div>
        </div>
        <div className="border border-[#d2cfca] bg-[#eceae7] p-3 text-center">
          <div className="font-mono text-xl font-bold text-[#151919]">{stats.credited}</div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#565957] mt-0.5">Completed</div>
        </div>
        <div className="border border-[#d2cfca] bg-[#eceae7] p-3 text-center">
          <div className="font-mono text-xl font-bold text-[#0fa958]">₹{stats.earned}</div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#565957] mt-0.5">Earned</div>
        </div>
      </div>

      <div className="text-[11px] font-mono text-[#565957]">
        Your invite code: <strong className="text-[#151919]">{code}</strong>
      </div>
    </div>
  );
}
