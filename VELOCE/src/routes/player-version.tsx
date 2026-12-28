import { createFileRoute } from "@tanstack/react-router";
import { SiteChrome } from "@/components/chrome";
import { ShopInner } from "./shop";
import { usePlayerVersions } from "@/lib/player-versions";

export const Route = createFileRoute("/player-version")({
  head: () => ({
    meta: [
      { title: "Player Version Football Jerseys from ₹799 | Veloce Wear" },
      {
        name: "description",
        content:
          "Shop match-grade player version football jerseys from ₹799. Slim athletic cut, breathable micro-mesh, heat-pressed crests & free shipping across India.",
      },
      { property: "og:title", content: "Player Version Football Jerseys from ₹799 | Veloce Wear" },
      { property: "og:description", content: "Shop match-grade player version football jerseys from ₹799 with free shipping across India." },
      { property: "og:image", content: "https://velocewear.shop/og-image.jpg" },
      { property: "og:url", content: "https://velocewear.shop/player-version" },
      { name: "twitter:title", content: "Player Version Football Jerseys from ₹799 | Veloce Wear" },
      { name: "twitter:description", content: "Shop match-grade player version football jerseys from ₹799 with free shipping across India." },
      { name: "twitter:image", content: "https://velocewear.shop/og-image.jpg" },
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
        subtitle="Match-grade player version jerseys with heat-pressed crests."
        customProductIds={playerVersionIds}
      />
      <div className="mx-auto max-w-7xl px-5 sm:px-6 pb-16 prose prose-sm sm:prose-base max-w-none text-muted-foreground">
        <h2>Player Version Football Jerseys Built for Matchday</h2>
        <p>
          Designed with lightweight athletic fabric, ventilation panels, and heat-pressed crests for a sleek on-pitch fit.
          Compare sizing in our <a href="/blog/player-issue-vs-fan-edition">Player Version vs Fan Edition guide</a>, or explore
          kits for <a href="/teams/real-madrid">Real Madrid</a>, <a href="/teams/barcelona">Barcelona</a>,{" "}
          <a href="/teams/arsenal">Arsenal</a>, and <a href="/teams/portugal">Portugal</a>.
        </p>
      </div>
    </SiteChrome>
  );
}
