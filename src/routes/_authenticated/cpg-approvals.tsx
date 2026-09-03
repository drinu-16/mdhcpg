import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Undo2, FolderPlus } from "lucide-react";
import { RegistrationCard } from "@/components/RegistrationCard";
import { RemindHeadDialog } from "@/components/RemindHeadDialog";
import { DraftDecisionDialog } from "@/components/DraftDecisionDialog";
import { DraftFileLink } from "@/components/DraftFileLink";
import { FinalFileLink } from "@/components/FinalFileLink";
import { PeerFeedbackDialog } from "@/components/PeerFeedbackDialog";
import { SubmitPublicationDialog } from "@/components/SubmitPublicationDialog";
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
import { useProfile } from "@/hooks/useProfile";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import {
  canAddToRepository,
  canCpgRevertDraft,
  canSubmitForPublication,
  endPeerReviewProcess,
  isAwaitingHod,
  isDraftStage,
  peerReviewDaysRemaining,
  registerWithCpgCommittee,
  reopenPeerReviewProcess,
  revertCpgRegistration,
  revertDraftCpgDecision,
  revertPublicationSubmission,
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

function CpgApprovalsPage() {
  const queryClient = useQueryClient();
  const { isAdmin, loading, user } = useAuth();
  const { data: profile } = useProfile();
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

  async function revertDraft(id: string) {
    try {
      await revertDraftCpgDecision(id);
      await refresh();
      toast.success("Draft decision reverted", {
        description: "The draft is awaiting CPG Committee review again.",
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not revert this decision.");
    }
  }


  async function endPeerReview(id: string) {
    try {
      await endPeerReviewProcess(id);
      await refresh();
      toast.success("Peer review process closed", {
        description:
          "The guideline now shows as “Peer Review Process Finished, Awaiting Feedback” for all parties.",
      });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not close the peer review process.",
      );
    }
  }

  async function reopenPeerReview(id: string) {
    try {
      await reopenPeerReviewProcess(id);
      await refresh();
      toast.success("Peer review process reopened", {
        description: "The guideline is back under peer review.",
      });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not reopen the peer review process.",
      );
    }
  }

  async function revertPublication(id: string) {
    try {
      await revertPublicationSubmission(id);
      await refresh();
      toast.success("Publication submission reverted", {
        description:
          "The guideline is back to “Final Guideline Approved by Head of Department, awaiting Publication”.",
      });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not revert the publication submission.",
      );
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
  const draftApplications = registrations.filter((r) => isDraftStage(r.status));
  const committeeName = profile?.full_name
    ? `${profile.full_name} (MDH CPG Committee)`
    : "MDH CPG Committee";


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
                </RegistrationCard>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="surface-card space-y-4 p-5">
        <h2 className="font-display text-xl font-semibold tracking-tight">Guideline Drafts</h2>
        <p className="text-xs text-muted-foreground">
          Drafts submitted by guideline development groups, from departmental review through to approval
          for peer review.
        </p>
        {draftApplications.length === 0 ? (
          <p className="text-sm text-muted-foreground">No guideline drafts have been submitted yet.</p>
        ) : (
          <ul className="space-y-3">
            {draftApplications.map((r) => (
              <RegistrationCard key={r.id} registration={r} specialties={specialties}>
                <div className="space-y-3">
                  {r.draft_changes_note && (
                    <p className="whitespace-pre-line rounded-md bg-muted p-3 text-xs text-muted-foreground">
                      Changes requested{r.draft_changes_by ? ` by ${r.draft_changes_by}` : ""}:{"\n"}
                      {r.draft_changes_note}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-2">
                    <DraftFileLink registration={r} />
                    {r.status === "draft_pending_cpg" && (
                      <>
                        <DraftDecisionDialog
                          registration={r}
                          specialties={specialties}
                          decidedBy={committeeName}
                          stage="cpg"
                          decision="approve"
                          onDone={refresh}
                        />
                        <DraftDecisionDialog
                          registration={r}
                          specialties={specialties}
                          decidedBy={committeeName}
                          stage="cpg"
                          decision="changes"
                          onDone={refresh}
                        />
                      </>
                    )}
                    {r.status === "approved_for_peer_review" && (
                      <ConfirmDialog
                        trigger={
                          <Button size="sm">
                            <CheckCircle2 className="mr-1.5 size-4" aria-hidden="true" />
                            End Peer Review Process
                          </Button>
                        }
                        title={
                          peerReviewDaysRemaining(r) > 0
                            ? "Peer review period is not over yet"
                            : "End the peer review process?"
                        }
                        description={
                          peerReviewDaysRemaining(r) > 0
                            ? `The 14-day peer review period for “${r.title}” still has ${peerReviewDaysRemaining(r)} day${peerReviewDaysRemaining(r) === 1 ? "" : "s"} left. Ending it now closes peer review early. Do you wish to proceed?`
                            : `The peer review period for “${r.title}” has elapsed. The status will change to “Peer Review Process Finished, Awaiting Feedback” for the authors, Head(s) of Department and the CPG Committee.`
                        }
                        confirmLabel="End peer review"
                        cancelLabel="Cancel"
                        variant={peerReviewDaysRemaining(r) > 0 ? "destructive" : "default"}
                        onConfirm={() => endPeerReview(r.id)}
                      />
                    )}
                    {(r.status === "peer_review_finished" ||
                      r.status === "peer_feedback_sent") && (
                      <>
                        <ConfirmDialog
                          trigger={
                            <Button variant="outline" size="sm">
                              <Undo2 className="mr-1.5 size-4" aria-hidden="true" />
                              Reopen peer review
                            </Button>
                          }
                          title="Reopen the peer review process?"
                          description="The guideline will show as “Approved for Peer Review” again for all parties."
                          confirmLabel="Reopen peer review"
                          cancelLabel="Cancel"
                          onConfirm={() => reopenPeerReview(r.id)}
                        />
                        <PeerFeedbackDialog
                          registration={r}
                          specialties={specialties}
                          sentBy={committeeName}
                          onDone={refresh}
                        />
                        <p className="w-full text-xs text-muted-foreground">
                          The GDG can now submit the final revised guideline for Head of Department
                          approval. Final publication becomes available once that approval is given.
                        </p>
                      </>
                    )}

                    {(r.status === "final_pending_hod" ||
                      r.status === "final_hod_approved" ||
                      r.status === "submitted_for_publication") && (
                      <FinalFileLink registration={r} />
                    )}

                    {r.status === "final_pending_hod" && (
                      <p className="w-full text-xs text-muted-foreground">
                        The final revised guideline is awaiting approval from the Head(s) of
                        Department. Final publication becomes available once that approval is given.
                      </p>
                    )}

                    {canSubmitForPublication(r.status) && (
                      <SubmitPublicationDialog
                        registration={r}
                        specialties={specialties}
                        submittedBy={committeeName}
                        onDone={refresh}
                      />
                    )}

                    {canAddToRepository(r.status) && (
                      <>
                        <Button size="sm" asChild>
                          <Link to="/manage" search={{ from: r.id }}>
                            <FolderPlus className="mr-1.5 size-4" aria-hidden="true" />
                            Add to repository
                          </Link>
                        </Button>
                        <ConfirmDialog
                          trigger={
                            <Button variant="outline" size="sm">
                              <Undo2 className="mr-1.5 size-4" aria-hidden="true" />
                              Revert publication
                            </Button>
                          }
                          title="Revert the submission for final publication?"
                          description={`“${r.title}” will return to “Final Guideline Approved by Head of Department, awaiting Publication” so it can be submitted again.`}
                          confirmLabel="Revert publication"
                          cancelLabel="Keep submission"
                          variant="destructive"
                          onConfirm={() => revertPublication(r.id)}
                        />
                        <p className="w-full text-xs text-muted-foreground">
                          “Add to repository” opens the repository form pre-filled with this
                          guideline’s details and final document — verify or edit, then publish.
                        </p>
                      </>
                    )}






                    {canCpgRevertDraft(r.status) && (
                      <ConfirmDialog
                        trigger={
                          <Button variant="outline" size="sm">
                            <Undo2 className="mr-1.5 size-4" aria-hidden="true" />
                            Revert decision
                          </Button>
                        }
                        title="Revert this draft decision?"
                        description="The draft will return to awaiting CPG Committee review so the decision can be taken again. The authors and Head(s) of Department will see the updated status."
                        confirmLabel="Revert decision"
                        cancelLabel="Keep decision"
                        variant="destructive"
                        onConfirm={() => revertDraft(r.id)}
                      />
                    )}
                  </div>
                </div>
              </RegistrationCard>
            ))}
          </ul>
        )}
      </section>

    </div>
  );
}
