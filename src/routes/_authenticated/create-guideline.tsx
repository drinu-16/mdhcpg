import { createFileRoute, Link } from "@tanstack/react-router";
import { FileText, GitBranch, ListChecks, Send, Upload } from "lucide-react";

export const Route = createFileRoute("/_authenticated/create-guideline")({
  head: () => ({
    meta: [
      { title: "Create a Guideline — MDH CPG submission" },
      {
        name: "description",
        content:
          "Start a new Mater Dei Hospital clinical practice guideline: prepare your document, add the pathway, complete the metadata and submit it to the CPG Committee.",
      },
      { property: "og:title", content: "Create a Guideline — MDH CPG submission" },
      {
        property: "og:description",
        content: "Prepare, document and submit a new clinical practice guideline for review.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CreateGuidelinePage,
});

const STEPS = [
  {
    icon: FileText,
    title: "Establish Guideline Title, Scope, and Target Audience",
    body: "Formalise ideas in a document with an overview on how the guideline should be compiled, which expert medical professionals need to be consulted, which departments should be involved, which medical professionals need to be recruited in the development process, research pre-existing international guidelines and establish the confines of local standards or guidance.",
  },
  {
    icon: GitBranch,
    title: "Formulate the Guideline Development Group (GDG)",
    body: "Provide a one-page pathway PDF summarising the practical steps clinicians follow at the bedside.",
  },
  {
    icon: ListChecks,
    title: "Complete the details",
    body: "Specialty, publication date, coordinators and developers. The review date is set automatically three years after publication.",
  },
  {
    icon: Send,
    title: "Submit for review",
    body: "Your submission goes to the CPG Committee. Once approved it is published in the specialty folder.",
  },
];

function CreateGuidelinePage() {
  return (
    <div className="space-y-8">
      <section className="surface-card overflow-hidden">
        <div className="bg-primary px-6 py-8 text-primary-foreground sm:px-8 sm:py-10">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] opacity-70">
            Mater Dei Hospital
          </p>
          <h1 className="mt-3 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
            Clinical Practice Guidelines
          </h1>
          <p className="mt-2 max-w-2xl text-sm opacity-80">
            Contribute a new Clinical Practice Guideline to the CPG Repository
          </p>
        </div>
      </section>

      <section>
        <h2 className="font-display text-lg font-semibold tracking-tight">Guideline Development Process</h2>
        <ol className="mt-4 space-y-3">
          {STEPS.map((step, i) => (
            <li key={step.title} className="surface-card flex gap-3 p-4">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <step.icon className="size-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
                  Step {i + 1}
                </p>
                <h3 className="mt-1 text-sm font-semibold">{step.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="surface-card flex flex-wrap items-center gap-3 p-5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-surface text-surface-foreground">
          <Upload className="size-4" />
        </span>
        <p className="min-w-0 flex-1 text-sm text-muted-foreground">
          The submission form is coming next. In the meantime, you can browse existing
          guidelines to match the house style.
        </p>
        <Link
          to="/library"
          className="text-sm font-semibold text-primary underline-offset-4 hover:underline"
        >
          Back to home
        </Link>
      </section>
    </div>
  );
}
