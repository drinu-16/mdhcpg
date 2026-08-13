import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { GuidelineListItem } from "@/components/GuidelineListItem";
import { guidelinesQuery, specialtiesQuery } from "@/lib/repository";

export const Route = createFileRoute("/_authenticated/specialty/$slug")({
  head: () => ({
    meta: [
      { title: "Specialty guidelines" },
      {
        name: "description",
        content: "All clinical guidelines catalogued under this specialty, viewable and downloadable as PDF.",
      },
      { property: "og:title", content: "Specialty guidelines" },
      {
        property: "og:description",
        content: "All clinical guidelines catalogued under this specialty.",
      },
    ],
  }),
  component: SpecialtyPage,
});

function SpecialtyPage() {
  const { slug } = Route.useParams();
  const { data: specialties = [] } = useQuery(specialtiesQuery);
  const { data: guidelines = [], isLoading } = useQuery(guidelinesQuery);

  const specialty = specialties.find((s) => s.slug === slug);
  const items = guidelines
    .filter((g) => g.specialties?.slug === slug)
    .sort((a, b) => a.title.localeCompare(b.title));

  return (
    <div className="space-y-6">
      <Link
        to="/library"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> All specialties
      </Link>

      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">
          {specialty?.name ?? "Specialty"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {specialty?.description ?? `${items.length} guideline${items.length === 1 ? "" : "s"}`}
        </p>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-muted-foreground">No guidelines in this specialty yet.</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((g) => (
            <GuidelineCard key={g.id} guideline={g} />
          ))}
        </div>
      )}
    </div>
  );
}
