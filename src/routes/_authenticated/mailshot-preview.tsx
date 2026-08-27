import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Download, FileWarning } from "lucide-react";

import { Button } from "@/components/ui/button";
import { MAILSHOT_INTRO, type MailshotContent } from "@/lib/mailshot";

type StoredMailshot = {
  dataUri: string;
  name: string;
  content: MailshotContent;
};

export const Route = createFileRoute("/_authenticated/mailshot-preview")({
  validateSearch: (search: Record<string, unknown>) => ({
    key: typeof search["key"] === "string" ? search["key"] : "",
    download: search["download"] === true || search["download"] === "true",
  }),
  head: () => ({
    meta: [
      { title: "Peer Review Mailshot — MDH CPG" },
      {
        name: "description",
        content:
          "Review and download the Registry mailshot circular generated for a guideline released for peer review.",
      },
      { property: "og:title", content: "Peer Review Mailshot — MDH CPG" },
      {
        property: "og:description",
        content: "Review the Registry mailshot circular for a guideline peer review.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MailshotPreviewPage,
});

function MailshotPreviewPage() {
  const { key, download } = Route.useSearch();
  const [mailshot, setMailshot] = useState<StoredMailshot | null>(null);
  const downloadRef = useRef<HTMLAnchorElement>(null);
  const autoDownloaded = useRef(false);

  useEffect(() => {
    if (!key) return;
    const stored = window.localStorage.getItem(key);
    if (!stored) return;
    try {
      setMailshot(JSON.parse(stored) as StoredMailshot);
    } catch {
      setMailshot(null);
    }
  }, [key]);

  useEffect(() => {
    if (!mailshot || !download || autoDownloaded.current) return;
    autoDownloaded.current = true;
    downloadRef.current?.click();
  }, [mailshot, download]);

  if (!mailshot) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center p-6">
        <div className="max-w-md space-y-3 text-center">
          <FileWarning className="mx-auto size-8 text-muted-foreground" />
          <h1 className="font-display text-xl font-semibold">Mailshot unavailable</h1>
          <p className="text-sm text-muted-foreground">
            Return to the approval screen and generate the mailshot again.
          </p>
        </div>
      </main>
    );
  }

  const c = mailshot.content;

  return (
    <main className="bg-muted px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-3xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="truncate font-display text-base font-semibold">
              Mailshot — circular for peer review
            </h1>
            <p className="truncate text-xs text-muted-foreground">{mailshot.name}</p>
          </div>
          <Button asChild>
            <a ref={downloadRef} href={mailshot.dataUri} download={mailshot.name}>
              <Download className="size-4" />
              Download Word document
            </a>
          </Button>
        </div>

        <article className="mx-auto space-y-5 rounded-md border bg-background px-8 py-12 shadow-sm sm:px-14">
          <header className="space-y-1 text-center">
            <p className="font-display text-lg font-bold text-primary">Mater Dei Hospital</p>
            <p className="text-sm font-semibold tracking-wide text-primary">
              HUMAN RESOURCES AND ADMINISTRATION
            </p>
            <hr className="mt-4 border-primary" />
          </header>

          <dl className="space-y-1 text-sm">
            {[
              ["MDH CIRCULAR NO:", c.circularNo],
              ["DATE:", c.date],
              ["TO:", c.to],
              ["Subject:", c.subject],
            ].map(([label, value]) => (
              <div key={label} className="flex flex-wrap gap-2">
                <dt className="font-semibold">{label}</dt>
                <dd className="min-w-0">{value}</dd>
              </div>
            ))}
          </dl>

          {MAILSHOT_INTRO.map((p) => (
            <p key={p} className="text-sm leading-7 text-foreground">
              {p}
            </p>
          ))}

          <p className="text-sm font-semibold">Human Resources and Administration</p>
          <p className="text-sm font-semibold">{c.heading}</p>

          {c.paragraphs.map((p) => (
            <p key={p} className="text-sm leading-7 text-foreground">
              {p}
            </p>
          ))}
          <p className="text-sm">{c.feedbackEmail}</p>
          <p className="text-sm">{c.closing}</p>

          <div className="space-y-3">
            {c.signatories.map((s) => (
              <div key={`${s.name}-${s.role}`} className="text-sm">
                <p className="font-semibold">{s.name}</p>
                <p className="text-muted-foreground">{s.role}</p>
              </div>
            ))}
          </div>

          <p className="text-xs font-semibold text-muted-foreground">{c.reference}</p>
        </article>
      </div>
    </main>
  );
}
