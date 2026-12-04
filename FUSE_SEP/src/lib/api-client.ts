import { z } from "zod";
import type { FEATURES } from "@/data/fuse-sep";

const DEFAULT_API_BASE_URL = "http://127.0.0.1:8000";

const healthResponseSchema = z.object({
  status: z.enum(["healthy", "unhealthy"]),
  api_ready: z.boolean(),
  models_loaded: z.boolean(),
  federated_model_loaded: z.boolean(),
  baseline_model_loaded: z.boolean(),
  available_models: z.array(z.enum(["federated", "baseline"])),
}).strict();

const predictionResponseSchema = z.object({
  predicted_probability: z.number().finite().min(0).max(1),
  risk_threshold: z.number().finite().min(0).max(1),
  risk_flag: z.boolean(),
  model_name: z.enum([
    "federated_distilled_student_alpha90.keras",
    "federated_supervised_control.keras",
  ]),
  sequence_length: z.literal(12),
  feature_order: z.tuple([
    z.literal("HR"),
    z.literal("O2Sat"),
    z.literal("SBP"),
    z.literal("MAP"),
    z.literal("Resp"),
  ]),
}).strict();

export type ModelIdentifier = "federated" | "baseline";
export type HealthResponse = z.infer<typeof healthResponseSchema>;
export type PredictionResponse = z.infer<typeof predictionResponseSchema>;
export type PredictionRequest = {
  feature_order: typeof FEATURES;
  observations: number[][];
  model_selection?: ModelIdentifier;
};

export class ApiError extends Error {
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "ApiError";
    if (status !== undefined) this.status = status;
  }
}

const apiBaseUrl = () =>
  (import.meta.env["VITE_API_BASE_URL"]?.trim() || DEFAULT_API_BASE_URL).replace(/\/+$/, "");

function getErrorDetail(body: unknown, status: number): string {
  if (typeof body !== "object" || body === null || !("detail" in body)) {
    return `Backend request failed (${status}).`;
  }
  const { detail } = body;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    const messages = detail.flatMap((item) =>
      typeof item === "object" && item !== null && "msg" in item && typeof item.msg === "string"
        ? [item.msg]
        : [],
    );
    if (messages.length) return messages.join(" ");
  }
  return `Backend request failed (${status}).`;
}

async function requestJson<T>(path: string, schema: z.ZodType<T>, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl()}${path}`, init);
  } catch {
    throw new ApiError(
      "Could not connect to the prediction backend. Check the service and VITE_API_BASE_URL.",
    );
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    if (response.ok) {
      throw new ApiError("The backend returned an unreadable response.", response.status);
    }
    throw new ApiError(`Backend request failed (${response.status}).`, response.status);
  }

  if (!response.ok) {
    throw new ApiError(getErrorDetail(body, response.status), response.status);
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new ApiError("The backend returned a response in an unexpected format.", response.status);
  }
  return parsed.data;
}

export function getHealth(): Promise<HealthResponse> {
  return requestJson("/health", healthResponseSchema);
}

export function requestPrediction(payload: PredictionRequest): Promise<PredictionResponse> {
  return requestJson("/api/v1/predict", predictionResponseSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export function getApiErrorMessage(error: unknown): string {
  return error instanceof ApiError
    ? error.message
    : "An unexpected error occurred while contacting the prediction backend.";
}
