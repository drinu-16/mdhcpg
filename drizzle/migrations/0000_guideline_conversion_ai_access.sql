CREATE TABLE public.guideline_conversion_ai_access (id text PRIMARY KEY CHECK (id = 'pdf-analysis'), reason text NOT NULL, status integer NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.guideline_conversion_ai_access TO authenticated;
GRANT ALL ON public.guideline_conversion_ai_access TO service_role;
ALTER TABLE public.guideline_conversion_ai_access ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Committee can read conversion access state" ON public.guideline_conversion_ai_access FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));