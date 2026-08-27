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

export function formatApprovalDate(value: string | null) {
  if (!value) return null;
  return new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export async function buildApprovalCertificate(data: ApprovalCertificateData): Promise<Blob> {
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
  doc.text("Certificate of Departmental Approval", pageWidth / 2, y, { align: "center" });
  y += 40;

  doc.setFont("times", "normal");
  doc.setFontSize(11.5);
  doc.setTextColor(20, 20, 20);

  const approvedOn = formatApprovalDate(data.approvedOn);
  const paragraphs = [
    `This is to certify that the Clinical Practice Guideline entitled “${data.title}”${
      data.departments ? ` (${data.departments})` : ""
    }, developed by the Guideline Development Group comprising ${
      data.gdg.length ? data.gdg.join(", ") : "the registered authors"
    }, has been reviewed and approved by ${data.headName}${
      approvedOn ? ` on ${approvedOn}` : ""
    }.`,
    "This approval confirms that the guideline has been duly vetted at departmental level and reflects agreed departmental practice.",
    "The guideline has subsequently been approved by the MDH CPG Committee for peer review, and this certificate is issued so that a formal copy of the departmental approval is held on record by Registry.",
  ];

  for (const paragraph of paragraphs) {
    const lines = doc.splitTextToSize(paragraph, width) as string[];
    doc.text(lines, margin, y, { lineHeightFactor: 1.5 });
    y += lines.length * 11.5 * 1.5 + 18;
  }

  y += 40;
  doc.setDrawColor(120, 120, 120);
  doc.setLineWidth(0.6);
  doc.line(margin, y, margin + 220, y);
  y += 16;
  doc.setFontSize(10.5);
  doc.text(data.preparedBy, margin, y);
  y += 15;
  doc.setTextColor(90, 90, 90);
  doc.text("On behalf of the MDH CPG Committee", margin, y);
  y += 15;
  doc.text(
    `Issued on ${new Date().toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    })}`,
    margin,
    y,
  );

  return doc.output("blob");
}

export function approvalCertificateFileName(title: string) {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
  return `hod-approval-${slug || "guideline"}.pdf`;
}
