import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { UploadCloud, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { GuidelineCard } from "@/components/GuidelineCard";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { guidelinesQuery, specialtiesQuery } from "@/lib/repository";

export const Route = createFileRoute("/_authenticated/manage")({
  head: () => ({
    meta: [
      { title: "Manage the guideline repository" },
      {
        name: "description",
        content: "Admin tools to upload PDF guidelines, tag them and assign them to a specialty.",
      },
      { property: "og:title", content: "Manage the guideline repository" },
      {
        property: "og:description",
        content: "Admin tools to upload and catalogue PDF clinical guidelines.",
      },
    ],
  }),
  component: ManagePage,
});

function ManagePage() {
  const { isAdmin, loading, user } = useAuth();
  const queryClient = useQueryClient();
  const { data: specialties = [] } = useQuery(specialtiesQuery);
  const { data: guidelines = [] } = useQuery(guidelinesQuery);

  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [specialtyId, setSpecialtyId] = useState("");
  const [publisher, setPublisher] = useState("");
  const [version, setVersion] = useState("");
  const [year, setYear] = useState("");
  const [tags, setTags] = useState("");
  const [file, setFile] = useState<File | null>(null);

  const upload = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error("Choose a PDF file first.");
      if (file.type !== "application/pdf") throw new Error("Only PDF files are supported.");
      const path = `${specialtyId || "general"}/${crypto.randomUUID()}.pdf`;
      const { error: uploadError } = await supabase.storage
        .from("guidelines")
        .upload(path, file, { contentType: "application/pdf" });
      if (uploadError) throw uploadError;

      const { error } = await supabase.from("guidelines").insert({
        title,
        summary: summary || null,
        specialty_id: specialtyId || null,
        publisher: publisher || null,
        version: version || null,
        year: year ? Number(year) : null,
        tags: tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        file_path: path,
        file_size: file.size,
        uploaded_by: user?.id ?? null,
      });
      if (error) {
        await supabase.storage.from("guidelines").remove([path]);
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
      setTags("");
      setFile(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (loading) return <p className="text-sm text-muted-foreground">Loading…</p>;

  if (!isAdmin) {
    return (
      <div className="surface-card flex items-start gap-3 p-5">
        <ShieldAlert className="mt-0.5 size-5 text-destructive" />
        <div>
          <h1 className="text-sm font-semibold">Admins only</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Uploading and removing guidelines is restricted to repository administrators.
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
          Upload a PDF guideline and catalogue it under a specialty.
        </p>
      </div>

      <form
        className="surface-card grid gap-4 p-5 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          upload.mutate();
        }}
      >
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

        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="tags">Tags (comma separated)</Label>
          <Input
            id="tags"
            placeholder="sepsis, antibiotics, emergency"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
          />
        </div>

        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="pdf">PDF file</Label>
          <Input
            id="pdf"
            type="file"
            accept="application/pdf"
            required
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </div>

        <div className="sm:col-span-2">
          <Button type="submit" disabled={upload.isPending}>
            <UploadCloud className="size-4" />
            {upload.isPending ? "Uploading…" : "Publish guideline"}
          </Button>
        </div>
      </form>

      <section>
        <h2 className="font-display text-lg font-semibold tracking-tight">
          All guidelines ({guidelines.length})
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {guidelines.map((g) => (
            <GuidelineCard key={g.id} guideline={g} />
          ))}
        </div>
      </section>
    </div>
  );
}
