import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  Baby,
  Blocks,
  Bone,
  Brain,
  Bug,
  Droplets,
  FolderOpen,
  HandHeart,
  HeartPulse,
  Megaphone,
  Pill,
  Scissors,
  Search,
  Siren,
  Stethoscope,
  Wind,
  type LucideIcon,
} from "lucide-react";
import { GuidelineCard } from "@/components/GuidelineCard";
import { guidelinesQuery, specialtiesQuery } from "@/lib/repository";


export const Route = createFileRoute("/_authenticated/library")({
  head: () => ({
    meta: [
      { title: "Guideline home — browse every clinical specialty" },
      {
        name: "description",
        content:
          "Your clinical guidelines home: search by keyword, jump into a specialty folder, revisit favourites and see the newest documents.",
      },
      { property: "og:title", content: "Guideline home — browse every clinical specialty" },
      {
        property: "og:description",
        content: "Search, browse by specialty and open the clinical guidelines you need.",
      },
    ],
  }),
  component: HomePage,
});

const ICONS: Record<string, LucideIcon> = {
  Stethoscope,
  HeartPulse,
  Wind,
  Brain,
  Scissors,
  Bone,
  Baby,
  Blocks,
  Siren,
  Activity,
  Bug,
  Droplets,
  Pill,
  HandHeart,
};

type Accent = { bg: string; text: string; ring: string };

const ACCENTS: Accent[] = [
  { bg: "bg-spec-1/12", text: "text-spec-1", ring: "hover:border-spec-1/40" },
  { bg: "bg-spec-2/12", text: "text-spec-2", ring: "hover:border-spec-2/40" },
  { bg: "bg-spec-3/12", text: "text-spec-3", ring: "hover:border-spec-3/40" },
  { bg: "bg-spec-4/12", text: "text-spec-4", ring: "hover:border-spec-4/40" },
  { bg: "bg-spec-5/12", text: "text-spec-5", ring: "hover:border-spec-5/40" },
  { bg: "bg-spec-6/12", text: "text-spec-6", ring: "hover:border-spec-6/40" },
  { bg: "bg-spec-7/12", text: "text-spec-7", ring: "hover:border-spec-7/40" },
  { bg: "bg-spec-8/12", text: "text-spec-8", ring: "hover:border-spec-8/40" },
  { bg: "bg-spec-9/12", text: "text-spec-9", ring: "hover:border-spec-9/40" },
  { bg: "bg-spec-10/12", text: "text-spec-10", ring: "hover:border-spec-10/40" },
  { bg: "bg-spec-11/12", text: "text-spec-11", ring: "hover:border-spec-11/40" },
  { bg: "bg-spec-12/12", text: "text-spec-12", ring: "hover:border-spec-12/40" },
  { bg: "bg-spec-13/12", text: "text-spec-13", ring: "hover:border-spec-13/40" },
  { bg: "bg-spec-14/12", text: "text-spec-14", ring: "hover:border-spec-14/40" },
];

const acc = (i: number): Accent => ACCENTS[i % ACCENTS.length] as Accent;

const NEWS: { date: string; title: string; body: string }[] = [
  {
    date: "August 2026",
    title: "Guideline review cycle now open",
    body: "Specialty leads are invited to submit revisions for guidelines due for their two-year review.",
  },
  {
    date: "July 2026",
    title: "Sepsis pathway updated",
    body: "The adult sepsis recognition and management pathway has been revised in line with the latest national standards.",
  },
  {
    date: "June 2026",
    title: "Favourites now available",
    body: "Star the guidelines you use most often to keep them within reach during a shift.",
  },
];



  function HomePage() {
  const { data: specialties = [] } = useQuery(specialtiesQuery);
  const { data: guidelines = [], isLoading } = useQuery(guidelinesQuery);


  const recent = [...guidelines]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 6);


  return (
    <div className="space-y-10">
      <section className="surface-card overflow-hidden">
        <div className="bg-primary px-6 py-8 text-primary-foreground sm:px-8 sm:py-10">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] opacity-70">
            Mater Dei Hospital clinical practice guidelines repository
          </p>
          <h1 className="mt-3 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
            What are you looking for today?
          </h1>
          <p className="mt-2 max-w-xl text-sm opacity-80">
            Welcome to your trusted source for evidence-based clinical guidance. Browse by
            specialty, search by keyword, and access the documents you need to deliver
            safe, informed patient care.
          </p>
          <Link
            to="/search"
            className="mt-6 flex w-full max-w-xl items-center gap-3 rounded-lg bg-background/95 px-4 py-3 text-left text-sm text-muted-foreground transition-colors hover:bg-background"
          >
            <Search className="size-4 shrink-0" />
            <span className="flex-1">Search guidelines, tags, publishers…</span>
            <kbd className="hidden rounded border border-border px-1.5 py-0.5 text-[10px] font-medium sm:inline">
              ⌘K
            </kbd>
          </Link>
        </div>

      </section>


      <section>
        <h2 className="font-display text-lg font-semibold tracking-tight">
          Browse Guidelines by Specialty
        </h2>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {specialties.map((s, i) => {
            const Icon = (s.icon && ICONS[s.icon]) || FolderOpen;
            const accent = acc(i);
            return (
              <Link
                key={s.id}
                to="/specialty/$slug"
                params={{ slug: s.slug }}
                className={`surface-card flex items-center gap-3 p-4 transition-all hover:shadow-[var(--shadow-lift)] ${accent.ring}`}
              >
                <span
                  className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${accent.bg} ${accent.text}`}
                >
                  <Icon className="size-5" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">{s.name}</span>
                </span>
              </Link>

            );
          })}
        </div>
      </section>

      <section>
        <h2 className="font-display text-lg font-semibold tracking-tight">News</h2>

        <div className="mt-4 space-y-3">
          {NEWS.map((item) => (
            <article key={item.title} className="surface-card flex gap-3 p-4">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-spec-3/12 text-spec-3">
                <Megaphone className="size-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
                  {item.date}
                </p>
                <h3 className="mt-1 text-sm font-semibold">{item.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{item.body}</p>
              </div>
            </article>
          ))}
        </div>

        <h3 className="mt-8 font-display text-base font-semibold tracking-tight">
          Recently added guidelines
        </h3>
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

