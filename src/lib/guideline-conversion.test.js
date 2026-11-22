import { test, expect } from "bun:test";
import { sourceValidation, totalSizeValidation, committeeAllowed, generationAllowed, analysisSchema, MAX_SOURCE_FILES } from "./guideline-conversion";

test("only the committee admin role can use document analysis", () => {
  expect(committeeAllowed([{ role: "admin" }])).toBe(true);
  expect(committeeAllowed([{ role: "user" }])).toBe(false);
  expect(committeeAllowed([{ role: "Doctor" }])).toBe(false);
  expect(committeeAllowed([])).toBe(false);
});
test("standardised generation is blocked before template parameters exist", () => {
  expect(generationAllowed()).toBe(false);
});
test("source validation requires a non-empty PDF within the upload size limit", () => {
  expect(sourceValidation("guideline.pdf", "application/pdf", 1000)).toBe(null);
  expect(sourceValidation("guideline.docx", "application/pdf", 1000)).not.toBe(null);
  expect(sourceValidation("guideline.pdf", "text/plain", 1000)).not.toBe(null);
  expect(sourceValidation("guideline.pdf", "application/pdf", 0)).not.toBe(null);
  expect(sourceValidation("guideline.pdf", "application/pdf", 20 * 1024 * 1024 + 1)).not.toBe(null);
});
test("multiple attached PDFs must stay within the combined size limit", () => {
  expect(totalSizeValidation(2 * 20 * 1024 * 1024)).toBe(null);
  expect(totalSizeValidation(40 * 1024 * 1024 + 1)).not.toBe(null);
  expect(MAX_SOURCE_FILES).toBe(5);
});
test("analysis retains source locations and can explicitly identify absence of a pathway", () => {
  const result = analysisSchema.parse({ title: "Original guideline", sourcePageCount: 2, sections: [{ heading: "References", sourcePages: "2", contentTypes: ["references"] }], pathway: { detected: false, sourcePages: "", description: "No pathway in source", canSeparate: false }, preservationChecks: ["Retain all references"], warnings: [] });
  expect(result.sections[0]?.sourcePages).toBe("2");
  expect(result.pathway.detected).toBe(false);
  expect(result.preservationChecks).toEqual(["Retain all references"]);
});