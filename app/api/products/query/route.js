import { categories, listProducts, productsUnavailable } from "../store";

const fields = ["name", "category", "price", "stock"];
const numericFields = ["price", "stock"];
const emptyOperators = ["isEmpty", "isNotEmpty"];
const comparisonOperators = ["greaterThan", "greaterOrEqual", "lessThan", "lessOrEqual"];
const textOperators = ["contains", "startsWith", "endsWith"];
const collator = new Intl.Collator("en-US", { sensitivity: "base", numeric: true });
const normalize = (value) => String(value ?? "").trim().toLowerCase();
const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const positiveInteger = (value) => Number.isSafeInteger(value) && value > 0;

// Validate the rule's field, operator, and input type before comparing products.
function validCondition(condition) {
  if (!isObject(condition)) return false;
  const { id, columnId, operator, value } = condition;
  if (!positiveInteger(id) || !fields.includes(columnId) || typeof value !== "string") return false;
  if (emptyOperators.includes(operator)) return true;
  const equality = operator === "equals" || operator === "notEquals";
  if (numericFields.includes(columnId)) {
    return (equality || comparisonOperators.includes(operator)) && (!value.trim() || Number.isFinite(Number(value)));
  }
  if (columnId === "category") return equality && (!value.trim() || categories.includes(value));
  return equality || textOperators.includes(operator);
}

// Validate the public query and default any omitted search, filters, sorting, or conditions.
function readQuery(body) {
  if (!isObject(body)) throw new RangeError("Send a JSON query object.");
  const { page, pageSize, search = "", filters = {}, sorting = [], conditions = [], match = "and" } = body;
  if (!positiveInteger(page) || ![5, 10, 20].includes(pageSize)) {
    throw new RangeError("Use a positive page number and a pageSize of 5, 10, or 20.");
  }
  if (typeof search !== "string" || !isObject(filters) ||
      !Object.entries(filters).every(([field, value]) => typeof value === "string" &&
        (field === "name" || (field === "category" && (!value.trim() || categories.includes(value)))))) {
    throw new RangeError("Use text search and filters for name or category.");
  }
  if (!Array.isArray(sorting) || !sorting.every((sort) => isObject(sort) && fields.includes(sort.columnId) &&
      ["asc", "desc"].includes(sort.direction)) || new Set(sorting.map((sort) => sort.columnId)).size !== sorting.length) {
    throw new RangeError("Use unique product columns and asc or desc sort directions.");
  }
  if (!["and", "or"].includes(match) || !Array.isArray(conditions) || !conditions.every(validCondition) ||
      new Set(conditions.map((condition) => condition.id)).size !== conditions.length) {
    throw new RangeError("Use valid advanced conditions with unique IDs and match set to and or or.");
  }
  return { page, pageSize, search, filters, sorting, conditions, match };
}

// Evaluate one advanced rule on a row. Empty-value operators take no operand.
function matchesCondition(row, { columnId, operator, value }) {
  const raw = row[columnId];
  const actual = numericFields.includes(columnId) ? raw : normalize(raw);
  const expected = numericFields.includes(columnId) ? Number(value) : normalize(value);
  switch (operator) {
    case "isEmpty": return normalize(raw) === "";
    case "isNotEmpty": return normalize(raw) !== "";
    case "equals": return actual === expected;
    case "notEquals": return actual !== expected;
    case "contains": return actual.includes(expected);
    case "startsWith": return actual.startsWith(expected);
    case "endsWith": return actual.endsWith(expected);
    case "greaterThan": return actual > expected;
    case "greaterOrEqual": return actual >= expected;
    case "lessThan": return actual < expected;
    case "lessOrEqual": return actual <= expected;
    default: throw new RangeError("Unsupported product filter operator.");
  }
}

// Process the full sample inventory before slicing the requested page.
function queryProducts(products, query) {
  const { page, pageSize, search, filters, sorting, conditions, match } = query;
  const term = normalize(search);
  const name = normalize(filters.name);
  const category = normalize(filters.category);
  const active = conditions.filter(({ operator, value }) => emptyOperators.includes(operator) || value.trim());
  const rows = products.filter((row) =>
    (!term || fields.some((field) => normalize(row[field]).includes(term))) &&
    (!name || normalize(row.name).includes(name)) &&
    (!category || normalize(row.category) === category) &&
    (!active.length || (match === "and"
      ? active.every((condition) => matchesCondition(row, condition))
      : active.some((condition) => matchesCondition(row, condition)))));

  if (sorting.length) {
    rows.sort((left, right) => {
      for (const { columnId, direction } of sorting) {
        const order = numericFields.includes(columnId) ? left[columnId] - right[columnId]
          : collator.compare(left[columnId], right[columnId]);
        if (order) return direction === "asc" ? order : -order;
      }
      return 0;
    });
  }

  const total = rows.length;
  const offset = (Math.min(page, Math.max(1, Math.ceil(total / pageSize))) - 1) * pageSize;
  return { rows: rows.slice(offset, offset + pageSize), total };
}

// POST accepts { page, pageSize, search?, filters?, sorting?, conditions?, match? }.
// It returns { rows: Product[], total: number }, where total is the count before pagination.
export async function POST(request) {
  let query;
  try {
    query = readQuery(await request.json());
  } catch (error) {
    const message = error instanceof RangeError ? error.message : "Send a valid JSON query.";
    return Response.json({ error: message }, { status: 400 });
  }
  try {
    return Response.json(queryProducts(listProducts(), query), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return productsUnavailable(error);
  }
}
