import type { PredictionResponse } from "./api-client";

export type Attempt = {
  id: string;
  at: string;
  source: "Manual" | "CSV";
  valid: boolean;
  issues: number;
  status: "Prediction complete" | "Prediction failed" | "Service not connected" | "Validation failed";
  prediction?: PredictionResponse;
  modelIdentifier?: "federated" | "baseline";
  probability?: number;
  predictedClass?: "elevated risk" | "lower predicted risk";
};
const KEY = "fusesep-prediction-attempts";
export const readAttempts = (): Attempt[] => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } };
export const addAttempt = (a: Attempt) => localStorage.setItem(KEY, JSON.stringify([a, ...readAttempts()].slice(0, 100)));
export const clearAttempts = () => localStorage.removeItem(KEY);
