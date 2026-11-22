import { describe, expect, mock, test } from "bun:test";
mock.module("@/integrations/supabase/client", () => ({ supabase: {} }));
const { groupGuidelines, guidelineCategory, filterGroups } = await import("./subspecialties");
import data from "./subspecialty-categories.json";

function guideline(title, id = title, tags = []) {
  return { id, title, tags, summary: null, specialty_id: "emergency", version: null, year: null, publisher: null, file_path: "", file_size: null, pathway_file_path: "", pathway_file_size: null, published_on: null, review_date: null, coordinators: null, developers: null, created_at: "2026-11-22", specialties: { name: "Accident & Emergency", slug: "accident-and-emergency" } };
}

describe("subspecialty browsing", () => {
  test("all 22 current emergency guidelines appear once across six categories", () => {
    const rows = data.categories.flatMap((category) => category.titles.map((title) => guideline(title)));
    const groups = groupGuidelines(rows);
    expect(rows).toHaveLength(22);
    expect(groups).toHaveLength(6);
    const ids = groups.flatMap((group) => group.guidelines.map((row) => row.id));
    expect(ids).toHaveLength(22);
    expect(new Set(ids).size).toBe(22);
    for (const category of data.categories) {
      expect(groups.find((group) => group.name === category.name)?.guidelines.map((row) => row.title).sort()).toEqual([...category.titles].sort());
    }
  });

  test("a new unrelated guideline stays accessible under General Guidelines", () => {
    const groups = groupGuidelines([guideline("New renal guideline")]);
    expect(groups[0]?.name).toBe("General Guidelines");
    expect(groups[0]?.guidelines[0]?.title).toBe("New renal guideline");
  });

  test("new guidelines can use relevant keyword tags without matching partial abbreviations", () => {
    expect(guidelineCategory(guideline("Updated emergency pathway", "new", ["DVT"])).name).toBe("Cardiovascular & Thromboembolic Disorders");
    expect(guidelineCategory(guideline("ADVT documentation process")).name).toBe("General Guidelines");
  });

  test("category filtering only returns that category's documents", () => {
    const groups = groupGuidelines([guideline("DVT Management"), guideline("Hand Injuries Guidelines")]);
    const filtered = filterGroups(groups, "", "Trauma & Injury Care");
    expect(filtered).toHaveLength(1);
    expect(filtered[0]?.guidelines.map((row) => row.title)).toEqual(["Hand Injuries Guidelines"]);
  });

  test("search matches guideline titles, tags and category names", () => {
    const groups = groupGuidelines([guideline("DVT Management"), guideline("Hand Injuries Guidelines")]);
    expect(filterGroups(groups, "DVT")[0]?.guidelines.map((row) => row.title)).toEqual(["DVT Management"]);
    expect(filterGroups(groups, "Trauma")[0]?.guidelines.map((row) => row.title)).toEqual(["Hand Injuries Guidelines"]);
    expect(filterGroups(groups, "not-a-match")).toEqual([]);
  });
});