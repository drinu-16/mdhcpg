import { jsPDF } from "jspdf";
import { orderedSections, pdfSafe, type ContentBlock, type StandardDocument } from "./guideline-conversion";

const NAVY: [number, number, number] = [30, 58, 95];
const ORANGE: [number, number, number] = [180, 83, 9];
const MUTED: [number, number, number] = [90, 100, 115];
const DISCLAIMER = "All Guidelines and associated documents are curated by the MDH CPG Committee and aim to provide peer-reviewed evidence-based practice and do not in any way replace or supersede the clinical discretion necessary in their implementation.";

class Writer {
  pdf = new jsPDF({ unit: "mm", format: "a4" });
  y = 20;
  readonly margin = 18;
  readonly width = 210 - 36;
  constructor(private footer: string) {}

  ensure(height: number) { if (this.y + height > 280) { this.pdf.addPage(); this.y = 20; } }
  lines(text: string, size: number, width = this.width) { this.pdf.setFontSize(size); return this.pdf.splitTextToSize(pdfSafe(text), width) as string[]; }

  text(text: string, opts: { size?: number; bold?: boolean; color?: [number, number, number]; indent?: number; gap?: number } = {}) {
    const size = opts.size ?? 10; const indent = opts.indent ?? 0;
    this.pdf.setFont("helvetica", opts.bold ? "bold" : "normal");
    const lines = this.lines(text, size, this.width - indent);
    const lh = size * 0.45;
    this.pdf.setTextColor(...(opts.color ?? [20, 24, 32]));
    for (const line of lines) { this.ensure(lh); this.pdf.text(line, this.margin + indent, this.y); this.y += lh; }
    this.y += opts.gap ?? 2;
  }

  heading(text: string, size = 13) { this.ensure(16); this.y += 3; this.text(text, { size, bold: true, color: NAVY, gap: 0 }); this.y -= 2.5; this.pdf.setDrawColor(...NAVY); this.pdf.setLineWidth(0.4); this.pdf.line(this.margin, this.y, this.margin + this.width, this.y); this.y += 4; }

  box(text: string, color: [number, number, number], label: string) {
    this.pdf.setFont("helvetica", "bold");
    const lines = this.lines(`${label}: ${text}`, 10, this.width - 8);
    const h = lines.length * 4.5 + 6;
    this.ensure(h);
    this.pdf.setFillColor(...color); this.pdf.rect(this.margin, this.y, this.width, h, "F");
    this.pdf.setTextColor(255, 255, 255);
    lines.forEach((line, i) => this.pdf.text(line, this.margin + 4, this.y + 6 + i * 4.5));
    this.y += h + 3;
  }

  table(columns: string[], rows: string[][]) {
    const count = Math.max(columns.length, ...rows.map((r) => r.length), 1);
    const w = this.width / count;
    const drawRow = (cells: string[], header: boolean) => {
      this.pdf.setFont("helvetica", header ? "bold" : "normal");
      const wrapped = Array.from({ length: count }, (_, i) => this.lines(cells[i] ?? "", 9, w - 3));
      const h = Math.max(...wrapped.map((l) => l.length)) * 4 + 3;
      this.ensure(h);
      if (header) { this.pdf.setFillColor(...NAVY); this.pdf.rect(this.margin, this.y, this.width, h, "F"); }
      this.pdf.setDrawColor(190, 198, 210); this.pdf.setLineWidth(0.2);
      wrapped.forEach((cell, i) => {
        this.pdf.rect(this.margin + i * w, this.y, w, h);
        if (header) this.pdf.setTextColor(255, 255, 255); else this.pdf.setTextColor(20, 24, 32);
        cell.forEach((line, j) => this.pdf.text(line, this.margin + i * w + 1.5, this.y + 4 + j * 4));
      });
      this.y += h;
    };
    if (columns.length) drawRow(columns, true);
    rows.forEach((row) => drawRow(row, false));
    this.y += 4;
  }

  flowchart(steps: string[]) {
    const bw = this.width * 0.8; const x = this.margin + (this.width - bw) / 2;
    steps.forEach((step, index) => {
      const decision = /^decision:/i.test(step);
      this.pdf.setFont("helvetica", decision ? "bold" : "normal");
      const lines = this.lines(step.replace(/^decision:\s*/i, decision ? "? " : ""), 9.5, bw - 8);
      const h = lines.length * 4.3 + 5;
      this.ensure(h + 7);
      if (decision) { this.pdf.setFillColor(254, 243, 230); this.pdf.setDrawColor(...ORANGE); } else { this.pdf.setFillColor(236, 242, 249); this.pdf.setDrawColor(...NAVY); }
      this.pdf.setLineWidth(0.5); this.pdf.roundedRect(x, this.y, bw, h, 2, 2, "FD");
      this.pdf.setTextColor(20, 24, 32);
      lines.forEach((line, i) => this.pdf.text(line, x + bw / 2, this.y + 5 + i * 4.3, { align: "center" }));
      this.y += h;
      if (index < steps.length - 1) {
        const cx = x + bw / 2; this.pdf.setDrawColor(...NAVY);
        this.pdf.line(cx, this.y, cx, this.y + 5); this.pdf.triangle(cx - 1.5, this.y + 3.5, cx + 1.5, this.y + 3.5, cx, this.y + 5.5, "F");
        this.y += 6;
      }
    });
    this.y += 4;
  }

  block(block: ContentBlock) {
    if (block.title && block.kind !== "warning") this.text(block.title, { bold: true, size: 10.5, gap: 1 });
    if (block.kind === "warning") return this.box(block.text || block.items.join("; "), ORANGE, block.title || "Safety warning");
    if (block.text) this.text(block.text);
    if (block.kind === "table") return this.table(block.columns, block.rows);
    if (block.kind === "flowchart") return this.flowchart(block.items);
    block.items.forEach((item) => this.text(`-  ${item}`, { indent: 3, gap: 0.8 }));
    if (block.items.length) this.y += 2;
  }

  finish() {
    const pages = this.pdf.getNumberOfPages();
    for (let i = 1; i <= pages; i += 1) {
      this.pdf.setPage(i); this.pdf.setFont("helvetica", "normal"); this.pdf.setFontSize(8); this.pdf.setTextColor(...MUTED);
      this.pdf.text(pdfSafe(this.footer), this.margin, 290);
      this.pdf.text(`Page ${i} of ${pages}`, 210 - this.margin, 290, { align: "right" });
    }
    return this.pdf.output("blob");
  }
}

function masthead(w: Writer, title: string, subtitle: string) {
  w.pdf.setFillColor(...NAVY); w.pdf.rect(0, 0, 210, 30, "F");
  w.pdf.setTextColor(255, 255, 255); w.pdf.setFont("helvetica", "bold"); w.pdf.setFontSize(9);
  w.pdf.text("MATER DEI HOSPITAL · CLINICAL PRACTICE GUIDELINES", w.margin, 11);
  w.pdf.setFontSize(16); w.pdf.text(w.lines(title, 16).slice(0, 2), w.margin, 20);
  w.y = 38; w.text(subtitle, { size: 9, color: MUTED });
}

export function renderFullGuideline(doc: StandardDocument): Blob {
  const m = doc.metadata;
  const w = new Writer(`${m.title} · ${m.registrationCode} · v${m.version}`);
  masthead(w, m.title, "Full Guideline · 2026 MDH CPG single-document standard · Draft for committee verification");
  w.table(["Field", "Detail"], [
    ["CPG Registration Code", m.registrationCode], ["Department", m.department], ["Version / Status", `${m.version} · Advisory, not mandatory`],
    ["Issue date", m.issueDate], ["To be reviewed by", m.reviewDate], ["Target audience", m.targetAudience],
    ["Pathway available", doc.pathway.included ? "Yes - see companion Guideline Pathway" : "No"],
  ]);
  w.text(DISCLAIMER, { size: 8.5, color: MUTED, gap: 4 });
  w.heading("1. Governance & Guideline Development Group");
  w.table(["Role", "Name", "Designation / Department"], doc.gdg.map((p) => [p.role, p.name, p.designation]));
  if (doc.versionHistory.length) { w.text("Approval & version history", { bold: true }); w.table(["Version", "Date", "Change summary", "Approved by"], doc.versionHistory.map((v) => [v.version, v.date, v.summary, v.approvedBy])); }
  const sections = orderedSections(doc);
  sections.forEach((section, i) => { w.heading(`${i + 2}. ${section.heading}`); section.blocks.forEach((b) => w.block(b)); });
  let n = sections.length + 2;
  if (doc.appendices.length) {
    w.heading(`${n}. Appendices`); n += 1;
    doc.appendices.forEach((a, i) => { w.text(`Appendix ${String.fromCharCode(65 + i)}: ${a.title}`, { bold: true, size: 11.5, color: NAVY }); a.blocks.forEach((b) => w.block(b)); });
  }
  w.heading(`${n}. References`);
  doc.references.forEach((r, i) => w.text(`${i + 1}. ${r}`, { size: 9, indent: 2, gap: 1 }));
  return w.finish();
}

export function renderPathway(doc: StandardDocument): Blob | null {
  const p = doc.pathway; const m = doc.metadata;
  if (!p.included) return null;
  const w = new Writer(`${m.title} - Acute Pathway · ${m.registrationCode}`);
  masthead(w, `${m.title} - Acute Pathway`, `Quick-reference pathway for acute use. Derived from the Full Guideline ${m.registrationCode}; refer to the Full Guideline for complete information.`);
  if (p.recognise.length) { w.heading("Recognise", 12); p.recognise.forEach((r) => w.text(`-  ${r}`, { indent: 3, gap: 0.8 })); }
  if (p.steps.length) { w.heading("Act immediately", 12); w.table(["Step", "Action", "Dose / Detail"], p.steps.map((s, i) => [String(i + 1), s.action, s.detail])); }
  if (p.safetyWarning) w.box(p.safetyWarning, ORANGE, "Safety warning");
  if (p.algorithm.length) { w.heading("Algorithm", 12); w.flowchart(p.algorithm); }
  if (p.escalation.length) { w.heading("Escalate / Refractory", 12); p.escalation.forEach((e) => w.text(`-  ${e}`, { indent: 3, gap: 0.8 })); }
  if (p.dosingTable.rows.length) { w.heading("Quick dosing table", 12); w.table(p.dosingTable.columns, p.dosingTable.rows); }
  if (p.discharge.length) { w.heading("Before discharge", 12); p.discharge.forEach((d) => w.text(`[ ]  ${d}`, { indent: 3, gap: 0.8 })); }
  w.text(DISCLAIMER, { size: 8.5, color: MUTED });
  return w.finish();
}
