REVOKE ALL ON FUNCTION public.is_head_of_any(uuid[]) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_head_of_any(uuid[]) FROM anon;
REVOKE ALL ON FUNCTION public.is_head_of_any(uuid[]) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.is_head_of_any(uuid[]) TO service_role;