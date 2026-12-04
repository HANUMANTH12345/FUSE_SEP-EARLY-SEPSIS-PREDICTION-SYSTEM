import { afterEach, describe, expect, it, vi } from "vitest";
import { FEATURES } from "@/data/fuse-sep";
import { getHealth, requestPrediction } from "./api-client";

const jsonResponse = (body: unknown, status = 200) =>
  ({
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(body),
  }) as unknown as Response;

const predictionResponse = {
  predicted_probability: 0.4371,
  risk_threshold: 0.15,
  risk_flag: true,
  model_name: "federated_distilled_student_alpha90.keras",
  sequence_length: 12,
  feature_order: FEATURES,
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("prediction API client", () => {
  it("uses the configured backend URL for the health check", async () => {
    vi.stubEnv("VITE_API_BASE_URL", "https://fuse-api.example.test/");
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({
          status: "healthy",
          api_ready: true,
          models_loaded: true,
          federated_model_loaded: true,
          baseline_model_loaded: true,
          available_models: ["federated", "baseline"],
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    await expect(getHealth()).resolves.toMatchObject({ models_loaded: true });

    expect(fetchMock.mock.calls[0]?.[0]).toBe("https://fuse-api.example.test/health");
  });

  it("defaults to the local FastAPI URL when no base URL is configured", async () => {
    vi.stubEnv("VITE_API_BASE_URL", "");
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({
      status: "healthy",
      api_ready: true,
      models_loaded: true,
      federated_model_loaded: true,
      baseline_model_loaded: true,
      available_models: ["federated", "baseline"],
    }));
    vi.stubGlobal("fetch", fetchMock);

    await getHealth();

    expect(fetchMock).toHaveBeenCalledWith("http://127.0.0.1:8000/health", undefined);
  });

  it("sends the ordered observations and parses the prediction response", async () => {
    vi.stubEnv("VITE_API_BASE_URL", "http://127.0.0.1:8000");
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(predictionResponse));
    vi.stubGlobal("fetch", fetchMock);
    const observations = Array.from({ length: 12 }, (_, index) =>
      FEATURES.map((_, featureIndex) => index * 10 + featureIndex),
    );

    await expect(
      requestPrediction({
        feature_order: FEATURES,
        observations,
      }),
    ).resolves.toEqual(predictionResponse);

    expect(fetchMock).toHaveBeenCalledWith(
      "http://127.0.0.1:8000/api/v1/predict",
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feature_order: FEATURES, observations }),
      }),
    );
  });

  it("surfaces API validation errors without hiding their messages", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse(
        {
          detail: [{ msg: "Input must contain exactly 12 observations." }],
        },
        422,
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      requestPrediction({
        feature_order: FEATURES,
        observations: [],
      }),
    ).rejects.toThrow("Input must contain exactly 12 observations.");
  });

  it("rejects malformed prediction responses", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        ...predictionResponse,
        predicted_probability: Number.NaN,
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      requestPrediction({
        feature_order: FEATURES,
        observations: [],
      }),
    ).rejects.toThrow("unexpected format");
  });

  it("rejects prediction responses with incorrect dimensions or feature order", async () => {
    const invalidResponses = [
      { ...predictionResponse, sequence_length: 11 },
      {
        ...predictionResponse,
        feature_order: ["O2Sat", "HR", "SBP", "MAP", "Resp"],
      },
    ];

    for (const invalidResponse of invalidResponses) {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(jsonResponse(invalidResponse)),
      );

      await expect(
        requestPrediction({
          feature_order: FEATURES,
          observations: [],
        }),
      ).rejects.toThrow("unexpected format");
    }
  });

  it("sends an explicit supervised control selection when requested", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        ...predictionResponse,
        model_name: "federated_supervised_control.keras",
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const observations = Array.from({ length: 12 }, () => [80, 97, 120, 85, 16]);

    await expect(
      requestPrediction({
        feature_order: FEATURES,
        observations,
        model_selection: "baseline",
      }),
    ).resolves.toMatchObject({
      model_name: "federated_supervised_control.keras",
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "http://127.0.0.1:8000/api/v1/predict",
      expect.objectContaining({
        body: JSON.stringify({
          feature_order: FEATURES,
          observations,
          model_selection: "baseline",
        }),
      }),
    );
  });

  it("reports network failures with backend configuration guidance", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));

    await expect(getHealth()).rejects.toThrow("VITE_API_BASE_URL");
  });
});
