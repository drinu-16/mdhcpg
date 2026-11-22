import categoryData from "./subspecialty-categories.json";
import { matchesQuery, type Guideline } from "./repository";

export type CategoryIcon = "heart" | "trauma" | "scan" | "baby" | "brain" | "thermometer" | "ambulance" | "activity" | "folder";
export type SubspecialtyGroup = { name: string; icon: CategoryIcon; guidelines: Guideline[] };

const categories = categoryData.categories;
const normalize = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** AI-generated browsing taxonomy, not medical advice or a change to the documents. */
export function guidelineCategory(guideline: Pick<Guideline, "title" | "tags">): { name: string; icon: CategoryIcon } {
  const title = normalize(guideline.title);
  const exact = categories.find((category) => category.titles.some((value) => normalize(value) === title));
  if (exact) return { name: exact.name, icon: exact.icon as CategoryIcon };

  // Phrase boundaries prevent abbreviations such as DVT matching unrelated words.
  const text = ` ${normalize([guideline.title, ...guideline.tags].join(" "))} `;
  const matched = categories.find((category) => category.keywords.some((keyword) => text.includes(` ${normalize(keyword)} `)));
  return matched
    ? { name: matched.name, icon: matched.icon as CategoryIcon }
    : { name: "General Guidelines", icon: "folder" };
}

export function groupGuidelines(guidelines: Guideline[]): SubspecialtyGroup[] {
  const groups = new Map<string, SubspecialtyGroup>();
  for (const guideline of guidelines) {
    const category = guidelineCategory(guideline);
    const group = groups.get(category.name);
    if (group) group.guidelines.push(guideline);
    else groups.set(category.name, { ...category, guidelines: [guideline] });
  }
  return [...groups.values()].sort((a, b) => {
    if (a.name === "General Guidelines") return 1;
    if (b.name === "General Guidelines") return -1;
    return a.name.localeCompare(b.name);
  }).map((group) => ({ ...group, guidelines: group.guidelines.sort((a, b) => a.title.localeCompare(b.title)) }));
}

export function filterGroups(groups: SubspecialtyGroup[], query: string, category = "all"): SubspecialtyGroup[] {
  const needle = query.trim().toLowerCase();
  return groups.filter((group) => category === "all" || group.name === category).map((group) => ({
    ...group,
    guidelines: group.guidelines.filter((guideline) => group.name.toLowerCase().includes(needle) || matchesQuery(guideline, query)),
  })).filter((group) => group.guidelines.length > 0);
}