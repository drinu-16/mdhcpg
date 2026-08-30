ALTER TABLE public.guideline_registrations
  ADD COLUMN IF NOT EXISTS final_file_path text,
  ADD COLUMN IF NOT EXISTS final_file_name text,
  ADD COLUMN IF NOT EXISTS final_submitted_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS final_submitted_by text,
  ADD COLUMN IF NOT EXISTS final_hod_approved_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS final_hod_approved_by text;

CREATE POLICY "Authors can submit final revised document"
ON public.guideline_registrations
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id AND status = ANY (ARRAY['peer_review_finished'::text, 'peer_feedback_sent'::text, 'final_pending_hod'::text]))
WITH CHECK (auth.uid() = user_id AND status = 'final_pending_hod'::text);