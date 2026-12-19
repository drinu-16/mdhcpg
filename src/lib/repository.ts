import { supabase } from "@/integrations/supabase/client";
import { getPublishedFileUrl } from "./guideline-files.functions";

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
  // Drafts and final documents are private to their author, the heads involved
  // and the committee, so storage checks the caller directly.
  if (/^(drafts|finals)\//.test(path)) {
    const { data, error } = await supabase.storage
      .from("guidelines")
      .createSignedUrl(path, 60 * 60, download ? { download: true } : undefined);
    if (!error) return data.signedUrl;
  }
  // Published files are handed out by the server once it has confirmed the
  // caller is signed in and the file belongs to a listed guideline.
  const { url } = await getPublishedFileUrl({ data: { path, download } });
  return url;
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

/** Upload (or replace) a repository document and return its storage path. */
export async function uploadRepositoryFile(
  file: File,
  folder: string,
  kind: "guideline" | "pathway",
) {
  const ext = file.name.split(".").pop()?.toLowerCase() || "pdf";
  const path = `${folder || "general"}/${kind}-${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from("guidelines")
    .upload(path, file, { contentType: file.type || "application/pdf" });
  if (error) throw error;
  return path;
}

export type GuidelineFields = {
  title: string;
  summary: string | null;
  specialty_id: string | null;
  publisher: string | null;
  version: string | null;
  year: number | null;
  tags: string[];
  published_on: string | null;
  coordinators: string | null;
  developers: string | null;
  file_path?: string;
  file_size?: number | null;
  pathway_file_path?: string;
  pathway_file_size?: number | null;
};

/** Update the catalogue entry of an existing guideline. */
export async function updateGuideline(id: string, fields: Partial<GuidelineFields>) {
  const { error } = await supabase
    .from("guidelines")
    .update(fields as never)
    .eq("id", id);
  if (error) throw error;
}

/** Remove a guideline together with its stored documents. */
export async function deleteGuideline(g: Pick<Guideline, "id" | "file_path" | "pathway_file_path">) {
  const paths = [g.file_path, g.pathway_file_path].filter(Boolean) as string[];
  if (paths.length) await supabase.storage.from("guidelines").remove(paths);
  const { error } = await supabase.from("guidelines").delete().eq("id", g.id);
  if (error) throw error;
}

/** Copy an already-stored document into the public repository folder structure. */
export async function copyStoredFile(
  fromPath: string,
  folder: string,
  kind: "guideline" | "pathway",
) {
  const ext = fromPath.split(".").pop()?.toLowerCase() || "pdf";
  const path = `${folder || "general"}/${kind}-${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("guidelines").copy(fromPath, path);
  if (error) throw error;
  return path;
}

/** Size in bytes of a stored document, when the storage API reports it. */
export async function storedFileSize(path: string) {
  const slash = path.lastIndexOf("/");
  const dir = slash === -1 ? "" : path.slice(0, slash);
  const name = path.slice(slash + 1);
  const { data } = await supabase.storage.from("guidelines").list(dir, { search: name });
  const found = data?.find((f) => f.name === name);
  const size = (found?.metadata as { size?: number } | null)?.size;
  return typeof size === "number" ? size : null;
}

/** Delete a stored file, ignoring failures for already-missing objects. */
export async function removeStoredFile(path: string) {
  if (!path) return;
  await supabase.storage.from("guidelines").remove([path]);
}


export type RegistrationStatus =
  | "pending_hod"
  | "changes_requested"
  | "revised_pending_hod"
  | "draft_sent_to_hod"
  | "draft_changes_requested"
  | "draft_pending_cpg"
  | "draft_cpg_changes_requested"
  | "approved_for_peer_review"
  | "pending_cpg"
  | "registered";

export const REGISTRATION_STATUS_LABELS: Record<string, string> = {
  pending: "Pending Approval by Head of Department",
  pending_hod: "Pending Approval by Head of Department",
  changes_requested: "Changes Requested",
  revised_pending_hod: "Revised Submission Pending Approval",
  draft_sent_to_hod: "Draft sent to Head of Department for Review",
  draft_changes_requested: "Draft Changes Requested by Head of Department",
  draft_pending_cpg: "Draft approved by Head of Department, awaiting CPG Committee Review",
  draft_cpg_changes_requested: "Draft Changes Requested by CPG Committee",
  approved_for_peer_review: "Approved for Peer Review",
  peer_review_finished: "Peer Review Process Finished, Awaiting Feedback",
  peer_feedback_sent: "Peer Review Feedback Sent to GDG",
  final_pending_hod: "Guideline Finalised, awaiting Approval from Head of Department",
  final_hod_approved: "Final Guideline Approved by Head of Department, awaiting Publication",
  submitted_for_publication: "Submitted for Final Publication",
  pending_cpg: "Approved by Head of Department, Pending Registration with CPG Committee",
  registered: "Guideline Approved and Registered with CPG Committee",
};

/** Statuses that are still awaiting a decision from the Head of Department. */
export const AWAITING_HOD_STATUSES = [
  "pending",
  "pending_hod",
  "changes_requested",
  "revised_pending_hod",
];

export const isAwaitingHod = (status: string) => AWAITING_HOD_STATUSES.includes(status);

/** Statuses belonging to the draft (post-registration) review cycle. */
export const DRAFT_STATUSES = [
  "draft_sent_to_hod",
  "draft_changes_requested",
  "draft_pending_cpg",
  "draft_cpg_changes_requested",
  "approved_for_peer_review",
  "peer_review_finished",
  "peer_feedback_sent",
  "final_pending_hod",
  "final_hod_approved",
  "submitted_for_publication",
];

export const isDraftStage = (status: string) => DRAFT_STATUSES.includes(status);


/** Authors may upload a revised draft at these stages. */
export const canResubmitDraft = (status: string) =>
  status === "draft_changes_requested" || status === "draft_cpg_changes_requested";

/**
 * The GDG may upload the final revised guideline once peer review has closed
 * (with or without feedback from the CPG Committee), and may replace it while
 * the Head of Department has not yet approved it.
 */
export const canSubmitFinalDocument = (status: string) =>
  status === "peer_review_finished" ||
  status === "peer_feedback_sent" ||
  status === "final_pending_hod";

/** The Head of Department decides on the final revised guideline at this stage. */
export const isAwaitingFinalHod = (status: string) => status === "final_pending_hod";

/** The CPG Committee may only publish once the Head of Department has approved the final document. */
export const canSubmitForPublication = (status: string) => status === "final_hod_approved";

/** An author may still edit or withdraw their own application at these stages. */
export const isAuthorEditable = (status: string) => isAwaitingHod(status);





export function registrationStatusLabel(status: string) {
  return REGISTRATION_STATUS_LABELS[status] ?? status;
}

/** Length of the peer review period, in days. */
export const PEER_REVIEW_DAYS = 14;

/** When the peer review period ends for a guideline approved for peer review. */
export function peerReviewEndsAt(r: { status: string; draft_cpg_approved_at: string | null }) {
  if (r.status !== "approved_for_peer_review" || !r.draft_cpg_approved_at) return null;
  const end = new Date(r.draft_cpg_approved_at);
  end.setDate(end.getDate() + PEER_REVIEW_DAYS);
  return end;
}

/** Whole days still remaining in the peer review period (0 when it has elapsed). */
export function peerReviewDaysRemaining(r: {
  status: string;
  draft_cpg_approved_at: string | null;
}) {
  const end = peerReviewEndsAt(r);
  if (!end) return 0;
  const ms = end.getTime() - Date.now();
  return ms <= 0 ? 0 : Math.ceil(ms / 86_400_000);
}

/**
 * Status shown to every role. The peer review process is closed manually by the
 * CPG Committee, so the stored status is authoritative.
 */
export function displayRegistrationStatus(r: {
  status: string;
  draft_cpg_approved_at: string | null;
}) {
  return r.status;
}



export type GuidelineRegistration = {
  id: string;
  user_id: string;
  title: string;
  coordinators: string[];
  coordinator_emails: string[];
  developers: string[];
  developer_emails: string[];
  department_ids: string[];
  tags: string[];
  status: string;
  hod_approved_at: string | null;
  hod_approved_by: string | null;
  cpg_approved_at: string | null;
  draft_sent_at: string | null;
  draft_file_path: string | null;
  draft_file_name: string | null;
  draft_version: number;
  draft_hod_approved_at: string | null;
  draft_hod_approved_by: string | null;
  draft_cpg_approved_at: string | null;
  draft_cpg_approved_by: string | null;
  draft_changes_note: string | null;
  draft_changes_by: string | null;
  draft_changes_at: string | null;
  peer_feedback_note: string | null;
  peer_feedback_by: string | null;
  peer_feedback_at: string | null;
  publication_submitted_at: string | null;
  publication_submitted_by: string | null;
  final_file_path: string | null;
  final_file_name: string | null;
  final_submitted_at: string | null;
  final_submitted_by: string | null;
  final_hod_approved_at: string | null;
  final_hod_approved_by: string | null;
  created_at: string;
};

const REGISTRATION_COLUMNS =
  "id,user_id,title,coordinators,coordinator_emails,developers,developer_emails,department_ids,tags,status,hod_approved_at,hod_approved_by,cpg_approved_at,draft_sent_at,draft_file_path,draft_file_name,draft_version,draft_hod_approved_at,draft_hod_approved_by,draft_cpg_approved_at,draft_cpg_approved_by,draft_changes_note,draft_changes_by,draft_changes_at,peer_feedback_note,peer_feedback_by,peer_feedback_at,publication_submitted_at,publication_submitted_by,final_file_path,final_file_name,final_submitted_at,final_submitted_by,final_hod_approved_at,final_hod_approved_by,created_at";

async function fetchRegistrations(): Promise<GuidelineRegistration[]> {
  const { data, error } = await supabase
    .from("guideline_registrations")
    .select(REGISTRATION_COLUMNS)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as GuidelineRegistration[];
}

export const myRegistrationsQuery = (userId: string | undefined) => ({
  queryKey: ["guideline-registrations", userId],
  enabled: !!userId,
  queryFn: async (): Promise<GuidelineRegistration[]> => {
    const rows = await fetchRegistrations();
    return rows.filter((r) => r.user_id === userId);
  },
});

/** All registrations the signed-in user may see (own + departments they head + all for admins). */
export const visibleRegistrationsQuery = {
  queryKey: ["guideline-registrations", "visible"],
  queryFn: fetchRegistrations,
};

export async function requestChangesFromHead(id: string, headName: string) {
  const { error } = await supabase
    .from("guideline_registrations")
    .update({
      status: "changes_requested",
      hod_approved_at: null,
      hod_approved_by: headName,
    } as never)
    .eq("id", id);
  if (error) throw error;
}

export async function approveByHeadOfDepartment(id: string, headName: string) {
  const { error } = await supabase
    .from("guideline_registrations")
    .update({
      status: "pending_cpg",
      hod_approved_at: new Date().toISOString(),
      hod_approved_by: headName,
    } as never)
    .eq("id", id);
  if (error) throw error;
}

export async function registerWithCpgCommittee(id: string, userId: string) {
  const { error } = await supabase
    .from("guideline_registrations")
    .update({
      status: "registered",
      cpg_approved_at: new Date().toISOString(),
      cpg_approved_by: userId,
    } as never)
    .eq("id", id);
  if (error) throw error;
}

export async function revertHeadOfDepartmentApproval(id: string) {
  const { error } = await supabase
    .from("guideline_registrations")
    .update({
      status: "pending_hod",
      hod_approved_at: null,
      hod_approved_by: null,
    } as never)
    .eq("id", id);
  if (error) throw error;
}

export async function revertCpgRegistration(id: string) {
  const { error } = await supabase
    .from("guideline_registrations")
    .update({
      status: "pending_cpg",
      cpg_approved_at: null,
      cpg_approved_by: null,
    } as never)
    .eq("id", id);
  if (error) throw error;
}

/** Upload a draft document to the shared documents store and return its path. */
export async function uploadDraftFile(registrationId: string, file: File) {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, "-");
  const path = `drafts/${registrationId}/${Date.now()}-${safeName}`;
  const { error } = await supabase.storage.from("guidelines").upload(path, file, { upsert: false });
  if (error) throw error;
  return path;
}

/** Mark a registration as having its draft sent to the Head(s) of Department for review. */
export async function submitDraftForHodReview(
  id: string,
  draft?: { path: string; name: string; version: number },
) {
  const { error } = await supabase
    .from("guideline_registrations")
    .update({
      status: "draft_sent_to_hod",
      draft_sent_at: new Date().toISOString(),
      ...(draft
        ? {
            draft_file_path: draft.path,
            draft_file_name: draft.name,
            draft_version: draft.version,
            draft_changes_note: null,
            draft_changes_by: null,
            draft_changes_at: null,
          }
        : {}),
    } as never)
    .eq("id", id);
  if (error) throw error;
}

/** Head of Department approves the submitted draft — it moves to CPG Committee review. */
export async function approveDraftByHead(id: string, headName: string) {
  const { error } = await supabase
    .from("guideline_registrations")
    .update({
      status: "draft_pending_cpg",
      draft_hod_approved_at: new Date().toISOString(),
      draft_hod_approved_by: headName,
    } as never)
    .eq("id", id);
  if (error) throw error;
}

/** Head of Department or CPG Committee requests changes to the submitted draft. */
export async function requestDraftChanges(
  id: string,
  by: string,
  note: string,
  stage: "hod" | "cpg",
) {
  const { error } = await supabase
    .from("guideline_registrations")
    .update({
      status: stage === "hod" ? "draft_changes_requested" : "draft_cpg_changes_requested",
      draft_changes_note: note,
      draft_changes_by: by,
      draft_changes_at: new Date().toISOString(),
      ...(stage === "cpg" ? {} : { draft_hod_approved_at: null, draft_hod_approved_by: null }),
    } as never)
    .eq("id", id);
  if (error) throw error;
}

/** CPG Committee approves the draft for peer review. */
export async function approveDraftForPeerReview(id: string, by: string) {
  const { error } = await supabase
    .from("guideline_registrations")
    .update({
      status: "approved_for_peer_review",
      draft_cpg_approved_at: new Date().toISOString(),
      draft_cpg_approved_by: by,
    } as never)
    .eq("id", id);
  if (error) throw error;
}

/**
 * Head of Department undoes their draft decision (approval or requested changes)
 * — the draft returns to awaiting departmental review.
 */
export async function revertDraftHeadDecision(id: string) {
  const { error } = await supabase
    .from("guideline_registrations")
    .update({
      status: "draft_sent_to_hod",
      draft_hod_approved_at: null,
      draft_hod_approved_by: null,
      draft_changes_note: null,
      draft_changes_by: null,
      draft_changes_at: null,
    } as never)
    .eq("id", id);
  if (error) throw error;
}

/**
 * CPG Committee undoes their draft decision (peer-review approval or requested changes)
 * — the draft returns to awaiting CPG Committee review.
 */
export async function revertDraftCpgDecision(id: string) {
  const { error } = await supabase
    .from("guideline_registrations")
    .update({
      status: "draft_pending_cpg",
      draft_cpg_approved_at: null,
      draft_cpg_approved_by: null,
      draft_changes_note: null,
      draft_changes_by: null,
      draft_changes_at: null,
    } as never)
    .eq("id", id);
  if (error) throw error;
}

/** Draft statuses a Head of Department can undo. */
export const canHeadRevertDraft = (status: string) =>
  status === "draft_pending_cpg" || status === "draft_changes_requested";

/** Draft statuses the CPG Committee can undo. */
export const canCpgRevertDraft = (status: string) =>
  status === "approved_for_peer_review" || status === "draft_cpg_changes_requested";

/** CPG Committee closes the peer review process. */
export async function endPeerReviewProcess(id: string) {
  const { error } = await supabase
    .from("guideline_registrations")
    .update({ status: "peer_review_finished" } as never)
    .eq("id", id);
  if (error) throw error;
}

/** CPG Committee records the peer review feedback sent to the GDG. */
export async function sendPeerReviewFeedback(id: string, note: string, by: string) {
  const { error } = await supabase
    .from("guideline_registrations")
    .update({
      status: "peer_feedback_sent",
      peer_feedback_note: note,
      peer_feedback_by: by,
      peer_feedback_at: new Date().toISOString(),
    } as never)
    .eq("id", id);
  if (error) throw error;
}

/** CPG Committee submits the guideline for final publication. */
export async function submitForFinalPublication(id: string, by: string) {
  const { error } = await supabase
    .from("guideline_registrations")
    .update({
      status: "submitted_for_publication",
      publication_submitted_at: new Date().toISOString(),
      publication_submitted_by: by,
    } as never)
    .eq("id", id);
  if (error) throw error;
}

/** CPG Committee undoes the submission for final publication. */
export async function revertPublicationSubmission(id: string) {
  const { error } = await supabase
    .from("guideline_registrations")
    .update({
      status: "final_hod_approved",
      publication_submitted_at: null,
      publication_submitted_by: null,
    } as never)
    .eq("id", id);
  if (error) throw error;
}

/** The guideline has been submitted for publication and may be added to the repository. */
export const canAddToRepository = (status: string) => status === "submitted_for_publication";

/** Upload the final revised guideline document and return its storage path. */
export async function uploadFinalFile(registrationId: string, file: File) {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, "-");
  const path = `finals/${registrationId}/${Date.now()}-${safeName}`;
  const { error } = await supabase.storage.from("guidelines").upload(path, file, { upsert: false });
  if (error) throw error;
  return path;
}

/** GDG sends the final revised document for Head of Department approval. */
export async function submitFinalDocument(
  id: string,
  file: { path: string; name: string },
  by: string,
) {
  const { error } = await supabase
    .from("guideline_registrations")
    .update({
      status: "final_pending_hod",
      final_file_path: file.path,
      final_file_name: file.name,
      final_submitted_at: new Date().toISOString(),
      final_submitted_by: by,
      final_hod_approved_at: null,
      final_hod_approved_by: null,
    } as never)
    .eq("id", id);
  if (error) throw error;
}

/** Head of Department approves the final revised guideline before publication. */
export async function approveFinalByHead(id: string, headName: string) {
  const { error } = await supabase
    .from("guideline_registrations")
    .update({
      status: "final_hod_approved",
      final_hod_approved_at: new Date().toISOString(),
      final_hod_approved_by: headName,
    } as never)
    .eq("id", id);
  if (error) throw error;
}

/** Head of Department undoes their approval of the final revised guideline. */
export async function revertFinalHeadApproval(id: string) {
  const { error } = await supabase
    .from("guideline_registrations")
    .update({
      status: "final_pending_hod",
      final_hod_approved_at: null,
      final_hod_approved_by: null,
    } as never)
    .eq("id", id);
  if (error) throw error;
}


/** Statuses from which the CPG Committee can reopen peer review. */
export const canReopenPeerReview = (status: string) =>
  status === "peer_review_finished" || status === "peer_feedback_sent";

/** CPG Committee reopens the peer review process. */
export async function reopenPeerReviewProcess(id: string) {
  const { error } = await supabase
    .from("guideline_registrations")
    .update({ status: "approved_for_peer_review" } as never)
    .eq("id", id);
  if (error) throw error;
}



export type RegistrationEdit = {
  title: string;
  coordinators: string[];
  coordinator_emails: string[];
  developers: string[];
  developer_emails: string[];
  department_ids: string[];
  tags?: string[];
};

export async function updateRegistration(
  id: string,
  patch: RegistrationEdit,
  options?: { markRevised?: boolean },
) {
  const body = options?.markRevised
    ? { ...patch, status: "revised_pending_hod", hod_approved_at: null }
    : patch;
  const { error } = await supabase
    .from("guideline_registrations")
    .update(body as never)
    .eq("id", id);
  if (error) throw error;
}


export async function deleteRegistration(id: string) {
  const { error } = await supabase.from("guideline_registrations").delete().eq("id", id);
  if (error) throw error;
}
