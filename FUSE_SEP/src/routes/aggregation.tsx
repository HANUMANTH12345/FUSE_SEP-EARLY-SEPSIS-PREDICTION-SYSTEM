import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader, Panel } from "@/components/fs/ui";
import { seo } from "@/components/fs/seo";
import { pipeline } from "@/data/fuse-sep";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/aggregation")({
  head: () => seo("Knowledge Aggregation", "Step-by-step explorer of the FUSE-SEP collaborative knowledge transfer pipeline."),
  component: AggregationPage,
});

const terms = [
  ["Distributed Local Intelligence Models", "16 models (4 architectures × 4 partitions) trained only on local data."],
  ["Collaborative Knowledge Transfer", "Transfer of aggregated predictive knowledge into a single compact model."],
  ["Aggregated Probability Targets", "Prevalence-adjusted collaborative probabilities on the reference set."],
  ["Federated Compact Inference Model", "1,553-parameter model trained on Aggregated Probability Targets."],
  ["Independent Baseline Inference Model", "Same compact architecture trained directly on labels, without collaborative knowledge."],
];

function AggregationPage() {
  const [step, setStep] = useState(0);
  const s = pipeline[step];
  if (!s) return null;
  return (
    <>
      <PageHeader path="/aggregation" title="Knowledge Aggregation" description="How local intelligence becomes a single compact inference model." />
      <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
        <Panel title="Pipeline">
          <ol className="space-y-1">
            {pipeline.map((p, i) => (
              <li key={p.t}>
                <button onClick={() => setStep(i)} className={cn("flex w-full items-center gap-3 rounded-md px-2 py-2 text-left text-sm transition-colors", i === step ? "bg-primary/10 text-primary" : "hover:bg-muted text-muted-foreground")}>
                  <span className={cn("num grid h-6 w-6 shrink-0 place-items-center rounded-full border text-xs", i <= step ? "border-primary text-primary" : "border-border")}>{i + 1}</span>
                  {p.t}
                </button>
              </li>
            ))}
          </ol>
        </Panel>
        <Panel title={`Step ${step + 1} of ${pipeline.length}`} action={
          <div className="flex gap-2">
            <Button size="sm" variant="outline" disabled={step === 0} onClick={() => setStep(step - 1)}><ChevronLeft className="h-4 w-4" />Back</Button>
            <Button size="sm" disabled={step === pipeline.length - 1} onClick={() => setStep(step + 1)}>Next<ChevronRight className="h-4 w-4" /></Button>
          </div>}>
          <div className="mb-5 h-1.5 overflow-hidden rounded-full bg-muted"><motion.div className="h-full bg-primary" animate={{ width: `${((step + 1) / pipeline.length) * 100}%` }} /></div>
          <AnimatePresence mode="wait">
            <motion.div key={step} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} transition={{ duration: 0.2 }}>
              <h3 className="text-xl font-semibold">{s.t}</h3>
              <p className="mt-2 max-w-2xl text-muted-foreground">{s.d}</p>
            </motion.div>
          </AnimatePresence>
          <div className="mt-8 grid gap-3 md:grid-cols-2">
            {terms.map(([t, d]) => <div key={t} className="rounded-md border border-border p-3"><div className="text-sm font-medium text-primary">{t}</div><div className="mt-1 text-xs text-muted-foreground">{d}</div></div>)}
          </div>
        </Panel>
      </div>
    </>
  );
}
