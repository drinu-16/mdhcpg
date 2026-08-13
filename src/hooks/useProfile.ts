import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function splitName(fullName: string | null | undefined) {
  const parts = (fullName ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { firstName: "", lastName: "" };
  return { firstName: parts[0]!, lastName: parts.slice(1).join(" ") };
}

export function useProfile() {
  return useQuery({
    queryKey: ["profile"],
    queryFn: async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return null;
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, profession, doctor_grade")
        .eq("id", auth.user.id)
        .maybeSingle();
      if (error) throw error;
      return data ?? { id: auth.user.id, full_name: null, profession: null, doctor_grade: null };
    },
  });
}
