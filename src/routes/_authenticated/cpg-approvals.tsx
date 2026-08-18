import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { RegistrationCard } from "@/components/RegistrationCard";
import { useAuth } from "@/hooks/useAuth";
import {
  registerWithCpgCommittee,
  specialtiesQuery,
  visibleRegistrationsQuery,
} from "@/lib/repository";

export const Route = createFileRoute("/_authenticated/cpg-approvals")({
  head: () => ({
    meta: [
      { title: "CPG Committee Approvals — MDH CPG" },
      {
        name: "description",
        content:
          "CPG Committee page to register Clinical Practice Guidelines approved by their Head of Department.",
      },
      { property: "og:title", content: "CPG Committee Approvals — MDH CPG" },
      {
        property: "og:description",
        content: "Register guidelines approved by their Head of Department.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CpgApprovalsPage,
});

function CpgApprovalsPage() {
  const queryClient = useQueryClient();
  const { isAdmin, loading, user } = useAuth();
  const { data: specialties = [] } = useQuery(specialtiesQuery);
  const { data: registrations = [] } = useQuery(visibleRegistrationsQuery);

  async function register(id: string) {
    if (!user) return;
    try {
      await registerWithCpgCommittee(id, user.id);
      await queryClient.invalidateQueries({ queryKey: ["guideline-registrations"] });
      toast.success("Guideline approved and registered", {
        description:
          "Coordinators, developers and the Head of Department now see this guideline as approved and registered.",
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not register this guideline.");
    }
  }

  if (loading) return <p className="text-sm text-muted-foreground">Loading…</p>;

  if (!isAdmin) {
    return (
      <div className="surface-card p-6">
        <h1 className="font-display text-2xl font-semibold tracking-tight">CPG Committee Approvals</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This page is available only to members of the MDH CPG Committee.
        </p>
      </div>
    );
  }

  const awaiting = registrations.filter((r) => r.status === "pending_cpg");
  const others = registrations.filter((r) => r.status !== "pending_cpg");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold tracking-tight">CPG Committee Approvals</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Applications approved by their Head of Department, awaiting registration with the CPG
          Committee.
        </p>
      </div>

      <section className="surface-card space-y-4 p-5">
        <h2 className="font-display text-xl font-semibold tracking-tight">Awaiting registration</h2>
        {awaiting.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing is awaiting registration.</p>
        ) : (
          <ul className="space-y-3">
            {awaiting.map((r) => (
              <RegistrationCard key={r.id} registration={r} specialties={specialties}>
                <Button onClick={() => register(r.id)}>Approve and register</Button>
              </RegistrationCard>
            ))}
          </ul>
        )}
      </section>

      <section className="surface-card space-y-4 p-5">
        <h2 className="font-display text-xl font-semibold tracking-tight">All other applications</h2>
        {others.length === 0 ? (
          <p className="text-sm text-muted-foreground">No other applications.</p>
        ) : (
          <ul className="space-y-3">
            {others.map((r) => (
              <RegistrationCard key={r.id} registration={r} specialties={specialties} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
