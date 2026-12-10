export const gridDocumentation = {
  title: "Getting started",
  introduction: "Use the grid directly for loaded records, or use ApiGrid to connect a backend. Columns and behavior are separate inputs.",
  sections: [
    {
      id: "installation", title: "Package and setup",
      paragraphs: [
        "Import the reusable component from @datagrid/data-grid, not from the showcase application. The suite currently ships as private workspace source packages, not published npm releases. A consuming bundler must compile JSX and CSS Modules.",
        "In this repository, npm ci installs the workspaces and npm run dev starts the showcase. In Next.js, place interactive integration code and callback props in a Client Component.",
      ],
      links: [
        { title: "Try the showcase", href: "/advanced-data-grid/showcase" },
        { title: "Open the playground", href: "/advanced-data-grid/playground" },
      ],
    },
    {
      id: "quick-start", title: "Render your first grid",
      paragraphs: [
        "Pass records through rows. Supply columns to control headings, types and editors, and use config only for behavioral settings. Omitted settings inherit defaults; nested option objects merge and supplied arrays replace defaults.",
      ],
      examples: [{
        title: "A grid with explicit columns and partial configuration",
        code: `"use client";

import DataGrid from "@datagrid/data-grid";

const columns = [
  { id: "name", field: "name", header: "Name" },
  { id: "amount", field: "amount", header: "Amount",
    type: "number", format: "currency", aggregate: "sum" },
];

export default function Orders({ rows }) {
  return <DataGrid rows={rows} columns={columns} config={{
    rowId: "id",
    formatting: { currency: "USD" },
    pagination: { defaultPageSize: 10 },
  }} />;
}`,
      }],
      note: "rows is the supported data prop. rowData and config.columns are rejected. Showcase bindings can group these concerns, but splitGridBinding(binding) must separate them before rendering.",
    },
    {
      id: "data-and-identity", title: "Data, columns and row identity",
      table: {
        label: "Data Grid input behavior", columns: ["Input", "Behavior"],
        rows: [
          ["rows", "An array of records. An empty array intentionally renders an empty grid; it never becomes sample data."],
          ["columns", "Explicit field-based definitions override inference. Without columns, nonempty rows infer top-level keys; inferred cells are read-only."],
          ["config.rowId / getRowId", "Use a stable, unique identity for every record. Set rowId when the identity field is not id; getRowId supports programmatic identity."],
          ["No data props", "A completely unconfigured DataGrid includes its built-in read-only sample preview. Configured grids without rows show a missing-data message instead."],
          ["Nested records", "Define detail columns with child columns for embedded arrays, or use renderRowDetails for application-owned detail content."],
        ],
      },
    },
    {
      id: "configuration", title: "Configure the experience",
      paragraphs: [
        "The configuration reference documents the live defaults, every column option and each supported setting. The Configs panel on that reference page changes session preview settings, not backend permissions.",
        "Pagination supports pagination, lazy and none modes. Client-side lazy loading reveals records already in memory; loading remote records needs a server adapter. Grouping and aggregate scope depend on the adapter and returned metadata.",
      ],
      examples: [{
        title: "Enable selected capabilities",
        code: `const config = {
  appearance: { design: "inherit" },
  features: { allowGrouping: true, allowAdvancedFilters: true },
  toolbar: { showColumnVisibility: true, showAggregateSummary: true },
  pagination: { mode: "lazy", lazyLoadTrigger: "button" },
  formatting: { locale: "en-US", timeZone: "UTC", currency: "USD" },
};`,
      }],
      links: [
        { title: "Full configuration reference", href: "/advanced-data-grid/documentation/configuration" },
        { title: "Capabilities and implementation limits", href: "/advanced-data-grid/components" },
      ],
    },
    {
      id: "backend", title: "Connect a backend",
      paragraphs: [
        "ApiGrid is a named export of @datagrid/data-grid. Client mode uses api.listUrl and loads all records; server mode POSTs the active query to api.queryUrl. Response data uses rows by default. Server responses include the matching total before pagination.",
        "Alternatively, supply an adapter with mode and list(signal) or query(query, signal). Mutation, export, chart and history methods are optional capabilities. Requests must preserve typed record values and stable IDs.",
        "A server must enforce access, allowed fields, validation and write permissions. A visible editing control or a feature flag does not authorize an operation.",
      ],
      examples: [{
        title: "Server-paginated Products integration",
        code: `import { ApiGrid } from "@datagrid/data-grid";

const columns = [
  { id: "name", field: "name", header: "Product" },
  { id: "price", field: "price", header: "Price", type: "number" },
];

<ApiGrid columns={columns} config={{
  rowId: "sku",
  features: { allowAddRow: false },
  pagination: { defaultPageSize: 5, pageSizes: [5, 10, 20] },
  api: { mode: "server", queryUrl: "/api/products/query" },
}} />;`,
      }],
      links: [{ title: "Requests, responses and API error handling", href: "/advanced-data-grid/documentation/api" }],
    },
    {
      id: "composition", title: "Compose forms and charts",
      paragraphs: [
        "The base grid uses the form package for its default Add Row drawer. Supply addFormConfig to use the schema-driven form and addFormProps for providers or mapValues. Existing grid creation, validation and history remain in control.",
        "Import @datagrid/data-grid/charts when you want the chart builder and saved charts above the table. The chart package owns visualization and saved definitions; the grid supplies scoped data and optional remote transport.",
      ],
      links: [
        { title: "Dynamic Form integration", href: "/dynamic-form/documentation#grid-integration" },
        { title: "Chart integration", href: "/charts/documentation#grid-integration" },
      ],
    },
    {
      id: "localization", title: "Localization and design",
      paragraphs: [
        "Set formatting.locale in config, or pass locale to override it. English, Arabic and German select built-in message catalogs; Arabic defaults to RTL. Other valid locales retain their formatting and use English built-in messages.",
        "Column headings, record values and backend messages remain application-owned. Locale does not change the currency or time zone. The six designs are inherit, light, dark, graphite, contrast and minimalist.",
      ],
    },
    {
      id: "architecture", title: "Architecture and boundaries",
      paragraphs: [
        "Core owns framework-independent query and validation rules. UI owns shared primitives and design/direction contexts. Data Grid owns the table, adapters and state; Forms and Charts own their respective engines. Only the showcase depends on Next.js.",
        "The grid is not a spreadsheet engine or a supported headless controller. Consult the capability catalog for partial and unsupported behavior instead of assuming feature parity with other grids.",
      ],
      links: [{ title: "Folder structure and data-flow diagram", href: "/advanced-data-grid/documentation/architecture" }],
    },
  ],
};
