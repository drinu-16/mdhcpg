import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Search, FolderTree, Star, ShieldCheck, Stethoscope } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Mater Dei Hospital Clinical Practice Guidelines Repository for health professionals" },
      {
        name: "description",
        content:
          "A searchable PDF repository of clinical guidelines for doctors, nurses, midwives, pharmacists and allied health professionals — catalogued by specialty.",
      },
      { property: "og:title", content: "Mater Dei Hospital Clinical Practice Guidelines Repository" },
      {
        property: "og:description",
        content:
          "Search, view, download and save clinical guidelines catalogued by specialty.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Landing,
});

const FEATURES = [
  {
    icon: Search,
    title: "Instant keyword search",
    body: "Forgot the exact title? Type a keyword and every related guideline surfaces immediately.",
  },
  {
    icon: FolderTree,
    title: "Catalogued by specialty",
    body: "Medicine, general surgery, neurology, obstetrics, paediatrics and more — browse in seconds.",
  },
  {
    icon: Star,
    title: "Save your favourites",
    body: "Star the guidelines you use on shift and keep them one tap away.",
  },
  {
    icon: ShieldCheck,
    title: "Controlled uploads",
    body: "Only administrators publish documents, so the library stays authoritative and current.",
  },
];

function Landing() {
  const navigate = useNavigate();

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/library", replace: true });
    });
  }, [navigate]);

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5">
        <span className="flex items-center gap-2 font-display text-base font-semibold">
          <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Stethoscope className="size-4" />
          </span>
          Mater Dei Hospital Clinical Practice Guidelines
        </span>
        <Button asChild size="sm" variant="outline">
          <Link to="/auth">Sign in</Link>
        </Button>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-20">
        <section className="py-14 sm:py-20">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            For clinical teams
          </p>
          <h1 className="mt-4 max-w-2xl font-display text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
            Every guideline your team needs, one search away.
          </h1>
          <p className="mt-5 max-w-xl text-base text-muted-foreground">
            A single, searchable PDF repository for doctors, nurses, midwives, pharmacists and
            allied health professionals. Browse by specialty, view in-app, download, or save to
            favourites.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link to="/auth">Sign in to the repository</Link>
            </Button>
          </div>
        </section>

        <section className="grid gap-3 sm:grid-cols-2">
          {FEATURES.map((f) => (
            <div key={f.title} className="surface-card flex items-start gap-3 p-5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-surface text-surface-foreground">
                <f.icon className="size-4" />
              </span>
              <div>
                <h2 className="text-sm font-semibold">{f.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{f.body}</p>
              </div>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
