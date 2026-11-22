import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  Ambulance,
  Baby,
  Beaker,
  Bone,
  Brain,
  CircleDot,
  Droplets,
  Ear,
  FilePlus2,
  FolderOpen,
  HandHeart,
  Heart,
  HeartHandshake,
  HeartPulse,
  Megaphone,
  Microscope,
  Pill,
  Scissors,
  ShieldPlus,
  Stethoscope,
  Users,
  Venus,
  Wind,
  type LucideIcon,
} from "lucide-react";
import { specialtiesQuery } from "@/lib/repository";


export const Route = createFileRoute("/_authenticated/library")({
  head: () => ({
    meta: [
      { title: "Guideline home — MDH CPG" },
      {
        name: "description",
        content:
          "Your clinical guidelines home: search by keyword, jump into a specialty folder, revisit favourites and see the newest documents.",
      },
      { property: "og:title", content: "Guideline home — MDH CPG" },
      {
        property: "og:description",
        content: "Search, browse by specialty and open the clinical guidelines you need.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: HomePage,
});

const SPECIALTY_ICONS: Record<string, LucideIcon> = {
  "accident-and-emergency": Ambulance,
  "anaesthesia-critical-care": Wind,
  "antibiotic-team": ShieldPlus,
  cardiology: HeartPulse,
  "cardiothoracic-surgery": Heart,
  "ent-head-and-neck-surgery": Ear,
  gastroenterology: Beaker,
  geriatrics: Users,
  "haematology-oncology": CircleDot,
  medicine: Stethoscope,
  neurosciences: Brain,
  "nursing-midwifery": HandHeart,
  "obstetrics-and-gynaecology": Venus,
  "orthopaedic-surgery": Bone,
  paediatrics: Baby,
  "palliative-care": HeartHandshake,
  pathology: Microscope,
  pharmacy: Pill,
  "rehabilitation-medicine": Activity,
  surgery: Scissors,
  urology: Droplets,
};

type Accent = { iconBox: string };

/** Uniform navy badge colour for all specialty icons. */
const ACCENTS: Accent[] = [{ iconBox: "bg-primary text-primary-foreground" }];

const acc = (): Accent => ACCENTS[0] as Accent;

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

  return (
    <div className="space-y-10">
      <section className="surface-card overflow-hidden">
        <div className="bg-primary px-6 py-8 text-primary-foreground sm:px-8 sm:py-10">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] opacity-70">
            Mater Dei Hospital
          </p>
          <h1 className="mt-3 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
            Clinical Practice Guidelines
          </h1>
          <p className="mt-2 text-sm opacity-80">
            Welcome to the Mater Dei Hospital Clinical Practice Guidelines Repository. All
            Guidelines and associated documents are curated by the MDH CPG Committee and aim
            to provide peer-reviewed evidence-based practice and do not in any way replace
            or supersede the clinical discretion necessary in their implementation.
          </p>
        </div>

      </section>

      <section>
        <h2 className="font-display text-lg font-semibold tracking-tight">
          Browse Guidelines by Specialty
        </h2>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[...specialties].sort((a, b) => a.name.localeCompare(b.name)).map((s) => {
            const Icon = SPECIALTY_ICONS[s.slug] || FolderOpen;
            const accent = acc();
            return (
              <Link
                key={s.id}
                to="/specialty/$slug"
                params={{ slug: s.slug }}
                className="surface-card group flex items-center gap-4 p-4 transition-all hover:border-primary/30 hover:shadow-[var(--shadow-lift)]"
              >
                <span
                  className={`flex size-12 shrink-0 items-center justify-center rounded-full transition-transform group-hover:scale-105 ${accent.iconBox}`}
                >
                  <Icon className="size-6" />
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
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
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

      </section>

      <section>
        <h2 className="font-display text-lg font-semibold tracking-tight">Create a Guideline</h2>
        <Link
          to="/create-guideline"
          className="surface-card group mt-4 flex items-center gap-4 p-5 transition-all hover:border-primary/30 hover:shadow-[var(--shadow-lift)]"
        >
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform group-hover:scale-105">
            <FilePlus2 className="size-6" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold">Submit a new clinical guideline</span>
            <span className="mt-1 block text-sm text-muted-foreground">
              Prepare your guideline and pathway documents and send them to the MDH CPG
              Committee for review.
            </span>
          </span>
        </Link>
      </section>
    </div>
  );
}
