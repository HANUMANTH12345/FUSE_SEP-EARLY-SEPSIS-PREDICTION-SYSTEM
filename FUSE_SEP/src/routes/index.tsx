import { createFileRoute, Link } from "@tanstack/react-router";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowRight, Network, FlaskConical, Stethoscope, Sigma } from "lucide-react";
import { PageHeader, Panel, Stat, ResearchBadge, ConfusionMatrix, MetricTip, fmt, chartTooltip, axis } from "@/components/fs/ui";
import { seo } from "@/components/fs/seo";
import { dataset, federated, confusion, hospitals, activity } from "@/data/fuse-sep";

export const Route = createFileRoute("/")({
  head: () => seo("Command Centre", "Overview of FUSE-SEP federated early sepsis prediction research results."),
  component: CommandCentre,
});

const splits = [
  { name: "Training", value: dataset.train, fill: "var(--chart-1)" },
  { name: "Validation", value: dataset.val, fill: "var(--chart-2)" },
  { name: "Test", value: dataset.test, fill: "var(--chart-3)" },
];
const shortcuts = [
  { to: "/network", label: "Network Architecture", icon: Network, d: "Explore the federated topology" },
  { to: "/laboratory", label: "Model Laboratory", icon: FlaskConical, d: "Compare models side by side" },
  { to: "/predict", label: "Prediction Studio", icon: Stethoscope, d: "Prepare a 12-step input sequence" },
  { to: "/statistics", label: "Statistical Analysis", icon: Sigma, d: "Bootstrap CIs and permutation tests" },
] as const;

function CommandCentre() {
  const m = federated.metrics;
  if (!m) return null;
  const perf: [string, string][] = [
    ["AUROC", fmt.d(m.auroc)], ["AUPRC", fmt.d(m.auprc)], ["Sensitivity", fmt.pct(m.sensitivity)], ["Specificity", fmt.pct(m.specificity)],
    ["Precision", fmt.pct(m.precision)], ["F1-score", fmt.d(m.f1)], ["Threshold", federated.threshold?.toFixed(2) ?? "—"], ["Parameters", fmt.n(federated.params)],
  ];
  return (
    <>
      <PageHeader path="/" title="Command Centre" description="Federated Unified System for Early Sepsis Prediction — research overview of the selected Federated Compact Inference Model.">
        <ResearchBadge />
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat label="Total patients" value={fmt.n(dataset.patients)} />
        <Stat label="Total sequences" value={fmt.n(dataset.sequences)} />
        <Stat label="Positive test cases" value={dataset.testPositive} tone="warning" hint={`Prevalence ${dataset.prevalence}%`} />
        <Stat label="Hospital partitions" value={dataset.partitions} hint="Simulated" />
        <Stat label="Models" value={dataset.localModels + dataset.compactModels} hint="16 local · 2 compact" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel className="lg:col-span-2 glow" title="Federated Compact Inference Model — test performance" subtitle="Independent test set · 2,704 sequences" action={<ResearchBadge>Experiment</ResearchBadge>}>
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-4">
            {perf.map(([k, v]) => (
              <div key={k} className="bg-card p-4">
                <div className="text-xs text-muted-foreground"><MetricTip label={k} /></div>
                <div className="num mt-1 text-xl font-semibold text-primary">{v}</div>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Test-set confusion matrix"><ConfusionMatrix {...confusion} /></Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel title="Dataset split" subtitle="Sequences per split">
          <div className="h-56">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={splits} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={2} stroke="none">
                  {splits.map((s) => <Cell key={s.name} fill={s.fill} />)}
                </Pie>
                <Tooltip {...chartTooltip} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap justify-center gap-4 text-xs">
            {splits.map((s) => <span key={s.name} className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: s.fill }} />{s.name} <span className="num text-muted-foreground">{fmt.n(s.value)}</span></span>)}
          </div>
        </Panel>
        <Panel title="Hospital partitions" subtitle="Training patients per simulated partition" action={<Link to="/hospitals" className="text-xs text-primary hover:underline">Details</Link>}>
          <div className="h-64">
            <ResponsiveContainer>
              <BarChart data={hospitals}>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis dataKey="name" {...axis} tickFormatter={(v) => v.replace("Hospital ", "H")} />
                <YAxis {...axis} />
                <Tooltip {...chartTooltip} />
                <Bar dataKey="negative" stackId="a" fill="var(--chart-2)" name="Negative" />
                <Bar dataKey="positive" stackId="a" fill="var(--chart-4)" name="Positive" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Recent research activity">
          <ul className="space-y-3">
            {activity.map((a) => (
              <li key={a.what} className="flex gap-3">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                <div><div className="text-sm">{a.what}</div><div className="text-[11px] text-muted-foreground">{a.tag}</div></div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {shortcuts.map((s) => (
          <Link key={s.to} to={s.to} className="panel group flex items-center gap-3 p-4 transition-colors hover:border-primary/40">
            <s.icon className="h-5 w-5 text-primary" />
            <div className="flex-1"><div className="text-sm font-medium">{s.label}</div><div className="text-xs text-muted-foreground">{s.d}</div></div>
            <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
          </Link>
        ))}
      </div>
    </>
  );
}
