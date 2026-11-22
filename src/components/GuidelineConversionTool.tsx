import { useEffect, useRef, useState } from "react";
import { FileSearch, FileText, GitBranch, LoaderCircle, ShieldCheck, Square, Upload, Download, Eye, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";
import { supabase } from "@/integrations/supabase/client";
import { analysisSchema, CONVERSION_BUCKET, sourceValidation, type GuidelineAnalysis } from "@/lib/guideline-conversion";

export function GuidelineConversionTool() {
  const [file, setFile] = useState<File | null>(null);
  const [originalUrl, setOriginalUrl] = useState("");
  const [path, setPath] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [analysis, setAnalysis] = useState<GuidelineAnalysis | null>(null);
  const [preview, setPreview] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const picker = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!file) { setOriginalUrl(""); return; }
    const url = URL.createObjectURL(file);
    setOriginalUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  useEffect(() => () => abort.current?.abort(), []);

  function choose(next: File | null) {
    if (!next) return;
    const validation = sourceValidation(next.name, next.type, next.size);
    setError(validation ?? "");
    if (validation) { if (picker.current) picker.current.value = ""; return; }
    setFile(next); setPath(""); setAnalysis(null); setPreview(false);
  }

  async function analyse() {
    if (!file || busy) return;
    setBusy(true); setError(""); setAnalysis(null); setProgress("Preserving the original PDF…");
    const controller = new AbortController();
    abort.current = controller;
    try {
      let source = path;
      if (!source) {
        source = `sources/${crypto.randomUUID()}.pdf`;
        const { error: uploadError } = await supabase.storage.from(CONVERSION_BUCKET).upload(source, file, { contentType: "application/pdf", upsert: false });
        if (uploadError) throw new Error(uploadError.message);
        setPath(source);
      }
      if (controller.signal.aborted) return;
      const { data } = await supabase.auth.getSession();
      if (!data.session) throw new Error("Sign in to analyse this guideline.");
      const response = await fetch("/api/public/guideline-analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session.access_token}` },
        body: JSON.stringify({ path: source }), signal: controller.signal,
      });
      if (!response.ok) {
        const body = await response.json();
        throw new Error(typeof body.message === "string" ? body.message : "The document could not be analysed.");
      }
      if (!response.body) throw new Error("The analysis returned no results.");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let received = false;
      function consume(line: string) {
        if (!line.trim()) return;
        const event = JSON.parse(line);
        if (event.type === "progress") setProgress(event.message);
        if (event.type === "error" || event.type === "denied") throw new Error(event.message);
        if (event.type === "result") { setAnalysis(analysisSchema.parse(event.analysis)); received = true; }
      }
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        buffer += decoder.decode(chunk.value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) consume(line);
      }
      consume(buffer + decoder.decode());
      if (!received) throw new Error("The analysis ended without a result. The original is preserved.");
    } catch (failure) {
      setError(controller.signal.aborted ? "Analysis stopped. The original PDF is preserved." : failure instanceof Error ? failure.message : "Could not analyse this PDF.");
    } finally { setBusy(false); setProgress(""); abort.current = null; }
  }

  function downloadReport() {
    if (!analysis || !file) return;
    const report = JSON.stringify({ sourceFile: file.name, sourceStoragePath: path, templateConfigured: false, analysis }, null, 2);
    const url = URL.createObjectURL(new Blob([report], { type: "application/json" }));
    const link = document.createElement("a"); link.href = url; link.download = `${file.name.replace(/\.pdf$/i, "")}-analysis.json`; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <section className="space-y-5 border-y border-border py-7" aria-labelledby="conversion-heading">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3"><FileSearch className="mt-1 size-6 shrink-0 text-primary" /><div><h2 id="conversion-heading" className="font-display text-xl font-semibold">Convert an existing guideline</h2><p className="mt-1 text-sm text-muted-foreground">Original PDF · Content inventory · Separate guideline & pathway</p></div></div>
        <Badge variant="secondary"><ShieldCheck className="mr-1 size-3.5" />CPG Committee only</Badge>
      </div>

      <Alert><FileText className="size-4" /><AlertTitle>2026 single-document standard</AlertTitle><AlertDescription>One Full Guideline containing all content, appendices, flowcharts and references (no separate annex), plus an optional Acute Pathway for quick reference. Document analysis is available; automatic rewriting is not yet enabled. Clinical recommendations are never automatically updated.</AlertDescription></Alert>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4">
          <div className="space-y-2"><Label htmlFor="conversion-pdf">Original guideline PDF</Label><Input ref={picker} id="conversion-pdf" type="file" accept="application/pdf,.pdf" disabled={busy} onChange={(event) => choose(event.target.files?.[0] ?? null)} /></div>
          {file && <div className="flex flex-wrap items-center gap-2 text-sm"><FileText className="size-4 shrink-0 text-primary" /><span className="min-w-0 break-all font-medium">{file.name}</span><span className="text-xs text-muted-foreground">{(file.size / 1024 / 1024).toFixed(2)} MB</span></div>}
          <div className="flex flex-wrap gap-2">
            <Button type="button" disabled={!file || busy} onClick={analyse}>{busy ? <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" /> : <Upload className="size-4" />}{busy ? "Analysing…" : "Analyse original PDF"}</Button>
            {busy && <Button type="button" variant="outline" onClick={() => abort.current?.abort()}><Square className="size-4" />Stop</Button>}
            {originalUrl && <Button type="button" variant="outline" onClick={() => setPreview((value) => !value)}><Eye className="size-4" />{preview ? "Hide original" : "View original"}</Button>}
            {originalUrl && <Button asChild type="button" variant="ghost"><a href={originalUrl} download={file?.name}><Download className="size-4" />Original PDF</a></Button>}
          </div>
          {busy && <p role="status" className="text-sm text-muted-foreground">{progress}</p>}
          {path && <p className="text-xs text-muted-foreground">Original preserved separately from the published repository.</p>}
          {error && <Alert variant="destructive"><AlertTriangle className="size-4" /><AlertTitle>Analysis not completed</AlertTitle><AlertDescription>{error}</AlertDescription></Alert>}
        </div>
        <div className="min-w-0 space-y-3 border-l-2 border-border pl-5">
          <h3 className="text-sm font-semibold">Output documents</h3>
          <p className="flex items-center gap-2 text-sm"><FileText className="size-4 text-primary" />Full guideline PDF</p>
          <p className="flex items-center gap-2 text-sm"><GitBranch className="size-4 text-primary" />Separate pathway PDF, where present</p>
          <Button type="button" variant="outline" disabled>Generate standardised documents</Button>
          <p className="text-xs text-muted-foreground">Awaiting standard template parameters</p>
        </div>
      </div>

      {preview && originalUrl && <div className="space-y-2"><h3 className="text-sm font-semibold">Original document</h3><iframe src={originalUrl} title="Original guideline PDF" className="h-[600px] w-full rounded-md border border-border bg-card" /><Button asChild variant="outline" size="sm"><a href={originalUrl} target="_blank" rel="noopener noreferrer">Open original in a new tab</a></Button></div>}

      {analysis && <div className="space-y-4 border-t border-border pt-5">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-display text-lg font-semibold">{analysis.title}</h3><p className="mt-1 text-xs text-muted-foreground">{analysis.sourcePageCount} source pages · {analysis.sections.length} identified sections · Analysis only</p></div><Button variant="outline" size="sm" onClick={downloadReport}><Download className="size-4" />Analysis report</Button></div>
        <Alert><GitBranch className="size-4" /><AlertTitle>{analysis.pathway.detected ? "Embedded pathway identified" : "No distinct pathway identified"}</AlertTitle><AlertDescription>{analysis.pathway.description}{analysis.pathway.sourcePages && <p className="mt-1">Source pages: {analysis.pathway.sourcePages}</p>}{analysis.pathway.detected && <p className="mt-1">{analysis.pathway.canSeparate ? "Candidate for a separate pathway file; source content must also be retained." : "Separation requires manual review of shared or unclear content."}</p>}</AlertDescription></Alert>
        <Accordion type="multiple" defaultValue={["inventory"]}>
          <AccordionItem value="inventory"><AccordionTrigger>Source content inventory ({analysis.sections.length})</AccordionTrigger><AccordionContent><ul className="space-y-3">{analysis.sections.map((section, index) => <li key={index} className="border-l-2 border-border pl-3"><p className="text-sm font-medium">{section.heading}</p><p className="mt-1 text-xs text-muted-foreground">Pages {section.sourcePages} · {section.contentTypes.join(" · ")}</p></li>)}</ul></AccordionContent></AccordionItem>
          <AccordionItem value="preservation"><AccordionTrigger>Information to preserve</AccordionTrigger><AccordionContent><ul className="list-disc space-y-2 pl-5 text-sm">{analysis.preservationChecks.map((check, index) => <li key={index}>{check}</li>)}</ul></AccordionContent></AccordionItem>
        </Accordion>
        {analysis.warnings.length > 0 && <Alert variant="destructive"><AlertTriangle className="size-4" /><AlertTitle>Manual review required</AlertTitle><AlertDescription><ul className="list-disc space-y-1 pl-4">{analysis.warnings.map((warning, index) => <li key={index}>{warning}</li>)}</ul></AlertDescription></Alert>}
        <p className="text-xs text-muted-foreground">AI analysis must be checked against the original. No rewritten document has been generated or published.</p>
      </div>}
    </section>
  );
}