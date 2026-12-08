// @vitest-environment node
import { expect, test } from "vitest";
import { createCsv } from "./csv-export.js";

test("escapes quotes, commas, multiline text, and missing values without losing raw numbers", () => {
  const columns = [
    { header: 'A "name"', accessor: (row) => row.name },
    { header: "Amount", accessor: (row) => row.amount },
  ];
  expect(createCsv([
    { name: 'One, "two"\nthree', amount: -12.5 },
    { name: null, amount: 0 },
  ], columns)).toBe('"A ""name""","Amount"\r\n"One, ""two""\nthree","-12.5"\r\n"","0"');
});

test.each(["=1+1", "+SUM(1,2)", "-formula", "@command", "\t =1+1"])(
  "prevents spreadsheet formula execution for text values: %s", (value) => {
    expect(createCsv([{ value }], [{ header: "Value", accessor: (row) => row.value }]))
      .toContain(`"'${value}"`);
  },
);
