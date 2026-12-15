import { createRootRoute, HeadContent } from "@tanstack/react-router";
import { Layout } from "@/components/Layout";
import { NotFoundComponent } from "@/components/ErrorView";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { title: "WasteWise — Snap. Recycle. Earn." },
      { name: "description", content: "AI-powered recycling rewards. Scan waste, earn points, redeem eco rewards." },
      { property: "og:title", content: "WasteWise — Snap. Recycle. Earn." },
      { property: "og:type", content: "website" },
    ],
  }),
  component: () => (
    <>
      <HeadContent />
      <Layout />
    </>
  ),
  notFoundComponent: NotFoundComponent,
});
