import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { FileText, Search, Layers } from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { guidelinesQuery, matchesQuery, specialtiesQuery } from "@/lib/repository";

export function SearchDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const { data: guidelines = [] } = useQuery(guidelinesQuery);
  const { data: specialties = [] } = useQuery(specialtiesQuery);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        onOpenChange(!open);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  const results = useMemo(
    () => guidelines.filter((g) => matchesQuery(g, query)).slice(0, 12),
    [guidelines, query],
  );
  const specialtyResults = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return specialties.slice(0, 5);
    return specialties.filter((s) => s.name.toLowerCase().includes(needle)).slice(0, 5);
  }, [specialties, query]);

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange} shouldFilter={false}>
      <CommandInput
        placeholder="Search by keyword, condition, specialty or publisher…"
        value={query}
        onValueChange={setQuery}
      />
      <CommandList className="max-h-[60vh]">
        <CommandEmpty>No guidelines match that keyword.</CommandEmpty>
        {specialtyResults.length > 0 && (
          <CommandGroup heading="Specialties">
            {specialtyResults.map((s) => (
              <CommandItem
                key={s.id}
                value={s.slug}
                onSelect={() => {
                  onOpenChange(false);
                  navigate({ to: "/specialty/$slug", params: { slug: s.slug } });
                }}
              >
                <Layers className="size-4 text-muted-foreground" />
                {s.name}
              </CommandItem>
            ))}
          </CommandGroup>
        )}
        {results.length > 0 && (
          <CommandGroup heading="Guidelines">
            {results.map((g) => (
              <CommandItem
                key={g.id}
                value={g.id}
                onSelect={() => {
                  onOpenChange(false);
                  navigate({ to: "/search", search: { q: g.title } });
                }}
              >
                <FileText className="size-4 text-muted-foreground" />
                <span className="truncate">{g.title}</span>
                <span className="ml-auto shrink-0 text-xs text-muted-foreground">
                  {g.specialties?.name}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
        {query.trim() && (
          <CommandGroup heading="Full results">
            <CommandItem
              value="__all"
              onSelect={() => {
                onOpenChange(false);
                navigate({ to: "/search", search: { q: query } });
              }}
            >
              <Search className="size-4 text-muted-foreground" />
              See all results for “{query}”
            </CommandItem>
          </CommandGroup>
        )}
      </CommandList>
    </CommandDialog>
  );
}
