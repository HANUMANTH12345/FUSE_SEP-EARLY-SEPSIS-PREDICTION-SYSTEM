import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader, Panel, Notice, Unavailable, fmt, chartTooltip, axis } from "@/components/fs/ui";
import { seo } from "@/components/fs/seo";
import { hospitals, localModels } from "@/data/fuse-sep";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/hospitals")({
  head: () => seo("Hospital Analytics", "Patient distribution and local model details across four simulated hospital partitions."),
  component: HospitalsPage,
});

function HospitalsPage() {
  const [active, setActive] = useState(1);
  const [metric, setMetric] = useState<"params" | "auroc" | "auprc">("params");
  const h = hospitals.find((x) => x.id === active);
  if (!h) return null;
  const models = localModels.filter((m) => m.hospital === h.name);
  const chartData = models.map((m) => ({ name: m.arch, value: metric === "params" ? m.params : m.metrics?.[metric] ?? null }));
  const missing = chartData.filter((d) => d.value === null).length;
  return (
    <>
      <PageHeader path="/hospitals" title="Hospital Analytics" description="Per-partition patient distribution and Distributed Local Intelligence Models." />
      <div className="mb-4"><Notice tone="warning" title="Simulated partitions">All four hospitals are simulated partitions of one dataset.</Notice></div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {hospitals.map((x) => (
          <button key={x.id} onClick={() => setActive(x.id)} className={cn("panel p-4 text-left transition-colors", active === x.id ? "glow border-primary/50" : "hover:border-primary/30")}>
            <div className="flex items-center justify-between"><span className="font-display font-semibold">{x.name}</span><span className="text-[11px] text-muted-foreground">4 models</span></div>
            <div className="num mt-2 text-2xl font-semibold">{fmt.n(x.patients)}</div>
            <div className="text-[11px] text-muted-foreground">patients</div>
            <div className="mt-3 flex h-1.5 overflow-hidden rounded-full bg-muted"><div className="bg-warning" style={{ width: `${(x.positive / x.patients) * 100}%` }} /></div>
            <div className="mt-2 flex justify-between text-xs"><span className="text-warning">{x.positive} positive</span><span className="text-muted-foreground">{fmt.n(x.negative)} negative</span></div>
          </button>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel title={`${h.name} — class distribution`} subtitle={`Prevalence ${((h.positive / h.patients) * 100).toFixed(2)}%`}>
          <div className="h-56">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={[{ name: "Positive", v: h.positive }, { name: "Negative", v: h.negative }]} dataKey="v" nameKey="name" innerRadius={55} outerRadius={85} stroke="none">
                  <Cell fill="var(--chart-4)" /><Cell fill="var(--chart-2)" />
                </Pie>
                <Tooltip {...chartTooltip} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel className="lg:col-span-2" title={`${h.name} — local model comparison`} action={
          <Tabs value={metric} onValueChange={(v) => setMetric(v as typeof metric)}><TabsList><TabsTrigger value="params">Parameters</TabsTrigger><TabsTrigger value="auroc">AUROC</TabsTrigger><TabsTrigger value="auprc">AUPRC</TabsTrigger></TabsList></Tabs>}>
          {missing === 4 ? (
            <div className="grid h-56 place-items-center rounded-md border border-dashed border-border text-center text-sm text-muted-foreground">
              <div><Unavailable label="Metrics not loaded" /><p className="mt-2 max-w-sm">{metric.toUpperCase()} values for {h.name} local models have not been loaded. They will appear once experiment outputs are connected.</p></div>
            </div>
          ) : (
            <div className="h-56">
              <ResponsiveContainer>
                <BarChart data={chartData}>
                  <CartesianGrid vertical={false} stroke="var(--border)" />
                  <XAxis dataKey="name" {...axis} /><YAxis {...axis} />
                  <Tooltip {...chartTooltip} />
                  <Bar dataKey="value" fill="var(--chart-1)" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
              {missing > 0 && <p className="text-[11px] text-muted-foreground">{missing} of 4 models have no loaded {metric.toUpperCase()} value and are omitted.</p>}
            </div>
          )}
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-muted-foreground"><tr><th className="py-2">Architecture</th><th>Parameters</th><th>AUROC</th><th>AUPRC</th></tr></thead>
              <tbody>{models.map((m) => (
                <tr key={m.id} className="border-t border-border"><td className="py-2">{m.arch}</td><td className="num">{fmt.n(m.params)}</td>
                  <td className="num">{m.metrics ? fmt.d(m.metrics.auroc) : <Unavailable />}</td><td className="num">{m.metrics ? fmt.d(m.metrics.auprc) : <Unavailable />}</td></tr>
              ))}</tbody>
            </table>
          </div>
        </Panel>
      </div>
    </>
  );
}
