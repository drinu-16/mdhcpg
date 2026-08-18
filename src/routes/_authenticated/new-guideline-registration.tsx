import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { specialtiesQuery } from "@/lib/repository";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";

const registrationSchema = z.object({
  title: z
    .string()
    .min(3, { message: "Guideline title must be at least 3 characters" })
    .max(200, { message: "Guideline title must be less than 200 characters" }),
  coordinators: z
    .array(z.string().min(2, { message: "Name must be at least 2 characters" }).max(100, { message: "Name must be less than 100 characters" }))
    .min(1, { message: "At least one coordinator is required" }),
  developers: z
    .array(z.string().min(2, { message: "Name must be at least 2 characters" }).max(100, { message: "Name must be less than 100 characters" }))
    .min(1, { message: "At least one developer is required" }),
  departments: z
    .array(z.string().min(1, { message: "Please select a department" }))
    .min(1, { message: "At least one department is required" }),
});

type RegistrationForm = z.infer<typeof registrationSchema>;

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

function NewGuidelineRegistrationPage() {
  const { data: specialties = [] } = useQuery(specialtiesQuery);
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [coordinators, setCoordinators] = useState<string[]>([""]);
  const [developers, setDevelopers] = useState<string[]>([""]);
  const [departments, setDepartments] = useState<string[]>([""]);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof RegistrationForm, string>>>({});

  function updateArrayItem<T>(array: T[], index: number, value: T): T[] {
    return array.map((item, i) => (i === index ? value : item));
  }

  function removeArrayItem<T>(array: T[], index: number): T[] {
    return array.filter((_, i) => i !== index);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const result = registrationSchema.safeParse({
      title: title.trim(),
      coordinators: coordinators.map((c) => c.trim()),
      developers: developers.map((d) => d.trim()),
      departments,
    });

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
      user_id: user!.id,
      title: result.data.title,
      coordinators: result.data.coordinators,
      developers: result.data.developers,
      department_ids: result.data.departments,
    });
    setSubmitting(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["guideline-registrations"] });
    toast.success("Registration submitted", {
      description: `"${result.data.title}" has been registered with the CPG Committee. You can review it in your profile.`,
    });
    setTitle("");
    setCoordinators([""]);
    setDevelopers([""]);
    setDepartments([""]);
    navigate({ to: "/profile" });
  }

  return (
    <div className="space-y-8">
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

          <ArrayTextField
            label="Guideline Coordinator(s)"
            values={coordinators}
            onChange={setCoordinators}
            placeholder="Enter the coordinator's name"
            addLabel="Add Coordinator"
            error={errors.coordinators}
          />

          <ArrayTextField
            label="Guideline Developer(s)"
            values={developers}
            onChange={setDevelopers}
            placeholder="Enter the developer's name"
            addLabel="Add Developer"
            error={errors.developers}
          />

          <div className="space-y-2">
            <Label>Department(s)</Label>
            <div className="space-y-2">
              {departments.map((value, index) => (
                <div key={index} className="flex items-start gap-2">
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
              ))}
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

          <div className="flex gap-3 pt-2">
            <Button
              type="submit"
              disabled={submitting}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              {submitting ? "Submitting…" : "Submit Registration"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setTitle("");
                setCoordinators([""]);
                setDevelopers([""]);
                setDepartments([""]);
                setErrors({});
              }}
            >
              Clear
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}

function ArrayTextField({
  label,
  values,
  onChange,
  placeholder,
  addLabel,
  error,
}: {
  label: string;
  values: string[];
  onChange: (values: string[]) => void;
  placeholder: string;
  addLabel: string;
  error?: string | undefined;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <div className="space-y-2">
        {values.map((value, index) => (
          <div key={index} className="flex items-start gap-2">
            <Input
              placeholder={placeholder}
              value={value}
              onChange={(e) =>
                onChange(values.map((v, i) => (i === index ? e.target.value : v)))
              }
              className="flex-1"
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => onChange(values.filter((_, i) => i !== index))}
              disabled={values.length <= 1}
              aria-label={`Remove ${label.toLowerCase()}`}
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        ))}
        <Button type="button" variant="outline" size="sm" onClick={() => onChange([...values, ""])}>
          <Plus className="mr-2 size-4" />
          {addLabel}
        </Button>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
