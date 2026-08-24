import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Pencil, Trash2, Undo2 } from "lucide-react";
import { RegistrationCard } from "@/components/RegistrationCard";
import { EditRegistrationDialog } from "@/components/EditRegistrationDialog";
import { RemindHeadDialog } from "@/components/RemindHeadDialog";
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
  isAwaitingHod,
  registerWithCpgCommittee,
  revertCpgRegistration,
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

  async function revert(id: string) {
    try {
      await revertCpgRegistration(id);
      await refresh();
      toast.success("Registration reverted", {
        description: "The application is back in Approved Applications, awaiting CPG registration.",
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not revert this registration.");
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


  const newApplications = registrations.filter((r) => isAwaitingHod(r.status));

  const approvedApplications = registrations.filter((r) => r.status === "pending_cpg");
  const registeredApplications = registrations.filter((r) => r.status === "registered");
  const draftSentApplications = registrations.filter((r) => r.status === "draft_sent_to_hod");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold tracking-tight">New Guideline Applications</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          View, manage and/or modify guideline applications and their respective status.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="surface-card space-y-4 p-5">
          <h2 className="font-display text-xl font-semibold tracking-tight">New Applications</h2>
          <p className="text-xs text-muted-foreground">
            Pending approval from Head of Department, including those with changes requested.
          </p>
          {newApplications.length === 0 ? (
            <p className="text-sm text-muted-foreground">No new applications.</p>
          ) : (
            <ul className="space-y-3">
              {newApplications.map((r) => (
                <RegistrationCard
                  key={r.id}
                  registration={r}
                  specialties={specialties}
                  showStatusTag={
                    r.status === "changes_requested" || r.status === "revised_pending_hod"
                  }
                >

                  <RemindHeadDialog registration={r} specialties={specialties} />
                  <CommitteeActions registration={r} specialties={specialties} refresh={refresh} />
                </RegistrationCard>
              ))}
            </ul>
          )}
        </section>

        <section className="surface-card space-y-4 p-5">
          <h2 className="font-display text-xl font-semibold tracking-tight">Approved Applications</h2>
          <p className="text-xs text-muted-foreground">
            Approved by Head of Department and awaiting registration with the CPG Committee.
          </p>
          {approvedApplications.length === 0 ? (
            <p className="text-sm text-muted-foreground">No approved applications awaiting CPG registration.</p>
          ) : (
            <ul className="space-y-3">
              {approvedApplications.map((r) => (
                <RegistrationCard key={r.id} registration={r} specialties={specialties} showStatusTag={false}>
                  <Button onClick={() => register(r.id)}>Approve and register</Button>
                  <CommitteeActions registration={r} specialties={specialties} refresh={refresh} />
                </RegistrationCard>
              ))}
            </ul>
          )}
        </section>

        <section className="surface-card space-y-4 p-5">
          <h2 className="font-display text-xl font-semibold tracking-tight">Registered Applications</h2>
          <p className="text-xs text-muted-foreground">
            Approved by the Head of Department and registered with the CPG Committee.
          </p>
          {registeredApplications.length === 0 ? (
            <p className="text-sm text-muted-foreground">No registered applications.</p>
          ) : (
            <ul className="space-y-3">
              {registeredApplications.map((r) => (
                <RegistrationCard key={r.id} registration={r} specialties={specialties} showStatusTag={false}>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="outline">
                        <Undo2 className="mr-1.5 size-4" />
                        Revert approval
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Revert CPG registration?</AlertDialogTitle>
                        <AlertDialogDescription>
                          “{r.title}” will return to Approved Applications, awaiting registration with the
                          CPG Committee. The Head of Department approval is kept.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={() => revert(r.id)}>Revert approval</AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                  <CommitteeActions registration={r} specialties={specialties} refresh={refresh} />
                </RegistrationCard>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="surface-card space-y-4 p-5">
        <h2 className="font-display text-xl font-semibold tracking-tight">Drafts Sent for Departmental Review</h2>
        <p className="text-xs text-muted-foreground">
          Registered guidelines whose authors have submitted a first draft to the Head of Department for review.
        </p>
        {draftSentApplications.length === 0 ? (
          <p className="text-sm text-muted-foreground">No drafts awaiting departmental review.</p>
        ) : (
          <ul className="space-y-3">
            {draftSentApplications.map((r) => (
              <RegistrationCard
                key={r.id}
                registration={r}
                specialties={specialties}
                showStatusTag={false}
              >
                <CommitteeActions registration={r} specialties={specialties} refresh={refresh} />
              </RegistrationCard>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
