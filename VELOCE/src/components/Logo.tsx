import { Link } from "@tanstack/react-router";

export function Logo({
  className = "",
  light = false,
}: {
  className?: string;
  showWord?: boolean;
  light?: boolean;
}) {
  return (
    <Link
      to="/"
      className={`notranslate group inline-flex items-center leading-none select-none py-1 transition-opacity hover:opacity-80 ${className}`}
      aria-label="Veloce home"
    >
      <span
        className={`bk text-[24px] sm:text-[32px] tracking-[-0.025em] leading-none transition-colors duration-200 ${
          light ? "text-[#eceae7]" : "text-[#151919]"
        }`}
      >
        VELOCE
      </span>
    </Link>
  );
}
