ALTER TABLE public.guideline_registrations
  ADD COLUMN coordinator_emails TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN developer_emails TEXT[] NOT NULL DEFAULT '{}';