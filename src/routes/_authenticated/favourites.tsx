import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { GuidelineListItem } from "@/components/GuidelineListItem";
import { favKey, favouritesQuery, guidelinesQuery } from "@/lib/repository";
import { useAuth } from "@/hooks/useAuth";

export const Route = createFileRoute("/_authenticated/favourites")({
  head: () => ({
    meta: [
      { title: "My saved guidelines — MDH CPG" },
      {
        name: "description",
        content: "Your starred clinical guidelines, kept in one place for quick bedside access.",
      },
      { property: "og:title", content: "My saved guidelines — MDH CPG" },
      {
        property: "og:description",
        content: "Your starred clinical guidelines, kept for quick access.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: FavouritesPage,
});

function FavouritesPage() {
  const { user } = useAuth();
  const { data: guidelines = [] } = useQuery(guidelinesQuery);
  const { data: favourites = [], isLoading } = useQuery(favouritesQuery(user?.id));

  const items = guidelines.filter(
    (g) =>
      favourites.includes(favKey(g.id, "guideline")) ||
      favourites.includes(favKey(g.id, "pathway")),
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Favourites</h1>
        <p className="mt-1 text-sm text-muted-foreground">Guidelines you saved for quick access.</p>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nothing saved yet. Tap the star on any guideline to keep it here.
        </p>
      ) : (
        <div className="flex flex-col gap-3">
          {items.map((g) => (
            <GuidelineListItem key={g.id} guideline={g} showSpecialty />
          ))}
        </div>
      )}
    </div>
  );
}
