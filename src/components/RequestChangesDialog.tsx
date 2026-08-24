"use client";

import { useMemo, useState } from "react";
import { MessageSquareWarning } from "lucide-react";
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
import { requestChangesFromHead, type GuidelineRegistration } from "@/lib/repository";

type Specialty = { id: string; name: string; slug: string };

export function RequestChangesDialog({
  registration: r,
  specialties,
  requestedBy,
  onDone,
}: {
  registration: GuidelineRegistration;
  specialties: Specialty[];
  requestedBy: string;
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
    const subject = `Changes requested — ${r.title}`;
    const authors = [...r.coordinators, ...r.developers].filter(Boolean);
    const body = [
      authors.length ? `Dear ${authors.join(", ")},` : "Dear Guideline Development Group,",
      "",
      `Thank you for submitting the application for “${r.title}”.`,
      "",
      "Before this application can be approved, the following changes are requested:",
      "",
      "1. ",
      "",
      "Kindly update the application in the MDH CPG repository and resubmit for approval.",
      "",
      "Kind regards,",
      requestedBy,
    ].join("\n");

    return { to, cc, subject, body };
  }, [r, specialties, requestedBy]);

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
      await requestChangesFromHead(r.id, requestedBy);
      await onDone?.();
      setOpen(false);
      toast.success("Changes requested", {
        description:
          "Demonstration mode: no live emails are sent yet. The application is now tagged “Changes Requested” for the authors and the CPG Committee.",
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not request changes.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <MessageSquareWarning className="mr-1.5 size-4" />
          Request Changes
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Email draft — request changes</DialogTitle>
          <DialogDescription>
            Describe the changes you would like the guideline authors to make. The CPG Committee is
            copied in.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor={`rc-to-${r.id}`}>To</Label>
            <Input id={`rc-to-${r.id}`} value={to} onChange={(e) => setTo(e.target.value)} maxLength={1000} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`rc-cc-${r.id}`}>Cc</Label>
            <Input id={`rc-cc-${r.id}`} value={cc} onChange={(e) => setCc(e.target.value)} maxLength={2000} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`rc-subject-${r.id}`}>Subject</Label>
            <Input
              id={`rc-subject-${r.id}`}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              maxLength={200}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`rc-body-${r.id}`}>Requested changes</Label>
            <Textarea
              id={`rc-body-${r.id}`}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={12}
              maxLength={5000}
              className="min-h-56 font-sans text-sm"
            />
          </div>
          <p className="rounded-md bg-muted p-3 text-xs text-muted-foreground">
            This project is in demonstration mode, so the request is recorded in the app rather than
            delivered by email.
          </p>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={send} disabled={saving}>
            {saving ? "Sending…" : "Request changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
