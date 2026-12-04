import { describe, expect, it } from "vitest";
import metricsCsv from "./all_18_model_test_metrics.csv?raw";
import { allModels } from "./fuse-sep";

type CsvMetrics = {
  model: string;
  parameters: number;
  auroc: number;
  auprc: number;
};

const csvMetrics: CsvMetrics[] = metricsCsv.trim().split(/\r?\n/).slice(1).map((line) => {
  const [model, , parameters, , auroc, auprc] = line.split(",");
  if (!model || !parameters || !auroc || !auprc) {
    throw new Error(`Invalid model metrics CSV row: ${line}`);
  }
  return {
    model,
    parameters: Number(parameters),
    auroc: Number(auroc),
    auprc: Number(auprc),
  };
});

function sourceName(model: (typeof allModels)[number]): string {
  if (model.id === "fed") return "Federated_Distilled_Student";
  if (model.id === "base") return "Supervised_Only_Student";
  const partition = model.hospital.replace(" ", "_");
  const architecture = model.arch.toLowerCase().replace("-", "_");
  return `${partition}_${architecture}`;
}

describe("model evaluation metrics", () => {
  it("maps every catalogue model to its exact CSV metrics and parameter count", () => {
    expect(allModels).toHaveLength(18);
    expect(csvMetrics).toHaveLength(18);
    expect(new Set(csvMetrics.map(({ model }) => model)).size).toBe(18);

    for (const model of allModels) {
      const source = csvMetrics.find(({ model: name }) => name === sourceName(model));
      if (!source) throw new Error(`No CSV metrics found for ${model.name}`);

      expect(model.params).toBe(source.parameters);
      expect(model.metrics?.auroc).toBe(source.auroc);
      expect(model.metrics?.auprc).toBe(source.auprc);
    }
  });
});
