import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { myRegistrationsQuery, specialtiesQuery } from "@/lib/repository";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, LogOut, Mail, Shield, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { splitName, useProfile } from "@/hooks/useProfile";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({
    meta: [
      { title: "User Profile — MDH CPG" },
      {
        name: "description",
        content: "View your profile and manage your session on the Mater Dei Hospital Clinical Practice Guidelines repository.",
      },
      { property: "og:title", content: "User Profile — MDH CPG" },
      {
        property: "og:description",
        content: "View your profile and manage your session on the MDH Clinical Practice Guidelines repository.",
      },
    ],
  }),
  component: ProfilePage,
});

const ROLES = [
  "Nurse",
  "Midwife",
  "Physiotherapist",
  "Allied Health Professional",
  "Doctor",
  "Pharmacist",
  "Other",
];

const DOCTOR_GRADES = ["FY", "BST", "HST", "RS", "Consultant", "Staff Grade"];

function ProfilePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = Route.useRouteContext();
  const { data: profile } = useProfile();
  const { data: registrations = [] } = useQuery(myRegistrationsQuery(user.id));
  const { data: specialties = [] } = useQuery(specialtiesQuery);
  const specialtyNames = new Map(specialties.map((s) => [s.id, s.name]));
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [role, setRole] = useState("");
  const [doctorGrade, setDoctorGrade] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!profile) return;
    const { firstName: f, lastName: l } = splitName(profile.full_name);
    setFirstName(f);
    setLastName(l);
    setRole(profile.profession ?? "");
    setDoctorGrade(profile.doctor_grade ?? "");
  }, [profile]);

  const fullName = [firstName.trim(), lastName.trim()].filter(Boolean).join(" ");

  function resetForm() {
    if (!profile) return;
    const { firstName: f, lastName: l } = splitName(profile.full_name);
    setFirstName(f);
    setLastName(l);
    setRole(profile.profession ?? "");
    setDoctorGrade(profile.doctor_grade ?? "");
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .upsert(
        {
          id: user.id,
          full_name: fullName || null,
          profession: role || null,
          doctor_grade: role === "Doctor" ? doctorGrade || null : null,
        },
        { onConflict: "id" }
      );
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["profile"] });
    toast.success("Profile updated.");
  }

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="space-y-6">
      <button
        onClick={() => navigate({ to: "/library" })}
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Back to library
      </button>

      <div>
        <h1 className="font-display text-3xl font-semibold tracking-tight">User Profile</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Your account details and session on the MDH Clinical Practice Guidelines Repository.
        </p>
      </div>

      <div className="surface-card space-y-4 p-5">
        <div className="flex items-center gap-4">
          <span className="flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <User className="size-7" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold">{fullName || user.email}</p>
            <p className="text-xs text-muted-foreground">{user.email}</p>
          </div>
        </div>

        <form onSubmit={saveProfile} className="space-y-4 border-t pt-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="first-name">First name</Label>
              <Input
                id="first-name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="last-name">Last name</Label>
              <Input
                id="last-name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="role">Role</Label>
            <select
              id="role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="h-9 w-full rounded-md border border-input bg-card px-3 text-sm"
            >
              <option value="">Not set</option>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          {role === "Doctor" && (
            <div className="space-y-2">
              <Label htmlFor="doctor-grade">Grade</Label>
              <select
                id="doctor-grade"
                value={doctorGrade}
                onChange={(e) => setDoctorGrade(e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-card px-3 text-sm"
              >
                <option value="">Not set</option>
                {DOCTOR_GRADES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="flex gap-2">
            <Button type="submit" disabled={saving}>
              Save changes
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={resetForm}
              disabled={saving}
            >
              Cancel
            </Button>
          </div>
        </form>

        <div className="space-y-3 border-t pt-4">
          <div className="flex items-start gap-3">
            <Mail className="mt-0.5 size-4 text-muted-foreground" />
            <div>
              <p className="text-sm font-medium">Email</p>
              <p className="text-sm text-muted-foreground">{user.email}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Shield className="mt-0.5 size-4 text-muted-foreground" />
            <div>
              <p className="text-sm font-medium">Authentication</p>
              <p className="text-sm text-muted-foreground">Signed in via MDH CPG authentication</p>
            </div>
          </div>
        </div>
      </div>

      <section className="surface-card space-y-4 p-5">
        <div>
          <h2 className="font-display text-xl font-semibold tracking-tight">My guideline registrations</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Applications you have submitted to the MDH CPG Committee.
          </p>
        </div>

        {registrations.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            You have not submitted any guideline registrations yet.
          </p>
        ) : (
          <ul className="space-y-3">
            {registrations.map((r) => (
              <li key={r.id} className="rounded-lg border p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium">{r.title}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Submitted {new Date(r.created_at).toLocaleDateString("en-GB")}
                    </p>
                  </div>
                  <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold capitalize text-secondary-foreground">
                    {r.status}
                  </span>
                </div>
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
                    <dd>{r.department_ids.map((id) => specialtyNames.get(id) ?? "—").join(", ")}</dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Button variant="outline" onClick={signOut} className="gap-2">
        <LogOut className="size-4" />
        Sign out
      </Button>
    </div>
  );
}
