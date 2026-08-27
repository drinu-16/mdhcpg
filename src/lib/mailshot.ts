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

// The circular header block is left exactly as in the Registry template —
// Registry fills these in themselves.
export const MAILSHOT_HEADER = {
  circularNo: "4444444",
  date: "dd/mm/yyyy",
  to: "xxxxx",
  subject: "xxxxx",
};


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
  // The role is already printed on the following line, so keep the name clean
  // (drop any trailing "(MDH CPG Committee)" style suffix).
  const cpgName = data.cpgMember.replace(/\s*\([^)]*\)\s*$/, "").trim();
  if (cpgName) {
    signatories.push({ name: cpgName, role: "MDH CPG Committee" });
  }

  return {
    circularNo: MAILSHOT_HEADER.circularNo,
    date: MAILSHOT_HEADER.date,
    to: MAILSHOT_HEADER.to,
    subject: MAILSHOT_HEADER.subject,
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

const MAILSHOT_TEMPLATE_URL = "/documents/mdh-registry-mailshot-template.docx";

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Fills the original Registry HRA template (kept byte-for-byte apart from the
 * placeholder text) so the circular keeps the exact Word formatting.
 */
export async function buildMailshotDocument(content: MailshotContent) {
  const JSZip = (await import("jszip")).default;

  const response = await fetch(MAILSHOT_TEMPLATE_URL);
  if (!response.ok) throw new Error("Mailshot template could not be loaded");
  const zip = await JSZip.loadAsync(await response.arrayBuffer());

  const documentFile = zip.file("word/document.xml");
  if (!documentFile) throw new Error("Mailshot template is malformed");
  let xml = await documentFile.async("string");

  // Repeat the signatory name/role block once per signatory.
  const start = xml.indexOf("<!--SIG_START-->");
  const end = xml.indexOf("<!--SIG_END-->");
  if (start !== -1 && end !== -1) {
    const block = xml.slice(start + "<!--SIG_START-->".length, end);
    const signatories = content.signatories.length
      ? content.signatories
      : [{ name: "", role: "" }];
    const rendered = signatories
      .map((s) =>
        block
          .replace(/\{\{SIG_NAME\}\}/g, escapeXml(s.name))
          .replace(/\{\{SIG_ROLE\}\}/g, escapeXml(s.role)),
      )
      .join("");
    xml = xml.slice(0, start) + rendered + xml.slice(end + "<!--SIG_END-->".length);
  }

  const [salutation = "", developed = "", review = ""] = content.paragraphs.filter(
    (p) => !p.startsWith("Feedback can be sent"),
  );

  const values: Record<string, string> = {
    CIRCULAR_NO: content.circularNo,
    DATE: content.date,
    TO: content.to,
    SUBJECT: content.subject,
    HEADING: content.heading,
    P_SALUTATION: salutation,
    P_DEVELOPED: developed,
    P_REVIEW: review,
    EMAIL: content.feedbackEmail,
    CLOSING: content.closing,
  };

  for (const [token, value] of Object.entries(values)) {
    xml = xml.replace(new RegExp(`\\{\\{${token}\\}\\}`, "g"), escapeXml(value));
  }

  zip.file("word/document.xml", xml);
  const blob = await zip.generateAsync({
    type: "blob",
    mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  });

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
