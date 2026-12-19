DROP POLICY IF EXISTS "Signed-in users can read guideline files" ON storage.objects;

CREATE POLICY "Signed-in users can read guideline files"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'guidelines'
  AND (SELECT auth.uid()) IS NOT NULL
  AND (
    public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
    OR EXISTS (
      SELECT 1 FROM public.guidelines g
      WHERE g.file_path = storage.objects.name
         OR g.pathway_file_path = storage.objects.name
    )
    OR (
      (storage.foldername(storage.objects.name))[1] IN ('drafts', 'finals')
      AND EXISTS (
        SELECT 1 FROM public.guideline_registrations r
        WHERE r.id::text = (storage.foldername(storage.objects.name))[2]
          AND (r.user_id = (SELECT auth.uid()) OR public.is_head_of_any(r.department_ids))
      )
    )
  )
);