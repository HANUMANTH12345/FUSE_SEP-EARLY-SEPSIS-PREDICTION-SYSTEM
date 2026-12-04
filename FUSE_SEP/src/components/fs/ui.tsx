import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Info, FlaskConical, AlertTriangle } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { metricInfo, federated } from "@/data/fuse-sep";
import { findNav } from "./nav";
import { cn } from "@/lib/utils";

export function PageHeader({ path, title, description, children }: { path: string; title: string; description?: string; children?: ReactNode }) {
  const nav = findNav(path);
  return (
    <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
      <div>
        <nav className="mb-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Link to="/" className="hover:text-foreground">FUSE-SEP</Link>
          {nav && <><span>/</span><span>{nav.group}</span><span>/</span><span className="text-foreground">{nav.item.title}</span></>}
        </nav>
        <h1 className="text-2xl font-semibold md:text-3xl">{title}</h1>
        {description && <p className="mt-1 max-w-3xl text-sm text-muted-foreground">{description}</p>}
      </div>
      {children}
    </div>
  );
}

export function Panel({ title, subtitle, action, className, children }: { title?: ReactNode; subtitle?: ReactNode; action?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <motion.section initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className={cn("panel p-4 md:p-5", className)}>
      {(title || action) && (
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            {title && <h2 className="text-sm font-semibold">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </motion.section>
  );
}

export function MetricTip({ label }: { label: string }) {
  const info = metricInfo[label];
  if (!info) return <>{label}</>;
  return (
    <Tooltip>
      <TooltipTrigger className="inline-flex items-center gap-1 underline decoration-dotted decoration-muted-foreground/50 underline-offset-2">
        {label}<Info className="h-3 w-3 opacity-60" />
      </TooltipTrigger>
      <TooltipContent className="max-w-xs">{info}</TooltipContent>
    </Tooltip>
  );
}

export function Stat({ label, value, hint, tone = "default" }: { label: string; value: ReactNode; hint?: ReactNode; tone?: "default" | "primary" | "warning" | "danger" }) {
  const toneCls = { default: "text-foreground", primary: "text-primary", warning: "text-warning", danger: "text-destructive" }[tone];
  return (
    <div className="panel p-4">
      <div className="text-xs text-muted-foreground"><MetricTip label={label} /></div>
      <div className={cn("num mt-1.5 text-2xl font-semibold", toneCls)}>{value}</div>
      {hint && <div className="mt-1 text-[11px] text-muted-foreground">{hint}</div>}
    </div>
  );
}

export function ResearchBadge({ children = "Research experiment result" }: { children?: ReactNode }) {
  return <span className="inline-flex items-center gap-1 rounded border border-primary/30 bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary"><FlaskConical className="h-3 w-3" />{children}</span>;
}

export function Notice({ tone = "info", title, children }: { tone?: "info" | "warning" | "danger"; title: string; children?: ReactNode }) {
  const cls = { info: "border-primary/30 bg-primary/5 text-primary", warning: "border-warning/40 bg-warning/10 text-warning", danger: "border-destructive/40 bg-destructive/10 text-destructive" }[tone];
  return (
    <div className={cn("flex gap-3 rounded-md border p-3.5", cls)}>
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="text-sm"><div className="font-semibold">{title}</div>{children && <div className="mt-0.5 text-foreground/80">{children}</div>}</div>
    </div>
  );
}

export function Unavailable({ label = "Metric not loaded", className }: { label?: string; className?: string }) {
  return <span className={cn("inline-flex items-center rounded border border-dashed border-border px-1.5 py-0.5 text-[11px] text-muted-foreground", className)}>{label}</span>;
}

export const fmt = {
  n: (v: number) => v.toLocaleString("en-US"),
  d: (v: number | undefined, p = 4) => (v === undefined ? "—" : v.toFixed(p)),
  pct: (v: number | undefined, p = 2) => (v === undefined ? "—" : `${(v * 100).toFixed(p)}%`),
};

export const chartTooltip = {
  contentStyle: { background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 6, fontSize: 12, color: "var(--foreground)" },
  labelStyle: { color: "var(--muted-foreground)" },
  cursor: { fill: "oklch(1 0 0 / 0.04)" },
};
export const axis = { stroke: "var(--muted-foreground)", fontSize: 11, tickLine: false, axisLine: false } as const;

export function ConfusionMatrix({ tp, fn, fp, tn }: { tp: number; fn: number; fp: number; tn: number }) {
  const cell = (label: string, v: number, cls: string) => (
    <div className={cn("rounded-md border p-3 text-center", cls)}>
      <div className="num text-2xl font-semibold">{v.toLocaleString()}</div>
      <div className="text-[11px] text-muted-foreground">{label}</div>
    </div>
  );
  return (
    <div>
      <div className="mb-2 grid grid-cols-[70px_1fr_1fr] gap-2 text-center text-[11px] text-muted-foreground">
        <div /><div>Predicted positive</div><div>Predicted negative</div>
      </div>
      <div className="grid grid-cols-[70px_1fr_1fr] items-center gap-2">
        <div className="text-right text-[11px] text-muted-foreground">Actual positive</div>
        {cell("True positive", tp, "border-primary/40 bg-primary/10")}
        {cell("False negative", fn, "border-destructive/40 bg-destructive/10")}
        <div className="text-right text-[11px] text-muted-foreground">Actual negative</div>
        {cell("False positive", fp, "border-warning/40 bg-warning/10")}
        {cell("True negative", tn, "border-teal/40 bg-teal/10")}
      </div>
      <p className="mt-3 text-[11px] text-muted-foreground">Test set, threshold {federated.threshold?.toFixed(2)}. Counts are taken from the saved independent test-set confusion matrix.</p>
    </div>
  );
}
