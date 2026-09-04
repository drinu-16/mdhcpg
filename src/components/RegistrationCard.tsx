"use client";

import { useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  Clock,
  MessageSquareWarning,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import type { GuidelineRegistration } from "@/lib/repository";
import { displayRegistrationStatus, registrationStatusLabel } from "@/lib/repository";
import { getHeadOfDepartment } from "@/lib/heads-of-department";

type Specialty = { id: string; name: string; slug: string };

function statusTone(status: string) {
  if (status === "registered") return "bg-primary text-primary-foreground";
  if (status === "pending_cpg") return "bg-blue-100 text-blue-900";
  if (status === "changes_requested") return "bg-amber-500 text-white";
  if (status === "revised_pending_hod") return "bg-sky-700 text-white";
  if (status === "draft_changes_requested" || status === "draft_cpg_changes_requested")
    return "bg-amber-500 text-white";
  if (status === "draft_pending_cpg") return "bg-blue-100 text-blue-900";
  if (status === "approved_for_peer_review") return "bg-emerald-700 text-white";
  if (status === "peer_review_finished") return "bg-teal-800 text-white";
  return "bg-orange-700 text-white";
}

function StatusIcon({ status }: { status: string }) {
  if (status === "registered") return <ShieldCheck className="size-3.5" />;
  if (status === "pending_cpg") return <CheckCircle2 className="size-3.5" />;
  if (status === "changes_requested") return <MessageSquareWarning className="size-3.5" />;
  if (status === "revised_pending_hod") return <RefreshCw className="size-3.5" />;
  if (status === "draft_changes_requested" || status === "draft_cpg_changes_requested")
    return <MessageSquareWarning className="size-3.5" />;
  if (status === "approved_for_peer_review") return <ShieldCheck className="size-3.5" />;
  if (status === "peer_review_finished") return <MessageSquareWarning className="size-3.5" />;
  if (status === "draft_pending_cpg") return <CheckCircle2 className="size-3.5" />;
  return <Clock className="size-3.5" />;
}


export function RegistrationCard({
  registration: r,
  specialties,
  children,
  showStatusTag = true,
}: {
  registration: GuidelineRegistration;
  specialties: Specialty[];
  children?: React.ReactNode;
  showStatusTag?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const shownStatus = displayRegistrationStatus(r);
  const byId = new Map(specialties.map((s) => [s.id, s]));

  return (
    <li className="rounded-lg border p-4">
      <Collapsible open={open} onOpenChange={setOpen}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-medium">{r.title}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Submitted {new Date(r.created_at).toLocaleDateString("en-GB")}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {showStatusTag && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${statusTone(shownStatus)}`}
              >
                <StatusIcon status={shownStatus} />
                {registrationStatusLabel(shownStatus)}
              </span>
            )}
            <CollapsibleTrigger asChild>
              <Button variant="ghost" size="icon" className="size-8">
                <ChevronDown
                  className={`size-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`}
                />
              </Button>
            </CollapsibleTrigger>
          </div>
        </div>

        <CollapsibleContent>
          <dl className="mt-3 grid gap-3 text-sm">
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">Coordinator(s)</dt>
              <dd className="mt-1 space-y-1">
                {r.coordinators.map((name, i) => (
                  <p key={i}>
                    {name}
                    {r.coordinator_emails[i] && (
                      <span className="text-muted-foreground"> — {r.coordinator_emails[i]}</span>
                    )}
                  </p>
                ))}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">Developer(s)</dt>
              <dd className="mt-1 space-y-1">
                {r.developers.map((name, i) => (
                  <p key={i}>
                    {name}
                    {r.developer_emails[i] && (
                      <span className="text-muted-foreground"> — {r.developer_emails[i]}</span>
                    )}
                  </p>
                ))}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">Department(s)</dt>
              <dd className="mt-1 space-y-1">
                {r.department_ids.map((id) => {
                  const s = byId.get(id);
                  const head = getHeadOfDepartment(s?.slug);
                  return (
                    <p key={id}>
                      {s?.name ?? "—"}
                      {head && <span className="text-muted-foreground"> — Head: {head}</span>}
                    </p>
                  );
                })}
              </dd>
            </div>
            {r.tags?.length > 0 && (
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                  Search Tags
                </dt>
                <dd className="mt-1 flex flex-wrap gap-2">
                  {r.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-muted px-3 py-1 text-xs font-medium"
                    >
                      {tag}
                    </span>
                  ))}
                </dd>
              </div>
            )}
          </dl>

          {(r.hod_approved_at ||
            r.cpg_approved_at ||
            r.draft_sent_at ||
            r.draft_hod_approved_at ||
            r.draft_cpg_approved_at ||
            r.draft_changes_at) && (
            <ul className="mt-3 space-y-1 border-t pt-3 text-xs text-muted-foreground">
              {r.hod_approved_at && (
                <li>
                  Approved by Head of Department{r.hod_approved_by ? ` (${r.hod_approved_by})` : ""} on{" "}
                  {new Date(r.hod_approved_at).toLocaleDateString("en-GB")}
                </li>
              )}
              {r.cpg_approved_at && (
                <li>
                  Registered with the CPG Committee on{" "}
                  {new Date(r.cpg_approved_at).toLocaleDateString("en-GB")}
                </li>
              )}
              {r.draft_sent_at && (
                <li>
                  Draft sent to Head of Department for review on{" "}
                  {new Date(r.draft_sent_at).toLocaleDateString("en-GB")}
                </li>
              )}
              {r.draft_hod_approved_at && (
                <li>
                  Draft approved by Head of Department
                  {r.draft_hod_approved_by ? ` (${r.draft_hod_approved_by})` : ""} on{" "}
                  {new Date(r.draft_hod_approved_at).toLocaleDateString("en-GB")}
                </li>
              )}
              {r.draft_changes_at && (
                <li>
                  Changes requested on the draft
                  {r.draft_changes_by ? ` by ${r.draft_changes_by}` : ""} on{" "}
                  {new Date(r.draft_changes_at).toLocaleDateString("en-GB")}
                </li>
              )}
              {r.draft_cpg_approved_at && (
                <li>
                  Approved for peer review by the CPG Committee on{" "}
                  {new Date(r.draft_cpg_approved_at).toLocaleDateString("en-GB")}
                </li>
              )}
            </ul>
          )}

          {children && (
            <div className="mt-4 flex flex-wrap gap-2 border-t pt-4">{children}</div>
          )}
        </CollapsibleContent>
      </Collapsible>
    </li>
  );
}
