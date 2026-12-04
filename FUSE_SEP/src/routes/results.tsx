import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader, Panel, ConfusionMatrix, Notice, ResearchBadge, fmt, Unavailable } from "@/components/fs/ui";
import { ForestPlot } from "@/components/fs/forest";
import { seo } from "@/components/fs/seo";
import { primaryModels, federated, bestLocal, confusion, permutation, type Metrics, type Model } from "@/data/fuse-sep";
export const Route = createFileRoute("/results")({
  head: () => seo("Experimental Results", "Verified primary model metrics, confusion matrix, statistical comparisons and complexity results for FUSE-SEP."),
  component: ResultsPage,
});
const cols: [string,keyof Metrics][] = [["AUROC","auroc"],["AUPRC","auprc"],["Log loss","logLoss"],["Brier score","brier"],["Sensitivity","sensitivity"],["Specificity","specificity"],["Precision","precision"],["F1-score","f1"]];
function formatMetric(model: Model, key: keyof Metrics) {
  const value = model.metrics?.[key];
  if (value === undefined) return <Unavailable />;
  if (key === "sensitivity" || key === "specificity" || key === "precision") return fmt.pct(value);
  return fmt.d(value, key === "f1" ? 4 : model.id === "h3-mlp" ? 6 : 4);
}
function ResultsPage() {
  const [sort,setSort] = useState<keyof Metrics>("auroc");
  const [asc,setAsc] = useState(false);
  const models = [...primaryModels].sort((a,b) => ((a.metrics?.[sort] ?? -1) - (b.metrics?.[sort] ?? -1))*(asc?1:-1));
  const parameterReduction = (1 - federated.params / bestLocal.params) * 100;
  return <>
    <PageHeader path="/results" title="Experimental Results" description="Final primary test results from the research experiment."><ResearchBadge /></PageHeader>
    <Panel title="Primary model performance" subtitle="Independent test set · verified values only"><div className="overflow-x-auto"><table className="w-full text-sm"><thead className="text-left text-xs text-muted-foreground"><tr><th className="min-w-52 py-2 pr-3">Model</th>{cols.map(([label,key])=><th key={key} className="pr-3"><Button variant="ghost" size="sm" className="h-7 px-0 text-xs" onClick={()=>{setSort(key);setAsc(sort===key?!asc:false);}}>{label}<ArrowUpDown className="h-3 w-3" /></Button></th>)}</tr></thead><tbody>{models.map(m=><tr key={m.id} className="border-t border-border"><td className="py-3 pr-3 font-medium">{m.name}{m.artifact && <div className="mt-1 text-[11px] font-normal text-muted-foreground">{m.artifact}</div>}</td>{cols.map(([,key])=><td key={key} className="num pr-3">{formatMetric(m,key)}</td>)}</tr>)}</tbody></table></div>
      <p className="mt-3 text-xs text-muted-foreground">Sensitivity, specificity and precision are displayed as percentages; F1-score is a decimal. Metrics not loaded for a model remain unavailable.</p>
      <div className="mt-3"><Notice tone="info" title="Threshold interpretation">The Hospital 3 MLP uses a threshold of {bestLocal.threshold?.toFixed(2)}, whereas the compact inference models use a threshold of {federated.threshold?.toFixed(2)}. Threshold-dependent metrics should therefore be interpreted with this difference in mind.</Notice></div>
    </Panel>
    <div className="mt-4 grid gap-4 lg:grid-cols-2"><Panel title="Federated model · confusion matrix"><ConfusionMatrix {...confusion} /></Panel>
      <Panel title="Model complexity"><table className="w-full text-sm"><thead className="text-left text-xs text-muted-foreground"><tr><th className="py-2">Model</th><th>Parameters</th></tr></thead><tbody>{primaryModels.map(m=><tr key={m.id} className="border-t border-border"><td className="py-3 pr-3">{m.name}</td><td className="num">{fmt.n(m.params)}</td></tr>)}</tbody></table><p className="mt-4 text-sm text-primary">Approximately {parameterReduction.toFixed(1)}% fewer parameters than the best local MLP.</p></Panel></div>
    <section className="mt-5 border-t border-border pt-5"><div className="mb-4 flex items-center justify-between"><h2 className="text-base font-semibold">Statistical comparison</h2><Link to="/statistics" className="text-xs text-primary hover:underline">Full analysis</Link></div><ForestPlot metric="all" />
      <div className="mt-4 overflow-x-auto"><table className="w-full text-sm"><thead className="text-left text-xs text-muted-foreground"><tr><th className="py-2">Holm-adjusted permutation test</th><th>AUROC p</th><th>AUPRC p</th></tr></thead><tbody>{permutation.map(p=><tr key={p.pair} className="border-t border-border"><td className="py-2">{p.pair}</td><td className="num">{p.auroc.toFixed(1)}</td><td className="num">{p.auprc===1?"1.0":p.auprc.toFixed(4)}</td></tr>)}</tbody></table></div>
    </section>
    <div className="mt-5 grid gap-3 md:grid-cols-2"><Notice title="Key finding">The federated model achieves AUROC {fmt.d(federated.metrics?.auroc)} and AUPRC {fmt.d(federated.metrics?.auprc)}. AUPRC improvements over the baseline and Hospital 3 MLP are statistically significant at α = 0.05; AUROC gains are not.</Notice><Notice tone="warning" title="Curve data unavailable">Actual ROC and precision-recall coordinates have not been loaded. Prediction arrays are required to display valid curves.</Notice></div>
  </>;
}