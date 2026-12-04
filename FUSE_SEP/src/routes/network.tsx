import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, Panel, Notice, Unavailable, fmt } from "@/components/fs/ui";
import { seo } from "@/components/fs/seo";
import { hospitals, ARCHS, ARCH_PARAMS, localModels, dataset, federated } from "@/data/fuse-sep";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/network")({
  head: () => seo("Network Architecture", "Interactive federated architecture of four simulated hospital partitions and 16 local models."),
  component: NetworkPage,
});

type Sel = { kind: "hospital"; id: number } | { kind: "model"; id: string } | { kind: "ref" | "agg" | "targets" | "fed" };

const HY = (i: number) => 70 + i * 120;
const AGG = { x: 600, y: 250 };

function NetworkPage() {
  const [sel, setSel] = useState<Sel>({ kind: "agg" });
  const isSel = (s: Sel) => JSON.stringify(s) === JSON.stringify(sel);
  const node = (s: Sel) => ({ onClick: () => setSel(s), className: "cursor-pointer", role: "button", tabIndex: 0, onKeyDown: (e: React.KeyboardEvent) => e.key === "Enter" && setSel(s) });

  return (
    <>
      <PageHeader path="/network" title="Network Architecture" description="Four simulated hospital partitions each train four Distributed Local Intelligence Models. Their knowledge is aggregated on a shared reference dataset and transferred to a compact inference model." />
      <div className="mb-4"><Notice tone="warning" title="Simulated partitions">These are four simulated partitions of one dataset, not four independently collected hospitals.</Notice></div>

      <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
        <Panel title="Federated topology" subtitle="Click any node to inspect it">
          <div className="overflow-x-auto">
            <svg viewBox="0 0 1000 520" className="min-w-[720px] w-full">
              <defs>
                <marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="var(--primary)" /></marker>
              </defs>
              {hospitals.map((h, i) => (
                <path key={h.id} d={`M370 ${HY(i)} C 480 ${HY(i)}, 480 ${AGG.y}, ${AGG.x - 70} ${AGG.y}`} fill="none" stroke="var(--primary)" strokeOpacity={sel.kind === "hospital" && sel.id === h.id ? 0.9 : 0.3} strokeWidth={1.5} strokeDasharray="4 4">
                  <animate attributeName="stroke-dashoffset" from="16" to="0" dur="1.2s" repeatCount="indefinite" />
                </path>
              ))}
              <path d={`M${AGG.x} 95 L${AGG.x} ${AGG.y - 32}`} stroke="var(--teal)" strokeOpacity={0.6} markerEnd="url(#arr)" />
              <path d={`M${AGG.x + 70} ${AGG.y} L 735 ${AGG.y}`} stroke="var(--primary)" strokeOpacity={0.7} markerEnd="url(#arr)" />
              <path d={`M820 ${AGG.y + 30} L820 368`} stroke="var(--primary)" strokeOpacity={0.7} markerEnd="url(#arr)" />

              {hospitals.map((h, i) => {
                const s: Sel = { kind: "hospital", id: h.id };
                return (
                  <g key={h.id}>
                    <g {...node(s)}>
                      <rect x={20} y={HY(i) - 40} width={120} height={80} rx={6} fill="var(--card)" stroke={isSel(s) ? "var(--primary)" : "var(--border)"} strokeWidth={isSel(s) ? 2 : 1} />
                      <text x={80} y={HY(i) - 6} textAnchor="middle" fill="var(--foreground)" fontSize={14} fontWeight={600}>{h.name}</text>
                      <text x={80} y={HY(i) + 14} textAnchor="middle" fill="var(--muted-foreground)" fontSize={11}>{fmt.n(h.patients)} patients</text>
                    </g>
                    {ARCHS.map((a, j) => {
                      const ms: Sel = { kind: "model", id: `h${h.id}-${a.toLowerCase()}` };
                      const y = HY(i) - 45 + j * 24;
                      return (
                        <g key={a} {...node(ms)}>
                          <line x1={140} y1={HY(i)} x2={180} y2={y + 9} stroke="var(--border)" />
                          <rect x={180} y={y} width={190} height={19} rx={3} fill={isSel(ms) ? "var(--accent)" : "var(--secondary)"} stroke={isSel(ms) ? "var(--primary)" : "transparent"} />
                          <text x={190} y={y + 13} fill="var(--foreground)" fontSize={11}>{a}</text>
                          <text x={362} y={y + 13} textAnchor="end" fill="var(--muted-foreground)" fontSize={10} fontFamily="var(--font-mono)">{fmt.n(ARCH_PARAMS[a])}</text>
                        </g>
                      );
                    })}
                  </g>
                );
              })}

              <g {...node({ kind: "ref" })}>
                <rect x={AGG.x - 90} y={40} width={180} height={55} rx={6} fill="var(--card)" stroke={sel.kind === "ref" ? "var(--teal)" : "var(--border)"} strokeWidth={sel.kind === "ref" ? 2 : 1} />
                <text x={AGG.x} y={64} textAnchor="middle" fill="var(--teal)" fontSize={12} fontWeight={600}>Reference dataset</text>
                <text x={AGG.x} y={81} textAnchor="middle" fill="var(--muted-foreground)" fontSize={11}>{fmt.n(dataset.referenceSet)} sequences</text>
              </g>
              <g {...node({ kind: "agg" })}>
                <circle cx={AGG.x} cy={AGG.y} r={70} fill="var(--card)" stroke="var(--primary)" strokeWidth={sel.kind === "agg" ? 2.5 : 1.2} />
                <circle cx={AGG.x} cy={AGG.y} r={58} fill="none" stroke="var(--primary)" strokeOpacity={0.2} />
                <text x={AGG.x} y={AGG.y - 6} textAnchor="middle" fill="var(--foreground)" fontSize={12} fontWeight={600}>Collaborative</text>
                <text x={AGG.x} y={AGG.y + 10} textAnchor="middle" fill="var(--foreground)" fontSize={12} fontWeight={600}>Knowledge</text>
                <text x={AGG.x} y={AGG.y + 26} textAnchor="middle" fill="var(--foreground)" fontSize={12} fontWeight={600}>Aggregation</text>
              </g>
              <g {...node({ kind: "targets" })}>
                <rect x={740} y={AGG.y - 30} width={160} height={60} rx={6} fill="var(--card)" stroke={sel.kind === "targets" ? "var(--primary)" : "var(--border)"} strokeWidth={sel.kind === "targets" ? 2 : 1} />
                <text x={820} y={AGG.y - 5} textAnchor="middle" fill="var(--foreground)" fontSize={12} fontWeight={600}>Aggregated</text>
                <text x={820} y={AGG.y + 12} textAnchor="middle" fill="var(--foreground)" fontSize={12} fontWeight={600}>Probability Targets</text>
              </g>
              <g {...node({ kind: "fed" })}>
                <rect x={720} y={370} width={200} height={80} rx={6} fill="var(--card)" stroke="var(--primary)" strokeWidth={sel.kind === "fed" ? 2.5 : 1.2} />
                <text x={820} y={400} textAnchor="middle" fill="var(--primary)" fontSize={12} fontWeight={700}>Federated Compact</text>
                <text x={820} y={417} textAnchor="middle" fill="var(--primary)" fontSize={12} fontWeight={700}>Inference Model</text>
                <text x={820} y={436} textAnchor="middle" fill="var(--muted-foreground)" fontSize={10} fontFamily="var(--font-mono)">{fmt.n(federated.params)} params</text>
              </g>
            </svg>
          </div>
        </Panel>
        <Panel title="Node details"><Details sel={sel} /></Panel>
      </div>
    </>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return <div className="flex justify-between gap-3 border-b border-border py-2 text-sm last:border-0"><span className="text-muted-foreground">{k}</span><span className="num text-right">{v}</span></div>;
}

function Details({ sel }: { sel: Sel }) {
  if (sel.kind === "hospital") {
    const h = hospitals.find((x) => x.id === sel.id);
    if (!h) return <Unavailable label="Partition not found" />;
    return (<div><h3 className="mb-2 font-semibold">{h.name}</h3><p className="mb-3 text-xs text-muted-foreground">Simulated partition — trains four local architectures on its own patients only.</p>
      <Row k="Patients" v={fmt.n(h.patients)} /><Row k="Positive" v={h.positive} /><Row k="Negative" v={fmt.n(h.negative)} /><Row k="Prevalence" v={`${((h.positive / h.patients) * 100).toFixed(2)}%`} /><Row k="Local models" v="4" /></div>);
  }
  if (sel.kind === "model") {
    const m = localModels.find((x) => x.id === sel.id);
    if (!m) return <Unavailable label="Model not found" />;
    return (<div><h3 className="mb-2 font-semibold">{m.name}</h3><p className="mb-3 text-xs text-muted-foreground">Distributed Local Intelligence Model</p>
      <Row k="Architecture" v={m.arch} /><Row k="Partition" v={m.hospital} /><Row k="Parameters" v={fmt.n(m.params)} />
      <Row k="AUROC" v={m.metrics ? fmt.d(m.metrics.auroc) : <Unavailable />} /><Row k="AUPRC" v={m.metrics ? fmt.d(m.metrics.auprc) : <Unavailable />} /></div>);
  }
  const map = {
    ref: ["Reference dataset", "Shared set of sequences scored by every local model. Only predicted probabilities are exchanged.", [["Sequences", fmt.n(dataset.referenceSet)]]],
    agg: ["Collaborative Knowledge Aggregation", "Combines 16 local model predictions on the reference dataset into a single collaborative probability per sequence.", [["Inputs", "16 local models"], ["Partitions", "4"]]],
    targets: ["Aggregated Probability Targets", "Server-generated, prevalence-adjusted probabilities used as soft training targets for the compact model.", [["Targets", fmt.n(dataset.referenceSet)]]],
    fed: ["Federated Compact Inference Model", "Compact model trained via Collaborative Knowledge Transfer.", [["Parameters", fmt.n(federated.params)], ["AUROC", fmt.d(federated.metrics?.auroc)], ["AUPRC", fmt.d(federated.metrics?.auprc)], ["Threshold", fmt.d(federated.threshold, 2)]]],
  } as const;
  const [t, d, rows] = map[sel.kind];
  return <div><h3 className={cn("mb-2 font-semibold")}>{t}</h3><p className="mb-3 text-xs text-muted-foreground">{d}</p>{rows.map(([k, v]) => <Row key={k} k={k} v={v} />)}</div>;
}
