import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  Baby,
  Blocks,
  Bone,
  Brain,
  Bug,
  Clock,
  Droplets,
  FolderOpen,
  HandHeart,
  HeartPulse,
  Pill,
  Scissors,
  Search,
  Siren,
  Star,
  Stethoscope,
  Upload,
  Wind,
  type LucideIcon,
} from "lucide-react";
import { GuidelineCard } from "@/components/GuidelineCard";
import { guidelinesQuery, specialtiesQuery, favouritesQuery } from "@/lib/repository";
import { useAuth } from "@/hooks/useAuth";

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

function HomePage() {
  const { user, isAdmin } = useAuth();
  const { data: specialties = [] } = useQuery(specialtiesQuery);
  const { data: guidelines = [], isLoading } = useQuery(guidelinesQuery);
  const { data: favourites = [] } = useQuery(favouritesQuery(user?.id));

  const counts = new Map<string, number>();
  for (const g of guidelines) {
    if (g.specialty_id) counts.set(g.specialty_id, (counts.get(g.specialty_id) ?? 0) + 1);
  }

  const recent = [...guidelines]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 6);

  const stats = [
    { label: "Guidelines", value: guidelines.length, icon: FolderOpen },
    { label: "Specialties", value: specialties.length, icon: Stethoscope },
    { label: "Your favourites", value: favourites.length, icon: Star },
  ];

  return (
    <div className="space-y-10">
      <section className="surface-card overflow-hidden">
        <div className="bg-primary px-6 py-8 text-primary-foreground sm:px-8 sm:py-10">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] opacity-70">
            Clinical guidelines repository
          </p>
          <h1 className="mt-3 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
            What are you looking for today?
          </h1>
          <p className="mt-2 max-w-xl text-sm opacity-80">
            Search every document by keyword, or open a specialty folder below. Works for
            doctors, nurses, midwives, pharmacists and allied health teams.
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

        <div className="grid divide-border border-t border-border sm:grid-cols-3 sm:divide-x">
          {stats.map((s) => (
            <div key={s.label} className="flex items-center gap-3 px-6 py-4">
              <span className="flex size-9 items-center justify-center rounded-md bg-surface text-surface-foreground">
                <s.icon className="size-4" />
              </span>
              <span>
                <span className="block font-display text-lg font-semibold leading-none">
                  {s.value}
                </span>
                <span className="mt-1 block text-xs text-muted-foreground">{s.label}</span>
              </span>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="font-display text-lg font-semibold tracking-tight">Quick tools</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <QuickTool
            to="/search"
            icon={Search}
            title="Keyword search"
            body="Find a guideline without knowing its title."
            accent={acc(0)}
          />
          <QuickTool
            to="/favourites"
            icon={Star}
            title="My favourites"
            body={`${favourites.length} saved for quick access.`}
            accent={acc(7)}
          />
          <QuickTool
            to="/library"
            icon={Clock}
            title="Recently added"
            body="See the newest documents in the library."
            accent={acc(4)}
          />
          {isAdmin ? (
            <QuickTool
              to="/manage"
              icon={Upload}
              title="Manage library"
              body="Upload PDFs and edit metadata."
              accent={acc(3)}
            />
          ) : (
            <QuickTool
              to="/library"
              icon={FolderOpen}
              title="Browse all folders"
              body={`${specialties.length} specialty folders.`}
              accent={acc(3)}
            />
          )}
        </div>
      </section>

      <section>
        <h2 className="font-display text-lg font-semibold tracking-tight">
          Browse the repository
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Every guideline is catalogued in one of these specialty folders.
        </p>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {specialties.map((s, i) => {
            const Icon = (s.icon && ICONS[s.icon]) || FolderOpen;
            const accent = acc(i);
            const count = counts.get(s.id) ?? 0;
            return (
              <Link
                key={s.id}
                to="/specialty/$slug"
                params={{ slug: s.slug }}
                className={`surface-card flex items-start gap-3 p-4 transition-all hover:shadow-[var(--shadow-lift)] ${accent.ring}`}
              >
                <span
                  className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${accent.bg} ${accent.text}`}
                >
                  <Icon className="size-5" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">{s.name}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {count} guideline{count === 1 ? "" : "s"}
                  </span>
                </span>
              </Link>
            );
          })}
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

function QuickTool({
  to,
  icon: Icon,
  title,
  body,
  accent,
}: {
  to: string;
  icon: LucideIcon;
  title: string;
  body: string;
  accent: Accent;
}) {
  return (
    <Link
      to={to}
      className={`surface-card flex flex-col gap-2 p-4 transition-all hover:shadow-[var(--shadow-lift)] ${accent.ring}`}
    >
      <span
        className={`flex size-9 items-center justify-center rounded-lg ${accent.bg} ${accent.text}`}
      >
        <Icon className="size-4" />
      </span>
      <span className="text-sm font-semibold">{title}</span>
      <span className="text-xs text-muted-foreground">{body}</span>
    </Link>
  );
}
