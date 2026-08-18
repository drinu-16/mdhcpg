import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/**
 * Departments the signed-in user is Head of. Row-level security only returns
 * the department_heads row whose email matches the signed-in user, so an empty
 * list means the user is not a Head of Department.
 */
export function useDepartmentHead() {
  const query = useQuery({
    queryKey: ["department-head"],
    queryFn: async (): Promise<{ specialty_id: string; name: string }[]> => {
      const { data, error } = await supabase
        .from("department_heads")
        .select("specialty_id,name,email");
      if (error) throw error;
      const { data: auth } = await supabase.auth.getUser();
      const email = auth.user?.email?.toLowerCase() ?? "";
      return (data ?? [])
        .filter((r) => (r.email as string).toLowerCase() === email)
        .map((r) => ({ specialty_id: r.specialty_id as string, name: r.name as string }));
    },
  });

  return {
    departments: query.data ?? [],
    isHead: (query.data ?? []).length > 0,
    loading: query.isLoading,
  };
}
