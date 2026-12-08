import gridDefaults from "@datagrid/data-grid/config";
import { marketRows } from "@/configs/market-data";
import seedData from "@/server/mock-data";
import styles from "./DemoPage.module.css";
import { employeeManagementConfig } from "@/configs/employee-management";

const number = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
const signed = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2, signDisplay: "exceptZero" });
const green = { background: "#18382a", color: "#a1e2b8" };
const amber = { background: "#3d321e", color: "#efd08a" };
const blue = { background: "#20374c", color: "#b3d5fa" };
const red = { background: "#432830", color: "#f1b1bd" };
const neutral = { background: "#303542", color: "#d0d5e4" };

const stockColumns = [
  {
    id: "symbol", field: "symbol", header: "Symbol", width: 200, pinned: "left", filter: "text", groupable: false,
    accessor: (row) => `${row.symbol} ${row.company}`,
    render: (value, row) => (
      <span className={styles.company} title={value}>
        <span className={styles.companyMark} data-tone={row.tone} aria-hidden="true">{row.symbol.slice(0, 2)}</span>
        <span><strong>{row.symbol}</strong><small>{row.company}</small></span>
      </span>
    ),
  },
  { id: "exchange", field: "exchange", header: "Exchange", width: 125, filter: "select", options: ["NASDAQ", "NYSE"], tag: {} },
  { id: "price", field: "price", header: "Price", width: 125, type: "number", format: "currency", aggregate: "avg", groupable: false },
  {
    id: "change", field: "change", header: "Change %", width: 125, type: "number", groupable: false,
    render: (value) => <span className={styles.change} data-direction={value > 0 ? "up" : value < 0 ? "down" : "flat"}>
      <span aria-hidden="true">{value > 0 ? "\u2197" : value < 0 ? "\u2198" : "\u2014"}</span>{signed.format(value)}%
    </span>,
  },
  { id: "rating", field: "rating", header: "Analyst rating", width: 155, type: "number", display: { type: "rating" } },
  { id: "eps", field: "eps", header: "EPS", width: 100, type: "number", format: "currency", groupable: false },
  { id: "dailyVolume", field: "dailyVolume", header: "Volume", width: 125, type: "number", aggregate: "sum", groupable: false,
    render: (value) => `${number.format(value / 1000000)}M` },
  { id: "marketCap", field: "marketCap", header: "Market cap", width: 140, type: "number", groupable: false,
    render: (value) => `$${number.format(value / 1000000000)}B` },
  { id: "pe", field: "pe", header: "P/E", width: 95, type: "number", groupable: false },
  { id: "dividend", field: "dividend", header: "Div. yield", width: 120, type: "number", groupable: false,
    render: (value) => `${number.format(value)}%` },
  { id: "allocation", field: "allocation", header: "Allocation", width: 150, type: "number", groupable: false, display: { type: "progress" } },
  { id: "history", field: "volume", header: "7D activity", width: 145, sortable: false, groupable: false, display: { type: "barChart" } },
  { id: "industry", field: "industry", header: "Industry", width: 185, filter: "text" },
  { id: "sector", field: "sector", header: "Sector", width: 155, filter: "select", options: ["Technology", "Energy", "Healthcare"] },
];

const employeeRows = seedData.employees.slice(0, 12).map((row, index) => ({
  ...row,
  email: `${row.name.toLowerCase().replaceAll(" ", ".")}@example.com`,
  role: ["Software Engineer", "Account Executive", "Product Designer", "Operations Lead"][index % 4],
  location: ["London", "New York", "Bengaluru"][index % 3],
  employment: index % 5 === 0 ? "Contractor" : "Full-time",
  performance: 68 + index * 2,
}));

const projectNames = ["Customer Portal", "Analytics Platform", "Mobile App", "Design System", "Payments Upgrade", "Knowledge Base", "Data Pipeline", "Infrastructure Refresh"];
const projectRows = projectNames.map((name, index) => ({
  id: `PRJ-${101 + index}`, name, owner: employeeRows[index].name,
  team: ["Experience", "Data", "Platform", "Operations"][index % 4],
  priority: ["High", "Medium", "Low"][index % 3],
  status: ["In progress", "Planning", "On hold", "Completed"][index % 4],
  progress: [72, 18, 45, 100, 64, 32, 58, 100][index],
  budget: 85000 + index * 12500,
  spent: 64000 + index * 7000,
  dueAt: `2027-0${1 + index % 3}-${String(10 + index).padStart(2, "0")}`,
  tasks: 18 + index * 4,
}));
const projectColumns = [
  { id: "name", field: "name", header: "Project", width: 230, pinned: "left", filter: "text", groupable: false, display: { type: "icon", icon: "document" } },
  { id: "owner", field: "owner", header: "Owner", width: 170, filter: "text", groupable: false },
  { id: "team", field: "team", header: "Team", width: 140, filter: "select", options: ["Experience", "Data", "Platform", "Operations"], tag: {} },
  { id: "status", field: "status", header: "Status", width: 150, filter: "select", options: ["In progress", "Planning", "On hold", "Completed"],
    tag: { colors: { "In progress": blue, Planning: neutral, "On hold": amber, Completed: green } } },
  { id: "priority", field: "priority", header: "Priority", width: 120, filter: "select", options: ["High", "Medium", "Low"],
    comparator: "priority", sortValues: ["High", "Medium", "Low"], tag: { colors: { High: red, Medium: amber, Low: green } } },
  { id: "progress", field: "progress", header: "Progress", width: 170, type: "number", aggregate: "avg", groupable: false, display: { type: "progress" } },
  { id: "budget", field: "budget", header: "Budget", width: 145, type: "number", format: "currency", aggregate: "sum", groupable: false },
  { id: "spent", field: "spent", header: "Spent", width: 145, type: "number", format: "currency", aggregate: "sum", groupable: false },
  { id: "tasks", field: "tasks", header: "Tasks", width: 100, type: "number", aggregate: "sum", groupable: false },
  { id: "dueAt", field: "dueAt", header: "Due date", width: 145, type: "date", format: "date", groupable: false },
];

const baseConfig = {
  toolbar: { showColumnVisibility: true, showAggregateSummary: true },
  appearance: { design: "graphite", direction: "ltr" },
  features: { allowGrouping: true, allowEditing: false, allowAddRow: false, allowSelection: true, allowExport: true, syncUrl: false },
  table: { sticky: true, compact: true, striped: true, bordered: true, hover: true },
  pagination: { defaultPageSize: 20, pageSizes: [10, 20, 50] },
  formatting: { locale: "en-US", currency: "USD", maximumFractionDigits: 2 },
  columnSettings: { ...gridDefaults.columnSettings, minWidth: 90, defaultWidth: 150, maxWidth: 480 },
};

export const demoDatasets = [
  { id: "employees", title: "Employee Management", noun: "employees", rows: [], recordCount: 100, settingsKey: "employee-management-demo",
    description: "API-backed employees with nested department, designation and employment groups, editable records and expandable details. Switch to 50,000 records to use bounded server pagination.",
    disclaimer: "Synthetic employees with persistent demo edits. Counts, total salary and average salary cover all matching records. Grouped rows are paginated; no 50,000-row DOM is created. Undo/redo tracks successful writes.",
    config: employeeManagementConfig },
  { id: "projects", title: "Project Management", noun: "projects", rows: projectRows, settingsKey: "project-management-demo",
    description: "Track delivery, priorities, budgets and project progress.",
    disclaimer: "Illustrative projects. Footer values summarize matching project budgets, spending, tasks and average progress; group summaries cover loaded rows.",
    config: { ...baseConfig, rowId: "id", columns: projectColumns } },
  { id: "stocks", title: "Stock Ticker", noun: "companies", rows: marketRows, settingsKey: "stock-screener-demo",
    description: "Compare stock movements, analyst ratings and market activity.",
    disclaimer: "Fictional companies and illustrative values, not live quotes. The footer shows average price and total volume across all matching records; group summaries cover loaded rows.",
    config: { ...baseConfig, rowId: "symbol", columns: stockColumns } },
];
