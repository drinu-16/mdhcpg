"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Download,
  Eye,
  FileText,
  MessageSquareWarning,
} from "lucide-react";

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
  approvalCertificateFileName,
  buildApprovalCertificate,
  certificateStatement,
  formatApprovalDate,
} from "@/lib/approval-certificate";
import {
  buildMailshotContent,
  buildMailshotDocument,
  mailshotFileName,
} from "@/lib/mailshot";


import {
  approveDraftByHead,
  approveDraftForPeerReview,
  getSignedUrl,
  requestDraftChanges,
  type GuidelineRegistration,
} from "@/lib/repository";

type Specialty = { id: string; name: string; slug: string };

export function DraftDecisionDialog({
  registration: r,
  specialties,
  decidedBy,
  stage,
  decision,
  onDone,
}: {
  registration: GuidelineRegistration;
  specialties: Specialty[];
  decidedBy: string;
  /** Who is reviewing: the Head of Department or the CPG Committee. */
  stage: "hod" | "cpg";
  decision: "approve" | "changes";
  onDone?: () => Promise<unknown> | void;
}) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [draftBusy, setDraftBusy] = useState(false);

  const draft = useMemo(() => {
    const byId = new Map(specialties.map((s) => [s.id, s]));
    const heads = r.department_ids
      .map((id) => byId.get(id))
      .filter(Boolean)
      .map((s) => HEADS_OF_DEPARTMENT[(s as Specialty).slug])
      .filter(Boolean) as { name: string; email: string }[];

    const authors = [...r.coordinators, ...r.developers].filter(Boolean);
    const to = [...r.coordinator_emails, ...r.developer_emails].filter(Boolean).join(", ");
    const cc = Array.from(
      new Set([
        ...CPG_TEAM.map((c) => c.email),
        ...heads.map((h) => h.email),
      ]),
    )
      .filter(Boolean)
      .join(", ");

    const greeting = authors.length
      ? `Dear ${authors.join(", ")},`
      : "Dear Guideline Development Group,";

    if (decision === "approve" && stage === "hod") {
      return {
        to,
        cc,
        subject: `Draft approved by Head of Department — ${r.title}`,
        body: [
          greeting,
          "",
          `The draft of “${r.title}” has been reviewed and approved by the Head of Department.`,
          "",
          "The draft now awaits review by the MDH CPG Committee, who will confirm whether it can proceed to peer review.",
          "",
          "Kind regards,",
          decidedBy,
        ].join("\n"),
      };
    }

    if (decision === "approve") {
      return {
        to,
        cc,
        subject: `Approved for Peer Review — ${r.title}`,
        body: [
          greeting,
          "",
          `The CPG Committee has reviewed the departmentally approved draft of "${r.title}" and approved it for peer review.`,
          "",
          "The guideline will be submitted for peer review from our end for a duration of 14 days. Any feedback and suggestions will be forwarded to the GDG as required.",
          "",
          "Kind regards,",
          decidedBy,
        ].join("\n"),
      };
    }

    return {
      to,
      cc,
      subject: `Changes requested on draft — ${r.title}`,
      body: [
        greeting,
        "",
        `Thank you for submitting the draft of “${r.title}” for review.`,
        "",
        `Following review by the ${stage === "hod" ? "Head of Department" : "CPG Committee"}, the following changes are requested before the draft can proceed:`,
        "",
        "1. ",
        "",
        "Kindly upload a revised draft through the MDH CPG repository once the changes have been made.",
        "",
        "Kind regards,",
        decidedBy,
      ].join("\n"),
    };
  }, [r, specialties, decidedBy, stage, decision]);

  const registryDraft = useMemo(() => {
    const byId = new Map(specialties.map((s) => [s.id, s]));
    const chosen = r.department_ids.map((id) => byId.get(id)).filter(Boolean) as Specialty[];
    const heads = chosen
      .map((s) => HEADS_OF_DEPARTMENT[s.slug])
      .filter(Boolean) as { name: string; email: string }[];
    const departments = chosen.map((s) => s.name).join(", ");
    const authors = [...r.coordinators, ...r.developers].filter(Boolean);
    const headNames = r.draft_hod_approved_by || heads.map((h) => h.name).join(", ") || "the Head(s) of Department";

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

    const approvedOn = formatApprovalDate(r.draft_hod_approved_at);

    return {
      to: "registry@testing123.com",
      cc,
      departments,
      authors,
      headNames,
      subject: `Request for circular — new guideline for peer review: ${r.title}`,
      body: [
        "Dear Colleagues,",
        "",
        `Kindly issue a circular for the new Clinical Practice Guideline "${r.title}"${
          departments ? ` (Department of ${departments})` : ""
        }, which has been approved by the MDH CPG Committee for peer review.`,
        "",
        `Attached please find a copy of the guideline document as submitted by the Guideline Development Group, a formal certificate of departmental approval, confirming that this guideline, developed by ${
          authors.length ? authors.join(", ") : "the registered authors"
        }, was approved for Peer Review by ${headNames}${approvedOn ? ` on ${approvedOn}` : ""}, together with the mailshot circular prepared for issue.`,

        "",
        "The Head(s) of Department and the Guideline Development Group (GDG) are copied on this email.",
        "",
        "Peer review period: 14 days from the date of the circular.",
        "",
        "Kind regards,",
        decidedBy,
      ].join("\n"),
    };
  }, [r, specialties, decidedBy]);


  const isRegistryApproval = decision === "approve" && stage === "cpg";
  const initialEmail = isRegistryApproval ? registryDraft : draft;
  const [to, setTo] = useState(initialEmail.to);
  const [cc, setCc] = useState(initialEmail.cc);
  const [subject, setSubject] = useState(initialEmail.subject);
  const [body, setBody] = useState(initialEmail.body);
  const [attachment, setAttachment] = useState<{
    blob: Blob;
    dataUri: string;
    name: string;
  } | null>(null);
  const [mailshot, setMailshot] = useState<{ name: string } | null>(null);
  const certificateStorageKey = `mdh-cpg-certificate-${r.id}`;
  const mailshotStorageKey = `mdh-cpg-mailshot-${r.id}`;

  function onOpenChange(next: boolean) {
    if (next) {
      const email = isRegistryApproval ? registryDraft : draft;
      setTo(email.to);
      setCc(email.cc);
      setSubject(email.subject);
      setBody(email.body);
      if (isRegistryApproval) {
        void buildAttachment();
        void buildMailshot();
      }
    }
    if (!next) closeDialog();
    else setOpen(true);
  }

  async function buildAttachment() {
    try {
      const data = {
        title: r.title,
        departments: registryDraft.departments,
        gdg: registryDraft.authors,
        headName: registryDraft.headNames,
        approvedOn: r.draft_hod_approved_at,
        preparedBy: decidedBy,
      };
      const certificate = await buildApprovalCertificate(data);
      setAttachment({
        blob: certificate.blob,
        dataUri: certificate.dataUri,
        name: approvalCertificateFileName(r.title),
      });
      window.localStorage.setItem(
        certificateStorageKey,
        JSON.stringify({
          dataUri: certificate.dataUri,
          name: approvalCertificateFileName(r.title),
          statement: certificateStatement(data),
        }),
      );
    } catch (error) {
      console.error("Could not generate the approval certificate", error);
      toast.error("Could not generate the approval certificate. Please try again.");
    }
  }

  async function buildMailshot() {
    try {
      const content = buildMailshotContent({
        title: r.title,
        departments: registryDraft.departments,
        coordinators: r.coordinators,
        developers: r.developers,
        headName: registryDraft.headNames,
        cpgMember: decidedBy,
      });
      const doc = await buildMailshotDocument(content);
      const name = mailshotFileName(r.title);
      setMailshot({ name });
      window.localStorage.setItem(
        mailshotStorageKey,
        JSON.stringify({ dataUri: doc.dataUri, name, content }),
      );
    } catch (error) {
      console.error("Could not generate the mailshot document", error);
      toast.error("Could not generate the mailshot document. Please try again.");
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
      if (decision === "approve") {
        if (stage === "hod") await approveDraftByHead(r.id, decidedBy);
        else await approveDraftForPeerReview(r.id, decidedBy);
      } else {
        await requestDraftChanges(r.id, decidedBy, body, stage);
      }
      await onDone?.();
      setOpen(false);
      toast.success(
        isRegistryApproval
          ? "Approved for peer review"
          : decision === "approve"
            ? "Draft approved by Head of Department"
            : "Changes requested on the draft",
        {
          description:
            "Demonstration mode: no live emails are sent. The status is updated for the authors, the Head of Department and the CPG Committee.",
        },
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not record this decision.");
    } finally {
      setSaving(false);
    }
  }

  async function openDraft(download: boolean) {
    if (!r.draft_file_path) return;
    setDraftBusy(true);
    try {
      const url = await getSignedUrl(r.draft_file_path, download);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not open the guideline document.",
      );
    } finally {
      setDraftBusy(false);
    }
  }

  function closeDialog() {
    setOpen(false);
  }



  const label =
    decision === "approve"
      ? stage === "hod"
        ? "Draft approved by Head of Department"
        : "Approved for Peer Review"
      : "Request Changes";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant={decision === "approve" ? "default" : "outline"}>
          {decision === "approve" ? (
            <CheckCircle2 className="mr-1.5 size-4" />
          ) : (
            <MessageSquareWarning className="mr-1.5 size-4" />
          )}
          {label}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isRegistryApproval
              ? "Email draft — request circular from Registry"
              : `Email draft — ${label.toLowerCase()}`}
          </DialogTitle>
          <DialogDescription>
            {isRegistryApproval
              ? "Review the email to Registry. The CPG Committee, the GDG and the Head(s) of Department are copied, and the guideline, approval certificate and mailshot circular are attached automatically."
              : decision === "approve"
                ? "The authors are notified of the approval, with the CPG Committee and Head(s) of Department in copy."
                : "Describe the changes required. The authors are notified, with the CPG Committee and Head(s) of Department in copy."}
          </DialogDescription>
        </DialogHeader>


        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor={`dd-to-${r.id}-${decision}`}>To</Label>
            <Input
              id={`dd-to-${r.id}-${decision}`}
              value={to}
              onChange={(e) => setTo(e.target.value)}
              maxLength={1000}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`dd-cc-${r.id}-${decision}`}>Cc</Label>
            <Input
              id={`dd-cc-${r.id}-${decision}`}
              value={cc}
              onChange={(e) => setCc(e.target.value)}
              maxLength={2000}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`dd-subject-${r.id}-${decision}`}>Subject</Label>
            <Input
              id={`dd-subject-${r.id}-${decision}`}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              maxLength={200}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`dd-body-${r.id}-${decision}`}>
              {decision === "approve" ? "Message" : "Requested changes"}
            </Label>
            <Textarea
              id={`dd-body-${r.id}-${decision}`}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={12}
              maxLength={5000}
              className="min-h-56 font-sans text-sm"
            />
          </div>
          {isRegistryApproval && (
            <div className="rounded-md border p-3">
              <div className="flex items-start gap-2">
                <FileText className="mt-0.5 size-4 text-primary" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">Attached — guideline document</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {r.draft_file_path
                      ? r.draft_file_name ||
                        `Guideline draft${r.draft_version > 1 ? ` (v${r.draft_version})` : ""}`
                      : "No guideline document was uploaded by the GDG."}
                  </p>
                  {r.draft_file_path && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={draftBusy}
                        onClick={() => openDraft(false)}
                      >
                        <Eye className="size-4" />
                        View attachment
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={draftBusy}
                        onClick={() => openDraft(true)}
                      >
                        <Download className="size-4" />
                        Download
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
          {isRegistryApproval && (
            <div className="rounded-md border p-3">
              <div className="flex items-start gap-2">
                <FileText className="mt-0.5 size-4 text-primary" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">Attached — certificate of departmental approval</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {attachment ? attachment.name : "Preparing the PDF…"}
                  </p>
                  {attachment && (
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
          )}
          {isRegistryApproval && (
            <div className="rounded-md border p-3">
              <div className="flex items-start gap-2">
                <FileText className="mt-0.5 size-4 text-primary" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">
                    Attached — mailshot circular for Registry
                  </p>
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
          )}

          <p className="rounded-md bg-muted p-3 text-xs text-muted-foreground">

            This project is in demonstration mode, so the decision is recorded in the app rather than
            delivered by email.
          </p>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={closeDialog}>
            Cancel
          </Button>
          <Button
            onClick={send}
            disabled={saving || (isRegistryApproval && (!attachment || !mailshot))}
          >
            {saving ? "Sending…" : label}
          </Button>
        </DialogFooter>

      </DialogContent>
    </Dialog>
  );
}
