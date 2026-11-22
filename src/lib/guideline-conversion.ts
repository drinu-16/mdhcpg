import { z } from "zod";

export const CONVERSION_BUCKET = "guideline-conversion";
export const MAX_SOURCE_BYTES = 20 * 1024 * 1024;
export const MAX_TOTAL_SOURCE_BYTES = 40 * 1024 * 1024;
export const MAX_SOURCE_FILES = 5;
export const TEMPLATE_CONFIGURED = true;

export const analysisSchema = z.object({
  title: z.string(),
  sourcePageCount: z.number(),
  sections: z.array(z.object({ heading: z.string(), sourcePages: z.string(), contentTypes: z.array(z.string()) })),
  pathway: z.object({ detected: z.boolean(), sourcePages: z.string(), description: z.string(), canSeparate: z.boolean() }),
  preservationChecks: z.array(z.string()),
  warnings: z.array(z.string()),
});
export type GuidelineAnalysis = z.infer<typeof analysisSchema>;

export function sourceValidation(name: string, type: string, size: number) {
  if (!name.toLowerCase().endsWith(".pdf") || (type && type !== "application/pdf")) return "Choose a PDF guideline document.";
  if (!size) return "The PDF is empty. Choose another file.";
  if (size > MAX_SOURCE_BYTES) return "The PDF must be 20 MB or smaller.";
  return null;
}

export function totalSizeValidation(totalBytes: number) {
  if (totalBytes > MAX_TOTAL_SOURCE_BYTES) return "The attached PDFs must total 40 MB or smaller.";
  return null;
}

export function committeeAllowed(roles: { role: string }[]) {
  return roles.some((row) => row.role === "admin");
}

export function generationAllowed() {
  return TEMPLATE_CONFIGURED;
}

export const STANDARD_SECTIONS = [
  "Scope, Purpose & Definitions",
  "Recognition & Assessment",
  "Immediate Management",
  "Management Algorithm",
  "Escalation & Refractory Management",
  "Special Circumstances & Second-Line Therapies",
  "Investigations & Monitoring",
  "Disposition, Observation & Discharge",
] as const;

const block = z.object({
  kind: z.enum(["paragraph", "bullets", "table", "warning", "flowchart"]),
  title: z.string(),
  text: z.string(),
  items: z.array(z.string()),
  columns: z.array(z.string()),
  rows: z.array(z.array(z.string())),
});
export type ContentBlock = z.infer<typeof block>;

export const standardDocumentSchema = z.object({
  metadata: z.object({ title: z.string(), registrationCode: z.string(), department: z.string(), version: z.string(), issueDate: z.string(), reviewDate: z.string(), targetAudience: z.string() }),
  gdg: z.array(z.object({ role: z.string(), name: z.string(), designation: z.string() })),
  versionHistory: z.array(z.object({ version: z.string(), date: z.string(), summary: z.string(), approvedBy: z.string() })),
  sections: z.array(z.object({ heading: z.string(), blocks: z.array(block) })),
  appendices: z.array(z.object({ title: z.string(), blocks: z.array(block) })),
  references: z.array(z.string()),
  pathway: z.object({
    included: z.boolean(),
    recognise: z.array(z.string()),
    steps: z.array(z.object({ action: z.string(), detail: z.string() })),
    safetyWarning: z.string(),
    algorithm: z.array(z.string()),
    escalation: z.array(z.string()),
    dosingTable: z.object({ columns: z.array(z.string()), rows: z.array(z.array(z.string())) }),
    discharge: z.array(z.string()),
  }),
  reviewNotes: z.array(z.string()),
});
export type StandardDocument = z.infer<typeof standardDocumentSchema>;

/** Every standard section appears in order; extra source sections are kept after them rather than dropped. */
export function orderedSections(doc: StandardDocument) {
  const used = new Set<number>();
  const standard = STANDARD_SECTIONS.map((heading) => {
    const index = doc.sections.findIndex((section, i) => !used.has(i) && section.heading.trim().toLowerCase() === heading.toLowerCase());
    if (index >= 0) used.add(index);
    return { heading, blocks: index >= 0 ? doc.sections[index]!.blocks : [] };
  });
  const extra = doc.sections.filter((_, i) => !used.has(i));
  return [...standard, ...extra];
}

/** Standard PDF fonts only cover basic Latin; map common clinical symbols so nothing renders as blank. */
export function pdfSafe(text: string) {
  return text
    .replace(/≥/g, ">=").replace(/≤/g, "<=").replace(/→/g, "->").replace(/←/g, "<-").replace(/↑/g, "(up)").replace(/↓/g, "(down)")
    .replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[–—]/g, "-").replace(/•/g, "-").replace(/…/g, "...").replace(/×/g, "x")
    .replace(/[^\x09\x0A\x0D\x20-\x7E\u00A0-\u00FF]/g, "?");
}
