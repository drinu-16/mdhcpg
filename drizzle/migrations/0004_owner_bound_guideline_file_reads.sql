DROP POLICY IF EXISTS "Signed-in users can read guideline files" ON storage.objects;
DROP POLICY IF EXISTS "Committee can read guideline files" ON storage.objects;
DROP POLICY IF EXISTS "Authors and heads can read their application files" ON storage.objects;

CREATE POLICY "Committee can read guideline files" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'guidelines' AND public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Authors and heads can read their application files" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'guidelines'
    AND (storage.foldername(name))[1] IN ('drafts', 'finals')
    AND EXISTS (
      SELECT 1 FROM public.guideline_registrations r
      WHERE r.id::text = (storage.foldername(name))[2]
        AND (r.user_id = (SELECT auth.uid()) OR public.is_head_of_any(r.department_ids))
    )
  );