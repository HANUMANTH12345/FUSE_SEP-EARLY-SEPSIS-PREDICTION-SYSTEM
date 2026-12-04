import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpDown, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader, Panel, Unavailable, MetricTip, fmt } from "@/components/fs/ui";
import { seo } from "@/components/fs/seo";
import { allModels, type Model } from "@/data/fuse-sep";

export const Route = createFileRoute("/models")({
  head: () => seo("Model Catalogue", "All 18 FUSE-SEP models: 16 distributed local models and 2 compact inference models."),
  component: ModelsPage,
});

type Key = "name" | "params" | "auroc" | "auprc";
const val = (m: Model, k: Key) => (k === "name" ? m.name : k === "params" ? m.params : m.metrics?.[k] ?? -1);

function ModelsPage() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [arch, setArch] = useState("all");
  const [sort, setSort] = useState<{ k: Key; dir: 1 | -1 }>({ k: "name", dir: 1 });
  const rows = useMemo(() => allModels
    .filter((m) => (cat === "all" || m.category === cat) && (arch === "all" || m.arch === arch))
    .filter((m) => `${m.name} ${m.arch} ${m.hospital}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => { const x = val(a, sort.k), y = val(b, sort.k); return (x < y ? -1 : x > y ? 1 : 0) * sort.dir; }), [q, cat, arch, sort]);
  const th = (k: Key, label: string) => (
    <th className="py-2 pr-3"><button onClick={() => setSort({ k, dir: sort.k === k ? (-sort.dir as 1 | -1) : k === "name" ? 1 : -1 })} className="inline-flex items-center gap-1 hover:text-foreground">
      {k === "name" ? label : <MetricTip label={label} />}<ArrowUpDown className="h-3 w-3" /></button></th>
  );
  return (
    <>
      <PageHeader path="/models" title="Model Catalogue" description="16 Distributed Local Intelligence Models and 2 compact inference models." />
      <Panel>
        <div className="mb-4 flex flex-col gap-2 md:flex-row">
          <div className="relative flex-1"><Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search models, architectures, partitions…" className="pl-8" /></div>
          <Select value={cat} onValueChange={setCat}><SelectTrigger className="md:w-52"><SelectValue /></SelectTrigger><SelectContent>
            <SelectItem value="all">All categories</SelectItem><SelectItem value="Distributed Local">Distributed Local</SelectItem><SelectItem value="Compact Inference">Compact Inference</SelectItem></SelectContent></Select>
          <Select value={arch} onValueChange={setArch}><SelectTrigger className="md:w-44"><SelectValue /></SelectTrigger><SelectContent>
            <SelectItem value="all">All architectures</SelectItem>{["LSTM", "GRU", "CNN-LSTM", "MLP", "Compact"].map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent></Select>
        </div>
        <div className="mb-2 text-xs text-muted-foreground">{rows.length} of {allModels.length} models</div>
        {rows.length === 0 ? <div className="py-12 text-center text-sm text-muted-foreground">No models match your filters.</div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-muted-foreground"><tr>{th("name", "Model")}<th className="pr-3">Architecture</th><th className="pr-3">Partition</th><th className="pr-3">Category</th>{th("params", "Parameters")}{th("auroc", "AUROC")}{th("auprc", "AUPRC")}</tr></thead>
              <tbody>{rows.map((m) => (
                <tr key={m.id} className="border-t border-border hover:bg-muted/40">
                  <td className="py-2.5 pr-3 font-medium">{m.name}</td><td className="pr-3">{m.arch}</td><td className="pr-3 text-muted-foreground">{m.hospital}</td>
                  <td className="pr-3"><span className={m.category === "Compact Inference" ? "rounded bg-primary/10 px-1.5 py-0.5 text-xs text-primary" : "rounded bg-secondary px-1.5 py-0.5 text-xs"}>{m.category}</span></td>
                  <td className="num pr-3">{fmt.n(m.params)}</td>
                  <td className="num pr-3">{m.metrics ? fmt.d(m.metrics.auroc) : <Unavailable />}</td>
                  <td className="num pr-3">{m.metrics ? fmt.d(m.metrics.auprc) : <Unavailable />}</td>
                </tr>))}</tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}
