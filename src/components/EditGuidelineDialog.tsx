import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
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
} from "@/components/ui/dialog";
import {
  removeStoredFile,
  updateGuideline,
  uploadRepositoryFile,
  type Guideline,
  type GuidelineFields,
  type Specialty,
} from "@/lib/repository";

export function EditGuidelineDialog({
  guideline: g,
  specialties,
  open,
  onOpenChange,
}: {
  guideline: Guideline;
  specialties: Specialty[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState(g.title);
  const [summary, setSummary] = useState(g.summary ?? "");
  const [specialtyId, setSpecialtyId] = useState(g.specialty_id ?? "");
  const [publisher, setPublisher] = useState(g.publisher ?? "");
  const [version, setVersion] = useState(g.version ?? "");
  const [year, setYear] = useState(g.year ? String(g.year) : "");
  const [tags, setTags] = useState(g.tags.join(", "));
  const [publishedOn, setPublishedOn] = useState(g.published_on ?? "");
  const [coordinators, setCoordinators] = useState(g.coordinators ?? "");
  const [developers, setDevelopers] = useState(g.developers ?? "");
  const [guidelineFile, setGuidelineFile] = useState<File | null>(null);
  const [pathwayFile, setPathwayFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  async function save() {
    if (title.trim().length < 3) {
      toast.error("A guideline title is required.");
      return;
    }
    setSaving(true);
    try {
      const fields: Partial<GuidelineFields> = {
        title: title.trim(),
        summary: summary.trim() || null,
        specialty_id: specialtyId || null,
        publisher: publisher.trim() || null,
        version: version.trim() || null,
        year: year ? Number(year) : null,
        tags: tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        published_on: publishedOn || null,
        coordinators: coordinators.trim() || null,
        developers: developers.trim() || null,
      };

      const folder = specialties.find((s) => s.id === specialtyId)?.slug ?? "general";
      const replaced: string[] = [];

      if (guidelineFile) {
        fields.file_path = await uploadRepositoryFile(guidelineFile, folder, "guideline");
        fields.file_size = guidelineFile.size;
        if (g.file_path) replaced.push(g.file_path);
      }
      if (pathwayFile) {
        fields.pathway_file_path = await uploadRepositoryFile(pathwayFile, folder, "pathway");
        fields.pathway_file_size = pathwayFile.size;
        if (g.pathway_file_path) replaced.push(g.pathway_file_path);
      }

      await updateGuideline(g.id, fields);
      for (const path of replaced) await removeStoredFile(path);

      await queryClient.invalidateQueries({ queryKey: ["guidelines"] });
      toast.success("Guideline updated");
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update this guideline.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit guideline</DialogTitle>
          <DialogDescription>
            CPG Committee members may correct catalogue details or replace the stored documents.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="eg-title">Title</Label>
            <Input id="eg-title" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>

          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="eg-summary">Summary</Label>
            <Textarea
              id="eg-summary"
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="eg-specialty">Specialty</Label>
            <select
              id="eg-specialty"
              value={specialtyId}
              onChange={(e) => setSpecialtyId(e.target.value)}
              className="h-9 w-full rounded-md border border-input bg-card px-3 text-sm"
            >
              <option value="">Unassigned</option>
              {specialties.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="eg-publisher">Publisher</Label>
            <Input
              id="eg-publisher"
              value={publisher}
              onChange={(e) => setPublisher(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="eg-version">Version</Label>
            <Input id="eg-version" value={version} onChange={(e) => setVersion(e.target.value)} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="eg-year">Year</Label>
            <Input
              id="eg-year"
              inputMode="numeric"
              value={year}
              onChange={(e) => setYear(e.target.value.replace(/\D/g, "").slice(0, 4))}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="eg-published">Published on</Label>
            <Input
              id="eg-published"
              type="date"
              value={publishedOn}
              onChange={(e) => setPublishedOn(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              The review date is set automatically to three years after publication.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="eg-tags">Tags (comma separated)</Label>
            <Input id="eg-tags" value={tags} onChange={(e) => setTags(e.target.value)} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="eg-coordinators">Guideline Coordinator(s)</Label>
            <Input
              id="eg-coordinators"
              value={coordinators}
              onChange={(e) => setCoordinators(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="eg-developers">Guideline Developer(s)</Label>
            <Input
              id="eg-developers"
              value={developers}
              onChange={(e) => setDevelopers(e.target.value)}
            />
          </div>

          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="eg-file">Replace full guideline PDF</Label>
            <Input
              id="eg-file"
              type="file"
              accept="application/pdf"
              onChange={(e) => setGuidelineFile(e.target.files?.[0] ?? null)}
            />
            <p className="text-xs text-muted-foreground">
              {g.file_path ? "A document is already stored. " : "No document stored yet. "}
              Leave empty to keep the current file.
            </p>
          </div>

          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="eg-pathway">Replace guideline pathway PDF</Label>
            <Input
              id="eg-pathway"
              type="file"
              accept="application/pdf"
              onChange={(e) => setPathwayFile(e.target.files?.[0] ?? null)}
            />
            <p className="text-xs text-muted-foreground">
              {g.pathway_file_path ? "A pathway is already stored. " : "No pathway stored yet. "}
              Leave empty to keep the current file.
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={save} disabled={saving}>
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
