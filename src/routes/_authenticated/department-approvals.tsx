import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RegistrationCard } from "@/components/RegistrationCard";
import { RequestChangesDialog } from "@/components/RequestChangesDialog";
import { DraftDecisionDialog } from "@/components/DraftDecisionDialog";
import { DraftFileLink } from "@/components/DraftFileLink";
import { FinalFileLink } from "@/components/FinalFileLink";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useDepartmentHead } from "@/hooks/useDepartmentHead";
import {
  approveByHeadOfDepartment,
  approveFinalByHead,
  canHeadRevertDraft,
  revertFinalHeadApproval,
  isAwaitingHod,
  isDraftStage,
  displayRegistrationStatus,
  registrationStatusLabel,
  revertDraftHeadDecision,
  revertHeadOfDepartmentApproval,
  specialtiesQuery,
  visibleRegistrationsQuery,
} from "@/lib/repository";



export const Route = createFileRoute("/_authenticated/department-approvals")({
  head: () => ({
    meta: [
      { title: "Department Approvals — MDH CPG" },
      {
        name: "description",
        content:
          "Heads of Department review and approve Clinical Practice Guidelines being developed within their department.",
      },
      { property: "og:title", content: "Department Approvals — MDH CPG" },
      {
        property: "og:description",
        content: "Review and approve guidelines under development in your department.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DepartmentApprovalsPage,
});

function DepartmentApprovalsPage() {
  const queryClient = useQueryClient();
  const { departments, isHead, loading } = useDepartmentHead();
  const { data: specialties = [] } = useQuery(specialtiesQuery);
  const { data: registrations = [] } = useQuery(visibleRegistrationsQuery);

  const headIds = new Set(departments.map((d) => d.specialty_id));
  const mine = registrations.filter((r) => r.department_ids.some((id) => headIds.has(id)));
  const headName = departments[0]?.name ?? "Head of Department";

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["guideline-registrations"] });


  async function approve(id: string) {
    try {
      await approveByHeadOfDepartment(id, headName);
      await queryClient.invalidateQueries({ queryKey: ["guideline-registrations"] });
      toast.success("Approved", {
        description:
          "The application now awaits registration by the CPG Committee. Coordinators, developers and the CPG team see the updated status immediately.",
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not approve this application.");
    }
  }

  async function revertApproval(id: string) {
    try {
      await revertHeadOfDepartmentApproval(id);
      await queryClient.invalidateQueries({ queryKey: ["guideline-registrations"] });
      toast.success("Approval reverted", {
        description: "The application is pending your approval again.",
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not revert this approval.");
    }
  }

  async function approveFinal(id: string) {
    try {
      await approveFinalByHead(id, headName);
      await refresh();
      toast.success("Final guideline approved", {
        description:
          "The CPG Committee can now submit this guideline for final publication. You can revert this approval later.",
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not approve the final guideline.");
    }
  }

  async function revertFinal(id: string) {
    try {
      await revertFinalHeadApproval(id);
      await refresh();
      toast.success("Final approval reverted", {
        description: "The final guideline is awaiting your approval again.",
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not revert this approval.");
    }
  }

  async function revertDraftDecision(id: string) {
    try {
      await revertDraftHeadDecision(id);
      await refresh();
      toast.success("Draft decision reverted", {
        description: "The draft is awaiting your review again.",
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not revert this decision.");
    }
  }


  if (loading) return <p className="text-sm text-muted-foreground">Loading…</p>;

  if (!isHead) {
    return (
      <div className="surface-card p-6">
        <h1 className="font-display text-2xl font-semibold tracking-tight">Department Approvals</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This page is available only to Heads of Department listed with the MDH CPG Committee.
        </p>
      </div>
    );
  }

  const departmentNames = departments
    .map((d) => specialties.find((s) => s.id === d.specialty_id)?.name)
    .filter(Boolean)
    .join(", ");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold tracking-tight">Department Approvals</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Guidelines being developed within your department{departmentNames ? `: ${departmentNames}` : ""}.
        </p>
      </div>

      <section className="surface-card space-y-4 p-5">
        {mine.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            There are no guideline registrations for your department at the moment.
          </p>
        ) : (
          <ul className="space-y-3">
            {mine.map((r) => (
              <RegistrationCard key={r.id} registration={r} specialties={specialties}>
                {isAwaitingHod(r.status) ? (
                  <>
                    <ConfirmDialog
                      trigger={<Button>Approve for development</Button>}
                      title="Approve this guideline?"
                      description="Once approved, the application moves to the CPG Committee for registration. You can revert your approval later while it still awaits CPG registration."
                      confirmLabel="Approve"
                      onConfirm={() => approve(r.id)}
                    />
                    <RequestChangesDialog
                      registration={r}
                      specialties={specialties}
                      requestedBy={headName}
                      onDone={() =>
                        queryClient.invalidateQueries({ queryKey: ["guideline-registrations"] })
                      }
                    />
                  </>
                ) : r.status === "pending_cpg" ? (
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="text-xs text-muted-foreground">
                      You have already approved this application.
                    </p>
                    <ConfirmDialog
                      trigger={
                        <Button variant="outline" size="sm">
                          <Undo2 className="mr-2 size-4" aria-hidden="true" />
                          Revert approval
                        </Button>
                      }
                      title="Revert your approval?"
                      description="The application will return to pending approval by the Head of Department. Coordinators, developers and the CPG team will see the updated status."
                      confirmLabel="Revert approval"
                      cancelLabel="Keep approval"
                      variant="destructive"
                      onConfirm={() => revertApproval(r.id)}
                    />
                  </div>
                ) : r.status === "draft_sent_to_hod" ? (
                  <div className="space-y-3">
                    <p className="text-xs font-medium text-orange-700">
                      The authors have submitted a draft of this guideline for your review.
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <DraftFileLink registration={r} />
                      <DraftDecisionDialog
                        registration={r}
                        specialties={specialties}
                        decidedBy={headName}
                        stage="hod"
                        decision="approve"
                        onDone={refresh}
                      />
                      <DraftDecisionDialog
                        registration={r}
                        specialties={specialties}
                        decidedBy={headName}
                        stage="hod"
                        decision="changes"
                        onDone={refresh}
                      />
                    </div>
                  </div>
                ) : r.status === "final_pending_hod" ? (
                  <div className="space-y-3">
                    <p className="text-xs font-medium text-orange-700">
                      The GDG has submitted the final revised guideline for your approval, following
                      the peer review process.
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <FinalFileLink registration={r} />
                      <ConfirmDialog
                        trigger={<Button>Approve final guideline</Button>}
                        title="Approve the final guideline?"
                        description={`Once approved, the CPG Committee may submit “${r.title}” for final publication. You can revert this approval afterwards.`}
                        confirmLabel="Approve final guideline"
                        onConfirm={() => approveFinal(r.id)}
                      />
                    </div>
                  </div>
                ) : r.status === "final_hod_approved" ? (
                  <div className="space-y-3">
                    <p className="text-xs text-muted-foreground">
                      You approved the final guideline
                      {r.final_hod_approved_at
                        ? ` on ${new Date(r.final_hod_approved_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}`
                        : ""}
                      . It is awaiting final publication by the CPG Committee.
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <FinalFileLink registration={r} />
                      <ConfirmDialog
                        trigger={
                          <Button variant="outline" size="sm">
                            <Undo2 className="mr-2 size-4" aria-hidden="true" />
                            Revert final approval
                          </Button>
                        }
                        title="Revert your final approval?"
                        description="The guideline returns to “Guideline Finalised, awaiting Approval from Head of Department” and the CPG Committee will not be able to publish it until you approve again."
                        confirmLabel="Revert approval"
                        cancelLabel="Keep approval"
                        variant="destructive"
                        onConfirm={() => revertFinal(r.id)}
                      />
                    </div>
                  </div>
                ) : isDraftStage(r.status) ? (
                  <div className="space-y-2">
                    <p className="text-xs text-muted-foreground">
                      {registrationStatusLabel(displayRegistrationStatus(r))}
                      {r.draft_changes_note ? " — changes requested:" : ""}
                    </p>
                    {r.draft_changes_note && (
                      <p className="whitespace-pre-line rounded-md bg-muted p-3 text-xs text-muted-foreground">
                        {r.draft_changes_note}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-2">
                      <DraftFileLink registration={r} />
                      {canHeadRevertDraft(r.status) && (
                        <ConfirmDialog
                          trigger={
                            <Button variant="outline" size="sm">
                              <Undo2 className="mr-2 size-4" aria-hidden="true" />
                              Revert decision
                            </Button>
                          }
                          title="Revert your draft decision?"
                          description="The draft will return to “Draft sent to Head of Department for Review” so you can decide again. The authors and the CPG Committee will see the updated status."
                          confirmLabel="Revert decision"
                          cancelLabel="Keep decision"
                          variant="destructive"
                          onConfirm={() => revertDraftDecision(r.id)}
                        />
                      )}
                    </div>
                  </div>

                ) : (

                  <p className="text-xs text-muted-foreground">
                    You have already approved this application.
                  </p>
                )}
              </RegistrationCard>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
