import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Download, FileWarning } from "lucide-react";

import { Button } from "@/components/ui/button";
import { CERTIFICATE_FOOTNOTE } from "@/lib/approval-certificate";

type StoredCertificate = {
  dataUri: string;
  name: string;
  statement?: string;
  heading?: string;
  footnote?: string;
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
  const downloadRef = useRef<HTMLAnchorElement>(null);
  const autoDownloaded = useRef(false);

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
    if (!certificate || !download || autoDownloaded.current) return;
    autoDownloaded.current = true;
    downloadRef.current?.click();
  }, [certificate, download]);

  if (!certificate) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center p-6">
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
    <main className="bg-muted px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-3xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="truncate font-display text-base font-semibold">
              {certificate.heading ?? "Head of Department Approval"}
            </h1>
            <p className="truncate text-xs text-muted-foreground">{certificate.name}</p>
          </div>
          <Button asChild>
            <a ref={downloadRef} href={certificate.dataUri} download={certificate.name}>
              <Download className="size-4" />
              Download PDF
            </a>
          </Button>
        </div>

        <article className="mx-auto space-y-8 rounded-md border bg-background px-10 py-14 shadow-sm sm:px-16">
          <header className="space-y-2 text-center">
            <p className="font-display text-lg font-bold text-primary">Mater Dei Hospital</p>
            <p className="font-display text-base font-semibold text-primary">
              Clinical Practice Guidelines Committee
            </p>
            <hr className="mt-4 border-primary" />
          </header>

          <h2 className="text-center font-display text-lg font-semibold text-primary">
            {certificate.heading ?? "Head of Department Approval for Peer Review"}
          </h2>

          <p className="text-[15px] leading-8 text-foreground">{certificate.statement}</p>

          <p className="text-xs italic leading-relaxed text-muted-foreground">
            {certificate.footnote ?? CERTIFICATE_FOOTNOTE}
          </p>
        </article>
      </div>
    </main>
  );
}
