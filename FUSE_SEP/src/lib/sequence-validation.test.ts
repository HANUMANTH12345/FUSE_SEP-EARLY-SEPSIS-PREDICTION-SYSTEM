import { describe, expect, it } from "vitest";
import { emptyRows, parseCsv, validateRows } from "./sequence-validation";

const good = "HR,O2Sat,SBP,MAP,Resp\n" + Array.from({ length: 12 }, () => "80,97,120,85,16").join("\n");
describe("sequence validation", () => {
  it("accepts exactly 12 complete numeric rows", () => expect(parseCsv(good).issues).toEqual([]));
  it("rejects 11 rows", () => expect(parseCsv(good.split("\n").slice(0, 12).join("\n")).issues[0]).toMatch(/Expected 12/));
  it("rejects missing column", () => expect(parseCsv("HR,O2Sat,SBP,MAP\n1,2,3,4").issues[0]).toMatch(/Resp/));
  it("flags missing values", () => expect(validateRows(emptyRows()).length).toBe(60));
  it("flags non-numeric", () => expect(parseCsv(good.replace("80,97", "abc,97")).issues[0]).toMatch(/numeric/));
});
