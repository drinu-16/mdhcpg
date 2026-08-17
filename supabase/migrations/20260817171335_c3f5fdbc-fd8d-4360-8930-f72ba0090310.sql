CREATE TABLE public.guideline_registrations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  coordinators TEXT[] NOT NULL DEFAULT '{}',
  developers TEXT[] NOT NULL DEFAULT '{}',
  department_ids UUID[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.guideline_registrations TO authenticated;
GRANT ALL ON public.guideline_registrations TO service_role;

ALTER TABLE public.guideline_registrations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage their own registrations"
  ON public.guideline_registrations FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can view all registrations"
  ON public.guideline_registrations FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update registrations"
  ON public.guideline_registrations FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER guideline_registrations_set_updated_at
  BEFORE UPDATE ON public.guideline_registrations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();