import { createFileRoute, Link } from "@tanstack/react-router";
import { ClipboardCheck, FileText, GitBranch, ListChecks, PenTool, Send, Users } from "lucide-react";
import type { ReactNode } from "react";
import { TemplateDownloads } from "@/components/TemplateDownloads";
import { SubmitDraftDialog } from "@/components/SubmitDraftDialog";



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

const STEPS: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  body: ReactNode;
}[] = [
  {
    icon: FileText,
    title: "Establish Guideline Title, Scope, and Target Audience",
    body: "Formalise ideas in a document with an overview on how the guideline should be compiled, which expert medical professionals need to be consulted, which departments should be involved, which medical professionals need to be recruited in the development process, research pre-existing international guidelines and establish the confines of local standards or guidance.",
  },
  {
    icon: GitBranch,
    title: "Formulate the Guideline Development Group (GDG)",
    body: (
      <div className="space-y-3 text-sm text-muted-foreground">
        <p>
          The Guideline Development Group (GDG) is the collective name given to the medical professionals who create the Guideline and all related documentation. They are the official authors and are responsible of maintaining the Guideline after it is published.
        </p>
        <p>The following roles need to be filled in order for the GDG to be set up:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Guideline Coordinator:</strong> The most senior and experienced member of the GDG. Usually the Consultant or most senior practitioner. The Coordinator acts as the GDG lead, coordinates the Guideline Development Process, outlines roles to other GDG members, and acts as liaison with other specialties and experts contributing the Guideline.
          </li>
          <li>
            <strong>Guideline Developer:</strong> Any medical professional that is eligible to create a Guideline under the supervision of the Guideline Coordinator.
          </li>
          <li>
            <strong>Guideline Contributor:</strong> Any medical professional whose expertise is required for one or more aspects of the Guideline, however is not directly involved in the Guideline Development Process.
          </li>
        </ul>
      </div>
    ),
  },
  {
    icon: ListChecks,
    title: "Seek approval from relevant Head of Department",
    body: "Contact the relevant Head(s) of Department and request approval. The intended Guideline and its proposed contents need to be discussed and vetted with the relevant Head of Department(s) prior to developing the intended Guideline.",
  },
  {
    icon: Send,
    title: "Submit Application for CPG Committee Approval",
    body: (
      <div className="space-y-3 text-sm text-muted-foreground">
        <p>
          In order to start formally developing a Guideline, approval from the CPG Committee needs to be sought and permission given for the GDG to develop the Guideline according to the established rules and parameters instituted by the CPG Committee. Register your intended Guideline with the CPG Committee by completing the form below:
        </p>
        <Link
          to="/new-guideline-registration"
          className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90"
        >
          New Guideline Registration Form
        </Link>
      </div>
    ),
  },
  {
    icon: ClipboardCheck,
    title: "Guideline Registration Process",
    body: (
      <div className="space-y-3 text-sm text-muted-foreground">
        <p>
          Once submitted, the application is reviewed by the relevant Head(s) of Department and then by the CPG Committee. The status of your application progresses as follows:
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Pending Approval by Head of Department:</strong> the application awaits vetting by the Head(s) of Department listed in the form.
          </li>
          <li>
            <strong>Approved by Head of Department, Pending Registration with CPG Committee:</strong> departmental approval is granted and the CPG Committee reviews the application.
          </li>
          <li>
            <strong>Guideline Approved and Registered with CPG Committee:</strong> the GDG may formally begin developing the Guideline.
          </li>
        </ul>
        <p>
          The Guideline Coordinator, Developers and Head(s) of Department are notified at each stage, and progress can be followed at any time from your profile page.
        </p>
      </div>
    ),
  },
  {
    icon: PenTool,
    title: "Drafting the Guideline",
    body: (
      <div className="space-y-3 text-sm text-muted-foreground">
        <p>
          The GDG members should familiarise themselves with the preset guideline template and start working on a first draft of the guideline with the option of an additional Guideline Pathway (depending on the intended scope and target audience).
        </p>
        <p>
          The 2026 CPG Committee Consensus on Guidance Standards aim to streamline the process of developing a new guideline by providing a list of standards that all authors should abide with and provides guidance on using preset templates to streamline the development process. The key points include the following:
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>One main document (the actual guideline):</strong> Previous CPG guidelines were based on Guidelines and Annexes, however this has been superseded with one main document that has no page limit restriction and incorporates the old Guideline and Annex into one complete document. This document becomes the de facto Guideline and is named and listed as such.
          </li>
          <li>
            <strong>Introduction of Guideline Pathways:</strong> All Guidelines should have (although not mandatory) a dedicated Guideline Pathway. This acts as a quick reference guide to professionals who require on-the-go access to guidance without the need to sift through several pages. This is especially relevant in guidelines that are intended for the acute setting, guidelines that feature algorithms or a sequence of intended steps, and in detailing procedures. The Pathway is not intended to replace the Guideline, but is there to steer and streamline the intended user's decision-making process.
          </li>
          <li>
            <strong>Additional Documents:</strong> Authors that wish to create additional documents (e.g. forms) need to discuss with the CPG Committee first to ensure standards.
          </li>
        </ul>
        <p>
          As such, the GDG members should familiarise themselves with the 2026 CPG Committee Consensus on Guideline Standards document which is accessible by clicking the link below:
        </p>
        <p>
          <a
            href="/documents/2026-cpg-consensus-guideline-standards.pdf"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90"
          >
            2026 CPG Committee Consensus on Guideline Standards (PDF)
          </a>
        </p>
        <p>The authors are then advised to use the templates below to set up their guidelines and pathways:</p>
        <TemplateDownloads />
      </div>
    ),
  },
  {
    icon: Users,
    title: "Submitting Guideline for Peer Review",
    body: (
      <div className="space-y-3 text-sm text-muted-foreground">
        <p>
          Once the first draft of the Guideline (and Pathway, where applicable) is complete, the Guideline Coordinator submits the documents to the CPG Committee for peer review.
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Internal review:</strong> the GDG should first circulate the draft among its own members and any Guideline Contributors whose expertise was sought, and address their comments before submission.
          </li>
          <li>
            <strong>Departmental review:</strong> the relevant Head(s) of Department review the draft to confirm it reflects agreed departmental practice. The GDG members can submit the finished draft for review by the Head of Department by clicking on the button below:
          </li>
          <li className="list-none pl-0">
            <SubmitDraftDialog />
          </li>

          <li>
            <strong>CPG Committee peer review:</strong> the Committee assesses the draft against the 2026 CPG Committee Consensus on Guideline Standards, checking structure, referencing, clarity of recommendations and the accompanying Pathway.
          </li>
          <li>
            <strong>Feedback and revision:</strong> comments are returned to the Guideline Coordinator, who coordinates the revisions with the GDG and resubmits the amended draft for a final check.
          </li>
        </ul>
        <p>
          Guidelines should be submitted in editable Word format so that reviewers can add tracked comments. The review outcome and any requested changes are communicated to the Guideline Coordinator and Developers, with the Head(s) of Department in copy.
        </p>
      </div>
    ),
  },
];



function CreateGuidelinePage() {
  return (
    <div className="space-y-8">

      <section>
        <h2 className="font-display text-3xl font-semibold tracking-tight">Guideline Development Process</h2>
        <p className="mt-1 text-sm font-medium text-primary">Phase I - Pre-Development & Approval</p>
        <ol className="mt-4 space-y-3">
          {STEPS.slice(0, 3).map((step, i) => (
            <li key={step.title} className="surface-card flex gap-3 p-4">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <step.icon className="size-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
                  Step {i + 1}
                </p>
                <h3 className="mt-1 text-sm font-semibold">{step.title}</h3>
                {typeof step.body === "string" ? (
                  <p className="mt-1 text-sm text-muted-foreground">{step.body}</p>
                ) : (
                  <div className="mt-1">{step.body}</div>
                )}
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-6 text-sm font-medium text-primary">
          Phase II - Guideline Development and Registration with the CPG Committee
        </p>
        <ol className="mt-4 space-y-3">
          {STEPS.slice(3).map((step, i) => (
            <li key={step.title} className="surface-card flex gap-3 p-4">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <step.icon className="size-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
                  Step {i + 4}
                </p>
                <h3 className="mt-1 text-sm font-semibold">{step.title}</h3>
                {typeof step.body === "string" ? (
                  <p className="mt-1 text-sm text-muted-foreground">{step.body}</p>
                ) : (
                  <div className="mt-1">{step.body}</div>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>

    </div>
  );
}
