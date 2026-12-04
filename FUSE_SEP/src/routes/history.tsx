import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader, Panel } from "@/components/fs/ui";
import { seo } from "@/components/fs/seo";
import { readAttempts, clearAttempts, type Attempt } from "@/lib/prediction-log";

export const Route = createFileRoute("/history")({
  head: () => seo("Prediction History", "Log of prediction requests submitted from the Prediction Studio in this browser."),
  component: HistoryPage,
});

function HistoryPage() {
  const [items, setItems] = useState<Attempt[] | null>(null);
  useEffect(() => setItems(readAttempts()), []);
  return (
    <>
      <PageHeader path="/history" title="Prediction History" description="History is stored in this browser only and contains request metadata and returned results, not physiological observations. It is not stored centrally.">
        {items && items.length > 0 && <Button variant="outline" size="sm" onClick={() => { clearAttempts(); setItems([]); }}><Trash2 className="h-4 w-4" />Clear history</Button>}
      </PageHeader>
      <Panel>
        {items === null ? <div className="py-10 text-center text-sm text-muted-foreground">Loading…</div> : items.length === 0 ? (
          <div className="py-12 text-center"><p className="text-sm text-muted-foreground">No prediction requests yet.</p><Link to="/predict" className="mt-3 inline-block text-sm text-primary hover:underline">Open Prediction Studio</Link></div>
        ) : (
          <div className="overflow-x-auto"><table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground"><tr><th className="py-2">Timestamp</th><th>Input</th><th>Validation</th><th>Model</th><th>Result</th></tr></thead>
            <tbody>{items.map((a) => {
              const probability = a.prediction?.predicted_probability ?? a.probability;
              const riskClass = a.prediction
                ? a.prediction.risk_flag
                  ? "elevated risk"
                  : "lower predicted risk"
                : a.predictedClass;
              return (
                <tr key={a.id} className="border-t border-border"><td className="num py-2">{new Date(a.at).toLocaleString()}</td><td>{a.source}</td>
                  <td className={a.valid ? "text-success" : "text-destructive"}>{a.valid ? "Valid" : `${a.issues} issue(s)`}</td>
                  <td>{a.prediction?.model_name ?? a.modelIdentifier ?? "—"}</td>
                  <td className={a.status === "Prediction complete" ? "text-success" : "text-warning"}>
                    {probability !== undefined
                      ? `${probability.toFixed(4)}${riskClass ? ` · ${riskClass}` : ""}`
                      : a.status}
                  </td></tr>
              );
            })}</tbody>
          </table></div>
        )}
      </Panel>
    </>
  );
}
