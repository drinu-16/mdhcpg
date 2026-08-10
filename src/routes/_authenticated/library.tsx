import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { FolderOpen } from "lucide-react";
import { GuidelineCard } from "@/components/GuidelineCard";
import { guidelinesQuery, specialtiesQuery } from "@/lib/repository";

export const Route = createFileRoute("/_authenticated/library")({
  head: () => ({
    meta: [
      { title: "Guideline library by specialty" },
      {
        name: "description",
        content:
          "Browse clinical guidelines catalogued by specialty — medicine, surgery, neurology, obstetrics and more.",
      },
      { property: "og:title", content: "Guideline library by specialty" },
      {
        property: "og:description",
        content: "Browse and search clinical guidelines catalogued by specialty.",
      },
    ],
  }),
  component: LibraryPage,
});

function LibraryPage() {
  const { data: specialties = [] } = useQuery(specialtiesQuery);
  const { data: guidelines = [], isLoading } = useQuery(guidelinesQuery);

  const counts = new Map<string, number>();
  for (const g of guidelines) {
    if (g.specialty_id) counts.set(g.specialty_id, (counts.get(g.specialty_id) ?? 0) + 1);
  }

  const recent = [...guidelines]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 6);

  return (
    <div className="space-y-10">
      <section>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Specialties</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Pick a specialty, or press ⌘K to search every guideline by keyword.
        </p>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {specialties.map((s) => (
            <Link
              key={s.id}
              to="/specialty/$slug"
              params={{ slug: s.slug }}
              className="surface-card flex items-start gap-3 p-4 transition-shadow hover:shadow-[var(--shadow-lift)]"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-surface text-surface-foreground">
                <FolderOpen className="size-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold">{s.name}</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  {counts.get(s.id) ?? 0} guideline{(counts.get(s.id) ?? 0) === 1 ? "" : "s"}
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2 className="font-display text-lg font-semibold tracking-tight">Recently added</h2>
        {isLoading ? (
          <p className="mt-3 text-sm text-muted-foreground">Loading…</p>
        ) : recent.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            No guidelines have been uploaded yet.
          </p>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {recent.map((g) => (
              <GuidelineCard key={g.id} guideline={g} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
