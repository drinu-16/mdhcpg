"use client";

import { useMemo, useState } from "react";
import { useRouteContext } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Upload } from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { CPG_TEAM, HEADS_OF_DEPARTMENT } from "@/lib/heads-of-department";
import {
  canResubmitDraft,
  myRegistrationsQuery,
  specialtiesQuery,
  submitDraftForHodReview,
  uploadDraftFile,
  type GuidelineRegistration,
} from "@/lib/repository";

export function SubmitDraftDialog({
  registration: preselected,
  trigger,
}: {
  /** When provided, the dialog operates on this single registration (no dropdown). */
  registration?: GuidelineRegistration;
  /** Custom trigger button. Defaults to the standard upload button. */
  trigger?: React.ReactNode;
}) {
  const { user } = useRouteContext({ from: "/_authenticated" });
  const { data: registrations = [] } = useQuery(myRegistrationsQuery(user?.id));
  const { data: specialties = [] } = useQuery(specialtiesQuery);
  const queryClient = useQueryClient();

  const [open, setOpen] = useState(false);
  const [registrationId, setRegistrationId] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);

  const registeredGuidelines = registrations.filter(
    (r) => r.status === "registered" || canResubmitDraft(r.status),
  );
  const registration = preselected ?? registeredGuidelines.find((r) => r.id === registrationId);
  const isRevision = !!registration && canResubmitDraft(registration.status);

  const recipients = useMemo(() => {
    if (!registration) return { to: [] as string[], cc: [] as string[], headNames: [] as string[] };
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
      departments: departments.map((d) => d.name),
    } as { to: string[]; cc: string[]; headNames: string[]; departments?: string[] };
  }, [registration, specialties]);

  const ready = !!registration && !!file && recipients.to.length > 0;

  async function send() {
    if (!registration || !file) return;
    setSending(true);
    try {
      const path = await uploadDraftFile(registration.id, file);
      await submitDraftForHodReview(registration.id, {
        path,
        name: file.name,
        version: (registration.draft_version ?? 0) + 1,
      });
      await queryClient.invalidateQueries({ queryKey: ["guideline-registrations"] });
      setOpen(false);
      setFile(null);
      setNote("");
      setRegistrationId("");
      toast.success(`Draft sent to ${recipients.headNames.join(", ")}`, {
        description:
          "The guideline status is now “Draft sent to Head of Department for Review”. The authors, Head(s) of Department and CPG Committee can open the draft in the app. Demonstration mode: no live emails are sent yet.",
      });
    } catch (err) {
      toast.error("Could not submit the draft", {
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSending(false);
    }
  }


  const defaultTrigger = (
    <Button className="mt-2">
      <Upload className="mr-1.5 size-4" />
      Submit Draft for Head of Department Review
    </Button>
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger ?? defaultTrigger}</DialogTrigger>
      <DialogContent className="max-h-[85vh] max-w-xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isRevision ? "Submit revised draft for review" : "Submit draft for Head of Department review"}
          </DialogTitle>
          <DialogDescription>
            {preselected
              ? `Attach the ${isRevision ? "revised " : ""}draft document for “${preselected.title}” and send it to the relevant Head(s) of Department.`
              : "Choose one of your registered guidelines, attach the draft document and send it to the relevant Head(s) of Department."}
          </DialogDescription>
        </DialogHeader>

        {registration?.draft_changes_note && canResubmitDraft(registration.status) && (
          <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
            <p className="font-semibold">
              Changes requested{registration.draft_changes_by ? ` by ${registration.draft_changes_by}` : ""}
            </p>
            <p className="mt-1 whitespace-pre-line">{registration.draft_changes_note}</p>
          </div>
        )}


        <div className="space-y-4">
          {!preselected && (
            <div className="space-y-1.5">
              <Label>Guideline</Label>
              <Select value={registrationId} onValueChange={setRegistrationId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a guideline registered under your name" />
                </SelectTrigger>
                <SelectContent>
                  {registeredGuidelines.length === 0 ? (
                    <SelectItem value="none" disabled>
                      No guidelines registered with the CPG Committee yet
                    </SelectItem>
                  ) : (
                    registeredGuidelines.map((r) => (
                      <SelectItem key={r.id} value={r.id}>
                        {r.title}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="draft-file">Draft document</Label>
            <Input
              id="draft-file"
              type="file"
              accept=".doc,.docx,.pdf"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
            <p className="text-xs text-muted-foreground">
              Word format is preferred so reviewers can add tracked comments.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="draft-note">Message (optional)</Label>
            <Textarea
              id="draft-note"
              rows={4}
              maxLength={2000}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Add a short note for the Head(s) of Department."
            />
          </div>

          {registration && (
            <div className="rounded-md bg-muted p-3 text-xs text-muted-foreground">
              <p>
                <strong>To:</strong>{" "}
                {recipients.to.length ? recipients.to.join(", ") : "No Head of Department on record"}
              </p>
              <p className="mt-1">
                <strong>Cc:</strong> {recipients.cc.join(", ") || "—"}
              </p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <ConfirmDialog
            trigger={<Button disabled={!ready || sending}>{sending ? "Sending…" : "Send for review"}</Button>}
            title="Send draft for review?"
            description={
              registration && file
                ? `“${file.name}” will be emailed to ${recipients.headNames.join(", ")} for “${registration.title}”, with the CPG Committee and the remaining authors in copy.`
                : "Select a guideline and attach a document first."
            }
            confirmLabel="Send draft"
            onConfirm={send}
          />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
