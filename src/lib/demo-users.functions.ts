import { createServerFn } from "@tanstack/react-start";
import { DEMO_PASSWORD, DEMO_PERSONAS } from "./demo-users";
import { HEADS_OF_DEPARTMENT } from "./heads-of-department";

/**
 * Provisions the fixed set of demonstration accounts (idempotent).
 * Demo-only: it creates nothing but the hard-coded personas below and accepts
 * no input, so it cannot be used to create arbitrary accounts.
 */
export const ensureDemoUsers = createServerFn({ method: "POST" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  const { data: specialties } = await supabaseAdmin.from("specialties").select("id,slug");
  const specialtyBySlug = new Map((specialties ?? []).map((s) => [s.slug, s.id]));

  for (const persona of DEMO_PERSONAS) {
    let userId: string | undefined;

    const created = await supabaseAdmin.auth.admin.createUser({
      email: persona.email,
      password: DEMO_PASSWORD,
      email_confirm: true,
      user_metadata: { full_name: persona.fullName, profession: persona.profession },
    });

    if (created.data.user) {
      userId = created.data.user.id;
    } else {
      // Already exists: find it and reset the demo password so sign-in works.
      const { data: list } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 });
      const existing = list?.users.find(
        (u) => u.email?.toLowerCase() === persona.email.toLowerCase(),
      );
      if (!existing) continue;
      userId = existing.id;
      await supabaseAdmin.auth.admin.updateUserById(userId, {
        password: DEMO_PASSWORD,
        email_confirm: true,
      });
    }

    await supabaseAdmin.from("profiles").upsert({
      id: userId,
      full_name: persona.fullName,
      profession: persona.profession,
      doctor_grade: persona.doctorGrade ?? null,
    });

    if (persona.admin) {
      await supabaseAdmin.from("user_roles").upsert(
        { user_id: userId, role: "admin" as const },
        { onConflict: "user_id,role", ignoreDuplicates: true },
      );
    }

    for (const slug of persona.headOf ?? []) {
      const specialtyId = specialtyBySlug.get(slug);
      const preset = HEADS_OF_DEPARTMENT[slug];
      if (!specialtyId || !preset) continue;
      const { data: head } = await supabaseAdmin
        .from("department_heads")
        .select("id")
        .eq("specialty_id", specialtyId)
        .maybeSingle();
      if (head) {
        await supabaseAdmin
          .from("department_heads")
          .update({ name: preset.name, email: preset.email })
          .eq("id", head.id);
      } else {
        await supabaseAdmin
          .from("department_heads")
          .insert({ specialty_id: specialtyId, name: preset.name, email: preset.email });
      }
    }
  }

  return { ok: true, count: DEMO_PERSONAS.length };
});
