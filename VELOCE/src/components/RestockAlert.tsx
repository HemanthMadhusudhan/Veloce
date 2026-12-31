import { useState } from "react";
import { Bell, CheckCircle2, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export function RestockAlert({
  productId,
  productName,
  size,
}: {
  productId: string;
  productName: string;
  size?: string;
}) {
  const [contact, setContact] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = contact.trim();
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean);
    const digits = clean.replace(/\D/g, "");
    const isPhone = digits.length >= 10 && digits.length <= 15;

    if (!isEmail && !isPhone) {
      toast.error("Enter a valid email address or 10-digit WhatsApp number");
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.from("restock_alerts").insert({
        product_id: productId,
        product_name: productName,
        size: size || "",
        contact: clean,
        channel: isEmail ? "email" : "whatsapp",
      });

      if (error) {
        if (error.code === "42P01" || error.code === "PGRST205") {
          toast.error("Restock alerts table isn't enabled yet. Run FEATURES_SETUP.sql in Supabase.");
        } else {
          toast.error("Could not save restock alert. Please try again.");
        }
        return;
      }

      setDone(true);
      setContact("");
      toast.success("We'll notify you as soon as this kit is back in stock!");
    } catch {
      toast.error("Could not save restock alert.");
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="mt-4 flex items-center gap-2 border border-[#b8cfc4] bg-[#e2ece7] px-4 py-3 text-xs font-semibold text-[#0fa958]">
        <CheckCircle2 className="h-4 w-4 shrink-0" />
        <span>Alert set! We&apos;ll message you when {size ? `size ${size}` : "this jersey"} restocks.</span>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 border border-[#d2cfca] bg-[#e3e0dc]/55 p-4 space-y-2.5">
      <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#151919]">
        <Bell className="h-3.5 w-3.5" />
        <span>Notify me when {size ? `size ${size}` : "this kit"} is back</span>
      </div>
      <div className="flex gap-2">
        <input
          type="text"
          value={contact}
          onChange={(e) => setContact(e.target.value)}
          placeholder="Email or WhatsApp number"
          maxLength={120}
          required
          className="flex-1 min-w-0 h-10 border border-[#d2cfca] bg-[#eceae7] px-3 text-xs outline-none focus:border-[#151919]"
        />
        <button
          type="submit"
          disabled={submitting}
          className="h-10 px-4 bg-[#151919] text-[#eceae7] text-[11px] font-bold uppercase tracking-[0.14em] disabled:opacity-50 cursor-pointer inline-flex items-center gap-1.5 shrink-0"
        >
          {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          Notify Me
        </button>
      </div>
    </form>
  );
}
