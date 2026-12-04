import { bootstrap } from "@/data/fuse-sep";
export function ForestPlot({ metric }: { metric: "AUROC" | "AUPRC" | "all" }) {
  const rows = bootstrap.filter((b) => metric === "all" || b.metric === metric);
  const min = -0.05, max = 0.18, pos = (v: number) => `${((v - min) / (max - min)) * 100}%`;
  return (
    <div className="space-y-4">
      {rows.map((r) => {
        const sig = r.lo > 0;
        return (
          <div key={r.pair + r.metric} className="grid items-center gap-3 md:grid-cols-[240px_1fr_150px]">
            <div className="text-sm"><div>{r.pair}</div><div className="text-xs text-muted-foreground">{r.metric} difference</div></div>
            <div className="relative h-8 rounded bg-muted/40">
              <div className="absolute inset-y-0 w-px bg-muted-foreground/60" style={{ left: pos(0) }} />
              <div className={`absolute top-1/2 h-1 -translate-y-1/2 rounded ${sig ? "bg-primary" : "bg-muted-foreground"}`} style={{ left: pos(r.lo), width: `calc(${pos(r.hi)} - ${pos(r.lo)})` }} />
              <div className={`absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full ${sig ? "bg-primary" : "bg-muted-foreground"}`} style={{ left: pos(r.diff) }} />
            </div>
            <div className="num text-xs"><span className={sig ? "text-primary" : ""}>{r.diff >= 0 ? "+" : ""}{r.diff.toFixed(5)}</span><div className="text-muted-foreground">[{r.lo.toFixed(5)}, {r.hi.toFixed(5)}]</div></div>
          </div>
        );
      })}
      <div className="grid md:grid-cols-[240px_1fr_150px]"><div /><div className="flex justify-between text-[10px] text-muted-foreground num"><span>{min}</span><span>0</span><span>{max}</span></div></div>
    </div>
  );
}
