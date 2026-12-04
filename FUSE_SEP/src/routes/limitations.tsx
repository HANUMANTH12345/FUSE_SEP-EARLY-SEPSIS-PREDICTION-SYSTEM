import { createFileRoute } from "@tanstack/react-router";
import { AlertTriangle, Compass } from "lucide-react";
import { PageHeader, Notice, Stat, fmt } from "@/components/fs/ui";
import { seo } from "@/components/fs/seo";
import { federated, dataset, confusion } from "@/data/fuse-sep";
export const Route = createFileRoute("/limitations")({
  head: () => seo("Limitations", "Clinical, data and evaluation limitations of the FUSE-SEP research prototype and future research directions."),
  component: LimitationsPage,
});
const threshold = federated.threshold?.toFixed(2) ?? "—";
const sensitivity = fmt.pct(federated.metrics?.sensitivity);
const limitations = [
  ["Simulated hospital partitions", "The four hospital partitions are simulated from one dataset, not independently collected hospital cohorts."],
  ["Not clinically validated", "This system is an academic research prototype, not a clinically validated diagnostic product."],
  ["Limited sensitivity", `At threshold ${threshold}, sensitivity is ${sensitivity}. The selected model misses ${fmt.n(confusion.fn)} of ${fmt.n(dataset.testPositive)} positive test sequences.`],
  ["No external hospital validation", "External hospital validation has not been performed. Generalisation to new populations and care settings is unestablished."],
  ["Exploratory statistical findings", "AUPRC gains are statistically significant in two comparisons; AUROC gains are not. Statistical findings do not establish clinical significance."],
  ["No substitute for medical assessment", "Predictions must not be used as a substitute for medical assessment or as a basis for diagnosis or treatment."],
];
const future = [["External validation", "Evaluate performance on independently collected hospital cohorts."],["Larger multi-centre datasets", "Study population diversity and institution-level differences."],["Improved sensitivity", "Investigate operating points and strategies that reduce missed positives."],["Calibration evaluation", "Assess probability reliability and calibration across populations."],["Secure aggregation", "Evaluate privacy-preserving exchange and aggregation of model outputs."],["Real-world deployment evaluation", "Study reliability, governance and prospective workflow impact before clinical use."]];
function LimitationsPage() {
  return <>
    <PageHeader path="/limitations" title="Limitations & Future Research" description="Boundaries of the current experiment and priorities for further investigation." />
    <Notice tone="danger" title="Not for clinical decision-making">FUSE-SEP is not clinically validated. Do not use its results for medical diagnosis, treatment or as a replacement for professional assessment.</Notice>
    <div className="mt-5 grid gap-3 sm:grid-cols-3"><Stat label={`Sensitivity at threshold ${threshold}`} value={sensitivity} tone="warning" /><Stat label="Missed positive test sequences" value={`${fmt.n(confusion.fn)} / ${fmt.n(dataset.testPositive)}`} tone="danger" /><Stat label="External hospital validation" value="Not performed" tone="warning" /></div>
    <section className="mt-6"><h2 className="mb-4 flex items-center gap-2 text-base font-semibold"><AlertTriangle className="h-4 w-4 text-warning" />Current limitations</h2><div className="grid gap-x-6 md:grid-cols-2">{limitations.map(([t,d])=><article key={t} className="border-t border-border py-4"><h3 className="text-sm font-semibold">{t}</h3><p className="mt-1 text-sm text-muted-foreground">{d}</p></article>)}</div></section>
    <section className="mt-5"><h2 className="mb-4 flex items-center gap-2 text-base font-semibold"><Compass className="h-4 w-4 text-primary" />Future research directions</h2><div className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">{future.map(([t,d],i)=><article key={t} className="border-t border-border py-4"><div className="num mb-2 text-xs text-primary">0{i+1}</div><h3 className="text-sm font-semibold">{t}</h3><p className="mt-1 text-xs text-muted-foreground">{d}</p></article>)}</div></section>
  </>;
}