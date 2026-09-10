import { createFileRoute } from "@tanstack/react-router";
import { SiteChrome } from "@/components/chrome";
import { ShopInner } from "./shop";
import { usePlayerVersions } from "@/lib/player-versions";

export const Route = createFileRoute("/player-version")({
  head: () => ({
    meta: [
      { title: "Buy Player Version Football Jerseys Online India (1:1 Matchday Edition) — Veloce Wear" },
      {
        name: "description",
        content:
          "Shop 1:1 authentic player version football jerseys online in India. Engineered with athletic slim cuts, breathable micro-mesh, and heat-pressed club badges with COD and fast delivery.",
      },
      {
        name: "keywords",
        content: "player version jerseys india, authentic player edition football jersey, real madrid player version india, barcelona player version jersey, arsenal player issue kit india",
      },
      { property: "og:title", content: "Buy Player Version Football Jerseys Online India (1:1 Matchday Edition) — Veloce Wear" },
      { property: "og:description", content: "Shop 1:1 authentic player version football jerseys online in India. Official athletic fit & heat-pressed crests." },
      { property: "og:url", content: "https://velocewear.shop/player-version" },
    ],
  }),
  component: PlayerVersionPage,
});

function PlayerVersionPage() {
  const { playerVersionIds } = usePlayerVersions();

  return (
    <SiteChrome>
      <ShopInner
        title="Player Version Kits"
        subtitle="1:1 Match-day authentic player version jerseys with heat-pressed crests."
        customProductIds={playerVersionIds}
      />
    </SiteChrome>
  );
}
