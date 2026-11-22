DROP POLICY IF EXISTS "Signed-in users can read guideline files" ON storage.objects;
CREATE POLICY "Signed-in users can read guideline files"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'guidelines' AND (
    coalesce((storage.foldername(name))[1], '') NOT IN ('drafts', 'finals')
    OR EXISTS (
      SELECT 1 FROM public.guideline_registrations r
      WHERE r.id::text = (storage.foldername(name))[2]
    )
  )
);