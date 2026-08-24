"use client";

import { useState } from "react";
import { Mail } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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

  const byId = new Map(specialties.map((s) => [s.id, s]));
  const heads = r.department_ids
    .map((id) => {
      const s = byId.get(id);
      const head = s ? HEADS_OF_DEPARTMENT[s.slug] : undefined;
      return head ? { department: s!.name, ...head } : null;
    })
    .filter((h): h is { department: string; name: string; email: string } => h !== null);

  function send() {
    if (heads.length === 0) {
      toast.error("No Head of Department is assigned to the selected department(s).");
      return;
    }
    writeReminder(r.id);
    setSentAt(new Date().toISOString());
    setOpen(false);
    toast.success(`Reminder sent to ${heads.map((h) => h.name).join(", ")}`, {
      description:
        "Demonstration mode: no live emails are sent yet. Recipients and the reminder record are shown in the app.",
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Mail className="mr-1.5 size-4" />
          {sentAt ? "Send reminder again" : "Remind Head of Department"}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Send approval reminder</DialogTitle>
          <DialogDescription>
            A reminder about “{r.title}” will be sent to the Head(s) of Department, with the
            coordinators, developers and the CPG Committee in copy.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 text-sm">
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">To</p>
            {heads.length === 0 ? (
              <p className="mt-1 text-muted-foreground">No Head of Department on record.</p>
            ) : (
              heads.map((h) => (
                <p key={h.email} className="mt-1">
                  {h.name} <span className="text-muted-foreground">— {h.email} ({h.department})</span>
                </p>
              ))
            )}
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Cc</p>
            <p className="mt-1 text-muted-foreground">
              {[...r.coordinator_emails, ...r.developer_emails, ...CPG_TEAM.map((c) => c.email)]
                .filter(Boolean)
                .join(", ")}
            </p>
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
