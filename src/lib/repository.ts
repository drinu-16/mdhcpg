import { supabase } from "@/integrations/supabase/client";

export type Specialty = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  sort_order: number;
};

export type Guideline = {
  id: string;
  title: string;
  summary: string | null;
  specialty_id: string | null;
  tags: string[];
  version: string | null;
  year: number | null;
  publisher: string | null;
  file_path: string;
  file_size: number | null;
  pathway_file_path: string;
  pathway_file_size: number | null;
  published_on: string | null;
  review_date: string | null;
  coordinators: string | null;
  developers: string | null;
  created_at: string;
  specialties: { name: string; slug: string } | null;
};

export const specialtiesQuery = {
  queryKey: ["specialties"],
  queryFn: async (): Promise<Specialty[]> => {
    const { data, error } = await supabase
      .from("specialties")
      .select("id,name,slug,description,icon,sort_order")
      .order("sort_order");
    if (error) throw error;
    return data ?? [];
  },
};

export const guidelinesQuery = {
  queryKey: ["guidelines"],
  queryFn: async (): Promise<Guideline[]> => {
    const { data, error } = await supabase
      .from("guidelines")
      .select(
        "id,title,summary,specialty_id,tags,version,year,publisher,file_path,file_size,pathway_file_path,pathway_file_size,published_on,review_date,coordinators,developers,created_at,specialties(name,slug)",
      )
      .order("title");
    if (error) throw error;
    return (data ?? []) as unknown as Guideline[];
  },
};

export type DocType = "guideline" | "pathway";

export const favKey = (guidelineId: string, docType: DocType) => `${guidelineId}:${docType}`;

export const favouritesQuery = (userId: string | undefined) => ({
  queryKey: ["favourites", userId],
  enabled: !!userId,
  queryFn: async (): Promise<string[]> => {
    const { data, error } = await supabase
      .from("favourites")
      .select("guideline_id,doc_type");
    if (error) throw error;
    return (data ?? []).map((r) => favKey(r.guideline_id as string, r.doc_type as DocType));
  },
});

export async function toggleFavourite(
  guidelineId: string,
  userId: string,
  isFav: boolean,
  docType: DocType = "guideline",
) {
  if (isFav) {
    const { error } = await supabase
      .from("favourites")
      .delete()
      .eq("guideline_id", guidelineId)
      .eq("user_id", userId)
      .eq("doc_type", docType);
    if (error) throw error;
  } else {
    const { error } = await supabase
      .from("favourites")
      .insert({ guideline_id: guidelineId, user_id: userId, doc_type: docType });
    if (error) throw error;
  }
}

export async function getSignedUrl(path: string, download = false) {
  const { data, error } = await supabase.storage
    .from("guidelines")
    .createSignedUrl(path, 60 * 60, download ? { download: true } : undefined);
  if (error) throw error;
  return data.signedUrl;
}

export function matchesQuery(g: Guideline, q: string) {
  const needle = q.trim().toLowerCase();
  if (!needle) return true;
  const haystack = [
    g.title,
    g.summary ?? "",
    g.publisher ?? "",
    g.version ?? "",
    String(g.year ?? ""),
    g.specialties?.name ?? "",
    g.tags.join(" "),
  ]
    .join(" ")
    .toLowerCase();
  return needle.split(/\s+/).every((token) => haystack.includes(token));
}

export function formatSize(bytes: number | null) {
  if (!bytes) return "PDF";
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export type GuidelineRegistration = {
  id: string;
  title: string;
  coordinators: string[];
  coordinator_emails: string[];
  developers: string[];
  developer_emails: string[];
  department_ids: string[];
  status: string;
  created_at: string;
};

export const myRegistrationsQuery = (userId: string | undefined) => ({
  queryKey: ["guideline-registrations", userId],
  enabled: !!userId,
  queryFn: async (): Promise<GuidelineRegistration[]> => {
    const { data, error } = await supabase
      .from("guideline_registrations")
      .select("id,title,coordinators,coordinator_emails,developers,developer_emails,department_ids,status,created_at")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []) as GuidelineRegistration[];
  },
});
