import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/under-699")({
  beforeLoad: () => {
    throw redirect({ to: "/under-799", replace: true, statusCode: 301 });
  },
});
