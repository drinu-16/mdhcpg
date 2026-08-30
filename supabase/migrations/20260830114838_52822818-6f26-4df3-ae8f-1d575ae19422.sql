ALTER TABLE public.guideline_registrations
  ADD COLUMN IF NOT EXISTS peer_feedback_note TEXT,
  ADD COLUMN IF NOT EXISTS peer_feedback_by TEXT,
  ADD COLUMN IF NOT EXISTS peer_feedback_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS publication_submitted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS publication_submitted_by TEXT;