import { afterEach, describe, expect, it } from "vitest";
import type { PredictionResponse } from "./api-client";
import { addAttempt, clearAttempts, readAttempts } from "./prediction-log";

afterEach(() => {
  clearAttempts();
});

describe("prediction history", () => {
  it("persists the backend response without patient observations", () => {
    const prediction: PredictionResponse = {
      predicted_probability: 0.4371,
      risk_threshold: 0.15,
      risk_flag: true,
      model_name: "federated_distilled_student_alpha90.keras",
      sequence_length: 12,
      feature_order: ["HR", "O2Sat", "SBP", "MAP", "Resp"],
    };

    addAttempt({
      id: "attempt-1",
      at: "2026-03-19T12:00:00Z",
      source: "Manual",
      valid: true,
      issues: 0,
      status: "Prediction complete",
      prediction,
    });

    expect(readAttempts()).toMatchObject([
      {
        status: "Prediction complete",
        prediction,
      },
    ]);
    expect(localStorage.getItem("fusesep-prediction-attempts")).not.toContain("observations");
  });

  it("continues to read existing history entries", () => {
    addAttempt({
      id: "legacy-attempt",
      at: "2026-03-19T12:00:00Z",
      source: "CSV",
      valid: true,
      issues: 0,
      status: "Prediction complete",
      modelIdentifier: "federated",
      probability: 0.4371,
      predictedClass: "elevated risk",
    });

    expect(readAttempts()).toMatchObject([
      {
        modelIdentifier: "federated",
        probability: 0.4371,
        predictedClass: "elevated risk",
      },
    ]);
  });
});
