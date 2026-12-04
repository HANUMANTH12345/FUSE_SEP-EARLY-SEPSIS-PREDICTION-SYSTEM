import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis, Cell } from "recharts";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader, Panel, Notice, Unavailable, MetricTip, fmt, chartTooltip, axis } from "@/components/fs/ui";
import { seo } from "@/components/fs/seo";
import { allModels, primaryModels, federated, bestLocal, type Metrics, type Model } from "@/data/fuse-sep";
import { loadCurveData, selectModelCurves, type CurvePair } from "@/data/model-curves";

export const Route = createFileRoute("/laboratory")({
  head: () => seo("Model Laboratory", "Interactive side-by-side comparison of FUSE-SEP model performance and complexity."),
  component: LabPage,
});

const short = (n: string) => n.replace(" Inference Model", "").replace("Independent ", "");
const colors = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)"];
const rows: [string, keyof Metrics | "params", (v: number) => string][] = [
  ["AUROC", "auroc", (v) => fmt.d(v)], ["AUPRC", "auprc", (v) => fmt.d(v)], ["Log loss", "logLoss", (v) => fmt.d(v)], ["Brier score", "brier", (v) => fmt.d(v)],
  ["Sensitivity", "sensitivity", (v) => fmt.pct(v)], ["Specificity", "specificity", (v) => fmt.pct(v)], ["Precision", "precision", (v) => fmt.pct(v)], ["F1-score", "f1", (v) => fmt.d(v)],
  ["Parameters", "params", (v) => fmt.n(v)],
];

function Compare({ data, k, title }: { data: { name: string; v: number }[]; k: string; title: string }) {
  return (
    <Panel title={<MetricTip label={title} />} subtitle="Primary models">
      <div className="h-52">
        <ResponsiveContainer>
          <BarChart data={data} layout="vertical" margin={{ left: 10 }}>
            <CartesianGrid horizontal={false} stroke="var(--border)" />
            <XAxis type="number" {...axis} domain={k === "params" ? [0, "auto"] : [0, "auto"]} />
            <YAxis type="category" dataKey="name" {...axis} width={110} />
            <Tooltip {...chartTooltip} />
            <Bar dataKey="v" name={title} radius={[0, 3, 3, 0]}>{data.map((_, i) => <Cell key={i} fill={colors[i]} />)}</Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  );
}

type CurveState =
  | { status: "loading" }
  | { status: "ready"; data: unknown }
  | { status: "error"; message: string };

type CurveKind = "roc" | "pr";

function CurvePanel({
  title,
  kind,
  models,
  curveState,
}: {
  title: string;
  kind: CurveKind;
  models: [Model, Model];
  curveState: CurveState;
}) {
  if (curveState.status !== "ready") {
    const message = curveState.status === "loading"
      ? "Loading actual curve coordinates…"
      : `Unable to load actual curve coordinates: ${curveState.message}`;
    return (
      <Panel title={title}>
        <div className="grid h-56 place-items-center rounded-md border border-dashed border-border text-center text-sm text-muted-foreground">
          <Unavailable label={message} />
        </div>
      </Panel>
    );
  }

  const selected = models.map((model, index) => ({
    model,
    color: colors[index],
    curves: selectModelCurves(curveState.data, model.name),
  }));
  const available = selected.flatMap(({ model, color, curves }) => {
    if (!curves) return [];
    const points = curvePoints(curves, kind);
    return points.length > 1 ? [{ model, color, points }] : [];
  });
  const missingModels = selected.filter(({ curves }) => !curves).map(({ model }) => model.name);

  if (available.length === 0) {
    return (
      <Panel title={title}>
        <div className="grid h-56 place-items-center rounded-md border border-dashed border-border text-center text-sm text-muted-foreground">
          <Unavailable label={`Curve data unavailable for ${models.map((model) => model.name).join(" and ")}.`} />
        </div>
      </Panel>
    );
  }

  const data = available.flatMap(({ points }, seriesIndex) =>
    points.map(({ x, y }) => {
      const point: Record<string, number> = { x };
      point[`series${seriesIndex}`] = y;
      return point;
    }),
  );
  const isRoc = kind === "roc";
  const xLabel = isRoc ? "False Positive Rate (FPR)" : "Recall";
  const yLabel = isRoc ? "True Positive Rate (TPR)" : "Precision";

  return (
    <Panel title={title}>
      <div className="h-56">
        <ResponsiveContainer>
          <LineChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis type="number" dataKey="x" domain={[0, 1]} {...axis} label={{ value: xLabel, position: "insideBottom", offset: -2, fontSize: 10, fill: "var(--muted-foreground)" }} />
            <YAxis type="number" domain={[0, 1]} {...axis} label={{ value: yLabel, angle: -90, position: "insideLeft", fontSize: 10, fill: "var(--muted-foreground)" }} />
            <Tooltip {...chartTooltip} />
            {isRoc && <ReferenceLine segment={[{ x: 0, y: 0 }, { x: 1, y: 1 }]} stroke="var(--muted-foreground)" strokeDasharray="4 4" />}
            {available.map(({ model, color }, index) => (
              <Line
                key={`${model.id}-${kind}`}
                type="linear"
                dataKey={`series${index}`}
                name={model.name}
                stroke={color}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 3 }}
                connectNulls={false}
                isAnimationActive={false}
              />
            ))}
            <Legend wrapperStyle={{ fontSize: 10, color: "var(--muted-foreground)" }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      {missingModels.length > 0 && (
        <p className="mt-1 text-[11px] text-muted-foreground">
          Curve data unavailable for {missingModels.join(", ")}.
        </p>
      )}
    </Panel>
  );
}

function curvePoints(curves: CurvePair, kind: CurveKind): { x: number; y: number }[] {
  const xValues = kind === "roc" ? curves.roc.fpr : curves.pr.recall;
  const yValues = kind === "roc" ? curves.roc.tpr : curves.pr.precision;
  return xValues.flatMap((x, index) => {
    const y = yValues[index];
    return y === undefined ? [] : [{ x, y }];
  });
}

function LabPage() {
  const [a, setA] = useState("fed");
  const [b, setB] = useState("base");
  const [curveState, setCurveState] = useState<CurveState>({ status: "loading" });
  const ma = allModels.find((m) => m.id === a), mb = allModels.find((m) => m.id === b);
  useEffect(() => {
    let cancelled = false;
    void loadCurveData()
      .then((data) => {
        if (!cancelled) setCurveState({ status: "ready", data });
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setCurveState({
            status: "error",
            message: error instanceof Error ? error.message : "Unknown curve data loading error.",
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);
  if (!ma || !mb) return null;
  const mk = (k: "auroc" | "auprc" | "params") => primaryModels.flatMap((m) => { const value = k === "params" ? m.params : m.metrics?.[k]; return value === undefined ? [] : [{ name: short(m.name), v: value }]; });
  const get = (m: typeof ma, k: (typeof rows)[number][1]) => (k === "params" ? m.params : m.metrics?.[k]);
  const picker = (v: string, set: (s: string) => void) => (
    <Select value={v} onValueChange={set}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
      <SelectContent>{allModels.map((m) => <SelectItem key={m.id} value={m.id}>{m.name}{!m.metrics && " (metrics not loaded)"}</SelectItem>)}</SelectContent></Select>
  );
  return (
    <>
      <PageHeader path="/laboratory" title="Model Laboratory" description="Compare verified primary test results across models." />
      <div className="mb-4"><Notice tone="info" title="Threshold-dependent metrics">Sensitivity, specificity, precision and F1 depend on the decision threshold. Hospital 3 MLP metrics are reported at {bestLocal.threshold?.toFixed(2)}; compact inference models use {federated.threshold?.toFixed(2)}. Threshold-dependent metrics for other local models are unavailable.</Notice></div>

      <div className="grid gap-4 md:grid-cols-3">
        <Compare title="AUROC" k="auroc" data={mk("auroc")} />
        <Compare title="AUPRC" k="auprc" data={mk("auprc")} />
        <Compare title="Parameters" k="params" data={mk("params")} />
      </div>

      <Panel className="mt-4" title="Side-by-side comparison">
        <div className="mb-4 grid gap-3 md:grid-cols-2">{picker(a, setA)}{picker(b, setB)}</div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground"><tr><th className="py-2">Metric</th><th>{ma.name}</th><th>{mb.name}</th><th>Δ (A − B)</th></tr></thead>
            <tbody>{rows.map(([label, k, f]) => {
              const va = get(ma, k), vb = get(mb, k);
              const d = va !== undefined && vb !== undefined ? va - vb : undefined;
              const isPercentage = k === "sensitivity" || k === "specificity" || k === "precision";
              const format = (model: typeof ma, value: number | undefined) => {
                if (value === undefined) return <Unavailable />;
                if (model.id === "h3-mlp" && !["sensitivity", "specificity", "precision", "f1", "params"].includes(k)) return fmt.d(value, 6);
                return f(value);
              };
              return (
                <tr key={label} className="border-t border-border">
                  <td className="py-2"><MetricTip label={label} /></td>
                  <td className="num">{format(ma, va)}</td>
                  <td className="num">{format(mb, vb)}</td>
                  <td className="num text-muted-foreground">{d === undefined ? "—" : k === "params" ? fmt.n(d) : isPercentage ? `${d >= 0 ? "+" : ""}${(d * 100).toFixed(2)} pp` : `${d >= 0 ? "+" : ""}${d.toFixed(4)}`}</td>
                </tr>);
            })}</tbody>
          </table>
        </div>
      </Panel>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <CurvePanel title="ROC curve" kind="roc" models={[ma, mb]} curveState={curveState} />
        <CurvePanel title="Precision-recall curve" kind="pr" models={[ma, mb]} curveState={curveState} />
      </div>
    </>
  );
}
