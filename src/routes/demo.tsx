import logo from "@/assets/mdh-cpg-logo-mark.png.asset.json";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { LogIn, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useServerFn } from "@tanstack/react-start";
import { DEMO_PASSWORD, DEMO_PERSONAS, type DemoPersona } from "@/lib/demo-users";
import { ensureDemoUsers } from "@/lib/demo-users.functions";

export const Route = createFileRoute("/demo")({
  head: () => ({
    meta: [
      { title: "Demonstration accounts — MDH CPG" },
      {
        name: "description",
        content:
          "Switch between demonstration accounts — Heads of Department, CPG Committee members, doctors, nurses, midwives and pharmacists — to showcase the guidelines repository.",
      },
      { property: "og:title", content: "Demonstration accounts — MDH CPG" },
      {
        property: "og:description",
        content: "Sign in as any demonstration role to explore the repository and approval workflow.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DemoPage,
});

function DemoPage() {
  const navigate = useNavigate();
  const provision = useServerFn(ensureDemoUsers);
  const [busy, setBusy] = useState<string | null>(null);

  async function signInAs(persona: DemoPersona) {
    setBusy(persona.email);
    try {
      await supabase.auth.signOut();
      await provision({});
      const { error } = await supabase.auth.signInWithPassword({
        email: persona.email,
        password: DEMO_PASSWORD,
      });
      if (error) throw error;
      toast.success(`Signed in as ${persona.fullName}`, { description: persona.roleLabel });
      navigate({ to: "/library", replace: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not switch demonstration user.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-12">
      <div className="space-y-3">
        <Link
          to="/"
          className="flex max-w-md items-center gap-3 font-display text-base font-semibold leading-snug"
        >
          <img
            src={logo.url}
            alt="Mater Dei Hospital CPG logo"
            className="h-12 w-auto shrink-0 sm:h-14"
          />
          <span className="min-w-0">Mater Dei Hospital Clinical Practice Guidelines</span>
        </Link>
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          <Users className="size-4" />
          Demonstration mode
        </div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">
          Demonstration accounts
        </h1>
        <p className="max-w-3xl text-sm text-muted-foreground">
          Choose any account below to sign in instantly and see the repository exactly as that
          professional sees it — including the Head of Department and CPG Committee approval
          screens. These accounts exist for demonstration purposes only and contain no real
          patient or staff data.
        </p>
      </div>

      <ul className="grid gap-3 sm:grid-cols-2">
        {DEMO_PERSONAS.map((persona) => (
          <li key={persona.email} className="surface-card flex flex-col gap-3 p-5">
            <div className="space-y-1">
              <p className="font-display text-base font-semibold">{persona.fullName}</p>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-primary">
                {persona.roleLabel}
              </p>
              <p className="text-sm text-muted-foreground">{persona.blurb}</p>
            </div>
            <Button
              className="mt-auto w-full"
              onClick={() => signInAs(persona)}
              disabled={busy !== null}
            >
              <LogIn className="mr-2 size-4" />
              {busy === persona.email ? "Signing in…" : `Sign in as ${persona.fullName}`}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
