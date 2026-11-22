import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { SpecialtyBrowser } from "@/components/SpecialtyBrowser";
import { guidelinesQuery, specialtiesQuery } from "@/lib/repository";

export const Route = createFileRoute("/_authenticated/specialty/$slug")({
  head: ({ params }) => ({
    meta: [
      { title: `${params.slug.split("-").map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ")} Guidelines — MDH CPG` },
      {
        name: "description",
        content: `Browse ${params.slug.replaceAll("-", " ")} clinical guidelines by subspecialty in the Mater Dei Hospital repository. View, download and save guideline PDFs.`,
      },
      { property: "og:title", content: `${params.slug.replaceAll("-", " ")} Guidelines — MDH CPG` },
      {
        property: "og:description",
        content: `Explore ${params.slug.replaceAll("-", " ")} clinical guidelines in expandable subspecialty categories at Mater Dei Hospital.`,
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SpecialtyPage,
});

function SpecialtyPage() {
  const { slug } = Route.useParams();
  const { data: specialties = [], isLoading: specialtiesLoading, error: specialtiesError } = useQuery(specialtiesQuery);
  const { data: guidelines = [], isLoading, error } = useQuery(guidelinesQuery);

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
        <h1 className="font-display text-3xl font-semibold">
          {specialty?.name ?? "Specialty"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {specialty?.description ?? `${items.length} guideline${items.length === 1 ? "" : "s"}`}
        </p>
      </div>

      {isLoading || specialtiesLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : error || specialtiesError ? (
        <p role="alert" className="text-sm text-destructive">Could not load this specialty. Please refresh to try again.</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-muted-foreground">No guidelines in this specialty yet.</p>
      ) : (
        <SpecialtyBrowser key={slug} guidelines={items} />
      )}
    </div>
  );
}
