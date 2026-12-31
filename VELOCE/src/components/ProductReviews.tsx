import { useEffect, useState } from "react";
import { Star, Camera, ExternalLink, CheckCircle2, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { REAL_PHOTOS_DRIVE_URL, isFootballCategory } from "@/lib/addons";
import { toast } from "sonner";

type ReviewRow = {
  id: string;
  reviewer_name: string;
  rating: number;
  fit_feedback: "runs_small" | "true_to_size" | "runs_large" | null;
  comment: string;
  photo_urls: string[];
  verified_purchase: boolean;
  created_at: string;
};

const FIT_LABELS: Record<string, string> = {
  runs_small: "Runs Small",
  true_to_size: "True to Size",
  runs_large: "Runs Large",
};

export function ProductReviews({
  productId,
  productName,
  category,
  userId,
  userName,
}: {
  productId: string;
  productName: string;
  category?: string;
  userId?: string | null;
  userName?: string | null;
}) {
  const showDriveGallery = isFootballCategory(category);
  const [reviews, setReviews] = useState<ReviewRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);

  const [reviewerName, setReviewerName] = useState(userName || "");
  const [rating, setRating] = useState(5);
  const [fitFeedback, setFitFeedback] = useState<"runs_small" | "true_to_size" | "runs_large">(
    "true_to_size",
  );
  const [comment, setComment] = useState("");
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (userName && !reviewerName) setReviewerName(userName);
  }, [userName, reviewerName]);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    supabase
      .from("product_reviews")
      .select("id, reviewer_name, rating, fit_feedback, comment, photo_urls, verified_purchase, created_at")
      .eq("product_id", productId)
      .order("created_at", { ascending: false })
      .limit(20)
      .then(({ data, error }) => {
        if (!mounted) return;
        if (!error && Array.isArray(data)) {
          setReviews(data as ReviewRow[]);
        }
        setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [productId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) {
      toast.error("Please sign in to submit a review");
      return;
    }
    if (reviewerName.trim().length < 2) {
      toast.error("Please enter your name");
      return;
    }
    if (comment.trim().length < 5) {
      toast.error("Please write a short review (at least 5 characters)");
      return;
    }

    setSubmitting(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of photoFiles.slice(0, 3)) {
        if (!file.type.startsWith("image/") || file.size > 4 * 1024 * 1024) continue;
        const ext = file.name.split(".").pop()?.replace(/[^a-z0-9]/gi, "").toLowerCase() || "jpg";
        const path = `reviews/${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("site-images")
          .upload(path, file, { upsert: false, contentType: file.type });
        if (!upErr) {
          const { data: pub } = supabase.storage.from("site-images").getPublicUrl(path);
          if (pub?.publicUrl) uploadedUrls.push(pub.publicUrl);
        }
      }

      const { data, error } = await supabase
        .from("product_reviews")
        .insert({
          product_id: productId,
          user_id: userId,
          reviewer_name: reviewerName.trim().slice(0, 80),
          rating,
          fit_feedback: fitFeedback,
          comment: comment.trim().slice(0, 1000),
          photo_urls: uploadedUrls,
        })
        .select("id, reviewer_name, rating, fit_feedback, comment, photo_urls, verified_purchase, created_at")
        .single();

      if (error) {
        if (error.code === "42P01" || error.code === "PGRST205") {
          toast.error("Reviews database table isn't enabled yet. Run FEATURES_SETUP.sql in Supabase.");
        } else {
          toast.error(error.message || "Could not submit review");
        }
        return;
      }

      if (data) setReviews((prev) => [data as ReviewRow, ...prev]);
      setComment("");
      setPhotoFiles([]);
      setFormOpen(false);
      toast.success("Thanks for sharing your review!");
    } catch {
      toast.error("Could not submit review right now.");
    } finally {
      setSubmitting(false);
    }
  };

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((s, r) => s + Number(r.rating || 0), 0) / reviews.length).toFixed(1)
      : null;

  return (
    <section id="real-reviews" className="border-t border-[#d2cfca] pt-8 mt-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#565957]">
            Real Photos &amp; Verified Reviews
          </div>
          <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#151919]">
            Customer Reviews {reviews.length > 0 && <span className="text-base font-mono text-[#565957]">({reviews.length})</span>}
          </h2>
          {avgRating && (
            <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-[#151919]">
              <Star className="h-4 w-4 fill-[#151919] text-[#151919]" />
              <span>{avgRating} / 5</span>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setFormOpen((v) => !v)}
          className="self-start sm:self-auto border border-[#151919] bg-[#151919] text-[#eceae7] px-5 py-2.5 text-xs font-bold uppercase tracking-[0.16em] hover:bg-[#151919]/90 transition-colors cursor-pointer"
        >
          {formOpen ? "Close Form" : "Write a Photo Review"}
        </button>
      </div>

      {/* Universal Google Drive Real Product Photos Banner (Football Products Only) */}
      {showDriveGallery && (
        <a
          href={REAL_PHOTOS_DRIVE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-[#151919]/25 bg-[#e3e0dc]/70 hover:border-[#151919] p-4 transition-colors group"
        >
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 shrink-0 border border-[#151919]/20 bg-[#eceae7] flex items-center justify-center">
              <Camera className="h-5 w-5 text-[#151919]" />
            </div>
            <div>
              <div className="text-[13px] font-bold text-[#151919]">
                See Real Unedited Photos of Our Football Jerseys
              </div>
              <p className="text-[12px] text-[#565957] mt-0.5">
                Browse close-up fabric, crest, stitching &amp; print photos for {productName} and all football kits in our Google Drive album.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#151919] shrink-0 group-hover:underline">
            Open Drive Gallery <ExternalLink className="h-3.5 w-3.5" />
          </span>
        </a>
      )}

      {/* Review Submission Form */}
      {formOpen && (
        <form onSubmit={handleSubmit} className="mb-8 border border-[#d2cfca] bg-[#f4f3f1] p-5 space-y-4">
          {!userId && (
            <p className="text-xs font-medium text-[#b42318]">
              Please sign in to post a review or upload fit photos.
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-[0.18em] text-[#565957] mb-1.5">
                Your Name
              </label>
              <input
                type="text"
                value={reviewerName}
                onChange={(e) => setReviewerName(e.target.value)}
                maxLength={80}
                required
                placeholder="e.g. Rohan K."
                className="w-full h-10 border border-[#d2cfca] bg-[#eceae7] px-3 text-sm outline-none focus:border-[#151919]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-[0.18em] text-[#565957] mb-1.5">
                Fit Feedback
              </label>
              <select
                value={fitFeedback}
                onChange={(e) => setFitFeedback(e.target.value as any)}
                className="w-full h-10 border border-[#d2cfca] bg-[#eceae7] px-3 text-sm outline-none focus:border-[#151919]"
              >
                <option value="runs_small">Runs Small</option>
                <option value="true_to_size">True to Size</option>
                <option value="runs_large">Runs Large</option>
              </select>
            </div>
          </div>

          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#565957] mb-1.5">
              Rating
            </div>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n)}
                  aria-label={`Rate ${n} stars`}
                  className="p-1 cursor-pointer"
                >
                  <Star
                    className={`h-6 w-6 ${
                      n <= rating ? "fill-[#151919] text-[#151919]" : "text-[#b8b5b0]"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-[0.18em] text-[#565957] mb-1.5">
              Your Review
            </label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
              maxLength={1000}
              required
              placeholder="How's the fabric quality, crest detailing, and fit?"
              className="w-full border border-[#d2cfca] bg-[#eceae7] p-3 text-sm outline-none focus:border-[#151919]"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-[0.18em] text-[#565957] mb-1.5">
              Upload Photos (optional, up to 3 images, max 4 MB each)
            </label>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => setPhotoFiles(Array.from(e.target.files || []).slice(0, 3))}
              className="text-xs text-[#565957]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || !userId}
            className="inline-flex items-center gap-2 bg-[#151919] text-[#eceae7] px-6 py-2.5 text-xs font-bold uppercase tracking-[0.16em] disabled:opacity-50 cursor-pointer"
          >
            {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Submit Review
          </button>
        </form>
      )}

      {/* Review List */}
      {loading ? (
        <div className="py-6 text-xs text-[#565957]">Loading reviews…</div>
      ) : reviews.length === 0 ? (
        <div className="border border-[#d2cfca] bg-[#e3e0dc]/40 p-5 text-sm text-[#565957]">
          No written reviews for this jersey yet. Be the first to share a photo review above!
        </div>
      ) : (
        <div className="divide-y divide-[#d2cfca] border-t border-b border-[#d2cfca]">
          {reviews.map((r) => (
            <article key={r.id} className="py-5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-[#151919]">{r.reviewer_name}</span>
                  {r.verified_purchase && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#0fa958]">
                      <CheckCircle2 className="h-3 w-3" /> Verified Buyer
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-mono text-[#565957]">
                  {new Date(r.created_at).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      className={`h-3.5 w-3.5 ${
                        n <= r.rating ? "fill-[#151919] text-[#151919]" : "text-[#d2cfca]"
                      }`}
                    />
                  ))}
                </div>
                {r.fit_feedback && FIT_LABELS[r.fit_feedback] && (
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 border border-[#d2cfca] bg-[#e3e0dc] text-[#151919]">
                    Fit: {FIT_LABELS[r.fit_feedback]}
                  </span>
                )}
              </div>
              <p className="text-sm text-[#3f4240] leading-relaxed">{r.comment}</p>
              {Array.isArray(r.photo_urls) && r.photo_urls.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {r.photo_urls
                    .filter((u) => typeof u === "string" && u.startsWith("https://"))
                    .map((url, idx) => (
                      <a key={idx} href={url} target="_blank" rel="noopener noreferrer">
                        <img
                          src={url}
                          alt={`Customer photo ${idx + 1} for ${productName}`}
                          loading="lazy"
                          className="h-20 w-20 object-cover border border-[#d2cfca]"
                        />
                      </a>
                    ))}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
