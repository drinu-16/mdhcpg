ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS doctor_grade text;

CREATE POLICY "Users can update own doctor grade" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);