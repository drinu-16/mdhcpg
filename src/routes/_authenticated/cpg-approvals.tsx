import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Pencil, Trash2 } from "lucide-react";
import { RegistrationCard } from "@/components/RegistrationCard";
import { EditRegistrationDialog } from "@/components/EditRegistrationDialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useAuth } from "@/hooks/useAuth";
import {
  deleteRegistration,
  registerWithCpgCommittee,
  specialtiesQuery,
  visibleRegistrationsQuery,
  type GuidelineRegistration,
} from "@/lib/repository";

export const Route = createFileRoute("/_authenticated/cpg-approvals")({
  head: () => ({
    meta: [
      { title: "New Guideline Applications — MDH CPG" },
      {
        name: "description",
        content:
          "Review and register new Clinical Practice Guideline applications submitted by development groups.",
      },
      { property: "og:title", content: "New Guideline Applications — MDH CPG" },
      {
        property: "og:description",
        content: "Review and register new Clinical Practice Guideline applications.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),

  component: CpgApprovalsPage,
});

type Specialty = { id: string; name: string; slug: string };

function CommitteeActions({
  registration,
  specialties,
  refresh,
}: {
  registration: GuidelineRegistration;
  specialties: Specialty[];
  refresh: () => Promise<unknown>;
}) {
  const [editing, setEditing] = useState(false);

  async function remove() {
    try {
      await deleteRegistration(registration.id);
      await refresh();
      toast.success("Application deleted");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete this application.");
    }
  }

  return (
    <>
      <Button variant="outline" onClick={() => setEditing(true)}>
        <Pencil className="mr-1.5 size-4" />
        Edit
      </Button>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="outline" className="text-destructive hover:text-destructive">
            <Trash2 className="mr-1.5 size-4" />
            Delete
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this application?</AlertDialogTitle>
            <AlertDialogDescription>
              “{registration.title}” will be permanently removed from the CPG Committee register. This
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={remove}>Delete application</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {editing && (
        <EditRegistrationDialog
          registration={registration}
          specialties={specialties}
          open={editing}
          onOpenChange={setEditing}
          onSaved={refresh}
        />
      )}
    </>
  );
}

function CpgApprovalsPage() {
  const queryClient = useQueryClient();
  const { isAdmin, loading, user } = useAuth();
  const { data: specialties = [] } = useQuery(specialtiesQuery);
  const { data: registrations = [] } = useQuery(visibleRegistrationsQuery);

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ["guideline-registrations"] });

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
        <h1 className="font-display text-2xl font-semibold tracking-tight">New Guideline Applications</h1>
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
        <h1 className="font-display text-3xl font-semibold tracking-tight">New Guideline Applications</h1>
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
                <CommitteeActions registration={r} specialties={specialties} refresh={refresh} />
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
              <RegistrationCard key={r.id} registration={r} specialties={specialties}>
                <CommitteeActions registration={r} specialties={specialties} refresh={refresh} />
              </RegistrationCard>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
