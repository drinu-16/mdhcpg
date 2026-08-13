CREATE OR REPLACE FUNCTION public.set_guideline_review_date()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.published_on IS NOT NULL THEN
    NEW.review_date = (NEW.published_on + INTERVAL '3 years')::date;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guidelines_set_review_date ON public.guidelines;
CREATE TRIGGER guidelines_set_review_date
BEFORE INSERT OR UPDATE OF published_on ON public.guidelines
FOR EACH ROW EXECUTE FUNCTION public.set_guideline_review_date();

UPDATE public.guidelines
SET review_date = (published_on + INTERVAL '3 years')::date
WHERE published_on IS NOT NULL;