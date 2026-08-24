import { FileDown } from "lucide-react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Button } from "@/components/ui/button";

const TEMPLATES = [
  {
    label: "Guideline Template",
    file: "/documents/mdh-cpg-guideline-template.docx",
    name: "MDH-CPG-Guideline-Template.docx",
    description:
      "The Guideline Template (Word document) will be downloaded to your device. Use it as the basis for the main guideline document.",
  },
  {
    label: "Pathway Template",
    file: "/documents/mdh-cpg-pathway-template.docx",
    name: "MDH-CPG-Pathway-Template.docx",
    description:
      "The Pathway Template (Word document) will be downloaded to your device. Use it to build the quick-reference pathway accompanying your guideline.",
  },
];

function download(file: string, name: string) {
  const link = document.createElement("a");
  link.href = file;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export function TemplateDownloads() {
  return (
    <div className="flex flex-wrap gap-3">
      {TEMPLATES.map((t) => (
        <ConfirmDialog
          key={t.label}
          title={`Download ${t.label}?`}
          description={t.description}
          confirmLabel="Download"
          onConfirm={() => download(t.file, t.name)}
          trigger={
            <Button type="button" variant="outline">
              <FileDown className="size-4" />
              {t.label}
            </Button>
          }
        />
      ))}
    </div>
  );
}
