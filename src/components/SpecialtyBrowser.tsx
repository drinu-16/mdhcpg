import { useMemo, useState } from "react";
import { Activity, Ambulance, ArrowDownToLine, ArrowUpToLine, Baby, Bone, Brain, FolderOpen, HeartPulse, Layers, ScanLine, Search, Thermometer, X, type LucideIcon } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { GuidelineListItem } from "@/components/GuidelineListItem";
import { filterGroups, groupGuidelines, type CategoryIcon } from "@/lib/subspecialties";
import type { Guideline } from "@/lib/repository";

const icons: Record<CategoryIcon, LucideIcon> = { heart: HeartPulse, trauma: Bone, scan: ScanLine, baby: Baby, brain: Brain, thermometer: Thermometer, ambulance: Ambulance, activity: Activity, folder: FolderOpen };
const accents: Record<CategoryIcon, string> = { heart: "text-spec-2", trauma: "text-spec-3", scan: "text-spec-5", baby: "text-spec-7", brain: "text-spec-4", thermometer: "text-spec-8", ambulance: "text-spec-3", activity: "text-spec-1", folder: "text-primary" };

export function SpecialtyBrowser({ guidelines }: { guidelines: Guideline[] }) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState("all");
  const groups = useMemo(() => groupGuidelines(guidelines), [guidelines]);
  const visible = useMemo(() => filterGroups(groups, query, selected), [groups, query, selected]);
  const [expanded, setExpanded] = useState<string[]>(() => groups[0] ? [groups[0].name] : []);
  const count = visible.reduce((sum, group) => sum + group.guidelines.length, 0);

  function selectCategory(value: string) {
    setSelected(value);
    setExpanded(value === "all" ? groups[0] ? [groups[0].name] : [] : [value]);
  }

  function search(value: string) {
    setQuery(value);
    setExpanded(filterGroups(groups, value, selected).map((group) => group.name));
  }

  return (
    <div className="space-y-6">
      <div className="relative max-w-xl">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input aria-label="Search this specialty" placeholder="Find a guideline or subspecialty…" value={query} onChange={(event) => search(event.target.value)} className="h-11 bg-card pl-10 pr-11" />
        {query && <Button variant="ghost" size="icon" aria-label="Clear specialty search" className="absolute right-1 top-1/2 size-8 -translate-y-1/2" onClick={() => search("")}><X className="size-4" /></Button>}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-8">
        <aside className="min-w-0 lg:sticky lg:top-[10.5rem]" aria-label="Subspecialties">
          <h2 className="mb-3 text-xs font-sans font-semibold uppercase tracking-widest text-muted-foreground">Subspecialties</h2>
          <div className="lg:hidden">
            <Select value={selected} onValueChange={selectCategory}>
              <SelectTrigger aria-label="Choose subspecialty" className="h-auto min-h-11 bg-card [&>span]:whitespace-normal"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="all">All guidelines ({guidelines.length})</SelectItem>{groups.map((group) => <SelectItem key={group.name} value={group.name}>{group.name} ({group.guidelines.length})</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <nav className="hidden space-y-1 lg:block" aria-label="Browse subspecialties">
            <Button variant={selected === "all" ? "secondary" : "ghost"} className="h-auto min-h-11 w-full justify-start px-3 py-3 text-left" aria-pressed={selected === "all"} onClick={() => selectCategory("all")}>
              <Layers className="size-4 shrink-0 text-primary" /><span className="flex-1">All guidelines</span><span className="text-xs tabular-nums text-muted-foreground">{guidelines.length}</span>
            </Button>
            {groups.map((group) => {
              const Icon = icons[group.icon];
              return <Button key={group.name} variant={selected === group.name ? "secondary" : "ghost"} aria-pressed={selected === group.name} className="h-auto min-h-11 w-full justify-start gap-3 px-3 py-3 text-left" onClick={() => selectCategory(group.name)}><Icon className={`size-4 shrink-0 ${accents[group.icon]}`} /><span className="min-w-0 flex-1 whitespace-normal text-sm leading-relaxed">{group.name}</span><span className="text-xs tabular-nums text-muted-foreground">{group.guidelines.length}</span></Button>;
            })}
          </nav>
        </aside>

        <div className="min-w-0">
          <div className="mb-2 flex min-h-10 items-center justify-between gap-3 border-b border-border pb-3">
            <p role="status" className="text-sm text-muted-foreground">{count} guideline{count === 1 ? "" : "s"}<span className="mx-2 text-border">/</span>{visible.length} categor{visible.length === 1 ? "y" : "ies"}</p>
            <TooltipProvider><div className="flex shrink-0 gap-1">
              <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon" className="size-8" aria-label="Expand all categories" disabled={!visible.length} onClick={() => setExpanded(visible.map((group) => group.name))}><ArrowDownToLine className="size-4" /></Button></TooltipTrigger><TooltipContent>Expand all categories</TooltipContent></Tooltip>
              <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon" className="size-8" aria-label="Collapse all categories" disabled={!expanded.length} onClick={() => setExpanded([])}><ArrowUpToLine className="size-4" /></Button></TooltipTrigger><TooltipContent>Collapse all categories</TooltipContent></Tooltip>
            </div></TooltipProvider>
          </div>
          {visible.length === 0 ? <div className="space-y-3 py-12 text-center"><Search className="mx-auto size-6 text-muted-foreground" /><p className="text-sm text-muted-foreground">No guidelines match your search.</p><Button variant="outline" onClick={() => { setSelected("all"); setQuery(""); setExpanded(groups[0] ? [groups[0].name] : []); }}>Reset filters</Button></div> : (
            <Accordion type="multiple" value={expanded} onValueChange={setExpanded}>
              {visible.map((group) => {
                const Icon = icons[group.icon];
                return <AccordionItem key={group.name} value={group.name} className="border-border">
                  <AccordionTrigger className="gap-3 py-5 hover:no-underline">
                    <span className={`flex size-10 shrink-0 items-center justify-center rounded-md bg-surface ${accents[group.icon]}`}><Icon className="size-5" /></span>
                    <span className="min-w-0 flex-1 font-display text-base font-semibold leading-relaxed sm:text-lg">{group.name}</span>
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary text-xs tabular-nums text-secondary-foreground">{group.guidelines.length}</span>
                  </AccordionTrigger>
                  <AccordionContent className="space-y-3 pb-6 motion-reduce:animate-none">{group.guidelines.map((guideline) => <GuidelineListItem key={guideline.id} guideline={guideline} />)}</AccordionContent>
                </AccordionItem>;
              })}
            </Accordion>
          )}
        </div>
      </div>
    </div>
  );
}