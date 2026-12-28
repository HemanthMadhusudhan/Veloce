/**
 * Smoothly scrolls an element into view below the fixed site navbar,
 * respecting prefers-reduced-motion.
 */
export function scrollToSection(
  el: HTMLElement | null | undefined,
  options?: { offset?: number; block?: "start" | "center"; delayMs?: number },
) {
  if (!el || typeof window === "undefined") return;
  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const behavior: ScrollBehavior = reduced ? "auto" : "smooth";

  const run = () => {
    if (!el.isConnected) return;
    if (options?.block === "center") {
      el.scrollIntoView({ behavior, block: "center" });
      return;
    }
    const offset = options?.offset ?? 84;
    const rect = el.getBoundingClientRect();
    const top = Math.max(0, window.scrollY + rect.top - offset);
    window.scrollTo({ top, behavior });
  };

  if (options?.delayMs && options.delayMs > 0) {
    window.setTimeout(run, options.delayMs);
  } else {
    requestAnimationFrame(() => requestAnimationFrame(run));
  }
}
