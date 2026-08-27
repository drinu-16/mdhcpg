import { useEffect, useMemo, useState } from "react";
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

  const triggerDownload = useMemo(
    () => () => {
      if (!certificate) return;
      const link = document.createElement("a");
      link.href = certificate.dataUri;
      link.download = certificate.name;
      link.style.display = "none";
      document.body.appendChild(link);
      link.click();
      link.remove();
    },
    [certificate],
  );

  useEffect(() => {
    if (certificate && download) triggerDownload();
  }, [certificate, download, triggerDownload]);

  if (!certificate) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6">
        <div className="max-w-md space-y-3 text-center">
          <FileWarning className="mx-auto size-8 text-muted-foreground" />
          <h1 className="font-display text-xl font-semibold">Certificate unavailable</h1>
          <p className="text-sm text-muted-foreground">
            Return to the approval screen and generate the certificate again.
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
      <object
        data={certificate.dataUri}
        type="application/pdf"
        aria-label="Head of Department approval certificate"
        className="min-h-0 flex-1 bg-background"
      >
        <div className="flex h-full items-center justify-center p-6 text-center">
          <p className="text-sm text-muted-foreground">
            This browser cannot display the PDF preview. Use Download PDF to open the file locally.
          </p>
        </div>
      </object>
    </main>
  );
}