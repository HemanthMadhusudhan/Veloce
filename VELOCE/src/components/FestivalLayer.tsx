import { useEffect, useRef, useState } from "react";
import {
  Copy,
  Flame,
  Heart,
  Moon,
  PartyPopper,
  Snowflake,
  Sparkles,
  Tag,
  Wind,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useFestival } from "@/components/FestivalProvider";
import { formatFestivalCountdown, type FestivalEffect } from "@/lib/festivals";

export function FestivalIcon({ effect, className = "h-3.5 w-3.5" }: { effect: FestivalEffect; className?: string }) {
  switch (effect) {
    case "snow":
      return <Snowflake className={className} />;
    case "sparkles":
      return <Sparkles className={className} />;
    case "diyas":
      return <Flame className={className} />;
    case "stars":
      return <Moon className={className} />;
    case "confetti":
      return <PartyPopper className={className} />;
    case "petals":
      return <Heart className={className} />;
    case "kites":
      return <Wind className={className} />;
    case "sheen":
      return <Tag className={className} />;
    default:
      return <Sparkles className={className} />;
  }
}

export function FestivalBanner() {
  const { activeFestival, bannerVisible, now, dismissBanner } = useFestival();
  if (!activeFestival || !bannerVisible) return null;

  const countdown = formatFestivalCountdown(activeFestival.endsAt, now);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFestival.promoCode);
      toast.success(`Copied ${activeFestival.promoCode} (${activeFestival.discountPercent}% OFF)`);
    } catch {
      toast.success(`Use code ${activeFestival.promoCode} at checkout`);
    }
  };

  return (
    <div
      className="relative w-full h-9 flex items-center justify-center px-8 sm:px-10 text-[10.5px] sm:text-[11.5px] font-bold tracking-[0.06em] uppercase select-none"
      style={{
        backgroundColor: activeFestival.theme.bannerBg,
        color: activeFestival.theme.bannerFg,
        borderBottom: `1.5px solid ${activeFestival.theme.borderAccent}`,
      }}
      role="region"
      aria-label={`${activeFestival.name} offer banner`}
    >
      <div className="flex items-center gap-2 sm:gap-3 min-w-0 overflow-hidden">
        <FestivalIcon effect={activeFestival.effect} className="h-3.5 w-3.5 shrink-0 opacity-90" />
        <span className="truncate hidden md:inline">{activeFestival.headline}</span>
        <span className="truncate md:hidden">
          {activeFestival.shortName} · {activeFestival.discountPercent}% OFF
        </span>
        <button
          type="button"
          onClick={handleCopy}
          title={`Copy coupon code ${activeFestival.promoCode}`}
          className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono font-bold tracking-wider cursor-pointer transition-opacity hover:opacity-85 shrink-0"
          style={{
            backgroundColor: activeFestival.theme.badgeBg,
            color: activeFestival.theme.badgeFg,
          }}
        >
          <span>{activeFestival.promoCode}</span>
          <Copy className="h-2.5 w-2.5" />
        </button>
        <span className="hidden sm:inline font-mono text-[10px] opacity-80 shrink-0">
          {countdown}
        </span>
      </div>

      <button
        type="button"
        onClick={dismissBanner}
        aria-label="Dismiss festive banner"
        className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 p-1 opacity-75 hover:opacity-100 transition-opacity cursor-pointer"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

/** Realistic fairy-light canopy — used EXCLUSIVELY for Christmas and Diwali */
function StringLights({
  bulbCore = "#fff7cc",
  glow = "#d97706",
  altGlow,
  count = 20,
}: {
  bulbCore?: string;
  glow?: string;
  altGlow?: string;
  count?: number;
}) {
  const bulbs = Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1);
    const x = t * 1440;
    const seg = t < 0.5 ? t * 2 : (t - 0.5) * 2;
    const y = 10 + Math.sin(seg * Math.PI) * 52;
    return { x, y, delay: (i % 5) * 0.45, alt: altGlow && i % 2 === 1 };
  });

  return (
    <svg
      viewBox="0 0 1440 120"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-[calc(56px+var(--festival-banner-h,0px))] sm:top-[calc(70px+var(--festival-banner-h,0px))] w-full h-[64px] sm:h-[96px] z-[1]"
    >
      <defs>
        <radialGradient id="fest-bulb-a">
          <stop offset="0%" stopColor={glow} stopOpacity="0.95" />
          <stop offset="48%" stopColor={glow} stopOpacity="0.38" />
          <stop offset="100%" stopColor={glow} stopOpacity="0" />
        </radialGradient>
        {altGlow && (
          <radialGradient id="fest-bulb-b">
            <stop offset="0%" stopColor={altGlow} stopOpacity="0.95" />
            <stop offset="48%" stopColor={altGlow} stopOpacity="0.38" />
            <stop offset="100%" stopColor={altGlow} stopOpacity="0" />
          </radialGradient>
        )}
      </defs>
      <path
        d="M 0 10 Q 360 114 720 10 Q 1080 114 1440 10"
        fill="none"
        stroke="rgba(45,38,32,0.34)"
        strokeWidth="1.6"
      />
      {bulbs.map((b, idx) => (
        <g key={idx}>
          <circle cx={b.x} cy={b.y + 5} r="17" fill={b.alt ? "url(#fest-bulb-b)" : "url(#fest-bulb-a)"}>
            <animate
              attributeName="opacity"
              values="0.55;1;0.65;0.95;0.55"
              dur={`${2.5 + (idx % 4) * 0.55}s`}
              begin={`${b.delay}s`}
              repeatCount="indefinite"
            />
          </circle>
          <circle cx={b.x} cy={b.y + 5} r="4.2" fill={b.alt && altGlow ? altGlow : glow} opacity="0.88" />
          <circle cx={b.x} cy={b.y + 4.5} r="2.1" fill={bulbCore} />
        </g>
      ))}
    </svg>
  );
}

/**
 * Festival accents on the original untouched #eceae7 hero background.
 * Fairy lights appear ONLY for Christmas and Diwali.
 */
export function FestivalHeroBackdrop() {
  const { activeFestival } = useFestival();
  if (!activeFestival) return null;

  const { id } = activeFestival;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-[0]">
      {/* LIGHTS: STRICTLY CHRISTMAS & DIWALI ONLY */}
      {id === "christmas" && (
        <>
          <StringLights glow="#c99626" altGlow="#a62639" count={22} />
          <div
            className="pointer-events-none absolute inset-x-0 top-[calc(50px+var(--festival-banner-h,0px))] sm:top-[calc(62px+var(--festival-banner-h,0px))] h-[42px] sm:h-[62px] lg:h-[76px] drop-shadow-[0_6px_10px_rgba(21,25,25,0.12)]"
            style={{
              backgroundImage: "url(/festivals/christmas/garland.webp)",
              backgroundRepeat: "repeat-x",
              backgroundPosition: "top center",
              backgroundSize: "auto 100%",
            }}
          />
        </>
      )}
      {id === "diwali" && (
        <>
          <StringLights glow="#d97706" altGlow="#ea580c" count={22} />
          <img
            src="/festivals/diwali/gold-lanterns.webp"
            alt=""
            draggable={false}
            className="pointer-events-none hidden lg:block absolute left-[28%] xl:left-[25%] top-[calc(66px+var(--festival-banner-h,0px))] h-[155px] xl:h-[190px] w-auto select-none opacity-95"
          />
          <img
            src="/festivals/diwali/fireworks.webp"
            alt=""
            draggable={false}
            className="pointer-events-none absolute right-[18%] sm:right-[20%] top-[calc(120px+var(--festival-banner-h,0px))] sm:top-[calc(110px+var(--festival-banner-h,0px))] w-[100px] sm:w-[165px] lg:w-[220px] h-auto opacity-60 select-none"
          />
          <svg
            viewBox="0 0 500 500"
            className="absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2 w-[260px] sm:w-[460px] lg:w-[540px] opacity-[0.11]"
          >
            <circle cx="250" cy="250" r="220" fill="none" stroke="#c26d15" strokeWidth="1.4" strokeDasharray="6 10" />
            <circle cx="250" cy="250" r="175" fill="none" stroke="#d97706" strokeWidth="1" />
            {Array.from({ length: 16 }, (_, i) => (
              <ellipse
                key={i}
                cx="250"
                cy="90"
                rx="18"
                ry="48"
                fill="none"
                stroke="#c26d15"
                strokeWidth="1"
                transform={`rotate(${i * 22.5} 250 250)`}
              />
            ))}
          </svg>
        </>
      )}

      {/* NEW YEAR: cascading gold stars + starburst accents (no fairy lights) */}
      {id === "new-year" && (
        <>
          <img
            src="/festivals/new-year/stars.webp"
            alt=""
            draggable={false}
            className="pointer-events-none absolute left-0 top-[calc(56px+var(--festival-banner-h,0px))] sm:top-[calc(70px+var(--festival-banner-h,0px))] w-[110px] sm:w-[190px] lg:w-[260px] h-auto opacity-80 select-none"
          />
          <svg viewBox="0 0 600 600" className="absolute right-[3%] top-[14%] w-[150px] sm:w-[240px] lg:w-[300px] opacity-25">
            {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
              <line
                key={deg}
                x1="300"
                y1="300"
                x2={300 + Math.cos((deg * Math.PI) / 180) * 195}
                y2={300 + Math.sin((deg * Math.PI) / 180) * 195}
                stroke="#b88f28"
                strokeWidth="2"
                strokeDasharray="10 14"
              />
            ))}
          </svg>
        </>
      )}

      {/* EID-UL-FITR: crescent moon accent + gold border/emerald lanterns (eid-adha uses custom mosque-moon prop) */}
      {id === "eid-fitr" && (
        <>
          <div
            className="pointer-events-none absolute inset-x-0 top-[calc(56px+var(--festival-banner-h,0px))] sm:top-[calc(70px+var(--festival-banner-h,0px))] h-[88px] sm:h-[132px] lg:h-[162px] opacity-85"
            style={{
              backgroundImage: "url(/festivals/eid-fitr/gold-border.webp)",
              backgroundRepeat: "repeat-x",
              backgroundPosition: "top center",
              backgroundSize: "auto 100%",
            }}
          />
          <img
            src="/festivals/eid-fitr/emerald-lanterns.webp"
            alt=""
            draggable={false}
            className="pointer-events-none absolute right-0 top-[calc(56px+var(--festival-banner-h,0px))] sm:top-[calc(70px+var(--festival-banner-h,0px))] h-[130px] sm:h-[205px] lg:h-[260px] w-auto select-none"
          />
          <svg viewBox="0 0 180 180" className="absolute right-[4%] sm:right-[9%] top-[14%] w-[64px] sm:w-[110px] lg:w-[138px] opacity-85">
            <path d="M112 24 A66 66 0 1 0 156 122 A52 52 0 1 1 112 24 Z" fill="#c9a227" />
          </svg>
        </>
      )}

      {/* HALLOWEEN: crisp hanging black spiders silhouette border (no fairy lights) */}
      {id === "halloween" && (
        <div
          className="pointer-events-none absolute inset-x-0 top-[calc(56px+var(--festival-banner-h,0px))] sm:top-[calc(70px+var(--festival-banner-h,0px))] h-[88px] sm:h-[132px] lg:h-[162px] opacity-90"
          style={{
            backgroundImage: "url(/festivals/halloween/spiders.webp)",
            backgroundRepeat: "repeat-x",
            backgroundPosition: "top center",
            backgroundSize: "auto 100%",
          }}
        />
      )}

      {/* MAKAR SANKRANTI: golden harvest sun ring */}
      {id === "makar-sankranti" && (
        <div
          className="absolute right-[5%] sm:right-[9%] top-[14%] w-[68px] sm:w-[116px] lg:w-[148px] aspect-square rounded-full opacity-55"
          style={{ background: "radial-gradient(circle, #fde68a 0%, #f4b942 60%, transparent 74%)" }}
        />
      )}

      {/* GANESH: subtle festival geometry ring + marigold toran */}
      {id === "ganesh-chaturthi" && (
        <>
          <div
            className="pointer-events-none absolute inset-x-0 top-[calc(52px+var(--festival-banner-h,0px))] sm:top-[calc(64px+var(--festival-banner-h,0px))] h-[52px] sm:h-[76px] lg:h-[92px] drop-shadow-[0_4px_8px_rgba(21,25,25,0.1)]"
            style={{
              backgroundImage: "url(/festivals/ganesh-chaturthi/toran.webp)",
              backgroundRepeat: "repeat-x",
              backgroundPosition: "top center",
              backgroundSize: "auto 100%",
            }}
          />
          <svg viewBox="0 0 500 500" className="absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2 w-[260px] sm:w-[440px] lg:w-[540px] opacity-[0.11]">
            <circle cx="250" cy="250" r="220" fill="none" stroke="#c4451d" strokeWidth="2" strokeDasharray="6 10" />
            <circle cx="250" cy="250" r="175" fill="none" stroke="#d97706" strokeWidth="1.2" />
          </svg>
        </>
      )}

      {/* DUSSEHRA: orange marigold floral canopy (no fairy lights) */}
      {id === "dussehra" && (
        <img
          src="/festivals/dussehra/marigold-canopy.webp"
          alt=""
          draggable={false}
          className="pointer-events-none absolute inset-x-0 top-[calc(56px+var(--festival-banner-h,0px))] sm:top-[calc(70px+var(--festival-banner-h,0px))] w-full h-[145px] sm:h-[230px] lg:h-[310px] object-cover object-top select-none opacity-95"
        />
      )}

      {/* REPUBLIC / INDEPENDENCE DAY: tricolour hairline ribbon + bunting (Republic Day) + faint Ashoka wheel */}
      {(id === "republic-day" || id === "independence-day") && (
        <>
          <div
            className="absolute inset-x-0 top-[calc(56px+var(--festival-banner-h,0px))] sm:top-[calc(70px+var(--festival-banner-h,0px))] h-[3px]"
            style={{ background: "linear-gradient(90deg, #ff9933 0%, #ff9933 33.3%, #ffffff 33.3%, #ffffff 66.6%, #138808 66.6%, #138808 100%)" }}
          />
          {id === "republic-day" && (
            <div
              className="pointer-events-none absolute inset-x-0 top-[calc(59px+var(--festival-banner-h,0px))] sm:top-[calc(73px+var(--festival-banner-h,0px))] h-[70px] sm:h-[104px] lg:h-[126px]"
              style={{
                backgroundImage: "url(/festivals/republic-day/bunting.webp)",
                backgroundRepeat: "repeat-x",
                backgroundPosition: "top center",
                backgroundSize: "auto 100%",
              }}
            />
          )}
          {id === "independence-day" && (
            <>
              <div
                className="pointer-events-none absolute inset-x-0 top-[calc(59px+var(--festival-banner-h,0px))] sm:top-[calc(73px+var(--festival-banner-h,0px))] h-[74px] sm:h-[110px] lg:h-[136px] opacity-90"
                style={{
                  backgroundImage: "url(/festivals/independence-day/fireworks-top.webp)",
                  backgroundRepeat: "repeat-x",
                  backgroundPosition: "top center",
                  backgroundSize: "auto 100%",
                }}
              />
              <img
                src="/festivals/independence-day/wave-ribbon.webp"
                alt=""
                draggable={false}
                className="pointer-events-none absolute right-[1%] sm:right-[3%] top-[calc(176px+var(--festival-banner-h,0px))] sm:top-[calc(230px+var(--festival-banner-h,0px))] lg:top-[calc(128px+var(--festival-banner-h,0px))] w-[125px] sm:w-[215px] lg:w-[290px] h-auto opacity-95 select-none"
              />
            </>
          )}
          <svg viewBox="0 0 400 400" className="absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2 w-[220px] sm:w-[380px] lg:w-[460px] opacity-[0.07]">
            <circle cx="200" cy="200" r="165" fill="none" stroke="#1b2e68" strokeWidth="4" />
            <circle cx="200" cy="200" r="24" fill="#1b2e68" />
            {Array.from({ length: 24 }, (_, i) => (
              <line
                key={i}
                x1="200"
                y1="200"
                x2={200 + Math.cos((i * 15 * Math.PI) / 180) * 165}
                y2={200 + Math.sin((i * 15 * Math.PI) / 180) * 165}
                stroke="#1b2e68"
                strokeWidth="2.5"
              />
            ))}
          </svg>
        </>
      )}

      {/* BLACK FRIDAY: sleek monochrome + crimson top hairline */}
      {id === "black-friday" && (
        <div
          className="absolute inset-x-0 top-[calc(56px+var(--festival-banner-h,0px))] sm:top-[calc(70px+var(--festival-banner-h,0px))] h-[3px]"
          style={{ background: "linear-gradient(90deg, #151919 0%, #c9303e 50%, #151919 100%)" }}
        />
      )}

      {/* VALENTINES: cascading red & pink heart confetti canopy (no fairy lights) */}
      {id === "valentines" && (
        <div
          className="pointer-events-none absolute inset-x-0 top-[calc(56px+var(--festival-banner-h,0px))] sm:top-[calc(70px+var(--festival-banner-h,0px))] h-[108px] sm:h-[162px] lg:h-[200px] opacity-90"
          style={{
            backgroundImage: "url(/festivals/valentines/hearts-confetti.webp)",
            backgroundRepeat: "repeat-x",
            backgroundPosition: "top center",
            backgroundSize: "auto 100%",
          }}
        />
      )}

      {/* HOLI: vibrant rainbow gulal powder border along top edge (no fairy lights) */}
      {id === "holi" && (
        <div
          className="pointer-events-none absolute inset-x-0 top-[calc(56px+var(--festival-banner-h,0px))] sm:top-[calc(70px+var(--festival-banner-h,0px))] h-[78px] sm:h-[116px] lg:h-[140px] opacity-90"
          style={{
            backgroundImage: "url(/festivals/holi/powder-top.webp)",
            backgroundRepeat: "repeat-x",
            backgroundPosition: "top center",
            backgroundSize: "auto 100%",
          }}
        />
      )}

      {/* EASTER: spring cherry blossom canopy + grass & eggs border above headline (no fairy lights) */}
      {id === "easter" && (
        <>
          <img
            src="/festivals/easter/blossoms-top.webp"
            alt=""
            draggable={false}
            className="pointer-events-none absolute inset-x-0 top-[calc(56px+var(--festival-banner-h,0px))] sm:top-[calc(70px+var(--festival-banner-h,0px))] mx-auto w-full max-w-[1400px] h-[104px] sm:h-[154px] lg:h-[190px] object-contain object-top select-none opacity-95"
          />
          <div
            className={`pointer-events-none absolute inset-x-0 ${SAFE_FLOOR} h-[56px] sm:h-[82px] lg:h-[102px] opacity-95`}
            style={{
              backgroundImage: "url(/festivals/easter/grass-eggs.webp)",
              backgroundRepeat: "repeat-x",
              backgroundPosition: "bottom center",
              backgroundSize: "auto 100%",
            }}
          />
        </>
      )}

      {/* NAVRATRI: symmetric hanging marigold flower curtains (no fairy lights) */}
      {id === "navratri" && (
        <img
          src="/festivals/navratri/marigold-curtains.webp"
          alt=""
          draggable={false}
          className="pointer-events-none absolute inset-x-0 top-[calc(56px+var(--festival-banner-h,0px))] sm:top-[calc(70px+var(--festival-banner-h,0px))] w-full h-[160px] sm:h-[260px] lg:h-[360px] object-contain object-top select-none opacity-95"
        />
      )}

      {/* RAKSHA BANDHAN: silk crimson & gold accent hairline + centered wide ornate rakhi */}
      {id === "raksha-bandhan" && (
        <>
          <div
            className="absolute inset-x-0 top-[calc(56px+var(--festival-banner-h,0px))] sm:top-[calc(70px+var(--festival-banner-h,0px))] h-[3px]"
            style={{ background: "linear-gradient(90deg, #9d174d 0%, #e89c2e 50%, #9d174d 100%)" }}
          />
          <img
            src="/festivals/raksha-bandhan/wide-rakhi.webp"
            alt=""
            draggable={false}
            className="pointer-events-none absolute inset-x-0 mx-auto top-[calc(62px+var(--festival-banner-h,0px))] sm:top-[calc(76px+var(--festival-banner-h,0px))] w-[250px] sm:w-[420px] lg:w-[560px] h-auto opacity-95 select-none"
          />
        </>
      )}
    </div>
  );
}

type PlacedProp = {
  id: string;
  src: string;
  alt: string;
  positionClass: string;
  sizeClass: string;
  glowColor?: string;
  anim: "fest-sway" | "fest-pop" | "fest-hop" | "fest-glow";
  burstKind: FestivalEffect;
  reaction: string;
  flipX?: boolean;
};

// Responsive safe vertical zone strictly above OWN THE PITCH. on every viewport:
// Mobile (2-line headline ~160–210px tall): bottom-[clamp(185px,31svh,250px)]
// Tablet/Desktop (1-line headline ~140–195px tall): bottom-[clamp(170px,24vh,230px)]
const SAFE_FLOOR = "bottom-[clamp(185px,30svh,245px)] md:bottom-[clamp(170px,24vh,230px)]";
// Below the mobile/tablet button grid (<lg); hangs from the header on lg+ (left rakhi placed past the 260px UI column)
const RAKHI_HANG_LEFT =
  "left-[3%] top-[calc(172px+var(--festival-banner-h,0px))] sm:top-[calc(230px+var(--festival-banner-h,0px))] lg:left-[29%] xl:left-[26%] lg:top-[calc(76px+var(--festival-banner-h,0px))]";
const RAKHI_HANG_RIGHT =
  "right-[3%] top-[calc(172px+var(--festival-banner-h,0px))] sm:top-[calc(230px+var(--festival-banner-h,0px))] lg:right-[7%] lg:top-[calc(76px+var(--festival-banner-h,0px))]";
// Viewport-safe sizing so left props never climb into CUSTOM KITS on 1280x720 / 1024x768 laptops
const TALL_L = "h-[90px] sm:h-[clamp(112px,17vh,160px)] lg:h-[clamp(132px,20vh,225px)] w-auto max-h-[20vh]";
const TALL_R = "h-[100px] sm:h-[clamp(128px,20vh,185px)] lg:h-[clamp(160px,26vh,290px)] w-auto max-h-[28vh]";
const WIDE_L = "w-[84px] sm:w-[136px] lg:w-[190px] xl:w-[225px] h-auto max-h-[16vh] sm:max-h-[20vh]";
const WIDE_R = "w-[92px] sm:w-[155px] lg:w-[225px] xl:w-[275px] h-auto max-h-[20vh] sm:max-h-[26vh]";

/**
 * 18 STRICTLY UNIQUE festival props — zero images repeated across different festivals!
 * Responsive left/right stage layout on mobile, tablet, laptop, and desktop.
 */
function getSceneProps(festivalId: string): PlacedProp[] {
  const src = `/festivals/${festivalId}.webp`;

  switch (festivalId) {
    case "christmas":
      return [
        {
          id: "xmas-baubles",
          src: "/festivals/christmas/baubles.webp",
          alt: "Hanging red Christmas snowflake baubles",
          positionClass:
            "right-[3%] top-[calc(172px+var(--festival-banner-h,0px))] sm:top-[calc(230px+var(--festival-banner-h,0px))] lg:right-[8%] lg:top-[calc(74px+var(--festival-banner-h,0px))]",
          sizeClass: "h-[92px] sm:h-[135px] lg:h-[195px] xl:h-[235px] w-auto",
          glowColor: "rgba(185,28,28,0.38)",
          anim: "fest-sway",
          burstKind: "sparkles",
          reaction: "Merry Christmas!",
        },
        {
          id: "xmas-friends",
          src: "/festivals/christmas/friends.webp",
          alt: "Christmas bears, mouse and penguin with gifts",
          positionClass: `left-[1.5%] sm:left-[2.5%] xl:left-[3.5%] ${SAFE_FLOOR}`,
          sizeClass: WIDE_L,
          glowColor: "rgba(217,158,38,0.42)",
          anim: "fest-hop",
          burstKind: "snow",
          reaction: "Happy Holidays!",
        },
        {
          id: "xmas-tree",
          src: "/festivals/christmas/tree.webp",
          alt: "Decorated Christmas tree with gold star",
          positionClass: `right-[1.5%] sm:right-[2.5%] xl:right-[4%] ${SAFE_FLOOR}`,
          sizeClass: TALL_R,
          glowColor: "rgba(217,158,38,0.5)",
          anim: "fest-sway",
          burstKind: "snow",
          reaction: "Merry Christmas!",
        },
      ];

    case "diwali":
      return [
        {
          id: "diwali-wreaths",
          src: "/festivals/diwali/floral-diyas.webp",
          alt: "Hanging red and yellow floral diya wreaths",
          positionClass:
            "right-[3%] top-[calc(172px+var(--festival-banner-h,0px))] sm:top-[calc(230px+var(--festival-banner-h,0px))] lg:right-[6%] lg:top-[calc(70px+var(--festival-banner-h,0px))]",
          sizeClass: "w-[120px] sm:w-[185px] lg:w-[235px] xl:w-[275px] h-auto",
          glowColor: "rgba(245,158,11,0.5)",
          anim: "fest-sway",
          burstKind: "diyas",
          reaction: "Shubh Deepavali!",
        },
        {
          id: "diwali-crackers",
          src: "/festivals/diwali/crackers.webp",
          alt: "Bursting red Diwali firecracker string",
          positionClass: `left-[1.5%] sm:left-[2.5%] xl:left-[3.5%] ${SAFE_FLOOR}`,
          sizeClass: TALL_L,
          glowColor: "rgba(234,88,12,0.52)",
          anim: "fest-pop",
          burstKind: "sparkles",
          reaction: "Happy Diwali!",
        },
        {
          id: "diwali-r",
          src,
          alt: "Lit Diwali oil diyas",
          positionClass: `right-[1.5%] sm:right-[2.5%] xl:right-[4%] ${SAFE_FLOOR}`,
          sizeClass: WIDE_R,
          glowColor: "rgba(245,158,11,0.62)",
          anim: "fest-glow",
          burstKind: "diyas",
          reaction: "Shubh Deepavali!",
        },
      ];

    case "new-year":
      return [
        {
          id: "ny-bauble27",
          src: "/festivals/new-year/bauble-2027.webp",
          alt: "Hanging Happy New Year 2027 ornament",
          positionClass:
            "right-[3%] top-[calc(172px+var(--festival-banner-h,0px))] sm:top-[calc(230px+var(--festival-banner-h,0px))] lg:right-[7%] lg:top-[calc(74px+var(--festival-banner-h,0px))]",
          sizeClass: "h-[92px] sm:h-[135px] lg:h-[185px] xl:h-[215px] w-auto",
          glowColor: "rgba(212,175,55,0.48)",
          anim: "fest-sway",
          burstKind: "sparkles",
          reaction: "Happy New Year 2027!",
        },
        {
          id: "ny-bottle",
          src: "/festivals/new-year/champagne-pop.webp",
          alt: "Popping champagne bottle spray",
          positionClass: `right-[1.5%] sm:right-[2.5%] xl:right-[4%] ${SAFE_FLOOR}`,
          sizeClass: TALL_R,
          glowColor: "rgba(212,175,55,0.52)",
          anim: "fest-pop",
          burstKind: "sparkles",
          reaction: "Happy New Year!",
        },
      ];

    case "makar-sankranti":
      return [
        {
          id: "sank-kites",
          src: "/festivals/makar-sankranti/kites-chikki.webp",
          alt: "Sankranti kites, spool and sesame chikki",
          positionClass:
            "right-[0.5%] sm:right-[1.5%] xl:right-[2.5%] top-[calc(172px+var(--festival-banner-h,0px))] sm:top-[calc(228px+var(--festival-banner-h,0px))] lg:top-[calc(76px+var(--festival-banner-h,0px))]",
          sizeClass: "h-[165px] sm:h-[250px] lg:h-[38vh] max-h-[370px] w-auto",
          glowColor: "rgba(244,185,66,0.42)",
          anim: "fest-sway",
          burstKind: "kites",
          reaction: "Kai Po Che!",
        },
        {
          id: "sank-l",
          src,
          alt: "Painted Sankranti butter pots",
          positionClass: `left-[1.5%] sm:left-[2.5%] xl:left-[4%] ${SAFE_FLOOR}`,
          sizeClass: WIDE_L,
          glowColor: "rgba(244,185,66,0.4)",
          anim: "fest-hop",
          burstKind: "kites",
          reaction: "Happy Sankranti!",
          flipX: true,
        },
        {
          id: "sank-r",
          src,
          alt: "Traditional Pongal clay butter pots",
          positionClass: `right-[1.5%] sm:right-[2.5%] xl:right-[4%] ${SAFE_FLOOR}`,
          sizeClass: WIDE_R,
          glowColor: "rgba(244,185,66,0.45)",
          anim: "fest-hop",
          burstKind: "kites",
          reaction: "Happy Pongal!",
        },
      ];

    case "ganesh-chaturthi":
      return [
        {
          id: "gan-pots",
          src: "/festivals/ganesh-chaturthi/marigold-pots.webp",
          alt: "Brass-trimmed pots overflowing with marigold flowers",
          positionClass: `left-[1.5%] sm:left-[2.5%] xl:left-[3.5%] ${SAFE_FLOOR}`,
          sizeClass: WIDE_L,
          glowColor: "rgba(245,158,11,0.42)",
          anim: "fest-hop",
          burstKind: "petals",
          reaction: "Ganpati Bappa Morya!",
        },
        {
          id: "gan-idol",
          src: "/festivals/ganesh-chaturthi/ganesha.webp",
          alt: "Lord Ganesha idol in saffron and gold",
          positionClass: `right-[1.5%] sm:right-[2.5%] xl:right-[4%] ${SAFE_FLOOR}`,
          sizeClass: TALL_R,
          glowColor: "rgba(245,158,11,0.48)",
          anim: "fest-glow",
          burstKind: "petals",
          reaction: "Ganpati Bappa Morya!",
        },
      ];

    case "black-friday":
      return [
        {
          id: "bf-tags",
          src: "/festivals/black-friday/black-friday-tags.webp",
          alt: "Hanging Black Friday price tags",
          positionClass:
            "right-[3%] top-[calc(172px+var(--festival-banner-h,0px))] sm:top-[calc(230px+var(--festival-banner-h,0px))] lg:right-[7%] lg:top-[calc(72px+var(--festival-banner-h,0px))]",
          sizeClass: "h-[92px] sm:h-[135px] lg:h-[185px] xl:h-[215px] w-auto",
          glowColor: "rgba(201,48,62,0.28)",
          anim: "fest-sway",
          burstKind: "sheen",
          reaction: "25% OFF Live!",
        },
        {
          id: "bf-balloons",
          src: "/festivals/black-friday/black-balloons.webp",
          alt: "Glossy black helium balloons bouquet",
          positionClass: `left-[1.5%] sm:left-[2.5%] xl:left-[3.5%] ${SAFE_FLOOR}`,
          sizeClass: TALL_L,
          glowColor: "rgba(21,25,25,0.22)",
          anim: "fest-sway",
          burstKind: "sheen",
          reaction: "Black Friday Drop!",
        },
        {
          id: "bf-r",
          src,
          alt: "Matte black luxury gift box",
          positionClass: `right-[1.5%] sm:right-[2.5%] xl:right-[4%] ${SAFE_FLOOR}`,
          sizeClass: "w-[90px] sm:w-[148px] lg:w-[215px] xl:w-[260px] h-auto max-h-[20vh] sm:max-h-[26vh]",
          glowColor: "rgba(201,48,62,0.34)",
          anim: "fest-pop",
          burstKind: "sheen",
          reaction: "Black Friday Live!",
        },
      ];

    case "raksha-bandhan":
      return [
        {
          id: "rakhi-hanging",
          src: "/festivals/raksha-bandhan/hanging-rakhis.webp",
          alt: "Hanging ornate beaded rakhis",
          positionClass:
            "right-[3%] top-[calc(172px+var(--festival-banner-h,0px))] sm:top-[calc(230px+var(--festival-banner-h,0px))] lg:right-[7%] lg:top-[calc(72px+var(--festival-banner-h,0px))]",
          sizeClass: "h-[92px] sm:h-[135px] lg:h-[185px] xl:h-[220px] w-auto",
          glowColor: "rgba(232,156,46,0.42)",
          anim: "fest-sway",
          burstKind: "sparkles",
          reaction: "Happy Raksha Bandhan!",
        },
        {
          id: "rakhi-text",
          src: "/festivals/raksha-bandhan/raksha-text.webp",
          alt: "Raksha Bandhan calligraphy",
          positionClass: `left-[1.5%] sm:left-[2.5%] xl:left-[3.5%] ${SAFE_FLOOR}`,
          sizeClass: WIDE_L,
          glowColor: "rgba(157,23,77,0.3)",
          anim: "fest-pop",
          burstKind: "sparkles",
          reaction: "Happy Rakhi!",
        },
      ];

    case "onam":
      return [
        {
          id: "onam-umbrellas",
          src: "/festivals/onam/umbrellas.webp",
          alt: "Festive Onam umbrellas and petals",
          positionClass:
            "right-[2%] top-[calc(172px+var(--festival-banner-h,0px))] sm:top-[calc(230px+var(--festival-banner-h,0px))] lg:right-[6%] lg:top-[calc(76px+var(--festival-banner-h,0px))]",
          sizeClass: "h-[92px] sm:h-[135px] lg:h-[190px] xl:h-[225px] w-auto",
          glowColor: "rgba(212,175,55,0.38)",
          anim: "fest-sway",
          burstKind: "petals",
          reaction: "Happy Onam!",
        },
        {
          id: "onam-sadya",
          src: "/festivals/onam/sadya.webp",
          alt: "Traditional Onam Sadya feast on banana leaf",
          positionClass: "hidden lg:flex left-[29%] xl:left-[26%] top-[calc(94px+var(--festival-banner-h,0px))]",
          sizeClass: "w-[135px] xl:w-[165px] h-auto",
          glowColor: "rgba(101,163,13,0.28)",
          anim: "fest-hop",
          burstKind: "petals",
          reaction: "Onam Ashamsakal!",
        },
        {
          id: "onam-boat",
          src: "/festivals/onam/snake-boat.webp",
          alt: "Kerala snake boat with Happy Onam lettering",
          positionClass: `left-[1.5%] sm:left-[2.5%] xl:left-[3.5%] ${SAFE_FLOOR}`,
          sizeClass: WIDE_L,
          glowColor: "rgba(212,175,55,0.38)",
          anim: "fest-pop",
          burstKind: "petals",
          reaction: "Happy Onam!",
        },
        {
          id: "onam-pots",
          src: "/festivals/onam/onam-pots.webp",
          alt: "Terracotta pots with banana leaf, wheat and lit diyas",
          positionClass: `right-[1.5%] sm:right-[2.5%] xl:right-[4%] ${SAFE_FLOOR}`,
          sizeClass: WIDE_R,
          glowColor: "rgba(217,119,6,0.36)",
          anim: "fest-glow",
          burstKind: "petals",
          reaction: "Happy Onam!",
        },
      ];

    case "navratri":
      return [
        {
          id: "nav-decor",
          src: "/festivals/navratri/hanging-decor.webp",
          alt: "Hanging purple and gold Navratri diyas and flowers",
          positionClass:
            "right-[3%] top-[calc(172px+var(--festival-banner-h,0px))] sm:top-[calc(230px+var(--festival-banner-h,0px))] lg:right-[6%] lg:top-[calc(74px+var(--festival-banner-h,0px))]",
          sizeClass: "w-[130px] sm:w-[205px] lg:w-[255px] xl:w-[295px] h-auto",
          glowColor: "rgba(168,85,247,0.34)",
          anim: "fest-sway",
          burstKind: "sparkles",
          reaction: "Shubh Navratri!",
        },
        {
          id: "nav-dandiya",
          src: "/festivals/navratri/dandiya-sticks.webp",
          alt: "Traditional painted dandiya sticks with bells",
          positionClass: `right-[1.5%] sm:right-[2.5%] xl:right-[4%] ${SAFE_FLOOR}`,
          sizeClass: TALL_R,
          glowColor: "rgba(245,158,11,0.38)",
          anim: "fest-pop",
          burstKind: "sparkles",
          reaction: "Happy Navratri!",
        },
      ];

    case "dussehra":
      return [
        {
          id: "dus-text",
          src: "/festivals/dussehra/dussehra-text.webp",
          alt: "Happy Dussehra calligraphy with bow and arrow",
          positionClass: `left-[1.5%] sm:left-[2.5%] xl:left-[3.5%] ${SAFE_FLOOR}`,
          sizeClass: WIDE_L,
          glowColor: "rgba(244,185,66,0.38)",
          anim: "fest-pop",
          burstKind: "petals",
          reaction: "Happy Dussehra!",
        },
        {
          id: "dus-rama",
          src: "/festivals/dussehra/rama-ravana.webp",
          alt: "Lord Rama aiming arrow at Ravana",
          positionClass: `right-[1.5%] sm:right-[2.5%] xl:right-[4%] ${SAFE_FLOOR}`,
          sizeClass: TALL_R,
          glowColor: "rgba(234,88,12,0.42)",
          anim: "fest-glow",
          burstKind: "petals",
          reaction: "Happy Vijayadashami!",
        },
      ];

    case "republic-day":
      return [
        {
          id: "rep-balloons",
          src: "/festivals/republic-day/balloons.webp",
          alt: "Tricolour Indian flag balloons",
          positionClass:
            "right-[3%] top-[calc(172px+var(--festival-banner-h,0px))] sm:top-[calc(230px+var(--festival-banner-h,0px))] lg:right-[8%] lg:top-[calc(82px+var(--festival-banner-h,0px))]",
          sizeClass: "h-[92px] sm:h-[135px] lg:h-[185px] xl:h-[215px] w-auto",
          glowColor: "rgba(255,153,51,0.34)",
          anim: "fest-sway",
          burstKind: "confetti",
          reaction: "Happy Republic Day!",
        },
        {
          id: "rep-qutub",
          src: "/festivals/republic-day/qutub-minar.webp",
          alt: "Qutub Minar with Happy Republic Day tricolour ribbon",
          positionClass: `left-[1.5%] sm:left-[2.5%] xl:left-[3.5%] ${SAFE_FLOOR}`,
          sizeClass: TALL_L,
          glowColor: "rgba(255,153,51,0.32)",
          anim: "fest-pop",
          burstKind: "confetti",
          reaction: "Jai Hind!",
        },
        {
          id: "rep-r",
          src,
          alt: "Tricolour silk rosettes and India Gate",
          positionClass: `right-[1.5%] sm:right-[2.5%] xl:right-[4%] ${SAFE_FLOOR}`,
          sizeClass: WIDE_R,
          glowColor: "rgba(19,136,8,0.28)",
          anim: "fest-sway",
          burstKind: "confetti",
          reaction: "Happy Republic Day!",
        },
      ];

    case "valentines":
      return [
        {
          id: "val-hanging",
          src: "/festivals/valentines/hanging-hearts.webp",
          alt: "Hanging red beaded hearts",
          positionClass:
            "right-[3%] top-[calc(172px+var(--festival-banner-h,0px))] sm:top-[calc(230px+var(--festival-banner-h,0px))] lg:right-[7%] lg:top-[calc(70px+var(--festival-banner-h,0px))]",
          sizeClass: "h-[88px] sm:h-[128px] lg:h-[175px] xl:h-[205px] w-auto",
          glowColor: "rgba(190,18,60,0.34)",
          anim: "fest-sway",
          burstKind: "petals",
          reaction: "Happy Valentine's!",
        },
        {
          id: "val-bouquet",
          src,
          alt: "Deep crimson rose bouquet",
          positionClass: `left-[1.5%] sm:left-[2.5%] xl:left-[3.5%] ${SAFE_FLOOR}`,
          sizeClass: TALL_L,
          glowColor: "rgba(190,18,60,0.3)",
          anim: "fest-sway",
          burstKind: "petals",
          reaction: "With Love!",
          flipX: true,
        },
        {
          id: "val-box",
          src: "/festivals/valentines/heart-box.webp",
          alt: "Heart gift box with floating balloons",
          positionClass: `right-[1.5%] sm:right-[2.5%] xl:right-[4%] ${SAFE_FLOOR}`,
          sizeClass: TALL_R,
          glowColor: "rgba(225,29,72,0.36)",
          anim: "fest-hop",
          burstKind: "petals",
          reaction: "Happy Valentine's!",
        },
      ];

    case "eid-fitr":
      return [
        {
          id: "eid-callig",
          src: "/festivals/eid-fitr/eid-calligraphy.webp",
          alt: "Eid Al-Fitr gold dome calligraphy",
          positionClass: `left-[1.5%] sm:left-[2.5%] xl:left-[3.5%] ${SAFE_FLOOR}`,
          sizeClass: WIDE_L,
          glowColor: "rgba(201,162,39,0.4)",
          anim: "fest-glow",
          burstKind: "stars",
          reaction: "Eid Mubarak!",
        },
        {
          id: "eid-r",
          src,
          alt: "Antique brass Eid fanoos lantern",
          positionClass: `right-[1.5%] sm:right-[2.5%] xl:right-[4%] ${SAFE_FLOOR}`,
          sizeClass: TALL_R,
          glowColor: "rgba(201,162,39,0.45)",
          anim: "fest-glow",
          burstKind: "stars",
          reaction: "Eid Mubarak!",
        },
      ];

    case "holi":
      return [
        {
          id: "holi-bowls",
          src: "/festivals/holi/gulal-bowls.webp",
          alt: "Vibrant Holi gulal bowls and color splashes",
          positionClass: `left-[1.5%] sm:left-[2.5%] xl:left-[3.5%] ${SAFE_FLOOR}`,
          sizeClass: WIDE_L,
          glowColor: "rgba(236,72,153,0.34)",
          anim: "fest-pop",
          burstKind: "colors",
          reaction: "Happy Holi!",
        },
        {
          id: "holi-r",
          src,
          alt: "Brass platter of Holi gulal powders",
          positionClass: `right-[1.5%] sm:right-[2.5%] xl:right-[4%] ${SAFE_FLOOR}`,
          sizeClass: WIDE_R,
          glowColor: "rgba(245,158,11,0.36)",
          anim: "fest-pop",
          burstKind: "colors",
          reaction: "Rang Barse!",
        },
      ];

    case "easter":
      return [
        {
          id: "easter-cluster",
          src: "/festivals/easter/eggs-cluster.webp",
          alt: "Colorful painted Easter eggs",
          positionClass: `left-[1.5%] sm:left-[2.5%] xl:left-[3.5%] ${SAFE_FLOOR}`,
          sizeClass: WIDE_L,
          glowColor: "rgba(236,72,153,0.28)",
          anim: "fest-hop",
          burstKind: "blossoms",
          reaction: "Happy Easter!",
        },
      ];

    case "eid-adha":
      return [
        {
          id: "adha-moon",
          src: "/festivals/eid-adha/mosque-moon.webp",
          alt: "Golden filigree crescent moon with mosque silhouette and lanterns",
          positionClass:
            "right-[3%] top-[calc(172px+var(--festival-banner-h,0px))] sm:top-[calc(230px+var(--festival-banner-h,0px))] lg:right-[7%] lg:top-[calc(72px+var(--festival-banner-h,0px))]",
          sizeClass: "h-[96px] sm:h-[140px] lg:h-[195px] xl:h-[225px] w-auto",
          glowColor: "rgba(217,158,38,0.45)",
          anim: "fest-sway",
          burstKind: "stars",
          reaction: "Eid Mubarak!",
        },
        {
          id: "adha-lantern",
          src: "/festivals/eid-adha/rose-lantern.webp",
          alt: "Glowing golden lantern with pastel roses",
          positionClass: `left-[1.5%] sm:left-[2.5%] xl:left-[3.5%] ${SAFE_FLOOR}`,
          sizeClass: TALL_L,
          glowColor: "rgba(244,114,182,0.34)",
          anim: "fest-glow",
          burstKind: "stars",
          reaction: "Eid-ul-Adha Mubarak!",
        },
        {
          id: "adha-r",
          src: "/festivals/eid-adha/eid-mubarak.webp",
          alt: "Eid Mubarak calligraphy",
          positionClass: `right-[1.5%] sm:right-[2.5%] xl:right-[4%] ${SAFE_FLOOR}`,
          sizeClass: WIDE_R,
          glowColor: "rgba(201,162,39,0.28)",
          anim: "fest-glow",
          burstKind: "stars",
          reaction: "Eid-ul-Adha Mubarak!",
        },
      ];

    case "independence-day":
      return [
        {
          id: "ind-flag-ribbon",
          src: "/festivals/independence-day/flag-ribbon.webp",
          alt: "3D waving Indian tricolour flag ribbon",
          positionClass: `left-[1.5%] sm:left-[2.5%] xl:left-[3.5%] ${SAFE_FLOOR}`,
          sizeClass: WIDE_L,
          glowColor: "rgba(255,153,51,0.34)",
          anim: "fest-sway",
          burstKind: "confetti",
          reaction: "Happy Independence Day!",
        },
        {
          id: "ind-r",
          src,
          alt: "Brass desk flag with Indian tricolour",
          positionClass: `right-[1.5%] sm:right-[2.5%] xl:right-[4%] ${SAFE_FLOOR}`,
          sizeClass: TALL_R,
          glowColor: "rgba(19,136,8,0.3)",
          anim: "fest-sway",
          burstKind: "confetti",
          reaction: "Jai Hind!",
        },
      ];

    case "halloween":
      return [
        {
          id: "hal-text",
          src: "/festivals/halloween/halloween-text.webp",
          alt: "Happy Halloween purple and amber lettering with bats",
          positionClass: `left-[1.5%] sm:left-[2.5%] xl:left-[3.5%] ${SAFE_FLOOR}`,
          sizeClass: WIDE_L,
          glowColor: "rgba(126,34,206,0.34)",
          anim: "fest-pop",
          burstKind: "diyas",
          reaction: "Happy Halloween!",
        },
        {
          id: "hal-sale",
          src: "/festivals/halloween/pumpkin-sale.webp",
          alt: "Halloween sale podium with witch-hat jack-o'-lantern and balloons",
          positionClass: `right-[1.5%] sm:right-[2.5%] xl:right-[4%] ${SAFE_FLOOR}`,
          sizeClass: WIDE_R,
          glowColor: "rgba(255,123,28,0.48)",
          anim: "fest-hop",
          burstKind: "diyas",
          reaction: "Trick or Treat!",
        },
      ];

    default: {
      // Covers holi, eid-fitr, eid-adha, republic-day, independence-day, valentines, easter — each strictly using its OWN unique .webp
      const meta: Record<string, { alt: string; reaction: string; anim: PlacedProp["anim"]; burst: FestivalEffect; isTall?: boolean }> = {
        holi: { alt: "Brass platter of Holi gulal powders", reaction: "Happy Holi!", anim: "fest-pop", burst: "colors" },
        "eid-fitr": { alt: "Antique brass Eid fanoos lantern", reaction: "Eid Mubarak!", anim: "fest-glow", burst: "stars", isTall: true },
        "eid-adha": { alt: "Hammered brass crescent sculpture", reaction: "Eid-ul-Adha Mubarak!", anim: "fest-glow", burst: "stars", isTall: true },
        "republic-day": { alt: "Tricolour silk rosettes and India Gate", reaction: "Happy Republic Day!", anim: "fest-sway", burst: "confetti" },
        "independence-day": { alt: "Brass desk flag with Indian tricolour", reaction: "Jai Hind!", anim: "fest-sway", burst: "confetti", isTall: true },
        valentines: { alt: "Deep crimson rose bouquet", reaction: "Happy Valentine's!", anim: "fest-sway", burst: "petals", isTall: true },
        easter: { alt: "Pastel ceramic Easter eggs in nest", reaction: "Happy Easter!", anim: "fest-hop", burst: "blossoms" },
      };
      const m = meta[festivalId];
      if (!m) return [];
      const sizeL = m.isTall ? TALL_L : WIDE_L;
      const sizeR = m.isTall ? TALL_R : WIDE_R;
      return [
        {
          id: `${festivalId}-l`,
          src,
          alt: m.alt,
          positionClass: `left-[1.5%] sm:left-[2.5%] xl:left-[4%] ${SAFE_FLOOR}`,
          sizeClass: sizeL,
          glowColor: "rgba(21,25,25,0.16)",
          anim: m.anim,
          burstKind: m.burst,
          reaction: m.reaction,
          flipX: true,
        },
        {
          id: `${festivalId}-r`,
          src,
          alt: m.alt,
          positionClass: `right-[1.5%] sm:right-[2.5%] xl:right-[4%] ${SAFE_FLOOR}`,
          sizeClass: sizeR,
          glowColor: "rgba(21,25,25,0.18)",
          anim: m.anim,
          burstKind: m.burst,
          reaction: m.reaction,
        },
      ];
    }
  }
}

const BACKDROP_ASSET_URLS: Record<string, string[]> = {
  christmas: ["/festivals/christmas/garland.webp"],
  diwali: ["/festivals/diwali/gold-lanterns.webp", "/festivals/diwali/fireworks.webp"],
  "new-year": ["/festivals/new-year/stars.webp"],
  "eid-fitr": ["/festivals/eid-fitr/gold-border.webp", "/festivals/eid-fitr/emerald-lanterns.webp"],
  halloween: ["/festivals/halloween/spiders.webp"],
  "ganesh-chaturthi": ["/festivals/ganesh-chaturthi/toran.webp"],
  dussehra: ["/festivals/dussehra/marigold-canopy.webp"],
  "republic-day": ["/festivals/republic-day/bunting.webp"],
  "independence-day": [
    "/festivals/independence-day/fireworks-top.webp",
    "/festivals/independence-day/wave-ribbon.webp",
  ],
  valentines: ["/festivals/valentines/hearts-confetti.webp"],
  holi: ["/festivals/holi/powder-top.webp"],
  easter: ["/festivals/easter/blossoms-top.webp", "/festivals/easter/grass-eggs.webp"],
  navratri: ["/festivals/navratri/marigold-curtains.webp"],
  "raksha-bandhan": ["/festivals/raksha-bandhan/wide-rakhi.webp"],
};

export function getFestivalAssetUrls(festivalId: string): string[] {
  const urls = new Set<string>(BACKDROP_ASSET_URLS[festivalId] ?? []);
  for (const prop of getSceneProps(festivalId)) {
    urls.add(prop.src);
  }
  return Array.from(urls);
}

/** Responsive multi-prop stage strictly above OWN THE PITCH. on mobile, tablet, laptop & desktop */
export function FestivalHeroStage() {
  const { activeFestival } = useFestival();
  const [pulseMap, setPulseMap] = useState<Record<string, number>>({});
  const [glowMap, setGlowMap] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setPulseMap({});
    setGlowMap({});
  }, [activeFestival?.id]);

  if (!activeFestival) return null;
  const props = getSceneProps(activeFestival.id);
  if (props.length === 0) return null;

  const fireBurst = (prop: PlacedProp, el: HTMLButtonElement | null) => {
    if (el) {
      const rect = el.getBoundingClientRect();
      window.dispatchEvent(
        new CustomEvent("festival-prop-burst", {
          detail: {
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height * 0.42,
            effect: prop.burstKind,
            colors: activeFestival.theme.particleColors,
          },
        }),
      );
    }
    setPulseMap((m) => ({ ...m, [prop.id]: (m[prop.id] || 0) + 1 }));
    setGlowMap((m) => ({ ...m, [prop.id]: true }));
    window.setTimeout(() => {
      setGlowMap((m) => ({ ...m, [prop.id]: false }));
    }, 1100);
  };

  return (
    <>
      {props.map((prop) => {
        const pulse = pulseMap[prop.id] || 0;
        const glowing = Boolean(glowMap[prop.id]);
        return (
          <button
            key={prop.id}
            type="button"
            onClick={(e) => fireBurst(prop, e.currentTarget)}
            title={prop.reaction}
            aria-label={prop.alt}
            className={`flex flex-col items-center justify-end absolute ${prop.positionClass} z-[2] cursor-pointer outline-none select-none group`}
          >
            {prop.glowColor && (
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-[-18%] rounded-full blur-3xl transition-opacity duration-500 ${
                  glowing ? "opacity-75" : "opacity-0 group-hover:opacity-45"
                }`}
                style={{ background: `radial-gradient(circle, ${prop.glowColor} 0%, transparent 68%)` }}
              />
            )}
            <img
              key={`${prop.id}-${pulse}`}
              src={prop.src}
              alt={prop.alt}
              loading="eager"
              decoding="sync"
              draggable={false}
              className={`relative ${prop.sizeClass} object-contain object-bottom transition-transform duration-300 ${
                prop.flipX ? "-scale-x-100 group-hover:scale-x-[-1.04] group-hover:scale-y-[1.04]" : "group-hover:scale-[1.04]"
              } drop-shadow-[0_8px_14px_rgba(21,25,25,0.14)] ${pulse > 0 ? prop.anim : ""}`}
            />
          </button>
        );
      })}
    </>
  );
}

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  depth: number;
  angle: number;
  spin: number;
  phase: number;
  color: string;
  life?: number;
  maxLife?: number;
  gravity?: number;
  effectKind: FestivalEffect;
};

function drawSnowflakeCrystal(ctx: CanvasRenderingContext2D, r: number, color: string) {
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(0.9, r * 0.16);
  ctx.lineCap = "round";
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -r);
    ctx.moveTo(0, -r * 0.55);
    ctx.lineTo(-r * 0.28, -r * 0.78);
    ctx.moveTo(0, -r * 0.55);
    ctx.lineTo(r * 0.28, -r * 0.78);
    ctx.stroke();
    ctx.restore();
  }
}

export function FestivalAmbientCanvas() {
  const { activeFestival } = useFestival();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!activeFestival) return;
    if (typeof window === "undefined") return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (reduced) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = window.innerWidth;
    let height = window.innerHeight;
    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize, { passive: true });

    const { effect, theme } = activeFestival;
    const colors = theme.particleColors;
    const count =
      effect === "snow"
        ? 52
        : effect === "sheen"
          ? 20
          : effect === "kites"
            ? 10
            : 30;

    const rising = effect === "diyas" || effect === "sparkles";

    const spawn = (randomY: boolean): Particle => {
      const depth = 0.42 + Math.random() * 0.58;
      const baseSize =
        effect === "snow"
          ? (2.6 + Math.random() * 5.2) * depth
          : effect === "kites"
            ? (9 + Math.random() * 8) * depth
            : effect === "colors"
              ? (12 + Math.random() * 18) * depth
              : effect === "diyas"
                ? (3 + Math.random() * 4.2) * depth
                : (3.8 + Math.random() * 4.2) * depth;

      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : rising ? height + 20 : -20,
        vx: (Math.random() - 0.5) * (effect === "kites" ? 0.6 : 0.4) * depth,
        vy:
          (rising
            ? -(0.32 + Math.random() * 0.6)
            : effect === "snow"
              ? 0.55 + Math.random() * 1.1
              : 0.42 + Math.random() * 0.8) * depth,
        size: baseSize,
        alpha:
          effect === "snow"
            ? (0.55 + Math.random() * 0.4) * depth
            : effect === "colors"
              ? 0.14 + Math.random() * 0.12
              : effect === "sheen"
                ? 0.22 + Math.random() * 0.2
                : (0.42 + Math.random() * 0.42) * depth,
        depth,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.02,
        phase: Math.random() * Math.PI * 2,
        color: colors[Math.floor(Math.random() * colors.length)],
        effectKind: effect,
      };
    };

    const particles: Particle[] = Array.from({ length: count }, () => spawn(true));
    const bursts: Particle[] = [];

    const onBurst = (ev: Event) => {
      const custom = ev as CustomEvent<{
        x: number;
        y: number;
        effect: FestivalEffect;
        colors: string[];
      }>;
      const d = custom.detail;
      if (!d) return;
      const bColors = d.colors?.length ? d.colors : colors;
      const bKind = d.effect || effect;
      const bCount = bKind === "kites" ? 9 : bKind === "colors" ? 18 : 38;

      for (let i = 0; i < bCount; i++) {
        const theta = (Math.PI * 2 * i) / bCount + (Math.random() - 0.5) * 0.35;
        const speed = bKind === "colors" ? 2.0 + Math.random() * 3.5 : 2.6 + Math.random() * 4.9;
        const isUpward = bKind === "kites" || bKind === "diyas";
        bursts.push({
          x: d.x + (Math.random() - 0.5) * 24,
          y: d.y + (Math.random() - 0.5) * 24,
          vx: Math.cos(theta) * speed * (isUpward ? 0.68 : 1),
          vy: isUpward ? -(2.5 + Math.random() * 3.8) : Math.sin(theta) * speed - 2.1,
          size:
            bKind === "colors"
              ? 16 + Math.random() * 22
              : bKind === "kites"
                ? 11 + Math.random() * 8
                : 4.2 + Math.random() * 4.8,
          alpha: bKind === "colors" ? 0.42 : 0.94,
          depth: 0.95,
          angle: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 0.14,
          phase: Math.random() * Math.PI * 2,
          color: bColors[Math.floor(Math.random() * bColors.length)],
          life: 0,
          maxLife: bKind === "kites" ? 120 : 78 + Math.random() * 38,
          gravity: isUpward ? -0.02 : 0.085,
          effectKind: bKind,
        });
      }
    };

    window.addEventListener("festival-prop-burst", onBurst);

    const drawParticle = (p: Particle, t: number, alphaScale = 1) => {
      const kind = p.effectKind;
      ctx.save();
      ctx.translate(p.x, p.y);
      const twinkle = 0.68 + 0.32 * Math.sin(t * 0.0026 + p.phase);

      if (kind === "snow") {
        ctx.rotate(p.angle);
        ctx.globalAlpha = p.alpha * alphaScale;
        if (p.depth > 0.68 && p.size > 3.6) {
          drawSnowflakeCrystal(ctx, p.size * 1.25, p.color);
        } else {
          const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, p.size * 1.45);
          grad.addColorStop(0, p.color);
          grad.addColorStop(0.55, p.color);
          grad.addColorStop(1, "rgba(184,207,226,0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 1.45, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (kind === "diyas") {
        ctx.globalAlpha = p.alpha * twinkle * alphaScale;
        const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, p.size * 2.5);
        grad.addColorStop(0, "#fff8d6");
        grad.addColorStop(0.32, p.color);
        grad.addColorStop(1, "rgba(245,158,11,0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 2.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === "stars" || kind === "sparkles") {
        ctx.rotate(p.angle * 0.35);
        ctx.globalAlpha = p.alpha * twinkle * alphaScale;
        const s = p.size * 1.35;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.quadraticCurveTo(0, 0, s, 0);
        ctx.quadraticCurveTo(0, 0, 0, s);
        ctx.quadraticCurveTo(0, 0, -s, 0);
        ctx.quadraticCurveTo(0, 0, 0, -s);
        ctx.fill();
      } else if (kind === "petals" || kind === "blossoms") {
        ctx.rotate(p.angle);
        ctx.scale(1, 0.4 + 0.6 * Math.abs(Math.sin(t * 0.002 + p.phase)));
        ctx.globalAlpha = p.alpha * alphaScale;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(-p.size * 1.15, 0);
        ctx.quadraticCurveTo(0, -p.size * 0.85, p.size * 1.15, 0);
        ctx.quadraticCurveTo(0, p.size * 0.85, -p.size * 1.15, 0);
        ctx.fill();
      } else if (kind === "confetti") {
        ctx.rotate(p.angle);
        ctx.scale(Math.cos(t * 0.004 + p.phase), 1);
        ctx.globalAlpha = p.alpha * alphaScale;
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size, -p.size * 0.35, p.size * 2, p.size * 0.7);
      } else if (kind === "kites") {
        ctx.rotate(Math.sin(t * 0.0018 + p.phase) * 0.18);
        ctx.globalAlpha = p.alpha * 0.9 * alphaScale;
        const s = p.size;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.7, -s * 0.1);
        ctx.lineTo(0, s);
        ctx.lineTo(-s * 0.7, -s * 0.1);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.55)";
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(0, s);
        ctx.quadraticCurveTo(Math.sin(t * 0.005 + p.phase) * 6, s + 8, -Math.sin(t * 0.004 + p.phase) * 4, s + 15);
        ctx.stroke();
      } else if (kind === "colors") {
        ctx.globalAlpha = p.alpha * alphaScale;
        const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, p.size);
        grad.addColorStop(0, p.color);
        grad.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.rotate(p.angle);
        ctx.globalAlpha = p.alpha * twinkle * alphaScale;
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size * 0.3, -p.size * 1.2, p.size * 0.6, p.size * 2.4);
      }

      ctx.restore();
    };

    const tick = (t: number) => {
      if (document.hidden) {
        rafId = requestAnimationFrame(tick);
        return;
      }

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx + Math.sin(t * 0.0008 + p.phase) * (0.3 * p.depth);
        p.y += p.vy;
        p.angle += p.spin;

        if (rising ? p.y < -30 : p.y > height + 30) {
          particles[i] = spawn(false);
        }
        if (p.x < -36) p.x = width + 28;
        if (p.x > width + 36) p.x = -28;

        drawParticle(p, t);
      }

      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.life = (b.life ?? 0) + 1;
        b.vx *= 0.985;
        b.vy = b.vy * 0.985 + (b.gravity ?? 0.08);
        b.x += b.vx;
        b.y += b.vy;
        b.angle += b.spin;
        const max = b.maxLife ?? 80;
        const progress = b.life / max;
        if (progress >= 1) {
          bursts.splice(i, 1);
          continue;
        }
        drawParticle(b, t, Math.max(0, 1 - progress * progress));
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("festival-prop-burst", onBurst);
    };
  }, [activeFestival?.id, activeFestival?.effect]);

  if (!activeFestival) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-[45] pointer-events-none w-full h-full"
    />
  );
}
