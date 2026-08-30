"use client";

import { useMemo, useState } from "react";
import { BookCheck, Download, Eye, FileText } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { CPG_TEAM, HEADS_OF_DEPARTMENT } from "@/lib/heads-of-department";
import {
  FINAL_CERTIFICATE_FOOTNOTE,
  FINAL_CERTIFICATE_HEADING,
  approvalCertificateFileName,
  buildApprovalCertificate,
  finalCertificateStatement,
  formatApprovalDate,
} from "@/lib/approval-certificate";
import {
  buildFinalReleaseContent,
  buildFinalReleaseDocument,
  finalReleaseFileName,
} from "@/lib/final-release-mailshot";
import { getSignedUrl, submitForFinalPublication, type GuidelineRegistration } from "@/lib/repository";

type Specialty = { id: string; name: string; slug: string };

/**
 * CPG Committee submits the approved final guideline for publication: an editable
 * email draft to Registry with the final guideline, the Head of Department approval
 * certificate and the final release circular attached.
 */
export function SubmitPublicationDialog({
  registration: r,
  specialties,
  submittedBy,
  onDone,
}: {
  registration: GuidelineRegistration;
  specialties: Specialty[];
  submittedBy: string;
  onDone?: () => Promise<unknown> | void;
}) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fileBusy, setFileBusy] = useState(false);

  const draft = useMemo(() => {
    const byId = new Map(specialties.map((s) => [s.id, s]));
    const chosen = r.department_ids.map((id) => byId.get(id)).filter(Boolean) as Specialty[];
    const heads = chosen
      .map((s) => HEADS_OF_DEPARTMENT[s.slug])
      .filter(Boolean) as { name: string; email: string }[];
    const departments = chosen.map((s) => s.name).join(", ");
    const authors = [...r.coordinators, ...r.developers].filter(Boolean);
    const headNames =
      r.final_hod_approved_by || heads.map((h) => h.name).join(", ") || "the Head(s) of Department";
    const approvedOn = formatApprovalDate(r.final_hod_approved_at);

    const cc = Array.from(
      new Set([
        ...CPG_TEAM.map((c) => c.email),
        ...r.coordinator_emails,
        ...r.developer_emails,
        ...heads.map((h) => h.email),
      ]),
    )
      .filter(Boolean)
      .join(", ");

    return {
      to: "registry@testing123.com",
      cc,
      departments,
      authors,
      headNames,
      subject: `Request for circular — final release of new guideline: ${r.title}`,
      body: [
        "Dear Colleagues,",
        "",
        `Kindly issue a circular for the final release of the new Clinical Practice Guideline "${r.title}"${
          departments ? ` (Department of ${departments})` : ""
        }, which has completed the peer review process and has been approved by the MDH CPG Committee for publication.`,
        "",
        `Attached please find the final revised guideline as submitted by the Guideline Development Group, a formal certificate of departmental approval confirming that this guideline, developed by ${
          authors.length ? authors.join(", ") : "the registered authors"
        }, was approved for publication by ${headNames}${approvedOn ? ` on ${approvedOn}` : ""}, together with the mailshot circular prepared for issue.`,
        "",
        "The Head(s) of Department and the Guideline Development Group (GDG) are copied on this email.",
        "",
        "Kind regards,",
        submittedBy,
      ].join("\n"),
    };
  }, [r, specialties, submittedBy]);

  const [to, setTo] = useState(draft.to);
  const [cc, setCc] = useState(draft.cc);
  const [subject, setSubject] = useState(draft.subject);
  const [body, setBody] = useState(draft.body);
  const [certificate, setCertificate] = useState<{ name: string } | null>(null);
  const [mailshot, setMailshot] = useState<{ name: string } | null>(null);

  const certificateStorageKey = `mdh-cpg-final-certificate-${r.id}`;
  const mailshotStorageKey = `mdh-cpg-final-mailshot-${r.id}`;

  async function buildCertificate() {
    try {
      const data = {
        title: r.title,
        departments: draft.departments,
        gdg: draft.authors,
        headName: draft.headNames,
        approvedOn: r.final_hod_approved_at,
        preparedBy: submittedBy,
      };
      const file = await buildApprovalCertificate(data, "final");
      const name = approvalCertificateFileName(r.title, "final");
      setCertificate({ name });
      window.localStorage.setItem(
        certificateStorageKey,
        JSON.stringify({
          dataUri: file.dataUri,
          name,
          statement: finalCertificateStatement(data),
          heading: FINAL_CERTIFICATE_HEADING,
          footnote: FINAL_CERTIFICATE_FOOTNOTE,
        }),
      );
    } catch (error) {
      console.error("Could not generate the approval certificate", error);
      toast.error("Could not generate the approval certificate. Please try again.");
    }
  }

  async function buildMailshot() {
    try {
      const content = buildFinalReleaseContent({
        title: r.title,
        departments: draft.departments,
        coordinators: r.coordinators,
        developers: r.developers,
        headName: draft.headNames,
        cpgMember: submittedBy,
      });
      const doc = await buildFinalReleaseDocument(content);
      const name = finalReleaseFileName(r.title);
      setMailshot({ name });
      window.localStorage.setItem(
        mailshotStorageKey,
        JSON.stringify({ dataUri: doc.dataUri, name, content }),
      );
    } catch (error) {
      console.error("Could not generate the final release circular", error);
      toast.error("Could not generate the final release circular. Please try again.");
    }
  }

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (next) {
      setTo(draft.to);
      setCc(draft.cc);
      setSubject(draft.subject);
      setBody(draft.body);
      void buildCertificate();
      void buildMailshot();
    }
  }

  async function openFinalFile(download: boolean) {
    if (!r.final_file_path) return;
    setFileBusy(true);
    try {
      const url = await getSignedUrl(r.final_file_path, download);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not open the final guideline.");
    } finally {
      setFileBusy(false);
    }
  }

  async function send() {
    if (!to.trim()) {
      toast.error("Add at least one recipient before sending.");
      return;
    }
    if (!subject.trim() || !body.trim()) {
      toast.error("Subject and message cannot be empty.");
      return;
    }
    setSaving(true);
    try {
      await submitForFinalPublication(r.id, submittedBy);
      await onDone?.();
      setOpen(false);
      toast.success("Submitted for final publication", {
        description:
          "Demonstration mode: no live emails are sent. The guideline now shows as “Submitted for Final Publication” for all parties.",
      });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not submit this guideline for publication.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button size="sm">
          <BookCheck className="mr-1.5 size-4" aria-hidden="true" />
          Submit for final publication
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Email draft — request circular for final publication</DialogTitle>
          <DialogDescription>
            Review the email to Registry. The CPG Committee, the GDG and the Head(s) of Department
            are copied, and the final guideline, approval certificate and release circular are
            attached automatically.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor={`pub-to-${r.id}`}>To</Label>
            <Input
              id={`pub-to-${r.id}`}
              value={to}
              onChange={(e) => setTo(e.target.value)}
              maxLength={1000}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`pub-cc-${r.id}`}>Cc</Label>
            <Input
              id={`pub-cc-${r.id}`}
              value={cc}
              onChange={(e) => setCc(e.target.value)}
              maxLength={2000}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`pub-subject-${r.id}`}>Subject</Label>
            <Input
              id={`pub-subject-${r.id}`}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              maxLength={200}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`pub-body-${r.id}`}>Message</Label>
            <Textarea
              id={`pub-body-${r.id}`}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={12}
              maxLength={5000}
              className="min-h-56 font-sans text-sm"
            />
          </div>

          <div className="rounded-md border p-3">
            <div className="flex items-start gap-2">
              <FileText className="mt-0.5 size-4 text-primary" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">Attached — final revised guideline</p>
                <p className="truncate text-xs text-muted-foreground">
                  {r.final_file_path
                    ? r.final_file_name || "Final revised guideline"
                    : "No final guideline was uploaded by the GDG."}
                </p>
                {r.final_file_path && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={fileBusy}
                      onClick={() => openFinalFile(false)}
                    >
                      <Eye className="size-4" />
                      View attachment
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={fileBusy}
                      onClick={() => openFinalFile(true)}
                    >
                      <Download className="size-4" />
                      Download
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-md border p-3">
            <div className="flex items-start gap-2">
              <FileText className="mt-0.5 size-4 text-primary" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">
                  Attached — certificate of approval for final publication
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {certificate ? certificate.name : "Preparing the PDF…"}
                </p>
                {certificate && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button variant="outline" size="sm" asChild>
                      <a
                        href={`/certificate-preview?key=${encodeURIComponent(certificateStorageKey)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Eye className="size-4" />
                        View attachment
                      </a>
                    </Button>
                    <Button variant="outline" size="sm" asChild>
                      <a
                        href={`/certificate-preview?key=${encodeURIComponent(certificateStorageKey)}&download=true`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Download className="size-4" />
                        Download
                      </a>
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-md border p-3">
            <div className="flex items-start gap-2">
              <FileText className="mt-0.5 size-4 text-primary" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">Attached — final release circular for Registry</p>
                <p className="truncate text-xs text-muted-foreground">
                  {mailshot ? mailshot.name : "Preparing the Word document…"}
                </p>
                {mailshot && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button variant="outline" size="sm" asChild>
                      <a
                        href={`/mailshot-preview?key=${encodeURIComponent(mailshotStorageKey)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Eye className="size-4" />
                        View attachment
                      </a>
                    </Button>
                    <Button variant="outline" size="sm" asChild>
                      <a
                        href={`/mailshot-preview?key=${encodeURIComponent(mailshotStorageKey)}&download=true`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Download className="size-4" />
                        Download
                      </a>
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>

          <p className="rounded-md bg-muted p-3 text-xs text-muted-foreground">
            This project is in demonstration mode, so the submission is recorded in the app rather
            than delivered by email.
          </p>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={send} disabled={saving || !certificate || !mailshot}>
            {saving ? "Sending…" : "Submit for final publication"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
