import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/shop/accessories")({
  beforeLoad: () => {
    throw redirect({ to: "/shop" });
  },
  component: () => null,
});
