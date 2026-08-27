import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Download, FileWarning } from "lucide-react";

import { Button } from "@/components/ui/button";

type StoredCertificate = {
  dataUri: string;
  name: string;
};

export const Route = createFileRoute("/_authenticated/certificate-preview")({
  validateSearch: (search: Record<string, unknown>) => ({
    key: typeof search["key"] === "string" ? search["key"] : "",
    download: search["download"] === true || search["download"] === "true",
  }),
  head: () => ({
    meta: [
      { title: "Approval Certificate — MDH CPG" },
      {
        name: "description",
        content: "Review and download a generated Head of Department approval certificate.",
      },
      { property: "og:title", content: "Approval Certificate — MDH CPG" },
      {
        property: "og:description",
        content: "Review a generated Head of Department approval certificate.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CertificatePreviewPage,
});

function CertificatePreviewPage() {
  const { key, download } = Route.useSearch();
  const [certificate, setCertificate] = useState<StoredCertificate | null>(null);
  const [pdfUrl, setPdfUrl] = useState("");

  useEffect(() => {
    if (!key) return;
    const stored = window.localStorage.getItem(key);
    if (!stored) return;
    try {
      setCertificate(JSON.parse(stored) as StoredCertificate);
    } catch {
      setCertificate(null);
    }
  }, [key]);

  useEffect(() => {
    if (!certificate) return undefined;
    const commaIndex = certificate.dataUri.indexOf(",");
    if (commaIndex < 0) return undefined;

    try {
      const bytes = window.atob(certificate.dataUri.slice(commaIndex + 1));
      const buffer = new Uint8Array(bytes.length);
      for (let index = 0; index < bytes.length; index += 1) {
        buffer[index] = bytes.charCodeAt(index);
      }
      const url = URL.createObjectURL(new Blob([buffer], { type: "application/pdf" }));
      setPdfUrl(url);
      return () => URL.revokeObjectURL(url);
    } catch {
      setPdfUrl("");
      return undefined;
    }
  }, [certificate]);

  function triggerDownload() {
    if (!certificate || !pdfUrl) return;
    const link = document.createElement("a");
    link.href = pdfUrl;
    link.download = certificate.name;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  useEffect(() => {
    if (certificate && pdfUrl && download) triggerDownload();
  }, [certificate, pdfUrl, download]);

  if (!certificate || !pdfUrl) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6">
        <div className="max-w-md space-y-3 text-center">
          <FileWarning className="mx-auto size-8 text-muted-foreground" />
          <h1 className="font-display text-xl font-semibold">Certificate unavailable</h1>
          <p className="text-sm text-muted-foreground">
            {certificate
              ? "Preparing the PDF preview…"
              : "Return to the approval screen and generate the certificate again."}
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen flex-col bg-muted">
      <header className="flex items-center justify-between gap-4 border-b bg-background px-4 py-3 sm:px-6">
        <div className="min-w-0">
          <h1 className="truncate font-display text-base font-semibold">Head of Department Approval</h1>
          <p className="truncate text-xs text-muted-foreground">{certificate.name}</p>
        </div>
        <Button type="button" onClick={triggerDownload}>
          <Download className="size-4" />
          Download PDF
        </Button>
      </header>
      <iframe
        src={pdfUrl}
        title="Head of Department approval certificate"
        aria-label="Head of Department approval certificate"
        className="min-h-0 flex-1 bg-background"
      />
    </main>
  );
}