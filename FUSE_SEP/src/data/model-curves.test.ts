import { describe, expect, it } from "vitest";
import curveJson from "./fuse_sep_curve_data.json?raw";
import { allModels } from "./fuse-sep";
import { curveDataKey, selectModelCurves } from "./model-curves";

const curveData: unknown = JSON.parse(curveJson);

describe("model curve data", () => {
  it("maps every displayed model name to a source JSON key", () => {
    const source = curveData as Record<string, unknown>;
    expect(allModels).toHaveLength(18);

    for (const model of allModels) {
      const key = curveDataKey(model.name);
      expect(source[key], `Missing curve JSON key for ${model.name}`).toBeDefined();
      expect(selectModelCurves(curveData, model.name), `Invalid curves for ${model.name}`).not.toBeNull();
    }

    expect(curveDataKey("Hospital 1 CNN-LSTM")).toBe("Hospital 1 CNN_LSTM");
    expect(curveDataKey("Federated Compact Inference Model")).toBe("Federated Compact Inference Model");
  });

  it("selects the unmodified actual curve arrays for each selected model", () => {
    const source = curveData as Record<string, unknown>;
    for (const modelName of [
      "Federated Compact Inference Model",
      "Independent Baseline Inference Model",
      "Hospital 3 MLP",
      "Hospital 1 CNN-LSTM",
      "Hospital 4 GRU",
    ]) {
      const selected = selectModelCurves(curveData, modelName);
      expect(selected).not.toBeNull();
      const original = source[curveDataKey(modelName)] as { roc: unknown; pr: unknown };
      expect(JSON.stringify(selected)).toBe(JSON.stringify({ roc: original.roc, pr: original.pr }));
    }
  });

  it("rejects missing, mismatched, or out-of-range curve coordinates", () => {
    expect(selectModelCurves(curveData, "Unknown Model")).toBeNull();
    expect(selectModelCurves({ "Broken Model": { roc: { fpr: [0, 1], tpr: [0] }, pr: { precision: [1, 0], recall: [1, 0] } } }, "Broken Model")).toBeNull();
    expect(selectModelCurves({ "Broken Model": { roc: { fpr: [0, 2], tpr: [0, 1] }, pr: { precision: [1, 0], recall: [1, 0] } } }, "Broken Model")).toBeNull();
  });
});
