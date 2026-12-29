import { createFileRoute } from "@tanstack/react-router";
import { getLiveProducts } from "@/lib/catalog-store";
import { buildPriceTierHead, PriceCollectionPage } from "@/components/PriceCollectionPage";

export const Route = createFileRoute("/under-799")({
  loader: () => {
    const initialProducts = getLiveProducts().filter((p) => Number(p.price) > 0 && Number(p.price) <= 799);
    return { initialProducts };
  },
  head: ({ loaderData }) => buildPriceTierHead(799, loaderData?.initialProducts ?? []),
  component: () => {
    const { initialProducts } = Route.useLoaderData();
    return <PriceCollectionPage maxPrice={799} initialProducts={initialProducts} />;
  },
});
