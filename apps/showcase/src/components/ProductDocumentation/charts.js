export const chartDocumentation = {
  title: "Charts guide",
  introduction: "Render standalone charts from prepared data, or compose the builder and saved charts into your own workspace.",
  sections: [
    {
      id: "quick-start", title: "Getting started",
      paragraphs: [
        "Import Charts and buildChartData from @datagrid/charts. Raw records are not a Charts input: prepare them with the data engine first, then render the prepared data with the same column model.",
        "These are private workspace source packages, not published npm releases. Consuming bundlers must compile JSX and CSS Modules. The reusable chart package has no Next.js dependency.",
      ],
      examples: [{
        title: "A standalone revenue chart",
        code: `"use client";

import Charts, { buildChartData } from "@datagrid/charts";

const columns = [
  { id: "region", field: "region", header: "Region", type: "text" },
  { id: "revenue", field: "revenue", header: "Revenue", type: "number" },
];
const rows = [
  { region: "North", revenue: 42000 },
  { region: "South", revenue: 56000 },
  { region: "West", revenue: 61000 },
];
const data = buildChartData(rows, columns, {
  category: "region", fields: ["revenue"], aggregation: "sum",
}, "en-US");

export default function RevenueChart() {
  return <Charts type="bar" data={data} columns={columns}
    locale="en-US" config={{ title: "Regional revenue" }} />;
}`,
      }],
      links: [
        { title: "Explore the dashboard", href: "/charts/showcase" },
        { title: "Try chart settings", href: "/charts/playground" },
        { title: "Browse chart types", href: "/charts/components" },
      ],
    },
    {
      id: "data", title: "Data preparation and aggregation",
      paragraphs: [
        "buildChartData groups records by a category and aggregates the selected numeric fields. sum and avg use numeric measures; count uses an empty fields array and produces the __count series. Missing values remain distinct from zero.",
        "Prepared aggregate data includes category, aggregation, ordered series IDs, rowCount and groups with labels and value arrays. Supply numeric JSON values rather than formatted currency or numeric strings.",
        "The engine supports up to 50 categories and 12 numeric series. Lower limits may be configured in the workspace; oversized or malformed data fails rather than being silently truncated. Chart-specific constraints can be stricter.",
      ],
      examples: [{
        title: "Count records in each region",
        code: `const counts = buildChartData(rows, columns, {
  category: "region",
  fields: [],
  aggregation: "count",
}, "en-US");`,
      }],
    },
    {
      id: "compatibility", title: "Choose a compatible chart",
      paragraphs: [
        "Charts validates the data and the requested type. Use getChartChoices to inspect compatibility before presenting a picker; a choice with a reason is unavailable for that dataset. Changing a type does not silently change the selected fields.",
      ],
      examples: [{
        title: "Find suitable chart types",
        code: `import { getChartChoices } from "@datagrid/charts";

const categoryColumn = columns.find((column) => column.id === data.category);
const choices = getChartChoices(data, categoryColumn, "en-US");
const compatible = choices.filter((choice) => !choice.reason);
const recommended = compatible.find((choice) => choice.recommended);`,
      }],
      table: {
        label: "Chart compatibility overview", columns: ["Types", "Important constraints"],
        rows: [
          ["bar / horizontalBar", "Numeric measures; negative values and multiple series are supported."],
          ["stackedBar", "At least two non-negative series, sum aggregation and finite category totals."],
          ["line / area", "At least two adjacent category values in a series. Missing values leave gaps."],
          ["scatter / quadrant", "Exactly two measures and at least two complete category pairs. Points represent aggregated categories."],
          ["bubble", "Exactly three measures: X, Y, then size. Non-negative sizes and at least two complete, positive-size points."],
          ["pie / donut", "One non-negative sum/count series, a positive total and at most 12 categories."],
          ["radar", "3-12 category axes, at most six profiles and complete non-negative values with a positive maximum."],
          ["heatmap", "At least two measures and two categories. Missing values are not treated as zero."],
          ["waterfall", "One complete sum/count series and at least two categories; changes follow label order and produce a calculated total."],
          ["nightingale", "One complete non-negative series, a positive value and at most 24 categories. Sector area encodes magnitude."],
          ["slope", "Two selected measures with at least one complete category pair."],
          ["venn", "Explicit binary set membership, not inferred overlaps from aggregate totals."],
        ],
      },
    },
    {
      id: "appearance", title: "Titles, frames, legends and data views",
      paragraphs: [
        "Standalone Charts accepts a display config. It is not the same object as ChartWorkspace settings or a saved chart definition. Unknown standalone display keys are rejected.",
        "The legend sits at the top center inside the chart frame. View chart data is at the bottom, visually muted and start-aligned. showDescription controls aggregation/field/count metadata, not explanatory chart-type prose.",
      ],
      table: {
        label: "Standalone chart display configuration", columns: ["Option", "Default and behavior"],
        rows: [
          ["title", "Optional nonempty title; otherwise the figure derives its title."],
          ["showTitle", "true; show the title row."],
          ["showDescription", "true; show field/aggregation and record/category metadata."],
          ["showLegend", "true; show the legend inside the frame."],
          ["showDataTable", "true; show the View chart data control. Exact-value data remains accessible when visually hidden."],
          ["showFrame", "true; false removes border and background together."],
          ["showPreviewLabel", "true for the standalone figure; false hides the preview eyebrow."],
          ["dividers", "Quadrant only: finite x/y values within the displayed axes. Other chart types reject this setting."],
        ],
      },
      examples: [{
        title: "A minimal chart surface",
        code: `<Charts type="bar" data={data} columns={columns} config={{
  title: "Revenue",
  showFrame: false,
  showPreviewLabel: false,
  showDescription: false,
  showLegend: true,
  showDataTable: true,
}} />`,
      }],
    },
    {
      id: "interactions", title: "Interaction and localization",
      paragraphs: [
        "Hover or focus a mark for details; click, tap, Enter or Space pins it. Escape or a background click dismisses details. Focus the SVG and use arrows, Home and End to navigate marks in data order.",
        "Pass locale to Charts and also to data helpers and getChartChoices for consistent labels, formatting and compatibility messages. Shared locale/direction providers support scoped defaults. English, Arabic and German have built-in catalogs; Arabic defaults RTL.",
        "Column headings, category labels and application-owned error messages remain your responsibility. Keyboard focus, reduced-motion behavior and exact-value tables complement the visual chart; no accessibility certification is implied.",
      ],
    },
    {
      id: "venn", title: "Exact set overlaps",
      paragraphs: [
        "Mark two or three numeric columns with chartSet: true and give every record a 0 or 1 for every selected membership. Use mode: sets and count aggregation. Missing or nonbinary memberships are errors.",
        "Venn counts are mutually exclusive exact regions, including the outside region and zero counts. Circle geometry is schematic, not area-proportional; category sums cannot establish real intersections.",
      ],
      examples: [{
        title: "Prepare two explicit sets",
        code: `const setColumns = [
  { id: "email", field: "email", header: "Email", type: "number", chartSet: true },
  { id: "social", field: "social", header: "Social", type: "number", chartSet: true },
];
const memberships = [
  { email: 1, social: 0 },
  { email: 1, social: 1 },
  { email: 0, social: 1 },
];
const overlapData = buildChartData(memberships, setColumns, {
  mode: "sets", fields: ["email", "social"], aggregation: "count",
}, "en-US");

<Charts type="venn" data={overlapData} columns={setColumns} />;`,
      }],
    },
    {
      id: "workspace", title: "Builder and saved workspaces",
      paragraphs: [
        "ChartWorkspace is a separate named export. Supply columns, getData(spec, scope, signal), selection metadata and a stable persistenceKey. getData returns { kind: \"rows\", rows } or { kind: \"aggregated\", data }.",
        "The selected scope covers selected IDs even when hidden by filters or pagination; filtered scope covers every matching record, not only the loaded page. The application must enforce that scope and honor cancellation.",
        "Workspace config supports allowedTypes, allowedAggregations, defaults, limits, display flags, items and persistence. readChartSettings validates those settings. Persistence is enabled by default; turn persistence.enabled off for an ephemeral workspace.",
        "Pinned charts appear above the grid's entire table area when using the grid integration. Copy settings and remove actions are icons. Saved definitions store configuration, not an immutable snapshot of the underlying records.",
      ],
      note: "A server-aggregated getData response must satisfy the same prepared-data contract and limits as local data. validateChartData is exported for this contract; failures must not become empty successful charts.",
    },
    {
      id: "grid-integration", title: "Use charts with DataGrid",
      paragraphs: [
        "Use the @datagrid/data-grid/charts entry for a grid with the builder and pinned charts. The base @datagrid/data-grid entry does not include that optional integration. DataGrid supplies scoped records or remote transport; Charts owns its UI, data analysis, schema, locale catalogs and saved settings.",
        "For server-backed grids, provide the chart capability through the adapter or api.chartUrl. Do not aggregate just the currently visible page and label it as all filtered records.",
      ],
      examples: [{
        title: "Opt into chart composition",
        code: `import DataGrid from "@datagrid/data-grid/charts";

<DataGrid rows={rows} columns={columns} config={{
  features: { allowCharts: true },
  charts: { showLegend: true, showFrame: true },
}} />;`,
      }],
      links: [{ title: "Grid chart API contract", href: "/advanced-data-grid/documentation/api#advanced-api" }],
    },
    {
      id: "architecture", title: "Architecture and API boundaries",
      table: {
        label: "Chart package responsibilities", columns: ["Export or layer", "Responsibility"],
        rows: [
          ["Charts / ChartFigure", "Validated standalone rendering and interactive SVG figures."],
          ["buildChartData / readChartOptions", "Record grouping, aggregation, input options and limits."],
          ["validateChartData", "Validate prepared/remote data against the requested options and columns."],
          ["getChartChoices / ChartTypePicker", "Compatibility, recommendations and the chart-type selection UI."],
          ["ChartWorkspace", "Data-source orchestration, builder, saved definitions and persistence."],
          ["Data Grid integration", "Optional composition that supplies scope, transport and a placement host; it does not own chart algorithms."],
        ],
      },
    },
  ],
};
