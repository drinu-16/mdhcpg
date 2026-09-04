import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { specialtiesQuery } from "@/lib/repository";
import { getHeadOfDepartment } from "@/lib/heads-of-department";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ArrowLeft, Plus, Save, Trash2 } from "lucide-react";
import { TagsInput } from "@/components/TagsInput";

const personSchema = z.object({
  name: z
    .string()
    .min(2, { message: "Name must be at least 2 characters" })
    .max(100, { message: "Name must be less than 100 characters" }),
  email: z
    .string()
    .min(1, { message: "Email address is required" })
    .email({ message: "Please enter a valid email address" })
    .max(255, { message: "Email must be less than 255 characters" }),
});

const registrationSchema = z.object({
  title: z
    .string()
    .min(3, { message: "Guideline title must be at least 3 characters" })
    .max(200, { message: "Guideline title must be less than 200 characters" }),
  coordinators: z.array(personSchema).min(1, { message: "At least one coordinator is required" }),
  developers: z.array(personSchema).min(1, { message: "At least one developer is required" }),
  departments: z
    .array(z.string().min(1, { message: "Please select a department" }))
    .min(1, { message: "At least one department is required" }),
  tags: z
    .array(z.string().min(1).max(40, { message: "Tags must be less than 40 characters" }))
    .max(20, { message: "Please use no more than 20 tags" }),
});

type RegistrationForm = z.infer<typeof registrationSchema>;

type Person = { name: string; email: string };

export const Route = createFileRoute("/_authenticated/new-guideline-registration")({
  head: () => ({
    meta: [
      { title: "New Guideline Registration Form — MDH CPG" },
      {
        name: "description",
        content: "Register a new Clinical Practice Guideline with the MDH CPG Committee.",
      },
      { property: "og:title", content: "New Guideline Registration Form — MDH CPG" },
      {
        property: "og:description",
        content: "Register a new Clinical Practice Guideline with the MDH CPG Committee.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: NewGuidelineRegistrationPage,
});

const EMPTY_PERSON: Person = { name: "", email: "" };

const DRAFT_KEY = "mdh-cpg-registration-draft";

type Draft = {
  title: string;
  coordinators: Person[];
  developers: Person[];
  departments: string[];
  tags: string[];
  savedAt: string;
};

function NewGuidelineRegistrationPage() {
  const { data: specialties = [] } = useQuery(specialtiesQuery);
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [coordinators, setCoordinators] = useState<Person[]>([{ ...EMPTY_PERSON }]);
  const [developers, setDevelopers] = useState<Person[]>([{ ...EMPTY_PERSON }]);
  const [departments, setDepartments] = useState<string[]>([""]);
  const [tags, setTags] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof RegistrationForm, string>>>({});
  const [savedAt, setSavedAt] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const draft = JSON.parse(raw) as Draft;
      setTitle(draft.title ?? "");
      setCoordinators(draft.coordinators?.length ? draft.coordinators : [{ ...EMPTY_PERSON }]);
      setDevelopers(draft.developers?.length ? draft.developers : [{ ...EMPTY_PERSON }]);
      setDepartments(draft.departments?.length ? draft.departments : [""]);
      setTags(draft.tags ?? []);
      setSavedAt(draft.savedAt ?? null);
    } catch {
      /* ignore malformed drafts */
    }
  }, []);

  function resetForm() {
    setTitle("");
    setCoordinators([{ ...EMPTY_PERSON }]);
    setDevelopers([{ ...EMPTY_PERSON }]);
    setDepartments([""]);
    setTags([]);
    setErrors({});
  }

  function saveDraft() {
    const draft: Draft = {
      title,
      coordinators,
      developers,
      departments,
      tags,
      savedAt: new Date().toISOString(),
    };
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
      setSavedAt(draft.savedAt);
      toast.success("Registration saved", {
        description: "Your progress is saved on this device. You can return and submit it later.",
      });
    } catch {
      toast.error("Could not save your registration on this device.");
    }
  }

  function discardDraft() {
    try {
      window.localStorage.removeItem(DRAFT_KEY);
    } catch {
      /* ignore */
    }
    setSavedAt(null);
    resetForm();
    toast.success("Saved registration discarded");
  }



  function updateArrayItem<T>(array: T[], index: number, value: T): T[] {
    return array.map((item, i) => (i === index ? value : item));
  }

  function removeArrayItem<T>(array: T[], index: number): T[] {
    return array.filter((_, i) => i !== index);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const payload = {
      title: title.trim(),
      coordinators: coordinators.map((p) => ({ name: p.name.trim(), email: p.email.trim() })),
      developers: developers.map((p) => ({ name: p.name.trim(), email: p.email.trim() })),
      departments,
      tags,
    };
    const result = registrationSchema.safeParse(payload);

    if (!result.success) {
      const fieldErrors: Partial<Record<keyof RegistrationForm, string>> = {};
      for (const issue of result.error.issues) {
        const key = issue.path[0] as keyof RegistrationForm;
        if (!fieldErrors[key]) {
          fieldErrors[key] = issue.message;
        }
      }
      setErrors(fieldErrors);
      toast.error("Please complete all required fields before submitting.");
      return;
    }

    setErrors({});
    setSubmitting(true);
    const { error } = await supabase.from("guideline_registrations").insert({
      user_id: user.id,
      title: result.data.title,
      coordinators: result.data.coordinators.map((p) => p.name),
      coordinator_emails: result.data.coordinators.map((p) => p.email),
      developers: result.data.developers.map((p) => p.name),
      developer_emails: result.data.developers.map((p) => p.email),
      department_ids: result.data.departments,
      tags: result.data.tags,
    } as any);
    setSubmitting(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["guideline-registrations"] });
    toast.success("Registration submitted", {
      description: `"${result.data.title}" has been registered with the CPG Committee. You can review it in your profile.`,
    });
    resetForm();
    try {
      window.localStorage.removeItem(DRAFT_KEY);
    } catch {
      /* ignore */
    }
    setSavedAt(null);
    navigate({ to: "/profile" });
  }

  return (
    <div className="space-y-8">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link to="/create-guideline">
            <ArrowLeft className="mr-2 size-4" />
            Back to Guideline Development Process
          </Link>
        </Button>
      </div>

      <section className="surface-card overflow-hidden">
        <div className="bg-primary px-6 py-8 text-primary-foreground sm:px-8 sm:py-10">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] opacity-70">
            Mater Dei Hospital
          </p>
          <h1 className="mt-3 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
            New Guideline Registration Form
          </h1>
          <p className="mt-2 max-w-2xl text-sm opacity-80">
            Complete the form below to register your intended Guideline with the CPG Committee
          </p>
        </div>
      </section>

      <section className="surface-card p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="title">Guideline Title</Label>
            <Input
              id="title"
              placeholder="Enter the guideline title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            {errors.title && <p className="text-sm text-red-600">{errors.title}</p>}
          </div>

          <PersonArrayField
            label="Guideline Coordinator(s)"
            values={coordinators}
            onChange={setCoordinators}
            namePlaceholder="Enter the coordinator's name"
            emailPlaceholder="Enter the coordinator's email address"
            addLabel="Add Coordinator"
            error={errors.coordinators}
          />

          <PersonArrayField
            label="Guideline Developer(s)"
            values={developers}
            onChange={setDevelopers}
            namePlaceholder="Enter the developer's name"
            emailPlaceholder="Enter the developer's email address"
            addLabel="Add Developer"
            error={errors.developers}
          />

          <div className="space-y-2">
            <Label>Department(s)</Label>
            <div className="space-y-2">
              {departments.map((value, index) => {
                const selected = specialties.find((s) => s.id === value);
                const head = getHeadOfDepartment(selected?.slug);
                return (
                  <div key={index} className="space-y-2">
                    <div className="flex items-start gap-2">
                      <Select
                        value={value}
                        onValueChange={(newValue) =>
                          setDepartments(updateArrayItem(departments, index, newValue))
                        }
                      >
                        <SelectTrigger className="flex-1">
                          <SelectValue placeholder="Select a department" />
                        </SelectTrigger>
                        <SelectContent>
                          {specialties.map((specialty) => (
                            <SelectItem key={specialty.id} value={specialty.id}>
                              {specialty.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => setDepartments(removeArrayItem(departments, index))}
                        disabled={departments.length <= 1}
                        aria-label="Remove department"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                    {head && (
                      <p className="rounded-md border border-border bg-muted/50 px-3 py-2 text-sm text-muted-foreground">
                        {head} will be automatically notified for approval following submission of
                        this application.
                      </p>
                    )}
                  </div>
                );
              })}


              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setDepartments([...departments, ""])}
              >
                <Plus className="mr-2 size-4" />
                Add Department
              </Button>
            </div>
            {errors.departments && <p className="text-sm text-red-600">{errors.departments}</p>}
          </div>

          <div className="space-y-2">
            <TagsInput tags={tags} onChange={setTags} />
            {errors.tags && <p className="text-sm text-red-600">{errors.tags}</p>}
          </div>

          <div className="space-y-3 pt-2">
            <div className="flex flex-wrap gap-3">
              <Button
                type="submit"
                disabled={submitting}
                className="bg-primary text-primary-foreground hover:bg-primary/90"
              >
                {submitting ? "Submitting…" : "Submit Registration"}
              </Button>
              <Button type="button" variant="outline" onClick={saveDraft}>
                <Save className="mr-2 size-4" />
                Save for later
              </Button>
              <Button type="button" variant="outline" onClick={resetForm}>
                Clear
              </Button>
            </div>
            {savedAt && (
              <p className="text-sm text-muted-foreground">
                Saved on this device on{" "}
                {new Date(savedAt).toLocaleString(undefined, {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
                .{" "}
                <button
                  type="button"
                  onClick={discardDraft}
                  className="underline underline-offset-2 hover:text-foreground"
                >
                  Discard saved registration
                </button>
              </p>
            )}
          </div>
        </form>
      </section>
    </div>
  );
}

function PersonArrayField({
  label,
  values,
  onChange,
  namePlaceholder,
  emailPlaceholder,
  addLabel,
  error,
}: {
  label: string;
  values: Person[];
  onChange: (values: Person[]) => void;
  namePlaceholder: string;
  emailPlaceholder: string;
  addLabel: string;
  error?: string | undefined;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <div className="space-y-3">
        {values.map((person, index) => (
          <div key={index} className="flex items-start gap-2">
            <div className="flex flex-1 flex-col gap-2">
              <Input
                placeholder={namePlaceholder}
                value={person.name}
                onChange={(e) =>
                  onChange(
                    values.map((p, i) =>
                      i === index ? { ...p, name: e.target.value } : p
                    )
                  )
                }
              />
              <Input
                type="email"
                placeholder={emailPlaceholder}
                value={person.email}
                onChange={(e) =>
                  onChange(
                    values.map((p, i) =>
                      i === index ? { ...p, email: e.target.value } : p
                    )
                  )
                }
              />
            </div>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="mt-0 shrink-0"
              onClick={() => onChange(values.filter((_, i) => i !== index))}
              disabled={values.length <= 1}
              aria-label={`Remove ${label.toLowerCase()}`}
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onChange([...values, { ...EMPTY_PERSON }])}
        >
          <Plus className="mr-2 size-4" />
          {addLabel}
        </Button>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
