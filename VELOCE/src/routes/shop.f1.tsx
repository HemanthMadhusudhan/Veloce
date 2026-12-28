import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/shop/f1")({
  beforeLoad: () => {
    throw redirect({ to: "/shop" });
  },
  component: () => null,
});
