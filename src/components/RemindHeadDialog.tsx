"use client";

import { useMemo, useState } from "react";
import { Mail } from "lucide-react";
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
import type { GuidelineRegistration } from "@/lib/repository";

type Specialty = { id: string; name: string; slug: string };

const REMINDER_KEY = "mdh-cpg-hod-reminders";

function readReminders(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem(REMINDER_KEY) ?? "{}") as Record<string, string>;
  } catch {
    return {};
  }
}

function writeReminder(id: string) {
  const all = readReminders();
  all[id] = new Date().toISOString();
  window.localStorage.setItem(REMINDER_KEY, JSON.stringify(all));
}

export function RemindHeadDialog({
  registration: r,
  specialties,
}: {
  registration: GuidelineRegistration;
  specialties: Specialty[];
}) {
  const [open, setOpen] = useState(false);
  const [sentAt, setSentAt] = useState<string | null>(() => readReminders()[r.id] ?? null);

  const draft = useMemo(() => {
    const byId = new Map(specialties.map((s) => [s.id, s]));
    const departments = r.department_ids.map((id) => byId.get(id)).filter(Boolean) as Specialty[];
    const heads = departments
      .map((s) => ({ department: s.name, ...(HEADS_OF_DEPARTMENT[s.slug] ?? {}) }))
      .filter((h): h is { department: string; name: string; email: string } => !!h.email);

    const to = heads.map((h) => h.email).join(", ");
    const cc = [...r.coordinator_emails, ...r.developer_emails, ...CPG_TEAM.map((c) => c.email)]
      .filter(Boolean)
      .join(", ");
    const subject = `Reminder: approval required for new CPG application — ${r.title}`;
    const greeting = heads.length ? `Dear ${heads.map((h) => h.name).join(", ")},` : "Dear Head of Department,";
    const body = [
      greeting,
      "",
      "A new Clinical Practice Guideline application has been submitted and is awaiting your approval as Head of Department.",
      "",
      `Guideline title: ${r.title}`,
      `Department(s): ${departments.map((d) => d.name).join(", ") || "—"}`,
      `Coordinator(s): ${r.coordinators.join(", ") || "—"}`,
      `Developer(s): ${r.developers.join(", ") || "—"}`,
      `Submitted: ${new Date(r.created_at).toLocaleDateString("en-GB")}`,
      "",
      "Please sign in to the MDH CPG repository and review the application on your Department Approvals page, where you can approve it or request changes.",
      "",
      "Kind regards,",
      "MDH CPG Committee",
    ].join("\n");

    return { to, cc, subject, body, headNames: heads.map((h) => h.name) };
  }, [r, specialties]);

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

  function send() {
    if (!to.trim()) {
      toast.error("Add at least one recipient before sending.");
      return;
    }
    if (!subject.trim() || !body.trim()) {
      toast.error("Subject and message cannot be empty.");
      return;
    }
    writeReminder(r.id);
    setSentAt(new Date().toISOString());
    setOpen(false);
    toast.success(`Reminder sent to ${draft.headNames.join(", ") || to}`, {
      description:
        "Demonstration mode: no live emails are sent yet. The reminder is recorded in the app.",
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Mail className="mr-1.5 size-4" />
          {sentAt ? "Send reminder again" : "Send Reminder"}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Email draft — approval reminder</DialogTitle>
          <DialogDescription>
            Review and edit the draft before sending it to the Head(s) of Department.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor={`to-${r.id}`}>To</Label>
            <Input id={`to-${r.id}`} value={to} onChange={(e) => setTo(e.target.value)} maxLength={1000} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`cc-${r.id}`}>Cc</Label>
            <Input id={`cc-${r.id}`} value={cc} onChange={(e) => setCc(e.target.value)} maxLength={2000} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`subject-${r.id}`}>Subject</Label>
            <Input
              id={`subject-${r.id}`}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              maxLength={200}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`body-${r.id}`}>Message</Label>
            <Textarea
              id={`body-${r.id}`}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={12}
              maxLength={5000}
              className="min-h-56 font-sans text-sm"
            />
          </div>
          {sentAt && (
            <p className="text-xs text-muted-foreground">
              Last reminder sent on {new Date(sentAt).toLocaleString("en-GB")}.
            </p>
          )}
          <p className="rounded-md bg-muted p-3 text-xs text-muted-foreground">
            This project is in demonstration mode, so the reminder is recorded in the app rather than
            delivered by email. Connect a sender domain to send real emails.
          </p>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={send}>Send reminder</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
