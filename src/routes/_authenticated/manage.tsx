import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { UploadCloud, ShieldAlert, Pencil, Trash2, Eye, Search, FileCheck2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { EditGuidelineDialog } from "@/components/EditGuidelineDialog";
import { GuidelineConversionTool } from "@/components/GuidelineConversionTool";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import {
  copyStoredFile,
  deleteGuideline,
  formatSize,
  getSignedUrl,
  guidelinesQuery,
  matchesQuery,
  specialtiesQuery,
  storedFileSize,
  uploadRepositoryFile,
  visibleRegistrationsQuery,
  type Guideline,
} from "@/lib/repository";

export const Route = createFileRoute("/_authenticated/manage")({
  validateSearch: (search: Record<string, unknown>) => ({
    from: typeof search['from'] === "string" ? (search['from'] as string) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Manage the CPG repository" },
      {
        name: "description",
        content:
          "CPG Committee tools to add guidelines, replace stored documents and remove entries from the repository.",
      },
      { property: "og:title", content: "Manage the CPG repository" },
      {
        property: "og:description",
        content: "Add, edit and remove clinical practice guidelines in the MDH CPG repository.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ManagePage,
});

function ManagePage() {
  const { isAdmin, loading } = useAuth();
  const { from } = Route.useSearch();
  const queryClient = useQueryClient();
  const { data: specialties = [] } = useQuery(specialtiesQuery);
  const { data: guidelines = [] } = useQuery(guidelinesQuery);
  const { data: registrations = [] } = useQuery(visibleRegistrationsQuery);

  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [specialtyId, setSpecialtyId] = useState("");
  const [publisher, setPublisher] = useState("");
  const [version, setVersion] = useState("");
  const [year, setYear] = useState("");
  const [publishedOn, setPublishedOn] = useState("");
  const [coordinators, setCoordinators] = useState("");
  const [developers, setDevelopers] = useState("");
  const [tags, setTags] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [pathwayFile, setPathwayFile] = useState<File | null>(null);
  const [filter, setFilter] = useState("");
  const [editing, setEditing] = useState<Guideline | null>(null);
  /** Final document of the approved registration, reused as the repository PDF. */
  const [sourceFinal, setSourceFinal] = useState<{ path: string; name: string } | null>(null);

  const source = useMemo(
    () => (from ? registrations.find((r) => r.id === from) : undefined),
    [from, registrations],
  );

  const prefilled = useRef<string | null>(null);
  useEffect(() => {
    if (!source || prefilled.current === source.id) return;
    prefilled.current = source.id;
    setTitle(source.title);
    setSpecialtyId(source.department_ids?.[0] ?? "");
    setPublisher("Mater Dei Hospital");
    setVersion("1.0");
    const today = new Date();
    setYear(String(today.getFullYear()));
    setPublishedOn(today.toISOString().slice(0, 10));
    setCoordinators((source.coordinators ?? []).join(", "));
    setDevelopers((source.developers ?? []).join(", "));
    setTags((source.tags ?? []).join(", "));
    if (source.final_file_path) {
      setSourceFinal({
        path: source.final_file_path,
        name: source.final_file_name ?? "Final guideline",
      });
    }
  }, [source]);

  const visible = useMemo(
    () => guidelines.filter((g) => matchesQuery(g, filter)),
    [guidelines, filter],
  );

  async function viewFinal() {
    if (!sourceFinal) return;
    try {
      const url = await getSignedUrl(sourceFinal.path);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  const upload = useMutation({
    mutationFn: async () => {
      if (!file && !sourceFinal) throw new Error("Choose a PDF file first.");
      if (file && file.type !== "application/pdf")
        throw new Error("Only PDF files are supported.");
      const folder = specialties.find((s) => s.id === specialtyId)?.slug ?? "general";
      const path = file
        ? await uploadRepositoryFile(file, folder, "guideline")
        : await copyStoredFile(sourceFinal!.path, folder, "guideline");
      const size = file ? file.size : await storedFileSize(sourceFinal!.path);
      let pathwayPath = "";
      if (pathwayFile) pathwayPath = await uploadRepositoryFile(pathwayFile, folder, "pathway");

      const { error } = await supabase.from("guidelines").insert({
        title,
        summary: summary || null,
        specialty_id: specialtyId || null,
        publisher: publisher || null,
        version: version || null,
        year: year ? Number(year) : null,
        published_on: publishedOn || null,
        coordinators: coordinators || null,
        developers: developers || null,
        tags: tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        file_path: path,
        file_size: size,
        pathway_file_path: pathwayPath,
        pathway_file_size: pathwayFile ? pathwayFile.size : null,
      });
      if (error) {
        await supabase.storage
          .from("guidelines")
          .remove([path, ...(pathwayPath ? [pathwayPath] : [])]);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["guidelines"] });
      toast.success("Guideline published");
      setTitle("");
      setSummary("");
      setPublisher("");
      setVersion("");
      setYear("");
      setPublishedOn("");
      setCoordinators("");
      setDevelopers("");
      setTags("");
      setFile(null);
      setPathwayFile(null);
      setSourceFinal(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: (g: Guideline) => deleteGuideline(g),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["guidelines"] });
      toast.success("Guideline removed from the repository");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  async function view(path: string) {
    try {
      const url = await getSignedUrl(path);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  if (loading) return <p className="text-sm text-muted-foreground">Loading…</p>;

  if (!isAdmin) {
    return (
      <div className="surface-card flex items-start gap-3 p-5">
        <ShieldAlert className="mt-0.5 size-5 text-destructive" />
        <div>
          <h1 className="text-sm font-semibold">CPG Committee members only</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Adding, editing and removing guidelines is restricted to the CPG Committee.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Manage repository</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Add a guideline with its pathway, replace stored documents or remove an entry.
        </p>
      </div>

      <GuidelineConversionTool />

      <form
        className="surface-card grid gap-4 p-5 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          upload.mutate();
        }}
      >
        <div className="flex items-start gap-3 sm:col-span-2">
          <UploadCloud className="mt-1 size-6 shrink-0 text-primary" />
          <div>
            <h2 className="font-display text-xl font-semibold">Add a guideline</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Publish a new guideline directly to the repository, with an optional pathway.
            </p>
          </div>
        </div>

        {source && (
          <div className="rounded-md border border-border bg-muted/40 p-4 text-sm sm:col-span-2">
            <p className="font-semibold">Publishing a guideline submitted for final publication</p>
            <p className="mt-1 text-muted-foreground">
              The details below are pre-filled from “{source.title}” and the approved final document
              is already attached. Verify or edit them, then publish.
            </p>
          </div>
        )}

        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="title">Title</Label>
          <Input id="title" required value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>

        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="summary">Summary</Label>
          <Textarea
            id="summary"
            rows={3}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="specialty">Specialty</Label>
          <select
            id="specialty"
            required
            value={specialtyId}
            onChange={(e) => setSpecialtyId(e.target.value)}
            className="h-9 w-full rounded-md border border-input bg-card px-3 text-sm"
          >
            <option value="">Select…</option>
            {specialties.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="publisher">Publisher</Label>
          <Input
            id="publisher"
            placeholder="NICE, WHO, local trust…"
            value={publisher}
            onChange={(e) => setPublisher(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="version">Version</Label>
          <Input id="version" value={version} onChange={(e) => setVersion(e.target.value)} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="year">Year</Label>
          <Input
            id="year"
            inputMode="numeric"
            value={year}
            onChange={(e) => setYear(e.target.value.replace(/\D/g, "").slice(0, 4))}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="published">Published on</Label>
          <Input
            id="published"
            type="date"
            value={publishedOn}
            onChange={(e) => setPublishedOn(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="tags">Tags (comma separated)</Label>
          <Input
            id="tags"
            placeholder="sepsis, antibiotics, emergency"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="coordinators">Guideline Coordinator(s)</Label>
          <Input
            id="coordinators"
            value={coordinators}
            onChange={(e) => setCoordinators(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="developers">Guideline Developer(s)</Label>
          <Input
            id="developers"
            value={developers}
            onChange={(e) => setDevelopers(e.target.value)}
          />
        </div>

        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="pdf">Full guideline PDF</Label>
          <Input
            id="pdf"
            type="file"
            accept="application/pdf"
            required={!sourceFinal}
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
          {sourceFinal && !file && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span>
                Using the approved final document: <strong>{sourceFinal.name}</strong>. Choose a file
                above only if you wish to replace it.
              </span>
              <Button type="button" size="sm" variant="outline" onClick={viewFinal}>
                <FileCheck2 className="mr-1.5 size-4" /> View
              </Button>
            </div>
          )}
        </div>


        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="pathway-pdf">Guideline pathway PDF (optional)</Label>
          <Input
            id="pathway-pdf"
            type="file"
            accept="application/pdf"
            onChange={(e) => setPathwayFile(e.target.files?.[0] ?? null)}
          />
        </div>

        <div className="sm:col-span-2">
          <Button type="submit" disabled={upload.isPending}>
            <UploadCloud className="size-4" />
            {upload.isPending ? "Uploading…" : "Publish guideline"}
          </Button>
        </div>
      </form>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold tracking-tight">
            All guidelines ({visible.length})
          </h2>
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Filter guidelines…"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </div>
        </div>

        <ul className="space-y-2">
          {visible.map((g) => (
            <li key={g.id} className="surface-card flex flex-wrap items-center gap-3 p-4">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold leading-snug">{g.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {[
                    g.specialties?.name,
                    g.publisher,
                    g.year ? String(g.year) : null,
                    g.version,
                    formatSize(g.file_size),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>

              <Badge variant="secondary" className="font-normal">
                {g.pathway_file_path ? "Guideline + pathway" : "Guideline only"}
              </Badge>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!g.file_path}
                  onClick={() => view(g.file_path)}
                >
                  <Eye className="size-4" /> View
                </Button>
                {g.pathway_file_path && (
                  <Button size="sm" variant="outline" onClick={() => view(g.pathway_file_path)}>
                    <Eye className="size-4" /> Pathway
                  </Button>
                )}
                <Button size="sm" variant="outline" onClick={() => setEditing(g)}>
                  <Pencil className="size-4" /> Edit
                </Button>
                <ConfirmDialog
                  trigger={
                    <Button size="sm" variant="ghost" className="text-destructive">
                      <Trash2 className="size-4" /> Remove
                    </Button>
                  }
                  title="Remove this guideline?"
                  description={`“${g.title}” and its stored documents will be permanently deleted from the repository.`}
                  confirmLabel="Remove guideline"
                  variant="destructive"
                  onConfirm={() => remove.mutateAsync(g)}
                />
              </div>
            </li>
          ))}
          {!visible.length && (
            <li className="text-sm text-muted-foreground">No guidelines match this filter.</li>
          )}
        </ul>
      </section>

      {editing && (
        <EditGuidelineDialog
          guideline={editing}
          specialties={specialties}
          open={!!editing}
          onOpenChange={(o) => !o && setEditing(null)}
        />
      )}
    </div>
  );
}
