import { FEATURES, SEQ_LEN } from "@/data/fuse-sep";
export type Row = Record<(typeof FEATURES)[number], string>;
export const emptyRows = (): Row[] => Array.from({ length: SEQ_LEN }, () => Object.fromEntries(FEATURES.map((f) => [f, ""])) as Row);

export function validateRows(rows: Row[]): string[] {
  const issues: string[] = [];
  if (rows.length !== SEQ_LEN) issues.push(`Expected ${SEQ_LEN} observations, found ${rows.length}.`);
  rows.forEach((r, i) => FEATURES.forEach((f) => {
    const v = (r[f] ?? "").trim();
    if (v === "") issues.push(`Row ${i + 1}: ${f} is missing.`);
    else if (!Number.isFinite(Number(v))) issues.push(`Row ${i + 1}: ${f} must be numeric ("${v}").`);
  }));
  return issues;
}

export function parseCsv(text: string): { rows: Row[]; issues: string[] } {
  const lines = text.trim().split(/\r?\n/).filter((l) => l.trim() !== "");
  if (lines.length === 0) return { rows: [], issues: ["CSV file is empty."] };
  const header = (lines[0] ?? "").split(",").map((h) => h.trim());
  const missing = FEATURES.filter((f) => !header.includes(f));
  if (missing.length) return { rows: [], issues: [`CSV header missing column(s): ${missing.join(", ")}. Expected: ${FEATURES.join(",")}.`] };
  const rows = lines.slice(1).map((l) => {
    const cells = l.split(",");
    return Object.fromEntries(FEATURES.map((f) => [f, (cells[header.indexOf(f)] ?? "").trim()])) as Row;
  });
  return { rows, issues: validateRows(rows) };
}
