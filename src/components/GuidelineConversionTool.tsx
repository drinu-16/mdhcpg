import { useEffect, useRef, useState } from "react";
import { FileSearch, FileText, GitBranch, LoaderCircle, ShieldCheck, Square, Upload, Download, Eye, AlertTriangle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";
import { supabase } from "@/integrations/supabase/client";
import { renderFullGuideline, renderPathway } from "@/lib/standard-pdf";
import { renderFullGuidelineDocx, renderPathwayDocx } from "@/lib/standard-docx";
import { analysisSchema, standardDocumentSchema, CONVERSION_BUCKET, MAX_SOURCE_FILES, sourceValidation, totalSizeValidation, type GuidelineAnalysis } from "@/lib/guideline-conversion";

type SourceFile = { file: File; url: string };
type Output = { label: string; name: string; url: string; pdf: boolean };
type Format = "pdf" | "docx" | "both";

async function readStream(response: Response, onProgress: (message: string) => void) {
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(typeof body.message === "string" ? body.message : "The request could not be completed.");
  }
  if (!response.body) throw new Error("No results were returned.");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let value: unknown;
  const consume = (line: string) => {
    if (!line.trim()) return;
    const event = JSON.parse(line);
    if (event.type === "progress") onProgress(event.message);
    if (event.type === "error" || event.type === "denied") throw new Error(event.message);
    if (event.type === "result") value = event.value;
  };
  while (true) {
    const chunk = await reader.read();
    if (chunk.done) break;
    buffer += decoder.decode(chunk.value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) consume(line);
  }
  consume(buffer + decoder.decode());
  if (value === undefined) throw new Error("The request ended without a result. The originals are preserved.");
  return value;
}

export function GuidelineConversionTool() {
  const [sources, setSources] = useState<SourceFile[]>([]);
  const [paths, setPaths] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [analysis, setAnalysis] = useState<GuidelineAnalysis | null>(null);
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const [outputs, setOutputs] = useState<Output[]>([]);
  const [reviewNotes, setReviewNotes] = useState<string[]>([]);
  const [outputPreview, setOutputPreview] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [format, setFormat] = useState<Format>("pdf");
  const abort = useRef<AbortController | null>(null);
  const picker = useRef<HTMLInputElement | null>(null);

  useEffect(() => () => { abort.current?.abort(); sources.forEach((source) => URL.revokeObjectURL(source.url)); }, []);
  // sources is only mutated through add/remove helpers that manage their own object URLs.
  // eslint-disable-next-line react-hooks/exhaustive-deps

  function addFiles(incoming: FileList | null) {
    if (!incoming?.length) return;
    const next = [...sources];
    let message = "";
    for (const candidate of Array.from(incoming)) {
      const validation = sourceValidation(candidate.name, candidate.type, candidate.size);
      if (validation) { message = validation; continue; }
      if (next.some((source) => source.file.name === candidate.name && source.file.size === candidate.size)) continue;
      if (next.length >= MAX_SOURCE_FILES) { message = `Attach up to ${MAX_SOURCE_FILES} PDFs.`; break; }
      next.push({ file: candidate, url: URL.createObjectURL(candidate) });
    }
    const total = totalSizeValidation(next.reduce((sum, source) => sum + source.file.size, 0));
    if (total) message = total;
    setError(message);
    if (!message || next.length > sources.length) {
      setSources(next); setPaths([]); setAnalysis(null); setPreviewIndex(null); clearOutputs();
    }
    if (picker.current) picker.current.value = "";
  }

  function removeFile(index: number) {
    if (busy) return;
    const next = [...sources];
    const [removed] = next.splice(index, 1);
    if (removed) URL.revokeObjectURL(removed.url);
    setSources(next); setPaths([]); setAnalysis(null); clearOutputs();
    setPreviewIndex((current) => (current === null ? null : current === index ? null : current > index ? current - 1 : current));
    setError("");
  }

  async function analyse() {
    if (!sources.length || busy) return;
    setBusy(true); setError(""); setAnalysis(null); clearOutputs(); setProgress("Preserving the original PDFs…");
    const controller = new AbortController();
    abort.current = controller;
    try {
      let uploaded = paths;
      if (!uploaded.length) {
        uploaded = [];
        for (const source of sources) {
          const path = `sources/${crypto.randomUUID()}.pdf`;
          const { error: uploadError } = await supabase.storage.from(CONVERSION_BUCKET).upload(path, source.file, { contentType: "application/pdf", upsert: false });
          if (uploadError) throw new Error(uploadError.message);
          uploaded.push(path);
        }
        setPaths(uploaded);
      }
      if (controller.signal.aborted) return;
      const { data } = await supabase.auth.getSession();
      if (!data.session) throw new Error("Sign in to analyse this guideline.");
      const response = await fetch("/api/public/guideline-analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session.access_token}` },
        body: JSON.stringify({ paths: uploaded }), signal: controller.signal,
      });
      setAnalysis(analysisSchema.parse(await readStream(response, setProgress)));
    } catch (failure) {
      setError(controller.signal.aborted ? "Analysis stopped. The original PDFs are preserved." : failure instanceof Error ? failure.message : "Could not analyse these PDFs.");
    } finally { setBusy(false); setProgress(""); abort.current = null; }
  }

  function clearOutputs() {
    setOutputs((current) => { current.forEach((o) => URL.revokeObjectURL(o.url)); return []; });
    setReviewNotes([]); setOutputPreview(null);
  }

  async function generate() {
    if (!analysis || !paths.length || busy) return;
    setBusy(true); setGenerating(true); setError(""); clearOutputs(); setProgress("Preparing the standard template…");
    const controller = new AbortController();
    abort.current = controller;
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session) throw new Error("Sign in to generate documents.");
      const response = await fetch("/api/public/guideline-generation", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session.access_token}` },
        body: JSON.stringify({ paths, analysis }), signal: controller.signal,
      });
      const doc = standardDocumentSchema.parse(await readStream(response, setProgress));
      setProgress("Laying out the documents…");
      const base = doc.metadata.title.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "Guideline";
      const wantPdf = format !== "docx"; const wantDocx = format !== "pdf";
      const next: Output[] = [];
      const add = (label: string, ext: "pdf" | "docx", blob: Blob) => next.push({ label: `${label} (${ext === "pdf" ? "PDF" : "Word"})`, name: `MDH-CPG-${base}-${label.replace(/ /g, "-")}.${ext}`, url: URL.createObjectURL(blob), pdf: ext === "pdf" });
      if (wantPdf) add("Full Guideline", "pdf", renderFullGuideline(doc));
      if (wantDocx) add("Full Guideline", "docx", await renderFullGuidelineDocx(doc));
      const pathway = wantPdf ? renderPathway(doc) : null;
      if (pathway) add("Acute Pathway", "pdf", pathway);
      const pathwayDocx = wantDocx ? await renderPathwayDocx(doc) : null;
      if (pathwayDocx) add("Acute Pathway", "docx", pathwayDocx);
      setOutputs(next); setReviewNotes(doc.reviewNotes); setOutputPreview(next.find((o) => o.pdf)?.url ?? null);
    } catch (failure) {
      setError(controller.signal.aborted ? "Generation stopped. The original PDFs are preserved." : failure instanceof Error ? failure.message : "Could not generate the documents.");
    } finally { setBusy(false); setGenerating(false); setProgress(""); abort.current = null; }
  }

  function downloadReport() {
    if (!analysis || !sources.length) return;
    const report = JSON.stringify({ sourceFiles: sources.map((source) => source.file.name), sourceStoragePaths: paths, templateConfigured: true, analysis }, null, 2);
    const url = URL.createObjectURL(new Blob([report], { type: "application/json" }));
    const link = document.createElement("a"); link.href = url; link.download = `${sources[0]!.file.name.replace(/\.pdf$/i, "")}-analysis.json`; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const preview = previewIndex !== null ? sources[previewIndex] : undefined;

  return (
    <section className="space-y-5 border-y border-border py-7" aria-labelledby="conversion-heading">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3"><FileSearch className="mt-1 size-6 shrink-0 text-primary" /><div><h2 id="conversion-heading" className="font-display text-xl font-semibold">Convert an existing guideline</h2><p className="mt-1 text-sm text-muted-foreground">Original PDFs · Content inventory · Separate guideline & pathway</p></div></div>
        <Badge variant="secondary"><ShieldCheck className="mr-1 size-3.5" />CPG Committee only</Badge>
      </div>

      <Alert><FileText className="size-4" /><AlertTitle>2026 single-document standard</AlertTitle><AlertDescription>One Full Guideline containing all content, appendices, flowcharts and references (no separate annex), plus an optional Acute Pathway for quick reference. Attach every PDF belonging to the guideline — for example the main guideline and its annexes — so they are analysed together. Analyse first, then generate the standardised PDFs. All original content is carried over; clinical recommendations are never updated. Generated documents are drafts that must be checked against the originals before use.</AlertDescription></Alert>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4">
          <div className="space-y-2"><Label htmlFor="conversion-pdf">Original guideline PDFs</Label><Input ref={picker} id="conversion-pdf" type="file" accept="application/pdf,.pdf" multiple disabled={busy || sources.length >= MAX_SOURCE_FILES} onChange={(event) => addFiles(event.target.files)} /><p className="text-xs text-muted-foreground">Attach up to {MAX_SOURCE_FILES} PDFs belonging to the same guideline (40 MB total).</p></div>
          {sources.length > 0 && <ul className="space-y-2">
            {sources.map((source, index) => (
              <li key={`${source.file.name}-${source.file.size}`} className="flex flex-wrap items-center gap-2 text-sm">
                <FileText className="size-4 shrink-0 text-primary" />
                <span className="min-w-0 break-all font-medium">{source.file.name}</span>
                <span className="text-xs text-muted-foreground">{(source.file.size / 1024 / 1024).toFixed(2)} MB</span>
                <Button type="button" variant="ghost" size="sm" onClick={() => setPreviewIndex((current) => (current === index ? null : index))}><Eye className="size-4" />{previewIndex === index ? "Hide" : "View"}</Button>
                <Button asChild type="button" variant="ghost" size="sm"><a href={source.url} download={source.file.name}><Download className="size-4" />Download</a></Button>
                <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => removeFile(index)} aria-label={`Remove ${source.file.name}`}><X className="size-4" /></Button>
              </li>
            ))}
          </ul>}
          <div className="flex flex-wrap gap-2">
            <Button type="button" disabled={!sources.length || busy} onClick={analyse}>{busy ? <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" /> : <Upload className="size-4" />}{busy ? (generating ? "Generating…" : "Analysing…") : sources.length > 1 ? `Analyse ${sources.length} PDFs` : "Analyse original PDF"}</Button>
            {busy && <Button type="button" variant="outline" onClick={() => abort.current?.abort()}><Square className="size-4" />Stop</Button>}
          </div>
          {busy && <p role="status" className="text-sm text-muted-foreground">{progress}</p>}
          {paths.length > 0 && <p className="text-xs text-muted-foreground">Originals preserved separately from the published repository.</p>}
          {error && <Alert variant="destructive"><AlertTriangle className="size-4" /><AlertTitle>Analysis not completed</AlertTitle><AlertDescription>{error}</AlertDescription></Alert>}
        </div>
        <div className="min-w-0 space-y-3 border-l-2 border-border pl-5">
          <h3 className="text-sm font-semibold">Output documents</h3>
          <p className="flex items-center gap-2 text-sm"><FileText className="size-4 text-primary" />Full guideline</p>
          <p className="flex items-center gap-2 text-sm"><GitBranch className="size-4 text-primary" />Separate pathway, where present</p>
          <fieldset className="space-y-1.5" disabled={busy}><legend className="text-sm font-medium">Output format</legend>
            <div className="flex flex-wrap gap-4">{([["pdf", "PDF"], ["docx", "Word document"], ["both", "Both"]] as const).map(([value, label]) => (
              <label key={value} className="flex items-center gap-2 text-sm"><input type="radio" name="output-format" value={value} checked={format === value} onChange={() => setFormat(value)} className="accent-primary" />{label}</label>))}</div>
          </fieldset>
          <Button type="button" disabled={!analysis || busy} onClick={generate}>{generating ? <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" /> : <FileText className="size-4" />}{generating ? "Generating…" : "Generate standardised documents"}</Button>
          {!analysis && <p className="text-xs text-muted-foreground">Analyse the original PDFs first.</p>}
          {outputs.length > 0 && <ul className="space-y-2 pt-1">{outputs.map((o) => (
            <li key={o.url} className="flex flex-wrap items-center gap-2 text-sm">
              <span className="font-medium">{o.label}</span>
              {o.pdf && <Button type="button" variant="ghost" size="sm" onClick={() => setOutputPreview(o.url)}><Eye className="size-4" />View</Button>}
              <Button asChild variant="ghost" size="sm"><a href={o.url} download={o.name}><Download className="size-4" />Download</a></Button>
            </li>))}</ul>}
          {!outputs.some((o) => o.label.startsWith("Acute")) && outputs.length > 0 && <p className="text-xs text-muted-foreground">No acute pathway was identified, so only the Full Guideline was created.</p>}
        </div>
      </div>

      {reviewNotes.length > 0 && !outputPreview && <Alert variant="destructive"><AlertTriangle className="size-4" /><AlertTitle>Check before use</AlertTitle><AlertDescription><ul className="list-disc space-y-1 pl-4">{reviewNotes.map((note, index) => <li key={index}>{note}</li>)}</ul></AlertDescription></Alert>}
      {outputPreview && <div className="space-y-2"><h3 className="text-sm font-semibold">Generated: {outputs.find((o) => o.url === outputPreview)?.label}</h3><iframe src={outputPreview} title="Generated standardised guideline" className="h-[700px] w-full rounded-md border border-border bg-card" />
        {reviewNotes.length > 0 && <Alert variant="destructive"><AlertTriangle className="size-4" /><AlertTitle>Check before use</AlertTitle><AlertDescription><ul className="list-disc space-y-1 pl-4">{reviewNotes.map((note, index) => <li key={index}>{note}</li>)}</ul></AlertDescription></Alert>}</div>}

      {preview && <div className="space-y-2"><h3 className="text-sm font-semibold">Original document: {preview.file.name}</h3><iframe src={preview.url} title={`Original guideline PDF: ${preview.file.name}`} className="h-[600px] w-full rounded-md border border-border bg-card" /><Button asChild variant="outline" size="sm"><a href={preview.url} target="_blank" rel="noopener noreferrer">Open original in a new tab</a></Button></div>}

      {analysis && <div className="space-y-4 border-t border-border pt-5">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-display text-lg font-semibold">{analysis.title}</h3><p className="mt-1 text-xs text-muted-foreground">{analysis.sourcePageCount} source pages · {analysis.sections.length} identified sections · Analysis only</p></div><Button variant="outline" size="sm" onClick={downloadReport}><Download className="size-4" />Analysis report</Button></div>
        <Alert><GitBranch className="size-4" /><AlertTitle>{analysis.pathway.detected ? "Embedded pathway identified" : "No distinct pathway identified"}</AlertTitle><AlertDescription>{analysis.pathway.description}{analysis.pathway.sourcePages && <p className="mt-1">Source pages: {analysis.pathway.sourcePages}</p>}{analysis.pathway.detected && <p className="mt-1">{analysis.pathway.canSeparate ? "Candidate for a separate pathway file; source content must also be retained." : "Separation requires manual review of shared or unclear content."}</p>}</AlertDescription></Alert>
        <Accordion type="multiple" defaultValue={["inventory"]}>
          <AccordionItem value="inventory"><AccordionTrigger>Source content inventory ({analysis.sections.length})</AccordionTrigger><AccordionContent><ul className="space-y-3">{analysis.sections.map((section, index) => <li key={index} className="border-l-2 border-border pl-3"><p className="text-sm font-medium">{section.heading}</p><p className="mt-1 text-xs text-muted-foreground">Pages {section.sourcePages} · {section.contentTypes.join(" · ")}</p></li>)}</ul></AccordionContent></AccordionItem>
          <AccordionItem value="preservation"><AccordionTrigger>Information to preserve</AccordionTrigger><AccordionContent><ul className="list-disc space-y-2 pl-5 text-sm">{analysis.preservationChecks.map((check, index) => <li key={index}>{check}</li>)}</ul></AccordionContent></AccordionItem>
        </Accordion>
        {analysis.warnings.length > 0 && <Alert variant="destructive"><AlertTriangle className="size-4" /><AlertTitle>Manual review required</AlertTitle><AlertDescription><ul className="list-disc space-y-1 pl-4">{analysis.warnings.map((warning, index) => <li key={index}>{warning}</li>)}</ul></AlertDescription></Alert>}
        <p className="text-xs text-muted-foreground">AI analysis must be checked against the original. Generated documents are never published automatically.</p>
      </div>}
    </section>
  );
}
