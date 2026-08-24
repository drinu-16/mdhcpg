CREATE POLICY "Authors can update their own pending registrations"
ON public.guideline_registrations
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id AND status IN ('pending','pending_hod','changes_requested','revised_pending_hod'))
WITH CHECK (auth.uid() = user_id AND status IN ('pending','pending_hod','changes_requested','revised_pending_hod'));

CREATE POLICY "Authors can delete their own pending registrations"
ON public.guideline_registrations
FOR DELETE
TO authenticated
USING (auth.uid() = user_id AND status IN ('pending','pending_hod','changes_requested','revised_pending_hod'));