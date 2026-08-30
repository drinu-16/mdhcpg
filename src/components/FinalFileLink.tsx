"use client";

import { useState } from "react";
import { FileCheck2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { getSignedUrl, type GuidelineRegistration } from "@/lib/repository";

/** Opens the final revised guideline document — visible to authors, Heads and the CPG Committee. */
export function FinalFileLink({ registration: r }: { registration: GuidelineRegistration }) {
  const [loading, setLoading] = useState(false);

  if (!r.final_file_path) return null;

  async function open() {
    setLoading(true);
    try {
      const url = await getSignedUrl(r.final_file_path!);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not open the final document.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button variant="outline" onClick={open} disabled={loading}>
      <FileCheck2 className="mr-1.5 size-4" />
      {loading ? "Opening…" : "View final document"}
    </Button>
  );
}
