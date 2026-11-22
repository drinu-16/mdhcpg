import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/guideline-analysis")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { analyseGuideline } = await import("@/lib/guideline-analysis.server");
        return analyseGuideline(request);
      },
    },
  },
});