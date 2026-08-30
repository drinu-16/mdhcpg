/**
 * Builds the formal Head of Department approval certificate that is attached to the
 * circular request sent to Registry. Generated in the browser with jsPDF.
 */
export type ApprovalCertificateData = {
  title: string;
  departments: string;
  gdg: string[];
  headName: string;
  approvedOn: string | null;
  preparedBy: string;
};

export type ApprovalCertificateFile = {
  blob: Blob;
  dataUri: string;
};

export function formatApprovalDate(value: string | null) {
  if (!value) return null;
  return new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export const CERTIFICATE_FOOTNOTE =
  "*This is an automatically generated document that can only be created when the relevant Head of Department approves a guideline for peer review with the CPG Committee*";

export const FINAL_CERTIFICATE_FOOTNOTE =
  "*This is an automatically generated document that can only be created when the relevant Head of Department approves the final revised guideline for publication*";

export const CERTIFICATE_HEADING = "Head of Department Approval for Peer Review";
export const FINAL_CERTIFICATE_HEADING = "Head of Department Approval for Final Publication";

export function certificateStatement(data: ApprovalCertificateData) {
  const approvedOn = formatApprovalDate(data.approvedOn);
  const gdgNames = data.gdg.map((n) => n.trim()).filter(Boolean);
  const headRole = data.departments ? ` (Chairperson, Department of ${data.departments})` : "";
  return `This is to acknowledge that the Clinical Practice Guideline (CPG) entitled “${data.title}”${
    data.departments ? ` (Department of ${data.departments})` : ""
  }, developed by the Guideline Development Group (GDG) comprising ${
    gdgNames.length ? gdgNames.join(", ") : "the registered authors"
  }, has been reviewed and approved for Peer Review by ${data.headName}${headRole}${
    approvedOn ? ` on ${approvedOn}` : ""
  }.`;
}

export function finalCertificateStatement(data: ApprovalCertificateData) {
  const approvedOn = formatApprovalDate(data.approvedOn);
  const gdgNames = data.gdg.map((n) => n.trim()).filter(Boolean);
  const headRole = data.departments ? ` (Chairperson, Department of ${data.departments})` : "";
  return `This is to acknowledge that the Clinical Practice Guideline (CPG) entitled “${data.title}”${
    data.departments ? ` (Department of ${data.departments})` : ""
  }, developed by the Guideline Development Group (GDG) comprising ${
    gdgNames.length ? gdgNames.join(", ") : "the registered authors"
  }, has completed the peer review process and the final revised version has been reviewed and approved for publication by ${data.headName}${headRole}${
    approvedOn ? ` on ${approvedOn}` : ""
  }.`;
}


export type CertificateVariant = "peer-review" | "final";

export async function buildApprovalCertificate(
  data: ApprovalCertificateData,
  variant: CertificateVariant = "peer-review",
): Promise<ApprovalCertificateFile> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 64;
  const width = pageWidth - margin * 2;
  let y = 88;

  const navy = [30, 58, 95] as const;

  doc.setFont("times", "bold");
  doc.setFontSize(16);
  doc.setTextColor(navy[0], navy[1], navy[2]);
  doc.text("Mater Dei Hospital", pageWidth / 2, y, { align: "center" });
  y += 22;
  doc.setFontSize(13);
  doc.text("Clinical Practice Guidelines Committee", pageWidth / 2, y, { align: "center" });
  y += 30;
  doc.setDrawColor(navy[0], navy[1], navy[2]);
  doc.setLineWidth(1);
  doc.line(margin, y, pageWidth - margin, y);
  y += 40;

  doc.setFontSize(14);
  const heading = variant === "final" ? FINAL_CERTIFICATE_HEADING : CERTIFICATE_HEADING;
  const headingLines = doc.splitTextToSize(heading, width) as string[];
  doc.text(headingLines, pageWidth / 2, y, { align: "center" });
  y += headingLines.length * 20 + 20;

  doc.setFont("times", "normal");
  doc.setFontSize(11.5);
  doc.setTextColor(20, 20, 20);

  const statement =
    variant === "final" ? finalCertificateStatement(data) : certificateStatement(data);

  const lines = doc.splitTextToSize(statement, width) as string[];
  doc.text(lines, margin, y, { lineHeightFactor: 1.5 });
  y += lines.length * 11.5 * 1.5 + 40;


  doc.setFont("times", "italic");
  doc.setFontSize(9.5);
  doc.setTextColor(90, 90, 90);
  const footnote = doc.splitTextToSize(
    variant === "final" ? FINAL_CERTIFICATE_FOOTNOTE : CERTIFICATE_FOOTNOTE,
    width,
  ) as string[];
  doc.text(footnote, margin, y, { lineHeightFactor: 1.4 });

  return {
    blob: doc.output("blob"),
    dataUri: doc.output("datauristring"),
  };
}

export function approvalCertificateFileName(title: string, variant: CertificateVariant = "peer-review") {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
  return `hod-${variant === "final" ? "final-publication" : "approval"}-${slug || "guideline"}.pdf`;
}

