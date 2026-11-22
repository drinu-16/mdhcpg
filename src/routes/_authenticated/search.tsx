import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { GuidelineListItem } from "@/components/GuidelineListItem";
import { guidelinesQuery, matchesQuery } from "@/lib/repository";
import { z } from "zod";
import { zodValidator, fallback } from "@tanstack/zod-adapter";

const searchSchema = z.object({
  q: fallback(z.string(), "").default(""),
});

export const Route = createFileRoute("/_authenticated/search")({
  validateSearch: zodValidator(searchSchema),
  head: () => ({
    meta: [
      { title: "Search clinical guidelines — MDH CPG" },
      {
        name: "description",
        content:
          "Keyword search across every clinical guideline — title, summary, specialty, publisher and tags.",
      },
      { property: "og:title", content: "Search clinical guidelines — MDH CPG" },
      {
        property: "og:description",
        content: "Keyword search across every clinical guideline in the repository.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SearchPage,
});

function SearchPage() {
  const { q } = Route.useSearch();
  const [term, setTerm] = useState(q);
  const { data: guidelines = [], isLoading } = useQuery(guidelinesQuery);

  const results = useMemo(
    () => guidelines.filter((g) => matchesQuery(g, term)),
    [guidelines, term],
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Search</h1>
        <div className="relative mt-4">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            autoFocus
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Sepsis, antenatal, insulin, NICE…"
            className="h-11 pl-9"
            aria-label="Search guidelines"
          />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          {isLoading ? "Loading…" : `${results.length} result${results.length === 1 ? "" : "s"}`}
        </p>
      </div>

      {results.length > 0 && (
        <div className="flex flex-col gap-3">
          {results.map((g) => (
            <GuidelineListItem key={g.id} guideline={g} showSpecialty />
          ))}
        </div>
      )}
    </div>
  );
}
