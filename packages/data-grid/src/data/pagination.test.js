import { expect, test } from "vitest";
import { getPageItems } from "./pagination.js";

test.each([
  [1, 1, [1]],
  [4, 7, [1, 2, 3, 4, 5, 6, 7]],
  [1, 100, [1, 2, 3, 4, 5, "gap-end", 100]],
  [4, 100, [1, 2, 3, 4, 5, "gap-end", 100]],
  [50, 100, [1, "gap-start", 49, 50, 51, "gap-end", 100]],
  [97, 100, [1, "gap-start", 96, 97, 98, 99, 100]],
  [100, 100, [1, "gap-start", 96, 97, 98, 99, 100]],
])("keeps the pagination slots bounded at page %i of %i", (page, total, expected) => {
  expect(getPageItems(page, total)).toEqual(expected);
});
