import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader, Panel, Notice } from "@/components/fs/ui";
import { ForestPlot } from "@/components/fs/forest";
import { seo } from "@/components/fs/seo";
import { bootstrap } from "@/data/fuse-sep";

export const Route = createFileRoute("/statistics")({
  head: () => seo("Statistical Analysis", "Paired bootstrap confidence intervals for AUROC and AUPRC differences between FUSE-SEP models."),
  component: StatsPage,
});

function StatsPage() {
  const [m, setM] = useState<"all" | "AUROC" | "AUPRC">("all");
  return (
    <>
      <PageHeader path="/statistics" title="Statistical Analysis" description="Paired bootstrap 95% confidence intervals for performance differences on the test set." />
      <Panel title="Bootstrap confidence intervals" subtitle="Interval excluding zero (highlighted) indicates a difference unlikely due to resampling variation"
        action={<Tabs value={m} onValueChange={(v) => setM(v as typeof m)}><TabsList><TabsTrigger value="all">All</TabsTrigger><TabsTrigger value="AUROC">AUROC</TabsTrigger><TabsTrigger value="AUPRC">AUPRC</TabsTrigger></TabsList></Tabs>}>
        <ForestPlot metric={m} />
      </Panel>
      <Panel className="mt-4" title="Summary table">
        <div className="overflow-x-auto"><table className="w-full text-sm">
          <thead className="text-left text-xs text-muted-foreground"><tr><th className="py-2">Comparison</th><th>Metric</th><th>Difference</th><th>95% CI</th><th>CI excludes 0</th></tr></thead>
          <tbody>{bootstrap.map((b) => (
            <tr key={b.pair + b.metric} className="border-t border-border"><td className="py-2">{b.pair}</td><td>{b.metric}</td><td className="num">+{b.diff.toFixed(5)}</td>
              <td className="num">[{b.lo.toFixed(5)}, {b.hi.toFixed(5)}]</td><td className={b.lo > 0 ? "text-primary" : "text-muted-foreground"}>{b.lo > 0 ? "Yes" : "No"}</td></tr>))}</tbody>
        </table></div>
      </Panel>
      <div className="mt-4"><Notice tone="info" title="Exploratory analysis">AUPRC improvements have intervals excluding zero; AUROC intervals include zero. These results do not establish clinical significance.</Notice></div>
    </>
  );
}
