import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Issues a short-lived link to a published guideline file.
 * Storage itself only lets the committee, the author and the heads involved
 * read files, so published files are handed out here: the caller must be
 * signed in and the file must be attached to a guideline they can see.
 */
export const getPublishedFileUrl = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ path: z.string().min(1).max(1024), download: z.boolean().default(false) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    // Checked as the caller, so the guideline list's own access rules apply.
    const [asFile, asPathway] = await Promise.all([
      context.supabase.from("guidelines").select("id").eq("file_path", data.path).limit(1),
      context.supabase.from("guidelines").select("id").eq("pathway_file_path", data.path).limit(1),
    ]);
    if (asFile.error || asPathway.error) throw new Error("Could not check this file.");
    if (!asFile.data.length && !asPathway.data.length) {
      throw new Error("This file is not available.");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: signed, error } = await supabaseAdmin.storage
      .from("guidelines")
      .createSignedUrl(data.path, 60 * 60, data.download ? { download: true } : undefined);
    if (error || !signed) throw new Error("This file could not be opened.");
    return { url: signed.signedUrl };
  });
