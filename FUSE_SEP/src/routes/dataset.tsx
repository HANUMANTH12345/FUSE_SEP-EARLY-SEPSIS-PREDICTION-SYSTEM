import { createFileRoute } from "@tanstack/react-router";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Database, HeartPulse } from "lucide-react";
import { PageHeader, Panel, Stat, Notice, fmt, axis, chartTooltip } from "@/components/fs/ui";
import { seo } from "@/components/fs/seo";
import { dataset, FEATURES } from "@/data/fuse-sep";

export const Route = createFileRoute("/dataset")({
  head: () => seo("Dataset Explorer", "Aggregate dataset statistics, physiological features and sequence construction for FUSE-SEP research."),
  component: DatasetPage,
});
const splits = [{ name: "Training", sequences: dataset.train }, { name: "Validation", sequences: dataset.val }, { name: "Test", sequences: dataset.test }];
const classes = [{ name: "Positive", value: dataset.testPositive }, { name: "Negative", value: dataset.test - dataset.testPositive }];
const featureNames = { HR: "Heart rate", O2Sat: "Oxygen saturation", SBP: "Systolic blood pressure", MAP: "Mean arterial pressure", Resp: "Respiratory rate" };
function DatasetPage() {
  return <>
    <PageHeader path="/dataset" title="Dataset Explorer" description="Aggregate research data only. Individual patient records and identifiers are not exposed." />
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Stat label="Unique patients" value={fmt.n(dataset.patients)} /><Stat label="Cleaned rows" value={fmt.n(dataset.cleanedRows)} hint={`${dataset.columns} columns`} />
      <Stat label="Selected features" value={dataset.features} tone="primary" /><Stat label="Sequence length" value={dataset.seqLen} hint="Consecutive observations" />
    </div>
    <section className="mt-6"><h2 className="mb-3 flex items-center gap-2 text-base font-semibold"><HeartPulse className="h-4 w-4 text-primary" />Selected physiological features</h2>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">{FEATURES.map(f => <div key={f} className="rounded-md border border-border p-4"><div className="num text-xl text-primary">{f}</div><div className="mt-1 text-xs text-muted-foreground">{featureNames[f]}</div></div>)}</div>
    </section>
    <div className="mt-5 grid gap-4 lg:grid-cols-2">
      <Panel title="Sequence split distribution" subtitle={`${fmt.n(dataset.sequences)} total sequences`}><div className="h-64"><ResponsiveContainer><BarChart data={splits}><CartesianGrid vertical={false} stroke="var(--border)" /><XAxis {...axis} dataKey="name" /><YAxis {...axis} /><Tooltip {...chartTooltip} /><Bar dataKey="sequences" fill="var(--primary)" radius={[3,3,0,0]} /></BarChart></ResponsiveContainer></div>
        <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">{splits.map(s => <span key={s.name}>{s.name}: <span className="num text-foreground">{fmt.n(s.sequences)}</span></span>)}</div>
      </Panel>
      <Panel title="Test-set class distribution" subtitle={`${fmt.n(dataset.test)} sequences · prevalence ${dataset.prevalence.toFixed(2)}%`}><div className="h-64"><ResponsiveContainer><PieChart><Pie data={classes} nameKey="name" dataKey="value" innerRadius={60} outerRadius={90} stroke="none"><Cell fill="var(--warning)" /><Cell fill="var(--electric)" /></Pie><Tooltip {...chartTooltip} /></PieChart></ResponsiveContainer></div><div className="flex justify-center gap-5 text-xs"><span className="text-warning">{fmt.n(dataset.testPositive)} positive</span><span className="text-muted-foreground">{fmt.n(dataset.test - dataset.testPositive)} negative</span></div></Panel>
    </div>
    <section className="mt-6 border-t border-border pt-5"><h2 className="mb-3 flex items-center gap-2 text-base font-semibold"><Database className="h-4 w-4 text-primary" />Preparation & sequence construction</h2>
      <ol className="grid gap-4 md:grid-cols-4">{[["Clean dataset", `${fmt.n(dataset.cleanedRows)} rows and ${dataset.columns} cleaned columns; detailed cleaning configuration has not been loaded.`], ["Select features", `Retain ${FEATURES.join(", ")} for the inference input, in that order.`], ["Partition by patient", "Separate training, validation and test cohorts at patient level."], ["Construct sequences", `Positive: use the ${dataset.seqLen} observations immediately before each eligible patient's first positive SepsisLabel, excluding onset; include only if all ${dataset.seqLen} are available. Negative: use the first ${dataset.seqLen} observations. One sequence per patient; shape ${dataset.seqLen} observations × ${dataset.features} features, ordered ${FEATURES.join(", ")}.`]].map(([t,d],i) => <li key={t}><div className="num mb-2 text-xs text-primary">0{i+1}</div><h3 className="text-sm font-medium">{t}</h3><p className="mt-1 text-xs text-muted-foreground">{d}</p></li>)}</ol>
    </section>
    <div className="mt-5"><Notice title="Distribution availability">Positive and negative counts for the full dataset and validation split have not been loaded. Only verified test-set and hospital-partition counts are shown.</Notice></div>
  </>;
}