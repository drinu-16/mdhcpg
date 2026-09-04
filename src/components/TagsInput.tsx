import { useState } from "react";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** Free-text keyword entry used to make a guideline easier to find after publication. */
export function TagsInput({
  tags,
  onChange,
  label = "Search Tags (keywords)",
  hint = "Add keywords such as conditions, drugs or abbreviations. These help colleagues find the guideline once it is published.",
}: {
  tags: string[];
  onChange: (tags: string[]) => void;
  label?: string;
  hint?: string;
}) {
  const [draft, setDraft] = useState("");

  function commit(value: string) {
    const parts = value
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    if (!parts.length) return;
    const next = [...tags];
    for (const part of parts) {
      if (!next.some((t) => t.toLowerCase() === part.toLowerCase())) next.push(part);
    }
    onChange(next);
    setDraft("");
  }

  return (
    <div className="space-y-2">
      <Label htmlFor="tag-input">{label}</Label>
      <p className="text-xs text-muted-foreground">{hint}</p>
      <div className="flex items-center gap-2">
        <Input
          id="tag-input"
          placeholder="e.g. sepsis, antibiotics, NEWS2"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              commit(draft);
            }
          }}
          onBlur={() => commit(draft)}
        />
        <Button type="button" variant="outline" size="sm" onClick={() => commit(draft)}>
          <Plus className="mr-1 size-4" />
          Add tag
        </Button>
      </div>
      {tags.length > 0 && (
        <ul className="flex flex-wrap gap-2 pt-1">
          {tags.map((tag) => (
            <li key={tag}>
              <span className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-xs font-medium">
                {tag}
                <button
                  type="button"
                  aria-label={`Remove tag ${tag}`}
                  onClick={() => onChange(tags.filter((t) => t !== tag))}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3" />
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
