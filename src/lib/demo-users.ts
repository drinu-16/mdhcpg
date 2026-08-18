// Demo personas used to showcase the application. Shared by the demo page and
// the server function that provisions the accounts.
export type DemoPersona = {
  email: string;
  fullName: string;
  profession: string;
  doctorGrade?: string;
  roleLabel: string;
  blurb: string;
  /** Specialty slugs this persona is Head of Department for. */
  headOf?: string[];
  /** Grants the admin role (CPG Committee). */
  admin?: boolean;
};

export const DEMO_PASSWORD = "MdhCpgDemo2026!";

export const DEMO_PERSONAS: DemoPersona[] = [
  {
    email: "michael.zammit@mdh-cpg.org",
    fullName: "Michael Zammit",
    profession: "Doctor",
    doctorGrade: "Consultant",
    roleLabel: "Head of Department — Accident & Emergency",
    blurb:
      "Reviews and approves guideline registrations submitted for Accident & Emergency.",
    headOf: ["accident-and-emergency"],
  },
  {
    email: "david.spiteri@mdh-cpg.org",
    fullName: "David Spiteri",
    profession: "Doctor",
    doctorGrade: "Consultant",
    roleLabel: "Head of Department — Medicine",
    blurb: "Approves guideline registrations for the Medicine department.",
    headOf: ["medicine"],
  },
  {
    email: "cpg.chair@mdh-cpg.org",
    fullName: "Antoine Vassallo",
    profession: "Doctor",
    doctorGrade: "Consultant",
    roleLabel: "CPG Committee Chair",
    blurb:
      "Committee access: final registration of head-approved guidelines and library management.",
    admin: true,
  },
  {
    email: "cpg.secretary@mdh-cpg.org",
    fullName: "Louisa Camilleri",
    profession: "Allied health professional",
    roleLabel: "CPG Committee Secretary",
    blurb: "Committee access: tracks every registration through the approval stages.",
    admin: true,
  },
  {
    email: "demo.hst@mdh-cpg.org",
    fullName: "Sofia Grech",
    profession: "Doctor",
    doctorGrade: "HST",
    roleLabel: "Doctor — Higher Specialist Trainee",
    blurb: "Typical guideline coordinator: submits registrations and tracks their status.",
  },
  {
    email: "demo.fy@mdh-cpg.org",
    fullName: "James Borg",
    profession: "Doctor",
    doctorGrade: "FY",
    roleLabel: "Doctor — Foundation Year",
    blurb: "Everyday reader: searches, views and saves guidelines to favourites.",
  },
  {
    email: "demo.nurse@mdh-cpg.org",
    fullName: "Maria Attard",
    profession: "Nurse",
    roleLabel: "Nurse",
    blurb: "Ward-level access to guidelines and care pathways.",
  },
  {
    email: "demo.midwife@mdh-cpg.org",
    fullName: "Rachel Bonnici",
    profession: "Midwife",
    roleLabel: "Midwife",
    blurb: "Obstetrics and gynaecology guidelines and pathways.",
  },
  {
    email: "demo.pharmacist@mdh-cpg.org",
    fullName: "Kevin Sammut",
    profession: "Pharmacist",
    roleLabel: "Pharmacist",
    blurb: "Antibiotic and medicines-related guidance.",
  },
  {
    email: "demo.physio@mdh-cpg.org",
    fullName: "Nicole Farrugia",
    profession: "Physiotherapist",
    roleLabel: "Allied health professional — Physiotherapist",
    blurb: "Rehabilitation medicine guidelines and pathways.",
  },
];
