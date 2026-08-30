/**
 * Builds the Registry "final release" circular (Word document) from the MDH HRA
 * template used once a guideline completes peer review and is published.
 */
import {
  MAILSHOT_FEEDBACK_EMAIL,
  MAILSHOT_HEADER,
  type MailshotContent,
  type MailshotSignatory,
} from "@/lib/mailshot";

export type FinalReleaseData = {
  title: string;
  departments: string;
  coordinators: string[];
  developers: string[];
  headName: string;
  cpgMember: string;
};

const TEMPLATE_URL = "/documents/mdh-registry-final-release-template.docx";

export function buildFinalReleaseContent(data: FinalReleaseData): MailshotContent {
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
  const cpgName = data.cpgMember.replace(/\s*\([^)]*\)\s*$/, "").trim();
  if (cpgName) {
    signatories.push({ name: cpgName, role: "MDH CPG Committee" });
  }

  return {
    circularNo: MAILSHOT_HEADER.circularNo,
    date: MAILSHOT_HEADER.date,
    to: MAILSHOT_HEADER.to,
    subject: MAILSHOT_HEADER.subject,
    heading: `New Guideline on ${data.title}`,
    paragraphs: [
      `Following a peer review process, the Department of ${department} has released a new guideline on ${data.title}.`,
      "The guideline (attached) and its annex can be accessed through the SharePoint. All users with a gov.mt email account who work within the Department of Health will automatically have access.",
      `The CPG committee can be contacted on this email: ${MAILSHOT_FEEDBACK_EMAIL}.`,
    ],
    feedbackEmail: "",
    closing: "Thanks,",
    signatories,
    reference: "hra/1016/02.0",
  };
}

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Fills the original Registry template so the circular keeps the exact Word formatting. */
export async function buildFinalReleaseDocument(content: MailshotContent) {
  const JSZip = (await import("jszip")).default;

  const response = await fetch(TEMPLATE_URL);
  if (!response.ok) throw new Error("Final release template could not be loaded");
  const zip = await JSZip.loadAsync(await response.arrayBuffer());

  const documentFile = zip.file("word/document.xml");
  if (!documentFile) throw new Error("Final release template is malformed");
  let xml = await documentFile.async("string");

  const start = xml.indexOf("<!--SIG_START-->");
  const end = xml.indexOf("<!--SIG_END-->");
  if (start !== -1 && end !== -1) {
    const block = xml.slice(start + "<!--SIG_START-->".length, end);
    const signatories = content.signatories.length ? content.signatories : [{ name: "", role: "" }];
    const rendered = signatories
      .map((s) =>
        block
          .replace(/\{\{SIG_NAME\}\}/g, escapeXml(s.name))
          .replace(/\{\{SIG_ROLE\}\}/g, escapeXml(s.role)),
      )
      .join("");
    xml = xml.slice(0, start) + rendered + xml.slice(end + "<!--SIG_END-->".length);
  }

  const values: Record<string, string> = {
    HEADING: content.heading,
    P_RELEASE: content.paragraphs[0] ?? "",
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

export function finalReleaseFileName(title: string) {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
  return `mailshot-final-release-${slug || "guideline"}.docx`;
}
