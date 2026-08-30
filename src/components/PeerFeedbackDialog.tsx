"use client";

import { useMemo, useState } from "react";
import { Send } from "lucide-react";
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
import { sendPeerReviewFeedback, type GuidelineRegistration } from "@/lib/repository";

type Specialty = { id: string; name: string; slug: string };

/** CPG Committee forwards the peer review feedback to the Guideline Development Group. */
export function PeerFeedbackDialog({
  registration: r,
  specialties,
  sentBy,
  onDone,
}: {
  registration: GuidelineRegistration;
  specialties: Specialty[];
  sentBy: string;
  onDone?: () => Promise<unknown> | void;
}) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const draft = useMemo(() => {
    const byId = new Map(specialties.map((s) => [s.id, s]));
    const departments = r.department_ids.map((id) => byId.get(id)).filter(Boolean) as Specialty[];
    const heads = departments
      .map((s) => HEADS_OF_DEPARTMENT[s.slug])
      .filter(Boolean) as { name: string; email: string }[];

    const to = [...r.coordinator_emails, ...r.developer_emails].filter(Boolean).join(", ");
    const cc = [...CPG_TEAM.map((c) => c.email), ...heads.map((h) => h.email)]
      .filter(Boolean)
      .join(", ");
    const authors = [...r.coordinators, ...r.developers].filter(Boolean);
    const departmentLine = departments.map((s) => s.name).join(", ");

    const body = [
      authors.length ? `Dear ${authors.join(", ")},` : "Dear Guideline Development Group,",
      "",
      `The peer review process for the Clinical Practice Guideline “${r.title}”${
        departmentLine ? ` (Department of ${departmentLine})` : ""
      } has now been concluded.`,
      "",
      "Please find below the feedback and suggestions received during the peer review period:",
      "",
      "1. ",
      "",
      "Kindly review the feedback and address it as required, after which the guideline may proceed to final publication.",
      "",
      "Kind regards,",
      sentBy,
    ].join("\n");

    return { to, cc, subject: `Peer review feedback — ${r.title}`, body };
  }, [r, specialties, sentBy]);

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
      toast.error("Subject and feedback cannot be empty.");
      return;
    }
    setSaving(true);
    try {
      await sendPeerReviewFeedback(r.id, body, sentBy);
      await onDone?.();
      setOpen(false);
      toast.success("Feedback sent to the GDG", {
        description:
          "Demonstration mode: no live emails are sent. The guideline now shows as “Peer Review Feedback Sent to GDG”.",
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not send the feedback.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Send className="mr-1.5 size-4" aria-hidden="true" />
          Send feedback to GDG
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Email draft — peer review feedback</DialogTitle>
          <DialogDescription>
            The Guideline Development Group is addressed directly, with the CPG Committee and the
            Head(s) of Department copied in.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor={`pf-to-${r.id}`}>To</Label>
            <Input id={`pf-to-${r.id}`} value={to} onChange={(e) => setTo(e.target.value)} maxLength={1000} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`pf-cc-${r.id}`}>Cc</Label>
            <Input id={`pf-cc-${r.id}`} value={cc} onChange={(e) => setCc(e.target.value)} maxLength={2000} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`pf-subject-${r.id}`}>Subject</Label>
            <Input
              id={`pf-subject-${r.id}`}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              maxLength={200}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`pf-body-${r.id}`}>Feedback</Label>
            <Textarea
              id={`pf-body-${r.id}`}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={14}
              maxLength={8000}
              className="min-h-64 font-sans text-sm"
            />
          </div>
          <p className="rounded-md bg-muted p-3 text-xs text-muted-foreground">
            This project is in demonstration mode, so the feedback is recorded in the app rather than
            delivered by email.
          </p>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={send} disabled={saving}>
            {saving ? "Sending…" : "Send feedback"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
