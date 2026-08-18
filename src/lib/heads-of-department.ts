// Preset Heads of Department per specialty slug.
export type DepartmentHead = { name: string; email: string };

export const HEADS_OF_DEPARTMENT: Record<string, DepartmentHead> = {
  "accident-and-emergency": { name: "Dr Michael Zammit", email: "michael.zammit@mdh-cpg.org" },
  "anaesthesia-critical-care": { name: "Dr Carmen Borg", email: "carmen.borg@mdh-cpg.org" },
  "antibiotic-team": { name: "Dr Julian Cassar", email: "julian.cassar@mdh-cpg.org" },
  cardiology: { name: "Prof. Andrew Camilleri", email: "andrew.camilleri@mdh-cpg.org" },
  "cardiothoracic-surgery": { name: "Mr Stefan Grech", email: "stefan.grech@mdh-cpg.org" },
  "ent-head-and-neck-surgery": { name: "Mr Paul Attard", email: "paul.attard@mdh-cpg.org" },
  gastroenterology: { name: "Dr Nadia Vella", email: "nadia.vella@mdh-cpg.org" },
  geriatrics: { name: "Prof. Josette Micallef", email: "josette.micallef@mdh-cpg.org" },
  "haematology-oncology": { name: "Dr Robert Farrugia", email: "robert.farrugia@mdh-cpg.org" },
  medicine: { name: "Prof. David Spiteri", email: "david.spiteri@mdh-cpg.org" },
  neurosciences: { name: "Dr Anthea Debono", email: "anthea.debono@mdh-cpg.org" },
  "nursing-midwifery": { name: "Ms Rita Azzopardi", email: "rita.azzopardi@mdh-cpg.org" },
  "obstetrics-and-gynaecology": { name: "Dr Sarah Muscat", email: "sarah.muscat@mdh-cpg.org" },
  "orthopaedic-surgery": { name: "Mr Luke Bonnici", email: "luke.bonnici@mdh-cpg.org" },
  paediatrics: { name: "Dr Elena Caruana", email: "elena.caruana@mdh-cpg.org" },
  "palliative-care": { name: "Dr Mark Galea", email: "mark.galea@mdh-cpg.org" },
  pathology: { name: "Prof. Joseph Xuereb", email: "joseph.xuereb@mdh-cpg.org" },
  pharmacy: { name: "Mr Daniel Sciberras", email: "daniel.sciberras@mdh-cpg.org" },
  "rehabilitation-medicine": { name: "Dr Claire Bugeja", email: "claire.bugeja@mdh-cpg.org" },
  surgery: { name: "Mr Alex Cutajar", email: "alex.cutajar@mdh-cpg.org" },
  urology: { name: "Mr Neil Portelli", email: "neil.portelli@mdh-cpg.org" },
};

// The MDH CPG Committee team, copied on every registration notification.
export const CPG_TEAM: DepartmentHead[] = [
  { name: "Dr Antoine Vassallo (CPG Committee Chair)", email: "cpg.chair@mdh-cpg.org" },
  { name: "Ms Louisa Camilleri (CPG Committee Secretary)", email: "cpg.secretary@mdh-cpg.org" },
  { name: "Dr Kurt Mifsud (CPG Committee Coordinator)", email: "cpg.coordinator@mdh-cpg.org" },
];

export function getHeadOfDepartment(slug: string | undefined | null) {
  if (!slug) return null;
  return HEADS_OF_DEPARTMENT[slug]?.name ?? null;
}

export function getHeadOfDepartmentEmail(slug: string | undefined | null) {
  if (!slug) return null;
  return HEADS_OF_DEPARTMENT[slug]?.email ?? null;
}
