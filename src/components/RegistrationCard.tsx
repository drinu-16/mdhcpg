"use client";

import { useState } from "react";
import { CheckCircle2, ChevronDown, Clock, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import type { GuidelineRegistration } from "@/lib/repository";
import { registrationStatusLabel } from "@/lib/repository";
import { getHeadOfDepartment } from "@/lib/heads-of-department";

type Specialty = { id: string; name: string; slug: string };

function statusTone(status: string) {
  if (status === "registered") return "bg-primary text-primary-foreground";
  if (status === "pending_cpg") return "bg-blue-100 text-blue-900";
  return "bg-orange-700 text-white";
}

function StatusIcon({ status }: { status: string }) {
  if (status === "registered") return <ShieldCheck className="size-3.5" />;
  if (status === "pending_cpg") return <CheckCircle2 className="size-3.5" />;
  return <Clock className="size-3.5" />;
}

export function RegistrationCard({
  registration: r,
  specialties,
  children,
}: {
  registration: GuidelineRegistration;
  specialties: Specialty[];
  children?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const byId = new Map(specialties.map((s) => [s.id, s]));

  return (
    <li className="rounded-lg border p-3">
      <Collapsible open={open} onOpenChange={setOpen}>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-medium text-sm leading-tight">{r.title}</p>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusTone(r.status)}`}
              >
                <StatusIcon status={r.status} />
                {registrationStatusLabel(r.status)}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Submitted {new Date(r.created_at).toLocaleDateString("en-GB")}
            </p>
          </div>
          <CollapsibleTrigger asChild>
            <Button variant="ghost" size="icon" className="size-7">
              <ChevronDown
                className={`size-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`}
              />
            </Button>
          </CollapsibleTrigger>
        </div>

        <CollapsibleContent>
          <dl className="mt-2 grid gap-2 text-sm">
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">Coordinator(s)</dt>
              <dd className="mt-0.5 space-y-0.5">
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
              <dd className="mt-0.5 space-y-0.5">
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
              <dd className="mt-0.5 space-y-0.5">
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
          </dl>

          {(r.hod_approved_at || r.cpg_approved_at) && (
            <ul className="mt-2 space-y-1 border-t pt-2 text-xs text-muted-foreground">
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
            </ul>
          )}

          {children && (
            <div className="mt-3 flex flex-wrap gap-2 border-t pt-3">{children}</div>
          )}
        </CollapsibleContent>
      </Collapsible>
    </li>
  );
}
