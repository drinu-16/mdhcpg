import { createFileRoute } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQuery } from "@tanstack/react-query";
import { specialtiesQuery } from "@/lib/repository";
import { toast } from "sonner";

const registrationSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, { message: "Guideline title must be at least 3 characters" })
    .max(200, { message: "Guideline title must be less than 200 characters" }),
  coordinator: z
    .string()
    .trim()
    .min(2, { message: "Coordinator name must be at least 2 characters" })
    .max(100, { message: "Coordinator name must be less than 100 characters" }),
  developer: z
    .string()
    .trim()
    .min(2, { message: "Developer name must be at least 2 characters" })
    .max(100, { message: "Developer name must be less than 100 characters" }),
  department: z.string({ required_error: "Please select a department" }).min(1, { message: "Please select a department" }),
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
      coordinator: "",
      developer: "",
      department: "",
    },
  });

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

            <FormField
              control={form.control}
              name="coordinator"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Guideline Coordinator</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter the coordinator's name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="developer"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Guideline Developer</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter the developer's name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="department"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Department</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a department" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {specialties.map((specialty) => (
                        <SelectItem key={specialty.id} value={specialty.id}>
                          {specialty.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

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
