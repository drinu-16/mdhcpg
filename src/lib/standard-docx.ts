import { AlignmentType, BorderStyle, Document, Footer, Header, HeadingLevel, Packer, PageNumber, Paragraph, ShadingType, Table, TableCell, TableRow, TextRun, WidthType } from "docx";
import { orderedSections, type ContentBlock, type StandardDocument } from "./guideline-conversion";

const NAVY = "1E3A5F"; const ORANGE = "B45309"; const MUTED = "5A6473";
const DISCLAIMER = "All Guidelines and associated documents are curated by the MDH CPG Committee and aim to provide peer-reviewed evidence-based practice and do not in any way replace or supersede the clinical discretion necessary in their implementation.";
type Child = Paragraph | Table;

const p = (text: string, o: { bold?: boolean | undefined; color?: string | undefined; size?: number; align?: "center"; after?: number } = {}) =>
  new Paragraph({ ...(o.align ? { alignment: o.align } : {}), spacing: { after: o.after ?? 120 }, children: [new TextRun({ text, bold: !!o.bold, ...(o.color ? { color: o.color } : {}), size: o.size ?? 21, font: "Calibri" })] });
const heading = (text: string) => new Paragraph({ heading: HeadingLevel.HEADING_1, spacing: { before: 280, after: 140 }, border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: NAVY, space: 2 } }, children: [new TextRun({ text, bold: true, color: NAVY, size: 28, font: "Calibri" })] });
const bullet = (text: string) => new Paragraph({ bullet: { level: 0 }, spacing: { after: 60 }, children: [new TextRun({ text, size: 21, font: "Calibri" })] });

function cell(text: string, header: boolean, fill?: string) {
  return new TableCell({ ...(header || fill ? { shading: { type: ShadingType.CLEAR, color: "auto", fill: fill ?? NAVY } } : {}), margins: { top: 60, bottom: 60, left: 100, right: 100 },
    children: [p(text, { bold: header, color: header ? "FFFFFF" : undefined, size: 18, after: 0 })] });
}
function table(columns: string[], rows: string[][]): Table {
  const count = Math.max(columns.length, ...rows.map((r) => r.length), 1);
  const row = (cells: string[], header: boolean) => new TableRow({ tableHeader: header, children: Array.from({ length: count }, (_, i) => cell(cells[i] ?? "", header)) });
  return new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: [...(columns.length ? [row(columns, true)] : []), ...rows.map((r) => row(r, false))] });
}
function box(text: string, fill: string, color = "FFFFFF", bold = true) {
  return new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: [new TableRow({ children: [new TableCell({ shading: { type: ShadingType.CLEAR, color: "auto", fill }, margins: { top: 100, bottom: 100, left: 140, right: 140 }, children: [p(text, { bold, color, after: 0, ...(color === "FFFFFF" ? {} : { align: AlignmentType.CENTER }) })] })] })] });
}
function flowchart(steps: string[]): Child[] {
  const out: Child[] = [];
  steps.forEach((step, i) => {
    const decision = /^decision:/i.test(step);
    out.push(box(step.replace(/^decision:\s*/i, decision ? "? " : ""), decision ? "FEF3E6" : "ECF2F9", "141820", decision));
    if (i < steps.length - 1) out.push(p("↓", { align: AlignmentType.CENTER, color: NAVY, bold: true, after: 0 }));
  });
  out.push(p(""));
  return out;
}
function block(b: ContentBlock): Child[] {
  if (b.kind === "warning") return [box(`${b.title || "Safety warning"}: ${b.text || b.items.join("; ")}`, ORANGE), p("")];
  const out: Child[] = [];
  if (b.title) out.push(p(b.title, { bold: true, after: 60 }));
  if (b.text) out.push(p(b.text));
  if (b.kind === "table") { out.push(table(b.columns, b.rows), p("")); return out; }
  if (b.kind === "flowchart") return [...out, ...flowchart(b.items)];
  b.items.forEach((item) => out.push(bullet(item)));
  return out;
}
function build(footer: string, title: string, subtitle: string, children: Child[]) {
  return Packer.toBlob(new Document({ sections: [{
    properties: { page: { margin: { top: 1000, bottom: 1000, left: 1020, right: 1020 } } },
    headers: { default: new Header({ children: [p("MATER DEI HOSPITAL · CLINICAL PRACTICE GUIDELINES", { bold: true, color: NAVY, size: 16 })] }) },
    footers: { default: new Footer({ children: [new Paragraph({ children: [new TextRun({ text: `${footer}   ·   Page `, size: 16, color: MUTED }), new TextRun({ children: [PageNumber.CURRENT], size: 16, color: MUTED }), new TextRun({ text: " of ", size: 16, color: MUTED }), new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 16, color: MUTED })] })] }) },
    children: [new Paragraph({ heading: HeadingLevel.TITLE, spacing: { after: 120 }, children: [new TextRun({ text: title, bold: true, color: NAVY, size: 40, font: "Calibri" })] }), p(subtitle, { color: MUTED, size: 18 }), ...children],
  }] }));
}

export function renderFullGuidelineDocx(doc: StandardDocument): Promise<Blob> {
  const m = doc.metadata; const c: Child[] = [];
  c.push(table(["Field", "Detail"], [["CPG Registration Code", m.registrationCode], ["Department", m.department], ["Version / Status", `${m.version} · Advisory, not mandatory`], ["Issue date", m.issueDate], ["To be reviewed by", m.reviewDate], ["Target audience", m.targetAudience], ["Pathway available", doc.pathway.included ? "Yes - see companion Guideline Pathway" : "No"]]));
  c.push(p(DISCLAIMER, { color: MUTED, size: 17 }));
  c.push(heading("1. Governance & Guideline Development Group"), table(["Role", "Name", "Designation / Department"], doc.gdg.map((g) => [g.role, g.name, g.designation])), p(""));
  if (doc.versionHistory.length) c.push(p("Approval & version history", { bold: true }), table(["Version", "Date", "Change summary", "Approved by"], doc.versionHistory.map((v) => [v.version, v.date, v.summary, v.approvedBy])), p(""));
  const sections = orderedSections(doc);
  sections.forEach((s, i) => { c.push(heading(`${i + 2}. ${s.heading}`)); s.blocks.forEach((b) => c.push(...block(b))); });
  let n = sections.length + 2;
  if (doc.appendices.length) { c.push(heading(`${n}. Appendices`)); n += 1; doc.appendices.forEach((a, i) => { c.push(p(`Appendix ${String.fromCharCode(65 + i)}: ${a.title}`, { bold: true, color: NAVY, size: 24 })); a.blocks.forEach((b) => c.push(...block(b))); }); }
  c.push(heading(`${n}. References`));
  doc.references.forEach((r, i) => c.push(p(`${i + 1}. ${r}`, { size: 18, after: 60 })));
  return build(`${m.title} · ${m.registrationCode} · v${m.version}`, m.title, "Full Guideline · 2026 MDH CPG single-document standard · Draft for committee verification", c);
}

export function renderPathwayDocx(doc: StandardDocument): Promise<Blob> | null {
  const pw = doc.pathway; const m = doc.metadata;
  if (!pw.included) return null;
  const c: Child[] = [];
  if (pw.recognise.length) { c.push(heading("Recognise")); pw.recognise.forEach((r) => c.push(bullet(r))); }
  if (pw.steps.length) c.push(heading("Act immediately"), table(["Step", "Action", "Dose / Detail"], pw.steps.map((s, i) => [String(i + 1), s.action, s.detail])));
  if (pw.safetyWarning) c.push(p(""), box(`Safety warning: ${pw.safetyWarning}`, ORANGE));
  if (pw.algorithm.length) c.push(heading("Algorithm"), ...flowchart(pw.algorithm));
  if (pw.escalation.length) { c.push(heading("Escalate / Refractory")); pw.escalation.forEach((e) => c.push(bullet(e))); }
  if (pw.dosingTable.rows.length) c.push(heading("Quick dosing table"), table(pw.dosingTable.columns, pw.dosingTable.rows));
  if (pw.discharge.length) { c.push(heading("Before discharge")); pw.discharge.forEach((d) => c.push(p(`☐  ${d}`, { after: 60 }))); }
  c.push(p(""), p(DISCLAIMER, { color: MUTED, size: 17 }));
  return build(`${m.title} - Acute Pathway · ${m.registrationCode}`, `${m.title} - Acute Pathway`, `Quick-reference pathway for acute use. Derived from the Full Guideline ${m.registrationCode}; refer to the Full Guideline for complete information.`, c);
}
