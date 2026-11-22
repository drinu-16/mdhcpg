import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/guideline-generation")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { generateStandardGuideline } = await import("@/lib/guideline-generation.server");
        return generateStandardGuideline(request);
      },
    },
  },
});
