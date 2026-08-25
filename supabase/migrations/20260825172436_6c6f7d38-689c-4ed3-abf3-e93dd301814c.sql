ALTER TABLE public.guideline_registrations
  ADD COLUMN IF NOT EXISTS draft_file_path text,
  ADD COLUMN IF NOT EXISTS draft_file_name text,
  ADD COLUMN IF NOT EXISTS draft_version integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS draft_hod_approved_at timestamptz,
  ADD COLUMN IF NOT EXISTS draft_hod_approved_by text,
  ADD COLUMN IF NOT EXISTS draft_cpg_approved_at timestamptz,
  ADD COLUMN IF NOT EXISTS draft_cpg_approved_by text,
  ADD COLUMN IF NOT EXISTS draft_changes_note text,
  ADD COLUMN IF NOT EXISTS draft_changes_by text,
  ADD COLUMN IF NOT EXISTS draft_changes_at timestamptz;

DROP POLICY IF EXISTS "Authors can resubmit revised drafts" ON public.guideline_registrations;
CREATE POLICY "Authors can resubmit revised drafts"
ON public.guideline_registrations
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id AND status IN ('draft_changes_requested', 'draft_cpg_changes_requested', 'draft_sent_to_hod'))
WITH CHECK (auth.uid() = user_id AND status = 'draft_sent_to_hod');

DROP POLICY IF EXISTS "Authenticated users can upload draft files" ON storage.objects;
CREATE POLICY "Authenticated users can upload draft files"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'guidelines' AND (storage.foldername(name))[1] = 'drafts');