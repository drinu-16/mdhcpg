CREATE TABLE public.department_heads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  specialty_id uuid NOT NULL REFERENCES public.specialties(id) ON DELETE CASCADE,
  name text NOT NULL,
  email text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (specialty_id)
);

GRANT SELECT ON public.department_heads TO authenticated;
GRANT ALL ON public.department_heads TO service_role;
ALTER TABLE public.department_heads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Heads can view their own record"
ON public.department_heads FOR SELECT TO authenticated
USING (lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));

CREATE POLICY "Admins can view department heads"
ON public.department_heads FOR SELECT TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

INSERT INTO public.department_heads (specialty_id, name, email)
SELECT s.id, v.name, v.email
FROM public.specialties s
JOIN (VALUES
  ('accident-and-emergency','Dr Michael Zammit','michael.zammit@mdh-cpg.org'),
  ('anaesthesia-critical-care','Dr Carmen Borg','carmen.borg@mdh-cpg.org'),
  ('antibiotic-team','Dr Julian Cassar','julian.cassar@mdh-cpg.org'),
  ('cardiology','Prof. Andrew Camilleri','andrew.camilleri@mdh-cpg.org'),
  ('cardiothoracic-surgery','Mr Stefan Grech','stefan.grech@mdh-cpg.org'),
  ('ent-head-and-neck-surgery','Mr Paul Attard','paul.attard@mdh-cpg.org'),
  ('gastroenterology','Dr Nadia Vella','nadia.vella@mdh-cpg.org'),
  ('geriatrics','Prof. Josette Micallef','josette.micallef@mdh-cpg.org'),
  ('haematology-oncology','Dr Robert Farrugia','robert.farrugia@mdh-cpg.org'),
  ('medicine','Prof. David Spiteri','david.spiteri@mdh-cpg.org'),
  ('neurosciences','Dr Anthea Debono','anthea.debono@mdh-cpg.org'),
  ('nursing-midwifery','Ms Rita Azzopardi','rita.azzopardi@mdh-cpg.org'),
  ('obstetrics-and-gynaecology','Dr Sarah Muscat','sarah.muscat@mdh-cpg.org'),
  ('orthopaedic-surgery','Mr Luke Bonnici','luke.bonnici@mdh-cpg.org'),
  ('paediatrics','Dr Elena Caruana','elena.caruana@mdh-cpg.org'),
  ('palliative-care','Dr Mark Galea','mark.galea@mdh-cpg.org'),
  ('pathology','Prof. Joseph Xuereb','joseph.xuereb@mdh-cpg.org'),
  ('pharmacy','Mr Daniel Sciberras','daniel.sciberras@mdh-cpg.org'),
  ('rehabilitation-medicine','Dr Claire Bugeja','claire.bugeja@mdh-cpg.org'),
  ('surgery','Mr Alex Cutajar','alex.cutajar@mdh-cpg.org'),
  ('urology','Mr Neil Portelli','neil.portelli@mdh-cpg.org')
) AS v(slug, name, email) ON v.slug = s.slug
ON CONFLICT (specialty_id) DO NOTHING;

ALTER TABLE public.guideline_registrations
  ADD COLUMN IF NOT EXISTS hod_approved_at timestamptz,
  ADD COLUMN IF NOT EXISTS hod_approved_by text,
  ADD COLUMN IF NOT EXISTS cpg_approved_at timestamptz,
  ADD COLUMN IF NOT EXISTS cpg_approved_by uuid;

ALTER TABLE public.guideline_registrations ALTER COLUMN status SET DEFAULT 'pending_hod';
UPDATE public.guideline_registrations SET status = 'pending_hod' WHERE status = 'pending';

CREATE OR REPLACE FUNCTION public.is_head_of_any(_departments uuid[])
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.department_heads dh
    WHERE dh.specialty_id = ANY(_departments)
      AND lower(dh.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  )
$$;

REVOKE ALL ON FUNCTION public.is_head_of_any(uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_head_of_any(uuid[]) TO authenticated, service_role;

DROP POLICY IF EXISTS "Users manage their own registrations" ON public.guideline_registrations;

CREATE POLICY "Users can view their own registrations"
ON public.guideline_registrations FOR SELECT TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own registrations"
ON public.guideline_registrations FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Heads can view registrations for their departments"
ON public.guideline_registrations FOR SELECT TO authenticated
USING (public.is_head_of_any(department_ids));

CREATE POLICY "Heads can approve registrations for their departments"
ON public.guideline_registrations FOR UPDATE TO authenticated
USING (public.is_head_of_any(department_ids))
WITH CHECK (public.is_head_of_any(department_ids));