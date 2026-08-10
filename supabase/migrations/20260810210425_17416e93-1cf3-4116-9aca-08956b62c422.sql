create policy "Signed-in users can read guideline files" on storage.objects
  for select to authenticated using (bucket_id = 'guidelines');
create policy "Admins can upload guideline files" on storage.objects
  for insert to authenticated with check (bucket_id = 'guidelines' and public.has_role(auth.uid(),'admin'));
create policy "Admins can update guideline files" on storage.objects
  for update to authenticated using (bucket_id = 'guidelines' and public.has_role(auth.uid(),'admin'));
create policy "Admins can delete guideline files" on storage.objects
  for delete to authenticated using (bucket_id = 'guidelines' and public.has_role(auth.uid(),'admin'));