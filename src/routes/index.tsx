import { createFileRoute } from "@tanstack/react-router";
import { Workspace } from "../../scientific/src/Workspace";
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Scientific.js — Scientific plotting workspace" },
      {
        name: "description",
        content:
          "Scientific plots with logarithmic axes, uncertainty bars, heatmaps, contours and publication figure export, powered by the rdaia Chart.js fork.",
      },
      { property: "og:title", content: "Scientific.js — Scientific plotting workspace" },
      {
        property: "og:description",
        content: "From simulation to publication. Precise plots built for science.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Workspace,
});
