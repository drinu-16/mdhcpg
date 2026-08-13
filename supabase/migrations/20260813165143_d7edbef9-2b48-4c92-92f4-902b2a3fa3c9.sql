ALTER TABLE public.guidelines
  ADD COLUMN IF NOT EXISTS pathway_file_path text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS pathway_file_size bigint;

ALTER TABLE public.favourites
  ADD COLUMN IF NOT EXISTS doc_type text NOT NULL DEFAULT 'guideline';

ALTER TABLE public.favourites
  DROP CONSTRAINT IF EXISTS favourites_user_id_guideline_id_key;

ALTER TABLE public.favourites
  ADD CONSTRAINT favourites_user_guideline_doc_key UNIQUE (user_id, guideline_id, doc_type);

ALTER TABLE public.favourites
  ADD CONSTRAINT favourites_doc_type_check CHECK (doc_type IN ('guideline', 'pathway'));