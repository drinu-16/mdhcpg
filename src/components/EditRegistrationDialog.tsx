import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { updateRegistration, type GuidelineRegistration } from "@/lib/repository";
import { TagsInput } from "@/components/TagsInput";

type Specialty = { id: string; name: string; slug: string };
type Person = { name: string; email: string };

function toPeople(names: string[], emails: string[]): Person[] {
  const list = names.map((name, i) => ({ name, email: emails[i] ?? "" }));
  return list.length ? list : [{ name: "", email: "" }];
}

function PeopleField({
  label,
  people,
  setPeople,
}: {
  label: string;
  people: Person[];
  setPeople: (p: Person[]) => void;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {people.map((p, i) => (
        <div key={i} className="flex flex-wrap items-center gap-2">
          <Input
            className="min-w-40 flex-1"
            placeholder="Full name"
            value={p.name}
            onChange={(e) =>
              setPeople(people.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))
            }
          />
          <Input
            className="min-w-40 flex-1"
            type="email"
            placeholder="Email address"
            value={p.email}
            onChange={(e) =>
              setPeople(people.map((x, j) => (j === i ? { ...x, email: e.target.value } : x)))
            }
          />
          {people.length > 1 && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Remove ${label}`}
              onClick={() => setPeople(people.filter((_, j) => j !== i))}
            >
              <Trash2 className="size-4" />
            </Button>
          )}
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setPeople([...people, { name: "", email: "" }])}
      >
        <Plus className="mr-1 size-4" />
        Add
      </Button>
    </div>
  );
}

export function EditRegistrationDialog({
  registration: r,
  specialties,
  open,
  onOpenChange,
  onSaved,
  markRevised = false,
  title: dialogTitle = "Edit application",
  description = "CPG Committee members may correct the details of an outstanding application.",
}: {
  registration: GuidelineRegistration;
  specialties: Specialty[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void | Promise<unknown>;
  markRevised?: boolean;
  title?: string;
  description?: string;
}) {
  const [title, setTitle] = useState(r.title);
  const [coordinators, setCoordinators] = useState<Person[]>(
    toPeople(r.coordinators, r.coordinator_emails),
  );
  const [developers, setDevelopers] = useState<Person[]>(toPeople(r.developers, r.developer_emails));
  const [departments, setDepartments] = useState<string[]>(
    r.department_ids.length ? r.department_ids : [""],
  );
  const [tags, setTags] = useState<string[]>(r.tags ?? []);
  const [saving, setSaving] = useState(false);

  async function save() {
    const coord = coordinators.filter((p) => p.name.trim());
    const dev = developers.filter((p) => p.name.trim());
    const depts = departments.filter(Boolean);
    if (title.trim().length < 3 || !coord.length || !dev.length || !depts.length) {
      toast.error("A title, at least one coordinator, one developer and one department are required.");
      return;
    }
    setSaving(true);
    try {
      await updateRegistration(
        r.id,
        {
          title: title.trim(),
          coordinators: coord.map((p) => p.name.trim()),
          coordinator_emails: coord.map((p) => p.email.trim()),
          developers: dev.map((p) => p.name.trim()),
          developer_emails: dev.map((p) => p.email.trim()),
          department_ids: depts,
          tags,
        },
        { markRevised },
      );
      await onSaved();
      toast.success(
        markRevised ? "Revised submission sent for approval" : "Application updated",
        markRevised
          ? {
              description:
                "Your application is now marked “Revised Submission Pending Approval” for the Head of Department and the CPG Committee.",
            }
          : undefined,
      );
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update this application.");
    } finally {
      setSaving(false);
    }
  }


  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{dialogTitle}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>


        <div className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="edit-title">Guideline title</Label>
            <Input id="edit-title" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>

          <PeopleField label="Guideline Coordinator(s)" people={coordinators} setPeople={setCoordinators} />
          <PeopleField label="Guideline Developer(s)" people={developers} setPeople={setDevelopers} />

          <div className="space-y-2">
            <Label>Department(s)</Label>
            {departments.map((id, i) => (
              <div key={i} className="flex items-center gap-2">
                <Select
                  value={id}
                  onValueChange={(v) => setDepartments(departments.map((x, j) => (j === i ? v : x)))}
                >
                  <SelectTrigger className="flex-1">
                    <SelectValue placeholder="Select a department" />
                  </SelectTrigger>
                  <SelectContent>
                    {specialties.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {departments.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Remove department"
                    onClick={() => setDepartments(departments.filter((_, j) => j !== i))}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                )}
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setDepartments([...departments, ""])}
            >
              <Plus className="mr-1 size-4" />
              Add department
            </Button>
          </div>

          <TagsInput tags={tags} onChange={setTags} />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={save} disabled={saving}>
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
