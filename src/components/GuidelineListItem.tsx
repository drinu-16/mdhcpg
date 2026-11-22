import { useState, type ComponentProps } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Star, Eye, Download, FileText, Zap, ChevronDown, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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

export function GuidelineListItem({
  guideline,
  showSpecialty = false,
}: {
  guideline: Guideline;
  showSpecialty?: boolean;
}) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [viewer, setViewer] = useState<{ url: string; label: string } | null>(null);
  const [expanded, setExpanded] = useState(false);

  const { data: favourites = [] } = useQuery(favouritesQuery(user?.id));

  const favMutation = useMutation({
    mutationFn: ({ docType, isFav }: { docType: DocType; isFav: boolean }) => {
      if (!user) throw new Error("Please sign in to save favourites.");
      return toggleFavourite(guideline.id, user.id, isFav, docType);
    },
    onSuccess: (_d, vars) => {
      queryClient.invalidateQueries({ queryKey: ["favourites"] });
      toast.success(vars.isFav ? "Removed from favourites" : "Saved to favourites");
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

  const outdated = (() => {
    if (!guideline.review_date) return false;
    const review = new Date(guideline.review_date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return review < today;
  })();

  const PathwayIcon = (props: ComponentProps<typeof Zap>) => (
    <Zap
      {...props}
      strokeWidth={1}
      fill="currentColor"
      className={cn(props.className, "scale-x-[0.6] scale-y-110 origin-center")}
      style={{ overflow: "visible", ...props.style }}
    />
  );

  const docs: {
    docType: DocType;
    label: string;
    path: string;
    size: number | null;
    icon: LucideIcon;
  }[] = [
    {
      docType: "guideline",
      label: "Full Guideline",
      path: guideline.file_path,
      size: guideline.file_size,
      icon: FileText,
    },
    {
      docType: "pathway",
      label: "Guideline Pathway",
      path: guideline.pathway_file_path,
      size: guideline.pathway_file_size,
      icon: PathwayIcon as LucideIcon,
    },
  ];

  return (
    <>
      <article className="surface-card flex flex-col p-4 transition-shadow hover:shadow-[var(--shadow-lift)]">
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((v) => !v)}
           className="flex w-full flex-wrap items-start gap-3 text-left"
        >
           <div className="min-w-0 basis-48 flex-1">
            <h3 className="text-base font-semibold leading-snug">{guideline.title}</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {[
                showSpecialty ? guideline.specialties?.name : null,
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
          <div className="flex shrink-0 items-center gap-2">
            {outdated && (
              <span className="shrink-0 rounded-md border border-orange-700 bg-orange-700 px-2 py-0.5 text-xs font-semibold text-white">
                Review Recommended
              </span>
            )}
            <ChevronDown
              className={cn(
                "mt-1 size-4 shrink-0 text-muted-foreground transition-transform",
                expanded && "rotate-180",
              )}
            />
          </div>
        </button>

        {expanded && (
        <div className="mt-3 flex flex-col gap-2 border-t border-border pt-3">
          <div className="grid grid-cols-1 gap-x-6 gap-y-1 text-xs text-muted-foreground sm:grid-cols-2">
            {guideline.published_on && (
              <div>
                <span className="font-medium text-foreground">Published on:</span>{" "}
                {new Date(guideline.published_on).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
              </div>
            )}
            {guideline.review_date && (
              <div>
                <span className="font-medium text-foreground">To be reviewed by:</span>{" "}
                {new Date(guideline.review_date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
              </div>
            )}
            {guideline.coordinators && (
              <div>
                <span className="font-medium text-foreground">Guideline Coordinator(s):</span>{" "}
                {guideline.coordinators}
              </div>
            )}
            {guideline.developers && (
              <div>
                <span className="font-medium text-foreground">Guideline Developer(s):</span>{" "}
                {guideline.developers}
              </div>
            )}
          </div>

          {docs.map((doc) => {
            const isFav = favourites.includes(favKey(guideline.id, doc.docType));
            const hasFile = !!doc.path;
            const Icon = doc.icon;
            return (
              <div
                key={doc.docType}
                className="grid grid-cols-1 items-center gap-3 rounded-md bg-surface px-3 py-2 sm:grid-cols-[minmax(0,1fr)_auto]"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <Icon className="size-4 shrink-0 text-muted-foreground" />
                  <span className="truncate text-xs font-medium">{doc.label}</span>
                  {hasFile && (
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {formatSize(doc.size)}
                    </span>
                  )}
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
        )}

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
