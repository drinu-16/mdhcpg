import { createFileRoute } from "@tanstack/react-router";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQuery } from "@tanstack/react-query";
import { specialtiesQuery } from "@/lib/repository";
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

  const form = useForm<RegistrationForm>({
    resolver: zodResolver(registrationSchema),
    defaultValues: {
      title: "",
      coordinators: [""],
      developers: [""],
      departments: [""],
    },
  });

  const coordinatorsField = useFieldArray({ control: form.control, name: "coordinators" });
  const developersField = useFieldArray({ control: form.control, name: "developers" });
  const departmentsField = useFieldArray({ control: form.control, name: "departments" });

  function onSubmit(values: RegistrationForm) {
    toast.success("Registration submitted", {
      description: `"${values.title}" has been registered with the CPG Committee.`,
    });
    form.reset();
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
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Guideline Title</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter the guideline title" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormItem>
              <FormLabel>Guideline Coordinator(s)</FormLabel>
              <div className="space-y-2">
                {coordinatorsField.fields.map((field, index) => (
                  <FormField
                    key={field.id}
                    control={form.control}
                    name={`coordinators.${index}` as const}
                    render={({ field }) => (
                      <FormItem className="flex items-start gap-2">
                        <FormControl>
                          <Input placeholder="Enter the coordinator's name" {...field} className="flex-1" />
                        </FormControl>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => coordinatorsField.remove(index)}
                          disabled={coordinatorsField.fields.length <= 1}
                          aria-label="Remove coordinator"
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </FormItem>
                    )}
                  />
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => coordinatorsField.append("")}
                >
                  <Plus className="mr-2 size-4" />
                  Add Coordinator
                </Button>
              </div>
              <FormMessage />
            </FormItem>

            <FormItem>
              <FormLabel>Guideline Developer(s)</FormLabel>
              <div className="space-y-2">
                {developersField.fields.map((field, index) => (
                  <FormField
                    key={field.id}
                    control={form.control}
                    name={`developers.${index}` as const}
                    render={({ field }) => (
                      <FormItem className="flex items-start gap-2">
                        <FormControl>
                          <Input placeholder="Enter the developer's name" {...field} className="flex-1" />
                        </FormControl>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => developersField.remove(index)}
                          disabled={developersField.fields.length <= 1}
                          aria-label="Remove developer"
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </FormItem>
                    )}
                  />
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => developersField.append("")}
                >
                  <Plus className="mr-2 size-4" />
                  Add Developer
                </Button>
              </div>
              <FormMessage />
            </FormItem>

            <FormItem>
              <FormLabel>Department(s)</FormLabel>
              <div className="space-y-2">
                {departmentsField.fields.map((field, index) => (
                  <FormField
                    key={field.id}
                    control={form.control}
                    name={`departments.${index}` as const}
                    render={({ field }) => (
                      <FormItem className="flex items-start gap-2">
                        <FormControl>
                          <Select onValueChange={field.onChange} value={field.value}>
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
                        </FormControl>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => departmentsField.remove(index)}
                          disabled={departmentsField.fields.length <= 1}
                          aria-label="Remove department"
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </FormItem>
                    )}
                  />
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => departmentsField.append("")}
                >
                  <Plus className="mr-2 size-4" />
                  Add Department
                </Button>
              </div>
              <FormMessage />
            </FormItem>

            <div className="flex gap-3 pt-2">
              <Button type="submit" className="bg-primary text-primary-foreground hover:bg-primary/90">
                Submit Registration
              </Button>
              <Button type="button" variant="outline" onClick={() => form.reset()}>
                Clear
              </Button>
            </div>
          </form>
        </Form>
      </section>
    </div>
  );
}
