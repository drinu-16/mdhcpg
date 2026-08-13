import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Star, Eye, Download, Trash2, FileText } from "lucide-react";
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
  favouritesQuery,
  formatSize,
  getSignedUrl,
  toggleFavourite,
  type Guideline,
} from "@/lib/repository";

export function GuidelineListItem({ guideline }: { guideline: Guideline }) {
  const { user, isAdmin } = useAuth();
  const queryClient = useQueryClient();
  const [viewerUrl, setViewerUrl] = useState<string | null>(null);
  const hasFile = !!guideline.file_path;

  const { data: favourites = [] } = useQuery(favouritesQuery(user?.id));
  const isFav = favourites.includes(guideline.id);

  const favMutation = useMutation({
    mutationFn: () => toggleFavourite(guideline.id, user!.id, isFav),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["favourites"] });
      toast.success(isFav ? "Removed from favourites" : "Saved to favourites");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const removeMutation = useMutation({
    mutationFn: async () => {
      if (guideline.file_path) {
        await supabase.storage.from("guidelines").remove([guideline.file_path]);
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

  async function open(download: boolean) {
    try {
      const url = await getSignedUrl(guideline.file_path, download);
      if (download) {
        window.location.href = url;
      } else {
        setViewerUrl(url);
      }
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <>
      <article className="surface-card flex flex-col gap-3 p-4 transition-shadow hover:shadow-[var(--shadow-lift)] sm:flex-row sm:items-center sm:gap-4">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-md bg-surface text-surface-foreground">
            <FileText className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-semibold leading-snug">{guideline.title}</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {[
                guideline.specialties?.name,
                guideline.publisher,
                guideline.year ? String(guideline.year) : null,
                guideline.version,
                formatSize(guideline.file_size),
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            {guideline.summary && (
              <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">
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
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
          <Button size="sm" disabled={!hasFile} onClick={() => open(false)}>
            <Eye className="size-4" /> View
          </Button>
          <Button size="sm" variant="outline" disabled={!hasFile} onClick={() => open(true)}>
            <Download className="size-4" /> Download
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={isFav ? "Remove from favourites" : "Save to favourites"}
            onClick={() => favMutation.mutate()}
          >
            <Star className={isFav ? "size-4 fill-accent text-accent" : "size-4"} />
          </Button>
          {!hasFile && (
            <span className="text-xs text-muted-foreground">PDF coming soon</span>
          )}
          {isAdmin && (
            <Button
              size="sm"
              variant="ghost"
              className="text-destructive"
              onClick={() => removeMutation.mutate()}
            >
              <Trash2 className="size-4" />
            </Button>
          )}
        </div>
      </article>

      <Dialog open={!!viewerUrl} onOpenChange={(o) => !o && setViewerUrl(null)}>
        <DialogContent className="h-[88vh] max-w-5xl gap-2 p-4 sm:p-6">
          <DialogHeader>
            <DialogTitle className="pr-8 text-base">{guideline.title}</DialogTitle>
          </DialogHeader>
          {viewerUrl && (
            <iframe
              title={guideline.title}
              src={viewerUrl}
              className="h-full w-full rounded-md border border-border"
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
