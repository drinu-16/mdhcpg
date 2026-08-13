import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Star, Eye, Download, Trash2, FileText, GitBranch } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import {
  favKey,
  favouritesQuery,
  formatSize,
  getSignedUrl,
  toggleFavourite,
  type DocType,
  type Guideline,
} from "@/lib/repository";

export function GuidelineListItem({ guideline }: { guideline: Guideline }) {
  const { user, isAdmin } = useAuth();
  const queryClient = useQueryClient();
  const [viewer, setViewer] = useState<{ url: string; label: string } | null>(null);

  const { data: favourites = [] } = useQuery(favouritesQuery(user?.id));

  const favMutation = useMutation({
    mutationFn: ({ docType, isFav }: { docType: DocType; isFav: boolean }) =>
      toggleFavourite(guideline.id, user!.id, isFav, docType),
    onSuccess: (_d, vars) => {
      queryClient.invalidateQueries({ queryKey: ["favourites"] });
      toast.success(vars.isFav ? "Removed from favourites" : "Saved to favourites");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const removeMutation = useMutation({
    mutationFn: async () => {
      const paths = [guideline.file_path, guideline.pathway_file_path].filter(Boolean);
      if (paths.length) {
        await supabase.storage.from("guidelines").remove(paths);
      }
      const { error } = await supabase.from("guidelines").delete().eq("id", guideline.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["guidelines"] });
      toast.success("Guideline removed");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  async function open(path: string, label: string, download: boolean) {
    try {
      const url = await getSignedUrl(path, download);
      if (download) {
        window.location.href = url;
      } else {
        setViewer({ url, label });
      }
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  const docs: {
    docType: DocType;
    label: string;
    path: string;
    size: number | null;
    icon: typeof FileText;
  }[] = [
    {
      docType: "guideline",
      label: "Guideline",
      path: guideline.file_path,
      size: guideline.file_size,
      icon: FileText,
    },
    {
      docType: "pathway",
      label: "Guideline Pathway",
      path: guideline.pathway_file_path,
      size: guideline.pathway_file_size,
      icon: GitBranch,
    },
  ];

  return (
    <>
      <article className="surface-card flex flex-col gap-3 p-4 transition-shadow hover:shadow-[var(--shadow-lift)]">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-semibold leading-snug">{guideline.title}</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {[
                guideline.specialties?.name,
                guideline.publisher,
                guideline.year ? String(guideline.year) : null,
                guideline.version,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            {guideline.summary && (
              <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                {guideline.summary}
              </p>
            )}
            {guideline.tags.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {guideline.tags.slice(0, 4).map((tag) => (
                  <Badge key={tag} variant="secondary" className="text-xs font-normal">
                    {tag}
                  </Badge>
                ))}
              </div>
            )}
          </div>
          {isAdmin && (
            <Button
              size="sm"
              variant="ghost"
              className="shrink-0 text-destructive"
              aria-label="Delete guideline"
              onClick={() => removeMutation.mutate()}
            >
              <Trash2 className="size-4" />
            </Button>
          )}
        </div>

        <div className="flex flex-col gap-2 border-t border-border pt-3">
          {docs.map((doc) => {
            const isFav = favourites.includes(favKey(guideline.id, doc.docType));
            const hasFile = !!doc.path;
            const Icon = doc.icon;
            return (
              <div
                key={doc.docType}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-md bg-surface px-3 py-2"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <Icon className="size-4 shrink-0 text-muted-foreground" />
                  <span className="truncate text-xs font-medium">{doc.label}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {hasFile ? formatSize(doc.size) : "PDF coming soon"}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Button
                    size="sm"
                    disabled={!hasFile}
                    onClick={() => open(doc.path, `${guideline.title} — ${doc.label}`, false)}
                  >
                    <Eye className="size-4" /> View
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!hasFile}
                    onClick={() => open(doc.path, doc.label, true)}
                  >
                    <Download className="size-4" /> Download
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={
                      isFav
                        ? `Remove ${doc.label} from favourites`
                        : `Save ${doc.label} to favourites`
                    }
                    onClick={() => favMutation.mutate({ docType: doc.docType, isFav })}
                  >
                    <Star className={isFav ? "size-4 fill-accent text-accent" : "size-4"} />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </article>

      <Dialog open={!!viewer} onOpenChange={(o) => !o && setViewer(null)}>
        <DialogContent className="h-[88vh] max-w-5xl gap-2 p-4 sm:p-6">
          <DialogHeader>
            <DialogTitle className="pr-8 text-base">{viewer?.label}</DialogTitle>
          </DialogHeader>
          {viewer && (
            <iframe
              title={viewer.label}
              src={viewer.url}
              className="h-full w-full rounded-md border border-border"
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
