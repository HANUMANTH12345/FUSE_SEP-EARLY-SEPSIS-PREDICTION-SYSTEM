import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader, Panel, Notice } from "@/components/fs/ui";
import { seo } from "@/components/fs/seo";
import { permutation } from "@/data/fuse-sep";

export const Route = createFileRoute("/significance")({
  head: () => seo("Significance Testing", "Paired permutation tests with Holm correction comparing FUSE-SEP models."),
  component: SigPage,
});

function SigPage() {
  const [alpha, setAlpha] = useState("0.05");
  const a = Number(alpha);
  const cell = (p: number) => (
    <td className="py-3"><span className="num">{p === 1 ? "1.0" : p.toFixed(4)}</span>
      <span className={`ml-2 rounded px-1.5 py-0.5 text-[11px] ${p < a ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"}`}>{p < a ? "Significant" : "Not significant"}</span></td>
  );
  return (
    <>
      <PageHeader path="/significance" title="Significance Testing" description="Paired permutation tests; p-values adjusted using the Holm method.">
        <div className="flex items-center gap-2 text-sm"><span className="text-muted-foreground">Significance level α</span>
          <Select value={alpha} onValueChange={setAlpha}><SelectTrigger className="w-24"><SelectValue /></SelectTrigger><SelectContent>
            {["0.01", "0.05", "0.10"].map((x) => <SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectContent></Select></div>
      </PageHeader>
      <Panel title="Holm-adjusted p-values">
        <div className="overflow-x-auto"><table className="w-full text-sm">
          <thead className="text-left text-xs text-muted-foreground"><tr><th className="py-2">Comparison</th><th>AUROC</th><th>AUPRC</th></tr></thead>
          <tbody>{permutation.map((p) => <tr key={p.pair} className="border-t border-border"><td className="py-3 pr-3">{p.pair}</td>{cell(p.auroc)}{cell(p.auprc)}</tr>)}</tbody>
        </table></div>
      </Panel>
      <div className="mt-4 grid gap-3 md:grid-cols-3">
        <Notice tone="info" title="AUPRC: significant">The federated model's AUPRC improvements over the baseline (p = 0.0042) and Hospital 3 MLP (p = 0.0155) are statistically significant at α = 0.05.</Notice>
        <Notice tone="warning" title="AUROC: not significant">No AUROC difference is statistically significant (all adjusted p = 1.0).</Notice>
        <Notice tone="warning" title="Exploratory only">Statistical significance does not establish clinical significance.</Notice>
      </div>
    </>
  );
}
