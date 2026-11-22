import { z } from "zod";

export const CONVERSION_BUCKET = "guideline-conversion";
export const MAX_SOURCE_BYTES = 20 * 1024 * 1024;
export const MAX_TOTAL_SOURCE_BYTES = 40 * 1024 * 1024;
export const MAX_SOURCE_FILES = 5;
export const TEMPLATE_CONFIGURED = false;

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