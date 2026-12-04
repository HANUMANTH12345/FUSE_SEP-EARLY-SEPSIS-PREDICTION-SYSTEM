import { useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Upload, Download, RotateCcw, Play, CheckCircle2, XCircle, PlugZap, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader, Panel, Notice, fmt } from "@/components/fs/ui";
import { seo } from "@/components/fs/seo";
import { FEATURES, SEQ_LEN, baseline, federated } from "@/data/fuse-sep";
import { emptyRows, parseCsv, validateRows, type Row } from "@/lib/sequence-validation";
import { addAttempt } from "@/lib/prediction-log";
import { getApiErrorMessage, getHealth, requestPrediction } from "@/lib/api-client";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/predict")({
  head: () => seo("Prediction Studio", "Prepare and validate a 12-step physiological sequence for sepsis risk inference."),
  component: PredictPage,
});

const units: Record<string, string> = { HR: "bpm", O2Sat: "%", SBP: "mmHg", MAP: "mmHg", Resp: "/min" };

function PredictPage() {
  const [rows, setRows] = useState<Row[]>(emptyRows);
  const [source, setSource] = useState<"Manual" | "CSV">("Manual");
  const [issues, setIssues] = useState<string[] | null>(null);
  const [fileName, setFileName] = useState<string>();
  const fileRef = useRef<HTMLInputElement>(null);
  const healthQuery = useQuery({ queryKey: ["backend", "health"], queryFn: getHealth, retry: false, enabled: typeof window !== "undefined" });
  const predictionMutation = useMutation({
    mutationFn: async ({ payload }: { payload: Parameters<typeof requestPrediction>[0]; source: "Manual" | "CSV" }) => ({
      prediction: await requestPrediction(payload),
      at: new Date().toISOString(),
    }),
    onSuccess: ({ prediction, at }, variables) => {
      addAttempt({
        id: crypto.randomUUID(),
        at,
        source: variables.source,
        valid: true,
        issues: 0,
        status: "Prediction complete",
        prediction,
      });
      toast.success("Prediction completed. Research output only.");
    },
    onError: (error, variables) => {
      addAttempt({
        id: crypto.randomUUID(),
        at: new Date().toISOString(),
        source: variables.source,
        valid: true,
        issues: 0,
        status: "Prediction failed",
      });
      toast.error(getApiErrorMessage(error));
    },
  });

  const setCell = (i: number, f: string, v: string) => { setRows((r) => r.map((row, j) => (j === i ? { ...row, [f]: v } : row))); setIssues(null); predictionMutation.reset(); };
  const reset = () => { setRows(emptyRows()); setIssues(null); setFileName(undefined); predictionMutation.reset(); };

  const onFile = async (file?: File) => {
    if (!file) return;
    const { rows: parsed, issues: errs } = parseCsv(await file.text());
    predictionMutation.reset();
    setFileName(file.name); setSource("CSV"); setIssues(errs);
    if (parsed.length) setRows(parsed.length === SEQ_LEN ? parsed : [...parsed, ...emptyRows()].slice(0, Math.max(parsed.length, 1)));
    errs.length ? toast.error(`CSV has ${errs.length} issue(s)`) : toast.success("CSV loaded and validated");
  };

  const downloadTemplate = () => {
    const blob = new Blob([`${FEATURES.join(",")}\n` + Array.from({ length: SEQ_LEN }, () => FEATURES.map(() => "").join(",")).join("\n")], { type: "text/csv" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "fuse-sep-sequence-template.csv"; a.click();
  };

  const predict = () => {
    const errs = validateRows(rows);
    setIssues(errs);
    if (errs.length) {
      addAttempt({
        id: crypto.randomUUID(),
        at: new Date().toISOString(),
        source,
        valid: false,
        issues: errs.length,
        status: "Validation failed",
      });
      toast.error("Fix validation issues before predicting");
      return;
    }
    const observations = rows.map((row) => FEATURES.map((feature) => Number(row[feature])));
    predictionMutation.mutate({
      payload: {
        feature_order: FEATURES,
        observations,
      },
      source,
    });
  };

  const valid = issues !== null && issues.length === 0;
  const predictionResult = predictionMutation.data;
  const prediction = predictionResult?.prediction;
  const selectedModel = prediction?.model_name === baseline.artifact ? baseline : federated;
  const backendReady =
    healthQuery.data?.status === "healthy" &&
    healthQuery.data.api_ready &&
    healthQuery.data.federated_model_loaded;
  return (
    <>
      <PageHeader path="/predict" title="Prediction Studio" description="Provide 12 consecutive observations of five physiological features." />
      <div className="mb-4"><Notice tone="warning" title="Research prototype — not for clinical use">This tool does not provide medical diagnosis or treatment recommendations.</Notice></div>
      <div className="mb-4">
        <Notice
          tone={backendReady ? "info" : "warning"}
          title="Inference service"
        >
          {healthQuery.isPending
            ? "Checking backend connectivity…"
            : healthQuery.isError
              ? `Backend unavailable: ${getApiErrorMessage(healthQuery.error)}`
              : backendReady
                ? "Backend connected. Federated model is loaded."
                : "Backend responded, but the federated model is unavailable."}
        </Notice>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <Panel title="Input sequence" subtitle={`${SEQ_LEN} observations × ${FEATURES.length} features`} action={<Button size="sm" variant="ghost" onClick={reset}><RotateCcw className="h-4 w-4" />Reset</Button>}>
          <Tabs value={source} onValueChange={(v) => setSource(v as "Manual" | "CSV")}>
            <TabsList><TabsTrigger value="Manual">Manual entry</TabsTrigger><TabsTrigger value="CSV">CSV upload</TabsTrigger></TabsList>
            <TabsContent value="CSV" className="mt-4">
              <div onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); onFile(e.dataTransfer.files[0]); }}
                className="flex flex-col items-center gap-3 rounded-md border border-dashed border-border p-8 text-center">
                <Upload className="h-6 w-6 text-primary" />
                <div className="text-sm">{fileName ? <>Loaded <span className="font-medium">{fileName}</span></> : "Drop a CSV file here"}</div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => fileRef.current?.click()}>Choose file</Button>
                  <Button size="sm" variant="outline" onClick={downloadTemplate}><Download className="h-4 w-4" />Template</Button>
                </div>
                <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
                <code className="num rounded bg-muted px-2 py-1 text-xs text-muted-foreground">Header: {FEATURES.join(",")} · {SEQ_LEN} data rows</code>
              </div>
            </TabsContent>
          </Tabs>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-xs text-muted-foreground"><th className="w-12 py-2">t</th>{FEATURES.map((f) => <th key={f} className="px-1">{f} <span className="font-normal opacity-60">{units[f]}</span></th>)}</tr></thead>
              <tbody>{rows.map((r, i) => (
                <tr key={i}><td className="num py-1 text-xs text-muted-foreground">{i + 1}</td>
                  {FEATURES.map((f) => {
                    const bad = issues !== null && (r[f].trim() === "" || !Number.isFinite(Number(r[f])));
                    return <td key={f} className="px-1 py-0.5"><input inputMode="decimal" value={r[f]} onChange={(e) => setCell(i, f, e.target.value)} aria-label={`Row ${i + 1} ${f}`}
                      className={cn("num h-8 w-full min-w-16 rounded border bg-background/40 px-2 text-sm outline-none focus:border-primary", bad ? "border-destructive/60" : "border-input")} /></td>;
                  })}</tr>))}</tbody>
            </table>
          </div>
          <div className="mt-4 flex justify-end"><Button onClick={predict} disabled={predictionMutation.isPending || !backendReady}>
            {predictionMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            {predictionMutation.isPending ? "Predicting…" : "Predict"}
          </Button></div>
        </Panel>

        <div className="space-y-4">
          <Panel title="Prediction result">
            {predictionMutation.isPending ? (
              <div className="rounded-md border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
                <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin text-primary" />Running prediction…
              </div>
            ) : predictionMutation.isError ? (
              <Notice tone="danger" title="Prediction failed">{getApiErrorMessage(predictionMutation.error)}</Notice>
            ) : prediction ? (
              <dl className="space-y-2 text-sm">
                {[
                  ["Probability", `${fmt.d(prediction.predicted_probability)} (${fmt.pct(prediction.predicted_probability)})`],
                  ["Classification", prediction.risk_flag ? "elevated risk" : "lower predicted risk"],
                  ["Model", selectedModel.name],
                  ["Model artifact", prediction.model_name],
                  ["Threshold", fmt.d(prediction.risk_threshold, 2)],
                  ["Timestamp", predictionResult?.at ? new Date(predictionResult.at).toLocaleString() : "—"],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-3 border-b border-border pb-2">
                    <dt className="text-muted-foreground">{label}</dt><dd className="text-right">{value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <div className="rounded-md border border-dashed border-border p-4 text-center">
                <PlugZap className="mx-auto h-6 w-6 text-warning" />
                <div className="mt-2 text-sm font-medium">No prediction available</div>
                <p className="mt-1 text-xs text-muted-foreground">Submit a valid sequence to request a prediction from the research model.</p>
                <p className="mt-2 text-xs text-muted-foreground">Default model: {federated.name} · threshold {federated.threshold?.toFixed(2) ?? "—"}</p>
              </div>
            )}
            <div className="mt-4 flex justify-between gap-3 border-t border-border pt-3 text-sm">
              <span className="text-muted-foreground">Input validation</span>
              {issues === null ? <span className="text-muted-foreground">Not run</span> : valid ? <span className="inline-flex items-center gap-1 text-success"><CheckCircle2 className="h-4 w-4" />Valid</span> : <span className="inline-flex items-center gap-1 text-destructive"><XCircle className="h-4 w-4" />{issues.length} issue(s)</span>}
            </div>
          </Panel>
          {issues && issues.length > 0 && (
            <Panel title="Validation issues"><ul className="max-h-60 space-y-1 overflow-auto text-xs text-destructive">{issues.slice(0, 50).map((x) => <li key={x}>• {x}</li>)}{issues.length > 50 && <li>…and {issues.length - 50} more</li>}</ul></Panel>
          )}
          <Panel title="Expected input structure">
            <ul className="space-y-1 text-xs text-muted-foreground">
              <li>• Exactly {SEQ_LEN} consecutive observations (oldest first)</li>
              <li>• Five numeric features: {FEATURES.join(", ")}</li>
              <li>• No missing values</li>
              <li>• The backend applies its configured threshold of 0.15</li>
            </ul>
          </Panel>
        </div>
      </div>
    </>
  );
}
