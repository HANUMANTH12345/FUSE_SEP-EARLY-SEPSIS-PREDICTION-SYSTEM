import { createFileRoute } from "@tanstack/react-router";
import { ArrowDown, GitBranch } from "lucide-react";
import { PageHeader, Notice } from "@/components/fs/ui";
import { seo } from "@/components/fs/seo";
import { methodology } from "@/data/fuse-sep";
export const Route = createFileRoute("/methodology")({
  head: () => seo("Methodology", "Eleven stages of FUSE-SEP research from dataset preparation to independent evaluation and statistical analysis."),
  component: MethodologyPage,
});
function MethodologyPage() {
  return <>
    <PageHeader path="/methodology" title="Research Methodology" description="From patient-level preparation to collaborative knowledge transfer and independent test evaluation." />
    <div className="mb-6"><Notice tone="warning" title="Academic research design">The four hospital partitions are simulated from one dataset. This experiment is not external hospital validation.</Notice></div>
    <section className="grid gap-8 lg:grid-cols-[1fr_300px]">
      <ol className="relative space-y-0">{methodology.map((s,i) => <li key={s.t} className="relative flex gap-4 pb-6 last:pb-0">
        {i < methodology.length-1 && <div className="absolute bottom-0 left-4 top-8 w-px bg-border" />}
        <span className="num relative grid h-8 w-8 shrink-0 place-items-center rounded-full border border-primary/40 bg-primary/10 text-xs text-primary">{String(i+1).padStart(2,"0")}</span>
        <div className="border-b border-border pb-4"><h2 className="text-base font-semibold">{s.t}</h2><p className="mt-1 text-sm text-muted-foreground">{s.d}</p></div>
      </li>)}</ol>
      <aside className="self-start border-l border-border pl-5 lg:sticky lg:top-20"><h2 className="mb-5 flex items-center gap-2 text-sm font-semibold"><GitBranch className="h-4 w-4 text-primary" />Experimental flow</h2>
        {["Patient-level splits", "4 simulated partitions", "16 local models", "1,000 reference sequences", "Aggregated probability targets", "Compact model · 1,553 parameters", "Independent test · 2,704 sequences", "Exploratory statistical comparison"].map((t,i,a) => <div key={t}><div className="rounded-md border border-border bg-card p-3 text-center text-sm">{t}</div>{i<a.length-1 && <ArrowDown className="mx-auto my-2 h-4 w-4 text-primary" />}</div>)}
      </aside>
    </section>
  </>;
}