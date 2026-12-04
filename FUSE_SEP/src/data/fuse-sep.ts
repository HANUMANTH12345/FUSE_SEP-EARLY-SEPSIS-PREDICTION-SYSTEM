// Centralised research data for FUSE-SEP dashboard pages.
export type Arch = "LSTM" | "GRU" | "CNN-LSTM" | "MLP";
export const ARCHS: Arch[] = ["LSTM", "GRU", "CNN-LSTM", "MLP"];
export const ARCH_PARAMS: Record<Arch, number> = { LSTM: 20033, GRU: 15745, "CNN-LSTM": 27457, MLP: 6017 };
export const COMPACT_PARAMS = 1553;
export const THRESHOLD = 0.15;
export const FEATURES = ["HR", "O2Sat", "SBP", "MAP", "Resp"] as const;
export const SEQ_LEN = 12;

export const dataset = {
  patients: 14057, sequences: 13516, train: 9187, val: 1625, test: 2704,
  testPositive: 167, prevalence: 6.18, partitions: 4, localModels: 16, compactModels: 2,
  cleanedRows: 546122, columns: 42, features: 5, seqLen: 12, referenceSet: 1000,
};

export const hospitals = [
  { id: 1, name: "Hospital 1", patients: 2296, positive: 141, negative: 2155 },
  { id: 2, name: "Hospital 2", patients: 2297, positive: 141, negative: 2156 },
  { id: 3, name: "Hospital 3", patients: 2297, positive: 142, negative: 2155 },
  { id: 4, name: "Hospital 4", patients: 2297, positive: 141, negative: 2156 },
];

export type Metrics = {
  auroc: number; auprc: number; logLoss?: number; brier?: number;
  sensitivity?: number; specificity?: number; precision?: number; f1?: number;
};

export type Model = {
  id: string; name: string; arch: string; hospital: string;
  category: "Distributed Local" | "Compact Inference"; params: number; threshold?: number; artifact?: string; metrics?: Metrics | undefined;
};

export const federated: Model = {
  id: "fed", name: "Federated Compact Inference Model", arch: "Compact", hospital: "Server",
  category: "Compact Inference", params: 1553, threshold: THRESHOLD, artifact: "federated_distilled_student_alpha90.keras",
  metrics: { auroc: 0.7818006084795328, auprc: 0.35226324515333446, logLoss: 0.1879, brier: 0.0486, sensitivity: 0.4371, specificity: 0.9527, precision: 0.3782, f1: 0.4056 },
};
export const baseline: Model = {
  id: "base", name: "Independent Baseline Inference Model", arch: "Compact", hospital: "Centralised",
  category: "Compact Inference", params: 1553, threshold: THRESHOLD, artifact: "federated_supervised_control.keras",
  metrics: { auroc: 0.7748708338152233, auprc: 0.28657930228785283, logLoss: 0.1931, brier: 0.0503, sensitivity: 0.3892, specificity: 0.9492, precision: 0.3351, f1: 0.3601 },
};
const h3mlpMetrics: Metrics = {
  auroc: 0.7549784152624983, auprc: 0.24496827181657382, logLoss: 0.467563, brier: 0.145604,
  sensitivity: 0.532934, specificity: 0.835633, precision: 0.175889, f1: 0.264487,
};

const localRankingMetrics: Record<string, Pick<Metrics, "auroc" | "auprc">> = {
  Hospital_1_lstm: { auroc: 0.6788783489387011, auprc: 0.1633139481651315 },
  Hospital_1_gru: { auroc: 0.6743041311936632, auprc: 0.1611063085375901 },
  Hospital_1_cnn_lstm: { auroc: 0.6729021263739765, auprc: 0.13783914511424727 },
  Hospital_1_mlp: { auroc: 0.7317650863035458, auprc: 0.20674757449623304 },
  Hospital_2_lstm: { auroc: 0.6971421760342147, auprc: 0.16647617727082678 },
  Hospital_2_gru: { auroc: 0.6839340632884802, auprc: 0.13421247969352834 },
  Hospital_2_cnn_lstm: { auroc: 0.6953507254312817, auprc: 0.14209139692318035 },
  Hospital_2_mlp: { auroc: 0.7389568517674938, auprc: 0.2253213732642902 },
  Hospital_3_lstm: { auroc: 0.7024882045133226, auprc: 0.18381489468410414 },
  Hospital_3_gru: { auroc: 0.6948385452193759, auprc: 0.1864690714195852 },
  Hospital_3_cnn_lstm: { auroc: 0.7155122156160679, auprc: 0.17258901418571304 },
  Hospital_3_mlp: { auroc: 0.7549784152624983, auprc: 0.24496827181657382 },
  Hospital_4_lstm: { auroc: 0.7066257709256301, auprc: 0.16272132296626937 },
  Hospital_4_gru: { auroc: 0.6705512900096534, auprc: 0.1395950254937889 },
  Hospital_4_cnn_lstm: { auroc: 0.681698880520394, auprc: 0.14120149477272334 },
  Hospital_4_mlp: { auroc: 0.7333582735986441, auprc: 0.23049322317209697 },
};

export const localModels: Model[] = hospitals.flatMap((h) =>
  ARCHS.map((a) => ({
    id: `h${h.id}-${a.toLowerCase()}`, name: `Hospital ${h.id} ${a}`, arch: a, hospital: h.name,
    category: "Distributed Local" as const, params: ARCH_PARAMS[a],
    ...(h.id === 3 && a === "MLP" ? { threshold: 0.5 } : {}),
    metrics: h.id === 3 && a === "MLP"
      ? { ...h3mlpMetrics, ...localRankingMetrics[`Hospital_${h.id}_${a.toLowerCase().replace("-", "_")}`] }
      : localRankingMetrics[`Hospital_${h.id}_${a.toLowerCase().replace("-", "_")}`],
  })),
);
export const bestLocal: Model = { id: "h3-mlp", name: "Hospital 3 MLP", arch: "MLP", hospital: "Hospital 3", category: "Distributed Local", params: 6017, threshold: 0.5, metrics: h3mlpMetrics };
export const allModels: Model[] = [...localModels, federated, baseline];
export const primaryModels = [federated, baseline, bestLocal];

// Counts are from the saved independent test-set confusion matrix.
export const confusion = { tp: 73, fn: 94, fp: 120, tn: 2417 };

export const bootstrap = [
  { pair: "Federated vs Independent Baseline", metric: "AUROC", diff: 0.00693, lo: -0.02301, hi: 0.03455 },
  { pair: "Federated vs Independent Baseline", metric: "AUPRC", diff: 0.06568, lo: 0.02516, hi: 0.10218 },
  { pair: "Federated vs Hospital 3 MLP", metric: "AUROC", diff: 0.02682, lo: -0.01139, hi: 0.06394 },
  { pair: "Federated vs Hospital 3 MLP", metric: "AUPRC", diff: 0.10729, lo: 0.05524, hi: 0.15819 },
];
export const permutation = [
  { pair: "Federated vs Independent Baseline", auroc: 1.0, auprc: 0.0042 },
  { pair: "Federated vs Hospital 3 MLP", auroc: 1.0, auprc: 0.0155 },
  { pair: "Independent Baseline vs Hospital 3 MLP", auroc: 1.0, auprc: 1.0 },
];

export const pipeline = [
  { t: "Patient-level data partitioning", d: "Unique patients are split into training, validation and test sets, then the training cohort is divided into four simulated hospital partitions with no patient overlap." },
  { t: "Local model training", d: "Each partition trains four Distributed Local Intelligence Models (LSTM, GRU, CNN-LSTM, MLP) on its own sequences only — 16 models in total." },
  { t: "Local predictions on the shared reference dataset", d: "Every local model scores a shared reference dataset of 1,000 sequences. Only probabilities leave the partition, never raw records." },
  { t: "Aggregation of hospital-level predictions", d: "Predictions are combined within and across partitions into a single collaborative probability per reference sequence." },
  { t: "Prevalence adjustment", d: "Aggregated probabilities are recalibrated toward the observed prevalence, producing the Aggregated Probability Targets." },
  { t: "Federated knowledge distillation", d: "The Federated Compact Inference Model (1,553 parameters) is trained to match the Aggregated Probability Targets — Collaborative Knowledge Transfer." },
  { t: "Compact model evaluation", d: "The compact model is evaluated on the independent test set (2,704 sequences) against the Independent Baseline Inference Model and the best local model." },
];

export const methodology = [
  { t: "Dataset preparation", d: "Raw ICU records cleaned to 42 columns; five physiological features selected: HR, O2Sat, SBP, MAP, Resp." },
  { t: "Patient-level partitioning", d: "Splits made by patient ID to prevent leakage across training, validation and test." },
  { t: "Sequence construction", d: "For each eligible patient with a positive SepsisLabel, take the 12 observations immediately before the first positive label, excluding the onset observation; include the sequence only when all 12 preceding observations are available. For each negative patient, take the first 12 observations. Each patient contributes one sequence. Input shape: 12 observations × 5 features, ordered HR, O2Sat, SBP, MAP, Resp." },
  { t: "Four simulated hospital partitions", d: "Training patients divided into four near-equal partitions with matched positive counts." },
  { t: "Local model training", d: "LSTM, GRU, CNN-LSTM and MLP trained independently in each partition." },
  { t: "Reference dataset generation", d: "A shared reference set of 1,000 sequences is used for knowledge exchange." },
  { t: "Collaborative knowledge aggregation", d: "Local probabilities aggregated and prevalence-adjusted into target probabilities." },
  { t: "Federated knowledge distillation", d: "Compact model fitted to aggregated targets." },
  { t: "Threshold selection", d: "Decision threshold of 0.15 selected on validation data." },
  { t: "Independent test evaluation", d: "Final metrics computed once on the held-out test set." },
  { t: "Statistical analysis", d: "Paired bootstrap CIs and paired permutation tests with Holm correction." },
];

export const activity = [
  { when: "Experiment run", what: "Federated compact model evaluated on independent test set", tag: "Evaluation" },
  { when: "Statistics", what: "Paired permutation tests completed with Holm correction", tag: "Statistics" },
  { when: "Statistics", what: "Paired bootstrap confidence intervals computed", tag: "Statistics" },
  { when: "Calibration", what: "Decision threshold 0.15 selected on validation set", tag: "Threshold" },
  { when: "Training", what: "16 distributed local models trained across 4 partitions", tag: "Training" },
];

export const metricInfo: Record<string, string> = {
  AUROC: "Area under the ROC curve — ranking ability across all thresholds (0.5 = chance).",
  AUPRC: "Area under the precision-recall curve — more informative under class imbalance. Prevalence baseline ≈ 0.062.",
  "Log loss": "Cross-entropy of predicted probabilities. Lower is better.",
  "Brier score": "Mean squared error of probabilities. Lower is better.",
  Sensitivity: "Proportion of positive sequences correctly flagged (recall).",
  Specificity: "Proportion of negative sequences correctly not flagged.",
  Precision: "Proportion of flagged sequences that are truly positive (PPV).",
  "F1-score": "Harmonic mean of precision and sensitivity.",
  Threshold: "Probability cut-off above which a sequence is labelled high risk.",
  Parameters: "Number of trainable weights — a measure of model complexity.",
};
