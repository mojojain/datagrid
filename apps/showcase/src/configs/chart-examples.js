import { buildChartData, chartTypes } from "@datagrid/charts/data";

const locale = "en-US";
const revenueColumns = [
  { id: "region", field: "region", header: "Region", type: "text" },
  { id: "online", field: "online", header: "Online revenue", type: "number" },
  { id: "retail", field: "retail", header: "Retail revenue", type: "number" },
  { id: "orders", field: "orders", header: "Orders", type: "number" },
  { id: "previous", field: "previous", header: "Previous quarter", type: "number" },
  { id: "current", field: "current", header: "Current quarter", type: "number" },
];
const revenueRows = [
  { region: "Central", online: 42000, retail: 36000, orders: 320, previous: 70000 },
  { region: "East", online: 56000, retail: 28000, orders: 410, previous: 91000 },
  { region: "North", online: 64000, retail: 52000, orders: 580, previous: 98000 },
  { region: "Northeast", online: 31000, retail: 47000, orders: 290, previous: 82000 },
  { region: "South", online: 48000, retail: 61000, orders: 530, previous: 93000 },
  { region: "West", online: 72000, retail: 43000, orders: 620, previous: 104000 },
].map((row) => ({ ...row, current: row.online + row.retail }));

const comparison = {
  columns: revenueColumns,
  data: buildChartData(revenueRows, revenueColumns, {
    category: "region", fields: ["online", "retail"], aggregation: "sum",
  }, locale),
};
const shares = {
  columns: revenueColumns,
  data: buildChartData(revenueRows, revenueColumns, {
    category: "region", fields: ["current"], aggregation: "sum",
  }, locale),
};
const bubbles = {
  columns: revenueColumns,
  data: buildChartData(revenueRows, revenueColumns, {
    category: "region", fields: ["online", "retail", "orders"], aggregation: "sum",
  }, locale),
};
const slopes = {
  columns: revenueColumns,
  data: buildChartData(revenueRows, revenueColumns, {
    category: "region", fields: ["previous", "current"], aggregation: "sum",
  }, locale),
};

const monthlyColumns = [
  { id: "month", field: "month", header: "Month", type: "date" },
  { id: "revenue", field: "revenue", header: "Revenue", type: "number" },
  { id: "cost", field: "cost", header: "Cost", type: "number" },
];
const monthlyRows = [
  { month: "2026-01-01", revenue: 82000, cost: 54000 },
  { month: "2026-02-01", revenue: 96000, cost: 58000 },
  { month: "2026-03-01", revenue: 91000, cost: 62000 },
  { month: "2026-04-01", revenue: 118000, cost: 67000 },
  { month: "2026-05-01", revenue: 132000, cost: 71000 },
  { month: "2026-06-01", revenue: 149000, cost: 76000 },
];
const trends = {
  columns: monthlyColumns,
  data: buildChartData(monthlyRows, monthlyColumns, {
    category: "month", fields: ["revenue", "cost"], aggregation: "sum",
  }, locale),
};

const cashColumns = [
  { id: "step", field: "step", header: "Cash flow", type: "text" },
  { id: "amount", field: "amount", header: "Amount", type: "number" },
];
const cashRows = [
  { step: "1. Opening balance", amount: 80000 },
  { step: "2. Sales", amount: 125000 },
  { step: "3. Refunds", amount: -12000 },
  { step: "4. Payroll", amount: -54000 },
  { step: "5. Operations", amount: -23000 },
  { step: "6. Other income", amount: 18000 },
];
const cashFlow = {
  columns: cashColumns,
  data: buildChartData(cashRows, cashColumns, {
    category: "step", fields: ["amount"], aggregation: "sum",
  }, locale),
};

const membershipColumns = [
  { id: "email", field: "email", header: "Email", type: "number", chartSet: true },
  { id: "search", field: "search", header: "Search", type: "number", chartSet: true },
  { id: "social", field: "social", header: "Social", type: "number", chartSet: true },
];
const membershipRows = [
  [0, 0, 0, 6], [1, 0, 0, 18], [0, 1, 0, 22], [0, 0, 1, 14],
  [1, 1, 0, 12], [1, 0, 1, 9], [0, 1, 1, 11], [1, 1, 1, 8],
].flatMap(([email, search, social, count]) =>
  Array.from({ length: count }, () => ({ email, search, social })));
const overlaps = {
  columns: membershipColumns,
  data: buildChartData(membershipRows, membershipColumns, {
    mode: "sets", fields: ["email", "search", "social"], aggregation: "count",
  }, locale),
};

const samples = {
  bar: comparison,
  horizontalBar: comparison,
  stackedBar: comparison,
  line: trends,
  area: trends,
  scatter: comparison,
  bubble: bubbles,
  pie: shares,
  donut: shares,
  radar: comparison,
  heatmap: comparison,
  waterfall: cashFlow,
  venn: overlaps,
  quadrant: comparison,
  nightingale: shares,
  slope: slopes,
};

export const chartExamples = chartTypes.map((type) => ({
  type, columns: samples[type].columns, data: samples[type].data,
}));
