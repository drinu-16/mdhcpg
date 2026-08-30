"use client";

import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { CPG_TEAM, HEADS_OF_DEPARTMENT } from "@/lib/heads-of-department";
import {
  specialtiesQuery,
  submitFinalDocument,
  uploadFinalFile,
  type GuidelineRegistration,
} from "@/lib/repository";

/**
 * GDG members upload the final revised guideline (post peer review, with or
 * without CPG Committee feedback) for Head of Department approval.
 */
export function SubmitFinalDialog({
  registration,
  submittedBy,
  trigger,
}: {
  registration: GuidelineRegistration;
  submittedBy: string;
  trigger?: React.ReactNode;
}) {
  const { data: specialties = [] } = useQuery(specialtiesQuery);
  const queryClient = useQueryClient();

  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [sending, setSending] = useState(false);

  const recipients = useMemo(() => {
    const byId = new Map(specialties.map((s) => [s.id, s]));
    const departments = registration.department_ids
      .map((id) => byId.get(id))
      .filter(Boolean) as { name: string; slug: string }[];
    const heads = departments
      .map((d) => HEADS_OF_DEPARTMENT[d.slug])
      .filter((h): h is { name: string; email: string } => !!h);
    const cc = [
      ...CPG_TEAM.map((c) => c.email),
      ...registration.coordinator_emails,
      ...registration.developer_emails,
    ].filter(Boolean);
    return {
      to: heads.map((h) => h.email),
      cc: Array.from(new Set(cc)),
      headNames: heads.map((h) => h.name),
    };
  }, [registration, specialties]);

  async function send() {
    if (!file) return;
    setSending(true);
    try {
      const path = await uploadFinalFile(registration.id, file);
      await submitFinalDocument(registration.id, { path, name: file.name }, submittedBy);
      await queryClient.invalidateQueries({ queryKey: ["guideline-registrations"] });
      setOpen(false);
      setFile(null);
      toast.success("Final revised document sent for approval", {
        description:
          "The guideline now shows as “Guideline Finalised, awaiting Approval from Head of Department”. Demonstration mode: no live emails are sent yet.",
      });
    } catch (err) {
      toast.error("Could not submit the final document", {
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSending(false);
    }
  }

  const defaultTrigger = (
    <Button>
      <Upload className="mr-1.5 size-4" />
      Send final revised document for publication
    </Button>
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger ?? defaultTrigger}</DialogTrigger>
      <DialogContent className="max-h-[85vh] max-w-xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Send final revised document for publication</DialogTitle>
          <DialogDescription>
            Attach the final revised version of “{registration.title}” following the peer review
            process. The Head(s) of Department will approve the final document before the CPG
            Committee submits it for publication.
          </DialogDescription>
        </DialogHeader>

        {registration.peer_feedback_note && (
          <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
            <p className="font-semibold">
              Peer review feedback
              {registration.peer_feedback_by ? ` from ${registration.peer_feedback_by}` : ""}
            </p>
            <p className="mt-1 whitespace-pre-line">{registration.peer_feedback_note}</p>
          </div>
        )}

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="final-file">Final revised guideline</Label>
            <Input
              id="final-file"
              type="file"
              accept=".doc,.docx,.pdf"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
            <p className="text-xs text-muted-foreground">
              Include all changes made in response to the peer review process and any CPG Committee
              feedback.
            </p>
          </div>

          <div className="rounded-md bg-muted p-3 text-xs text-muted-foreground">
            <p>
              <strong>To:</strong>{" "}
              {recipients.to.length ? recipients.to.join(", ") : "No Head of Department on record"}
            </p>
            <p className="mt-1">
              <strong>Cc:</strong> {recipients.cc.join(", ") || "—"}
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <ConfirmDialog
            trigger={
              <Button disabled={!file || sending}>{sending ? "Sending…" : "Send for approval"}</Button>
            }
            title="Send the final revised document?"
            description={
              file
                ? `“${file.name}” will be sent to ${recipients.headNames.join(", ") || "the Head(s) of Department"} for final approval, with the CPG Committee and the remaining authors in copy.`
                : "Attach the final revised document first."
            }
            confirmLabel="Send document"
            onConfirm={send}
          />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
