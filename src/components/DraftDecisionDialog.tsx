"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, MessageSquareWarning } from "lucide-react";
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
  approveDraftByHead,
  approveDraftForPeerReview,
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

  const [to, setTo] = useState(draft.to);
  const [cc, setCc] = useState(draft.cc);
  const [subject, setSubject] = useState(draft.subject);
  const [body, setBody] = useState(draft.body);

  function onOpenChange(next: boolean) {
    if (next) {
      setTo(draft.to);
      setCc(draft.cc);
      setSubject(draft.subject);
      setBody(draft.body);
    }
    setOpen(next);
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
        decision === "approve"
          ? stage === "hod"
            ? "Draft approved by Head of Department"
            : "Draft approved for peer review"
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
          <DialogTitle>Email draft — {label.toLowerCase()}</DialogTitle>
          <DialogDescription>
            {decision === "approve"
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
          <p className="rounded-md bg-muted p-3 text-xs text-muted-foreground">
            This project is in demonstration mode, so the decision is recorded in the app rather than
            delivered by email.
          </p>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={send} disabled={saving}>
            {saving ? "Sending…" : label}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
