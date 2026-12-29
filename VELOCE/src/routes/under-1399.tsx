import { createFileRoute } from "@tanstack/react-router";
import { getLiveProducts } from "@/lib/catalog-store";
import { buildPriceTierHead, PriceCollectionPage } from "@/components/PriceCollectionPage";

export const Route = createFileRoute("/under-1399")({
  loader: () => {
    const initialProducts = getLiveProducts().filter((p) => Number(p.price) > 0 && Number(p.price) <= 1399);
    return { initialProducts };
  },
  head: ({ loaderData }) => buildPriceTierHead(1399, loaderData?.initialProducts ?? []),
  component: () => {
    const { initialProducts } = Route.useLoaderData();
    return <PriceCollectionPage maxPrice={1399} initialProducts={initialProducts} />;
  },
});
