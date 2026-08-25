"use client";

import { useState } from "react";
import { FileText } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { getSignedUrl, type GuidelineRegistration } from "@/lib/repository";

/** Opens the uploaded draft document — visible to authors, Heads and the CPG Committee. */
export function DraftFileLink({ registration: r }: { registration: GuidelineRegistration }) {
  const [loading, setLoading] = useState(false);

  if (!r.draft_file_path) {
    return (
      <p className="text-xs text-muted-foreground">
        No draft document is attached to this application yet.
      </p>
    );
  }

  async function open() {
    setLoading(true);
    try {
      const url = await getSignedUrl(r.draft_file_path!);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not open the draft document.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button variant="outline" onClick={open} disabled={loading}>
      <FileText className="mr-1.5 size-4" />
      {loading ? "Opening…" : `View draft${r.draft_version > 1 ? ` (v${r.draft_version})` : ""}`}
    </Button>
  );
}
