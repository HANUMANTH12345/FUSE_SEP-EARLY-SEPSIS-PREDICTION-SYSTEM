import { createFileRoute } from "@tanstack/react-router";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PageHeader, Panel, Stat, Notice, MetricTip, fmt, chartTooltip, axis } from "@/components/fs/ui";
import { seo } from "@/components/fs/seo";
import { federated, baseline, bestLocal } from "@/data/fuse-sep";

export const Route = createFileRoute("/intelligence")({
  head: () => seo("Model Intelligence", "Detailed comparison of the federated, baseline and best local sepsis prediction models."),
  component: IntelPage,
});

const models = [
  { m: federated, label: "Federated Compact Inference Model", tag: "Selected" },
  { m: baseline, label: "Independent Baseline Inference Model", tag: "Baseline" },
  { m: bestLocal, label: "Best Distributed Local Intelligence Model", tag: "Hospital 3 MLP" },
];

function IntelPage() {
  const fm = federated.metrics, bm = baseline.metrics, lm = bestLocal.metrics;
  if (!fm || !bm || !lm) return null;
  const reduction = (1 - federated.params / bestLocal.params) * 100;
  const chart = [
    { metric: "AUROC", Federated: fm.auroc, Baseline: bm.auroc, "H3 MLP": lm.auroc },
    { metric: "AUPRC", Federated: fm.auprc, Baseline: bm.auprc, "H3 MLP": lm.auprc },
  ];
  return (
    <>
      <PageHeader path="/intelligence" title="Model Intelligence" description="Performance and complexity of the three primary models." />
      <div className="grid gap-3 md:grid-cols-3">
        {models.map(({ m, label, tag }, i) => (
          <div key={m.id} className={i === 0 ? "panel glow p-4" : "panel p-4"}>
            <div className="text-[11px] uppercase tracking-wider text-primary">{tag}</div>
            <div className="mt-1 font-display font-semibold">{label}</div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-sm">
              <div><div className="text-[11px] text-muted-foreground"><MetricTip label="AUROC" /></div><div className="num">{fmt.d(m.metrics?.auroc)}</div></div>
              <div><div className="text-[11px] text-muted-foreground"><MetricTip label="AUPRC" /></div><div className="num">{fmt.d(m.metrics?.auprc)}</div></div>
              <div><div className="text-[11px] text-muted-foreground"><MetricTip label="Parameters" /></div><div className="num">{fmt.n(m.params)}</div></div>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Parameter reduction vs H3 MLP" value={`${reduction.toFixed(1)}%`} tone="primary" hint={`${fmt.n(federated.params)} vs ${fmt.n(bestLocal.params)}`} />
        <Stat label="AUROC Δ vs baseline" value={`+${(fm.auroc - bm.auroc).toFixed(4)}`} hint="Not significant" />
        <Stat label="AUPRC Δ vs baseline" value={`+${(fm.auprc - bm.auprc).toFixed(4)}`} tone="primary" hint="Significant (adj. p = 0.0042)" />
        <Stat label="AUPRC Δ vs H3 MLP" value={`+${(fm.auprc - lm.auprc).toFixed(4)}`} tone="primary" hint="Significant (adj. p = 0.0155)" />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Discrimination comparison">
          <div className="h-64">
            <ResponsiveContainer>
              <BarChart data={chart}>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis dataKey="metric" {...axis} /><YAxis {...axis} domain={[0, 1]} />
                <Tooltip {...chartTooltip} /><Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Federated" fill="var(--chart-1)" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Baseline" fill="var(--chart-2)" radius={[3, 3, 0, 0]} />
                <Bar dataKey="H3 MLP" fill="var(--chart-3)" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Interpretation">
          <ul className="space-y-3 text-sm text-muted-foreground">
            <li>The Federated Compact Inference Model achieves the highest AUROC ({fmt.d(fm.auroc)}) and AUPRC ({fmt.d(fm.auprc)}) of the three primary models.</li>
            <li>It uses approximately <span className="text-primary">{reduction.toFixed(1)}% fewer parameters</span> than the best local MLP ({fmt.n(federated.params)} vs {fmt.n(bestLocal.params)}).</li>
            <li>AUPRC gains over the baseline and the best local model are statistically significant after Holm correction.</li>
            <li>AUROC differences are small and <span className="text-foreground">not statistically significant</span>.</li>
            <li>Probability quality also improves: log loss {fmt.d(fm.logLoss)} and Brier score {fmt.d(fm.brier)}, the lowest of the three.</li>
          </ul>
          <div className="mt-4"><Notice tone="warning" title="Exploratory findings">Results come from simulated partitions of one dataset and do not establish clinical significance.</Notice></div>
        </Panel>
      </div>
    </>
  );
}
