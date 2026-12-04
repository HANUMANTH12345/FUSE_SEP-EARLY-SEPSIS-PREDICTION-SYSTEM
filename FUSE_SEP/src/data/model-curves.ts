import curveDataUrl from "./fuse_sep_curve_data.json?url";

export type CurvePair = {
  roc: { fpr: number[]; tpr: number[] };
  pr: { precision: number[]; recall: number[] };
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isProbabilityArray(value: unknown): value is number[] {
  return Array.isArray(value) &&
    value.length > 1 &&
    value.every((item) => typeof item === "number" && Number.isFinite(item) && item >= 0 && item <= 1);
}

export function curveDataKey(modelName: string): string {
  return modelName.replace(/CNN-LSTM$/, "CNN_LSTM");
}

export function selectModelCurves(data: unknown, modelName: string): CurvePair | null {
  if (!isRecord(data)) return null;

  const modelData = data[curveDataKey(modelName)];
  if (!isRecord(modelData) || !isRecord(modelData["roc"]) || !isRecord(modelData["pr"])) return null;

  const { fpr, tpr } = modelData["roc"];
  const { precision, recall } = modelData["pr"];
  if (
    !isProbabilityArray(fpr) ||
    !isProbabilityArray(tpr) ||
    fpr.length !== tpr.length ||
    !isProbabilityArray(precision) ||
    !isProbabilityArray(recall) ||
    precision.length !== recall.length
  ) {
    return null;
  }

  return {
    roc: { fpr, tpr },
    pr: { precision, recall },
  };
}

let curveDataRequest: Promise<unknown> | undefined;

export function loadCurveData(): Promise<unknown> {
  if (!curveDataRequest) {
    curveDataRequest = fetch(curveDataUrl)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Curve data request failed (${response.status}).`);
        }
        return response.json() as Promise<unknown>;
      })
      .catch((error: unknown) => {
        curveDataRequest = undefined;
        throw error;
      });
  }
  return curveDataRequest;
}
