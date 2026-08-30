CREATE POLICY "Authenticated users can upload final files"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'guidelines' AND (storage.foldername(name))[1] = 'finals');