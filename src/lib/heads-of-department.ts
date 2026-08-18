// Preset Heads of Department per specialty slug.
export const HEADS_OF_DEPARTMENT: Record<string, string> = {
  "accident-and-emergency": "Dr Michael Zammit",
  "anaesthesia-critical-care": "Dr Carmen Borg",
  "antibiotic-team": "Dr Julian Cassar",
  cardiology: "Prof. Andrew Camilleri",
  "cardiothoracic-surgery": "Mr Stefan Grech",
  "ent-head-and-neck-surgery": "Mr Paul Attard",
  gastroenterology: "Dr Nadia Vella",
  geriatrics: "Prof. Josette Micallef",
  "haematology-oncology": "Dr Robert Farrugia",
  medicine: "Prof. David Spiteri",
  neurosciences: "Dr Anthea Debono",
  "nursing-midwifery": "Ms Rita Azzopardi",
  "obstetrics-and-gynaecology": "Dr Sarah Muscat",
  "orthopaedic-surgery": "Mr Luke Bonnici",
  paediatrics: "Dr Elena Caruana",
  "palliative-care": "Dr Mark Galea",
  pathology: "Prof. Joseph Xuereb",
  pharmacy: "Mr Daniel Sciberras",
  "rehabilitation-medicine": "Dr Claire Bugeja",
  surgery: "Mr Alex Cutajar",
  urology: "Mr Neil Portelli",
};

export function getHeadOfDepartment(slug: string | undefined | null) {
  if (!slug) return null;
  return HEADS_OF_DEPARTMENT[slug] ?? null;
}
