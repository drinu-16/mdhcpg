/**
 * Builds the Registry "mailshot" circular (Word document) from the MDH HRA template,
 * populated with the guideline, department and GDG details of the guideline in question.
 */
export type MailshotSignatory = { name: string; role: string };

export type MailshotData = {
  title: string;
  departments: string;
  coordinators: string[];
  developers: string[];
  headName: string;
  cpgMember: string;
};

export type MailshotContent = {
  circularNo: string;
  date: string;
  to: string;
  subject: string;
  heading: string;
  paragraphs: string[];
  feedbackEmail: string;
  closing: string;
  signatories: MailshotSignatory[];
  reference: string;
};

export const MAILSHOT_FEEDBACK_EMAIL = "cpg.mdh@gov.mt";

function formatDate(date: Date) {
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}/${date.getFullYear()}`;
}

function formatDeadline(date: Date) {
  return date.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function buildMailshotContent(data: MailshotData): MailshotContent {
  const today = new Date();
  const deadline = new Date(today.getTime() + 14 * 24 * 60 * 60 * 1000);
  const department = data.departments || "the relevant Department";
  const coordinators = data.coordinators.map((n) => n.trim()).filter(Boolean);
  const developers = data.developers.map((n) => n.trim()).filter(Boolean);

  const signatories: MailshotSignatory[] = [
    ...coordinators.map((name) => ({ name, role: "Guideline Co-ordinator" })),
    ...developers.map((name) => ({ name, role: "Guideline Developer" })),
  ];
  if (data.headName) {
    signatories.push({ name: data.headName, role: `Chairperson, Department of ${department}` });
  }
  if (data.cpgMember) {
    signatories.push({ name: data.cpgMember, role: "MDH CPG Committee" });
  }

  return {
    circularNo: `${today.getFullYear()}/____`,
    date: formatDate(today),
    to: "All Heads of Department, Clinical Chairpersons and Section Managers",
    subject: `Peer review — new Clinical Practice Guideline: ${data.title}`,
    heading: `Guideline on ${data.title}`,
    paragraphs: [
      "Dear Colleagues,",
      `The Department of ${department} has developed a guideline on ${data.title} (attached).`,
      `This evidence based guideline is being released for peer review. You are thus kindly being requested to provide feedback on this guideline by ${formatDeadline(deadline)}.`,
      "Feedback can be sent to the following email address:",
    ],
    feedbackEmail: MAILSHOT_FEEDBACK_EMAIL,
    closing: "Thanks,",
    signatories,
    reference: "hra/1016/02.0",
  };
}

export const MAILSHOT_INTRO = [
  "The following circular is being referred for your information and compliance.",
  "You are kindly requested to ensure that the employees falling under your charge confirm that they have seen the undermentioned circular by signing a copy. A copy should be displayed on the Notice Board held for the purpose in your Section.",
];

export async function buildMailshotDocument(content: MailshotContent) {
  const { Document, Packer, Paragraph, TextRun, AlignmentType } = await import("docx");

  const line = (text: string, opts?: { bold?: boolean; italics?: boolean; size?: number }) =>
    new Paragraph({
      spacing: { after: 160 },
      children: [
        new TextRun({
          text,
          bold: opts?.bold ?? false,
          italics: opts?.italics ?? false,
          size: opts?.size ?? 22,
        }),
      ],
    });


  const labelled = (label: string, value: string) =>
    new Paragraph({
      spacing: { after: 120 },
      children: [
        new TextRun({ text: `${label} `, bold: true, size: 22 }),
        new TextRun({ text: value, size: 22 }),
      ],
    });

  const doc = new Document({
    styles: { default: { document: { run: { font: "Arial", size: 22 } } } },
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 },
            margin: { top: 1134, right: 1134, bottom: 1134, left: 1134 },
          },
        },
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 240 },
            children: [
              new TextRun({ text: "MATER DEI HOSPITAL", bold: true, size: 26 }),
            ],
          }),
          line("HUMAN RESOURCES AND ADMINISTRATION", { bold: true }),
          labelled("MDH CIRCULAR NO:", content.circularNo),
          labelled("DATE:", content.date),
          labelled("TO:", content.to),
          labelled("Subject:", content.subject),
          ...MAILSHOT_INTRO.map((p) => line(p)),
          line("Human Resources and Administration", { bold: true }),
          line(content.heading, { bold: true }),
          ...content.paragraphs.map((p) => line(p)),
          line(content.feedbackEmail),
          line(content.closing),
          ...content.signatories.flatMap((s) => [
            new Paragraph({
              spacing: { after: 0 },
              children: [new TextRun({ text: s.name, bold: true, size: 22 })],
            }),
            new Paragraph({
              spacing: { after: 160 },
              children: [new TextRun({ text: s.role, size: 22 })],
            }),
          ]),
          line(content.reference, { bold: true, size: 20 }),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const dataUri = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

  return { blob, dataUri };
}

export function mailshotFileName(title: string) {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
  return `mailshot-peer-review-${slug || "guideline"}.docx`;
}
