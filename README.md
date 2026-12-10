# DataGrid UI

A reusable React suite for **Advanced Data Grid**, **Dynamic Form**, and **Charts**,
with a shared product homepage, interactive showcases, configurable playgrounds,
component catalogs and integration documentation.
Built with Next.js, JavaScript, and CSS Modules.

## Website structure

The homepage (`/`) introduces all three products, with live component previews.
Every product has the same navigation:

| Product | Showcase | Playground | Components | Documentation |
| --- | --- | --- | --- | --- |
| Advanced Data Grid | `/advanced-data-grid/showcase` | `/advanced-data-grid/playground` | `/advanced-data-grid/components` | `/advanced-data-grid/documentation` |
| Dynamic Form | `/dynamic-form/showcase` | `/dynamic-form/playground` | `/dynamic-form/components` | `/dynamic-form/documentation` |
| Charts | `/charts/showcase` | `/charts/playground` | `/charts/components` | `/charts/documentation` |

Showcases demonstrate complete workflows. Playgrounds expose interactive
configuration. Component pages catalog individual controls, chart types, or grid
capabilities and their limits. Shared navigation includes product switching,
section links, breadcrumbs, responsive navigation and the light/dark toggle.
The default website appearance uses Employee Management's dark blue-green
surfaces and **#C4F168** lime accent across all three products. New visitors
start in dark mode regardless of the device preference. The toggle retains
the light-mode option and respects the explicit choice saved in browser storage.
Light-mode links use a darker green for readability; primary homepage actions
and branding retain the lime accent. Homepage product cards and preview tabs
distinguish Forms with teal and Charts with amber, while Data Grid retains lime.
Components using the `inherit` design
follow the website tokens, while explicitly selected component designs remain
independent. Standalone package consumers without website tokens retain the
existing theme fallbacks.
Each product owns its documentation; there is no shared Resources section.
The grid documentation includes Getting started, Configuration, API reference
and Architecture. The form guide covers fields, validation, conditions,
providers, steppers, submissions and Add Row integration. The chart guide covers
data preparation, compatibility, presentation, interactions, workspaces and
grid integration. Each guide documents its own architecture and current limits.

Previous URLs are retained as redirects: `/demo` to the grid showcase,
`/showcase` to its playground, `/features` to its component catalog, `/forms` to
the form catalog, `/charts` to the chart catalog, and both `/playground` and
`/playground/forms` to the form playground. The new grid and form root URLs open
their showcases. Product metadata and routes are centralized in
[products.js](./apps/showcase/src/configs/products.js); suite copy lives in
`placeholders.site`. Old documentation URLs also redirect:
`/configuration` to `/advanced-data-grid/documentation/configuration`,
`/apis` to `/advanced-data-grid/documentation/api`, and `/architecture` to
`/advanced-data-grid/documentation/architecture`. Existing content is preserved
there; the reusable package APIs are unchanged.

The three guide contents live in
[ProductDocumentation/](./apps/showcase/src/components/ProductDocumentation/),
using the shared documentation renderer and responsive table of contents.

## Workspace quick start

```bash
npm ci
npm run dev
```

The root commands still work: `dev`, `start`, and `build` target the Next.js
showcase in `apps/showcase`; tests and ESLint run across the workspace.
Local databases stay in the root `.data/` directory. No data migration is
required, and `GRID_DATABASE_PATH` / `PRODUCTS_DATABASE_PATH` still override it.

On Vercel (`VERCEL=1`), the demo databases default to the writable temporary
directory (`/tmp/datagrid`), not the read-only deployment directory. Employee
and product samples are generated automatically; do not commit or upload local
SQLite files. Explicit database-path overrides still take precedence and must
point to writable locations.

Vercel storage is **temporary and instance-local**: edits and undo/redo history
can reset on cold starts or redeployments, and different function instances can
have different data. This mode is for the showcase only. Use a shared
database/API for durable, consistent data across requests and users.

The reusable suite consists of five source packages:

| Package | Public entry |
| --- | --- |
| `@datagrid/core` | Framework-independent query, aggregation, and validation |
| `@datagrid/ui` | Shared React controls and scoped theme/direction contexts |
| `@datagrid/charts` | Standalone `Charts`, builder/workspace, renderers, data engine, schema, catalogs and saved settings |
| `@datagrid/dynamic-form` | JSON Schema `DynamicForm`, wizard, configuration validation and `AddRecordDrawer` |
| `@datagrid/data-grid` | `DataGrid` and `ApiGrid`, with form composition and a thin charts integration |

Use `@datagrid/data-grid/charts` for a grid with the chart builder and saved charts
above the table. The chart package owns every chart UI, data-analysis routine,
definition/default/schema, translation, clipboard action and persistence hook.
The grid only supplies scoped data/remote transport, a placement host and a
preference namespace. Its schema delegates chart validation to the chart package.
The base grid uses the form package for its default Add Row drawer. It also
accepts `renderCharts` and `renderAddForm` slots for custom integrations;
`ApiGrid` accepts `GridComponent` and `renderCreateForm` for the same composition.

Each package has an explicit export map; React is a peer dependency, and only
the showcase depends on Next.js. These are private workspace source packages,
not published npm releases: consuming bundlers must compile JSX and CSS Modules.
No new build system or state-management dependency is required.

English, Arabic and German message catalogs belong to their packages, while
website and dataset labels remain in the showcase. Component locales select
built-in translations and formatting; Arabic also enables RTL automatically.
There is no website language selector.

### Component languages

Set `formatting.locale` in a grid's partial configuration. Regional variants
select the same language catalog:

```jsx
<DataGrid rows={rows} columns={columns} config={{ formatting: { locale: "ar-SA" } }} />
<DataGrid rows={rows} columns={columns} config={{ formatting: { locale: "de-DE" } }} />
```

The grid's optional `locale` prop overrides that setting. Standalone
`ChartFigure` and `ChartTypePicker` accept `locale`. Schema-based `DynamicForm`
reads `config.locale`; its `locale` prop overrides that setting.
The existing column-based form and `AddRecordDrawer` accept `locale` or read
`config.formatting.locale`.
For a standalone chart picker, pass the same locale to
`getChartChoices(data, categoryColumn, locale)` to localize compatibility reasons.
The chart-package data helpers also accept an optional locale argument for
localized validation messages and empty category labels.

Use the shared provider to give multiple components one default:

```jsx
import { LocaleProvider } from "@datagrid/core/i18n";

<LocaleProvider locale="ar-SA">
  <DataGrid rows={rows} columns={columns} />
  <ChartFigure data={chartData} type="bar" columns={columns} />
  <DynamicForm config={{ rowId: "id" }} columns={columns} onCreate={createRecord} />
</LocaleProvider>
```

Explicit component/config locales take precedence over the provider. English
is the default; other valid Intl locales retain their requested formatting and
use English built-in messages. Column headers, field names, row values,
custom content and external API error messages remain application-owned: supply
their translations yourself. Changing locale does not change the currency,
time zone or record values. Localization state is scoped to each provider/grid,
not a mutable process-wide language.

## Start here: data and config

The flow is explicit:

1. An integration chooses its dataset: `<RecordsGrid config={datasetConfigs.sales} />`.
2. `RecordsGrid` fetches the records and applies the live session preview
   unless the integration supplies an independent grid config.
3. It renders `<DataGrid rows={rows} columns={columns} config={config} />`, plus mutation callbacks.
4. `DataGrid` reads the column model separately from behavioral config and row identity.

| What you want to change | Where it lives |
| --- | --- |
| Default columns and headers | [columns.json](./packages/data-grid/src/schema/columns.json), separate from config |
| Default row ID and grid behavior | [grid.json](./packages/data-grid/src/schema/grid.json) |
| Three-tab demo columns, records, and grid settings | [demo-datasets.jsx](./apps/showcase/src/components/DemoPage/demo-datasets.jsx) |
| Products example with separate API endpoints | [Products API contract](./apps/showcase/src/app/api/products/README.md) |
| Sales API validation, page-size limits, and server-generated IDs | `datasets.sales` in [apps/showcase/src/configs/app.json](./apps/showcase/src/configs/app.json) |
| Employee or blog columns | `datasets.employees.columns` / `datasets.blogs.columns` in the same file |
| Column headings and other UI text | [apps/showcase/src/configs/placeholders.js](./apps/showcase/src/configs/placeholders.js) |
| Shared grid defaults, themes, and feature switches | [packages/data-grid/src/schema/grid.json](./packages/data-grid/src/schema/grid.json) |
| API loading, errors, retries, and mutation wiring | [RecordsGrid](./apps/showcase/src/components/RecordsGrid/RecordsGrid.jsx) |
| Table rendering and interaction | [DataGrid](./packages/data-grid/src/components/DataGrid/DataGrid.jsx) |
| Demo seed records | [apps/showcase/src/server/mock-data.js](./apps/showcase/src/server/mock-data.js) |
| Documentation header, navigation, and demo context | [AppShell](./apps/showcase/src/components/AppShell/AppShell.jsx) |

Open **Data Grid > Documentation** (`/advanced-data-grid/documentation`) for setup
and integration. Its **Configuration** page documents settings, **API reference**
contains the reusable Products API contract, and **Architecture** includes the
annotated folder tree and client/server data-flow diagram.
Open **Data Grid > Components** (`/advanced-data-grid/components`) for a searchable capability catalog covering
sorting/filtering, hierarchy, editing, rendering, platform support, and additional
implemented features. Each capability is marked **Available**, **Partial**, or
**Not available**, with implementation limits rather than roadmap promises.
Counts are derived from the deduplicated catalog in
[apps/showcase/src/configs/features.js](./apps/showcase/src/configs/features.js), not from demo feature flags.
The [Mermaid source](./apps/showcase/src/app/architecture/datagrid-flow.mmd) is checked in alongside
the [rendered SVG](./apps/showcase/public/datagrid-flow.svg), so the page needs no Mermaid runtime.
To regenerate the SVG, run the following with a Puppeteer-compatible browser:

```bash
npx --yes --package=@mermaid-js/mermaid-cli@11.12.0 mmdc \
  -i apps/showcase/src/app/architecture/datagrid-flow.mmd -o apps/showcase/public/datagrid-flow.svg -b transparent
```

The index route (`/`) is a standalone suite homepage. `/advanced-data-grid/showcase` contains Employee
Management, Project Management and Stock Ticker tabs.
The former `/default`, `/employees`, `/sales`, `/products` and `/blogs` pages
have been deleted, not redirected. Their sample data, reusable grid components
and API routes remain available. The shell uses the URL for navigation highlighting.
`apps/showcase/src/configs/app.js` validates the saved app file; its named `datasetConfigs` export
contains dataset definitions with default columns/row ID filled in when omitted,
while its default export resolves all grid settings for the demo API handlers.

### Retained default dataset configuration

The Default dataset has no dedicated page. Its reusable columns are defined once
in [columns.json](./packages/data-grid/src/schema/columns.json), not duplicated in the app config.

The 100 sample records demonstrate:

- Text, email, numeric, date, URL, textarea, and select editors.
- Plain numbers, formatted currency/dates, nullable values, colored tags,
  theme-based tags, and a read-only, unsortable reference column.
- Search, basic/advanced filters, multi-sort, pagination, resize/reorder,
  selection, inline/bulk editing, creation, deletion, and CSV export.

Default's mock API permits editing and bulk editing. The retained Employee,
Sales and Blog APIs keep their existing permissions. Integrations can configure
designs, spacing and pagination/lazy/none modes independently. Mutations use
the same persistent SQLite store, with
separate dataset/scenario scopes.

The component API separates data, column definitions and behavior:

```jsx
import Datagrid from "@datagrid/data-grid";

const columns = [
  { id: "name", field: "name", header: "Name" },
  { id: "age", field: "age", header: "Age", type: "number" },
];

const config = { pagination: { mode: "lazy" } };
<Datagrid rows={data} columns={columns} config={config} />
<Datagrid rows={data} columns={columns} />
<Datagrid rows={data} />
```

`rows` is the only supported record-data prop; the former `rowData` prop is
rejected. `columns` is not part of config: passing `config.columns` produces a
clear error. Omit `config` for shared behavioral defaults, or provide only your
overrides. When `columns` is omitted and `rows` is nonempty, the grid generates
its column model from the supplied JSON records.

Inference includes every top-level key across all rows, in first-seen order,
and uses the key as its heading with the first letter capitalized. Fields whose non-null values are consistently
finite numbers use numeric sorting and filtering; other fields use text.
Nested objects and arrays display as JSON text rather than flattened columns.
Inferred columns are read-only unless you replace them with explicit editor
definitions. Explicit `columns` always wins. Empty or missing rows continue
using the independent fallback model because there are no fields to infer.

With rows, columns and config all omitted, `<Datagrid />` includes a built-in, read-only
**Sample data preview** with 20 visible synthetic records. Its headers describe
the supported types: Text, Email, Number, Currency, Date, URL, Textarea, Select,
Tag, Icon, Stock, Progress, Bar chart, and Rating. The preview belongs to the
data-grid package; pages do not need to import sample data or register a dataset.

| Props | Result |
| --- | --- |
| No `rows`, `columns` or `config` | Missing-data warning plus the 20-row sample preview |
| `columns` and/or `config` without `rows` | An empty table with a plain missing-data message in a full-width body cell |
| `rows={[]}`, with or without config | An intentionally empty grid; no sample data or warning |
| Nonempty `rows`, with or without config | The supplied records; never replaced with sample data |

The message reads: "No data was provided. Pass your records using the rows
prop." Inside a configured table it is plain text, without a warning box.
The unconfigured sample preview still shows its warning above the table. Configured
grids retain their headers and controls when data is missing. Empty-state and
missing-data messages are left-aligned inside the table body. The preview
does not receive consumer mutation callbacks, history, or saved-state keys and
does not synchronize its query into the page URL. When real data arrives, it
replaces the preview without retaining the sample's search or sorting state.
Explicit invalid values such as `rows={null}` still produce validation errors.
Server-backed grids continue loading from their configured source without a
missing-data warning or sample fallback.

Defaults come from [grid.json](./packages/data-grid/src/schema/grid.json), loaded
and validated by [grid.js](./packages/data-grid/src/schema/grid.js). Partial
configuration inherits omitted behavior and `rowId` values. Nested
option objects merge; supplied option arrays, such as page sizes, replace
their defaults. The separate `columns` prop replaces the fallback model in
[columns.json](./packages/data-grid/src/schema/columns.json). Invalid explicit values still produce configuration errors or
visible recovery warnings rather than being silently accepted.

The default columns describe the built-in record shape, and the default row ID
field is `id`. Different datasets can supply their own `columns` or omit that
prop to infer them from rows. Set `config.rowId` or `getRowId` when records use
another identity field. Pagination uses
`{ mode: "pagination" | "lazy" | "none" }`, not a string shorthand. Client-side
lazy mode reveals already-loaded records; server-backed loading needs an adapter.

HTTP responses and adapter results keep their existing `{ rows, total }`
contracts; `ApiGrid` supplies those records to the grid through `rows`.
Showcase dataset bindings may group columns, endpoints and behavior for
orchestration. `splitGridBinding(binding)`, exported from
`@datagrid/data-grid/validation`, separates such a binding into `{ columns, config }`
before it reaches the reusable component.

Editing and other write actions also require their save/add/delete callbacks;
the config never creates API permissions by itself. Use `RecordsGrid` in this
demo app to supply those callbacks and API states.

## Tabbed live demo

Open **Data Grid > Showcase** or visit `/advanced-data-grid/showcase`.
It uses the shared suite navigation. Three dataset tabs each render the real
reusable DataGrid:

- **Employee Management** (initial tab): API-backed departments, designations,
  employment types, salary, performance, details, inline/bulk editing and history.
- **Project Management**: ownership, delivery status, priorities, progress,
  budgets and spending.
- **Stock Ticker**: financial indicators, analyst ratings, mini charts and market data.

Employee Management uses editable synthetic API records; the other two tabs
retain their read-only samples. All share sorting, filters, selection, pinning,
resizing, themes, grouping and file exports. Tab navigation
supports Left/Right arrows, Home/End and normal Tab focus movement.

The **Columns** chips show/hide fields while preserving at least one visible
column. This is now a core grid row, explicitly enabled by the demo profiles.
It shares preferences and Undo/Redo with native **Column Settings**. Demo profiles
also opt into the above-table aggregate summary; Employees keeps its custom
employee count/total salary/average salary presentation, while other profiles use
the generic configured-aggregation summary. Both extra rows are off by default
for other consumers. The first toolbar **Search** icon expands only the
search controls inline. **Row grouping** and **Advanced filters** have separate
icon-only buttons in the top toolbar and do not require expanding Search.
This shared toolbar is available in every DataGrid, not only the demo.
**Reset demo** restores only the active tab's columns/pins, query, selection and
grouping, without changing configured designs, other tabs or underlying data.
Reset, dataset-size selection and simulated API-failure controls live in a
separate **Demo controls** bar above the grid. They are demo/business orchestration,
not part of DataGrid's built-in toolbar; search, grouping, filters, charts,
exports and column settings stay inside the reusable grid.

Each tab preserves its own in-memory query, grouping and selection while
switching tabs, and uses its configured design. Column preferences use separate storage keys and survive
refresh until reset; the other view state lasts for the mounted page.
The default Graphite grid has a scoped product
accent; other selected designs retain their normal palettes.
Fictional market data is shared by the homepage, stock tab and showcase through
[apps/showcase/src/configs/market-data.js](./apps/showcase/src/configs/market-data.js).
Dataset rows, columns and shared demo configuration live in
[demo-datasets.jsx](./apps/showcase/src/components/DemoPage/demo-datasets.jsx).
Arabic locales automatically use RTL. Set `baseConfig.appearance.direction`
there, or override `appearance.direction` in a dataset configuration, to choose
a different direction explicitly. There is no RTL/direction selector in the grid UI.

Integrating applications may supply `toolbarActions` and `toolbarContent` React
nodes to DataGrid and optionally control grouping with `groupBy` and
`onGroupByChange`. A string keeps single-column grouping; an ordered string array
enables nested levels. An empty string/array disables grouping; omit these
props for uncontrolled multi-level grouping. Controlled grouping without a change
callback is read-only.

### Employee management workflows

The Employee tab starts with **100 employees** and offers **50,000 employees**
in its Dataset selector. Both modes use server-side pagination (10/20/50/100
records per page), not a 50,000-row browser DOM. This is the scalable alternative
to row virtualization; the core is still not a viewport virtualizer. This
change has not been benchmarked while the user-requested testing pause is active.

The default hierarchy is **Department > Designation > Employment type**.
The Row grouping icon lets users remove/re-add levels in the desired order.
Group headers display employee count, total salary and average salary over
**all matching records**, including records on other pages. Records themselves
remain paginated; a group can span pages. Client-only profiles without server
group metadata retain their explicit loaded-row summary scope.

Expand an employee to fetch **Skills**, **Project assignments** and **Employment
history** from the details API. The three read-only child tables sort independently.
Loading, errors, Retry/Refresh and aborted requests are handled within the detail
panel. Details refresh after relevant employee changes. They are synthetic,
not personal or live third-party employment data.

Inline editors and **Bulk edit** persist changes through the Employee API. This
profile sets `selection.bulkEditAllFields: true`, so bulk updates support typed
numeric, date, text, email and dropdown values, one field per operation.
Successful rows stay updated when other rows fail. The result lists failed IDs
and reasons; **Retry failed rows** sends only retryable failures. Permanent
failures stay visible and are not repeatedly resubmitted.

Enable **Simulate partial bulk failure once** to demonstrate transient failures.
On the initial request, every third selection starting with the second row fails;
the remaining valid rows succeed. A one-row selection fails once. Retry attempts
do not inject those failures again. Normal mode does not inject failures.

**Undo/Redo** and keyboard shortcuts interleave grid UI changes with successful
inline changes and successful bulk subsets. A failed-only operation creates no
history entry; a successful retry creates its own entry. The current API adapter's
data history survives view remounts; UI entries belong to the mounted grid.
Switching between 100 and 50,000 records starts a new view/history stack and uses
a separate persistent record scope.

Employee and Project profiles still render the same reusable **DataGrid**.
Employee-specific data, validation and details live in
[employee-management.js](./apps/showcase/src/configs/employee-management.js),
[the employee API service](./apps/showcase/src/server/employee-management.js) and demo components,
not employee-specific branches inside the core grid.

#### Employee API contract

- `GET /api/management/employees?size=100|50000&query=<JSON>` returns
  `{ rows, total, aggregates, groupAggregates }`. `query.groupBy` is an ordered
  array of zero to three fields: `department`, `designation`, `employment`.
  Each group summary has `{ path: [{ columnId, value }], count, aggregates }`.
  Aggregates include `employeeCount`, `totalSalary`, `averageSalary`, and `salary`
  (the average used by the salary footer). Summaries precede pagination.
- `PATCH` with `{ id, field, value }` returns `{ record }`.
- `PATCH` with `{ ids, field, value, simulatePartialFailures?, attempt? }` returns
  `{ records, failed: [{ id, message, retryable }], retry }`. IDs are partitioned
  exactly between successful records and failures. Global input errors reject
  the request before writing; successful subsets are saved transactionally.
- Successful writes include `X-Grid-History`. `POST` with
  `{ history: { token, direction: "undo" | "redo" } }` replays that size-scoped
  journal and rejects conflicts rather than overwriting later changes.
- `GET /api/management/employees/:id/details?size=100|50000` returns
  `{ skills, projects, history }` and rejects unknown employees.
- Chart and CSV/XLSX/PDF export requests use the same full-filter or selected-ID
  contracts as other grid adapters, not just visible-page rows.

Custom server integrations opt into `server.grouping` and return validated
`groupAggregates`. Optional `renderGroupSummary(group)`, `renderSummary(summary)`
and `renderRowDetails(row)` slots supply domain-specific presentation. `ApiGrid`
accepts `gridProps` for these slots and `dataGridKey` to reset the view without
remounting the mutation/history adapter.
`renderSummary` is invoked only when `toolbar.showAggregateSummary` is enabled
and at least one column has an active aggregation. Group summaries and custom
row details keep their independent controls.

## Rich grid showcase

Open **Data Grid > Playground** (`/advanced-data-grid/playground`) for rich-grid
capabilities with illustrative stock data, design/filter/grouping/pagination
controls, configuration output and nested inventory records.
The [playground config](./apps/showcase/src/components/GridPlayground/GridPlayground.jsx)
uses the same reusable `DataGrid`.

- Set `features.allowGrouping: true` to offer the **Row grouping** button. It
  opens **Row Settings** in the same side-panel and drag/checkbox list layout as
  Column Settings. By default, checkboxes select fields independently: checking
  another field adds a grouping level without unchecking earlier fields.
  Unchecking a field removes only that level. Drag selected fields or use
  Arrow Up/Down to change the outer-to-inner hierarchy. For controlled grouping,
  use an array-valued `groupBy` for this behavior; an explicitly string-valued
  `groupBy` keeps single-column selection. The level
  numbers show the current hierarchy. **No grouping** clears the selection.
  Pin controls remain in Column Settings. Group
  headers show row counts and expand/collapse buttons. Grouping applies **after
  filtering, sorting, and pagination**, to the current page or loaded lazy
  batches, not the entire API dataset. It does not fetch extra records.
  Selection and CSV still operate on records, not synthetic group headers.
  Grouping/collapse state is local to the mounted grid, not saved or URL-shared.
- Set `column.groupable: false` to exclude a column from the grouping selector.
- Set `column.group: "Performance"` for a second header tier. Adjacent columns
  with the same label share a heading; reordering and pin boundaries split
  groups, while hidden columns are omitted.
- Set `column.pinned: "left"` or `"right"` for initial pinning. With a
  `columnSettingsKey`, **Column Settings** shows each row as a drag handle,
  visibility checkbox, column name, aggregation icon, and pin icon. Clicking the pin icon opens
  a chooser for **Pin left** or **Pin right**, with **Unpin** when already pinned.
  The current side is indicated in the chooser and on the icon. Escape or an
  outside click closes the chooser; choosing an option returns focus to the icon.
  Pin choices are saved alongside widths/order/visibility. Reset restores configured pins.
  Resize and hide update pin offsets. Keep the combined pinned widths smaller
  than the grid viewport so there is room for unpinned columns.
- The aggregation icon opens an editable chooser. **None** removes a column
  aggregation; **Count values** counts non-null values. Numeric columns also
  offer **Sum**, **Average**, **Minimum**, **Maximum**, and registered numeric
  operations such as **Range**. Existing configured operations and client
  callbacks remain available. The selected operation is indicated in the
  chooser and icon tooltip, and is saved with column preferences; Reset columns
  restores the column model's configured aggregation.
  Changes update the filtered totals and group summaries without modifying
  records. Count values is formatted as a number, even for a currency column.
  Server integrations must honor `query.aggregations` and return full-filter
  totals, plus matching group aggregates when server grouping is enabled;
  no page-only approximation is substituted. The Employee demo supports these
  operation changes in both its filtered and full-group aggregates. Totals are
  withheld while server results are loading or no rows have been supplied, so
  values from a previous operation are not shown under a newly selected one.
  Numeric aggregation failures are shown explicitly while settings remain
  available to clear or change the operation; no substitute total is displayed.
- Add `column.display` for a built-in cell display:

  | Display | Configuration | Raw value |
  | --- | --- | --- |
  | Icon + text | `{ type: "icon", icon: "business" }` | Text/number; also works with `format` |
  | Stock | `{ type: "stock", changeField: "dailyChange" }` | Numeric price; `row.dailyChange` is percentage points, e.g. `2.5` shows `+2.5%`; use `format: "currency"` |
  | Percentage bar | `{ type: "progress" }` | Number on a 0–100 scale |
  | Mini bar chart | `{ type: "barChart" }` | Array of finite numbers; supports negative values and a zero baseline |
  | Read-only stars | `{ type: "rating", max: 5 }` | Number; fractional stars supported; `max` defaults to 5 (1–10 allowed) |

  Icon names: `business`, `person`, `chart`, `document`, `check`. For other icons
  or content, use the existing `render(value, row)` callback.
  Custom renderers take precedence over `display`. Numeric visuals clamp only
  the displayed progress/rating; raw sorting/filtering/editing/CSV are unchanged.
  Set chart columns to `sortable: false, groupable: false` where appropriate.
  Missing values retain **Not provided**; empty charts show **No chart data**,
  and malformed visual data is reported explicitly. Charts and ratings have
  accessible text alternatives. The Minimalist design keeps visuals grayscale.

### Expandable row details

The **Inventory by warehouse** example on `/advanced-data-grid/playground` demonstrates a master/detail
grid. Click a row's chevron (or focus it and press Enter/Space) to open another
table underneath. Multiple rows can be open at once.

Define child tables in the same `columns` array as the parent fields:

```jsx
const columns = [
  { id: "product", field: "product", header: "Product" },
  {
    id: "warehouses",
    field: "warehouses",
    rowId: "id",
    header: "Warehouse stock",
    columns: [
      { id: "warehouse", field: "warehouse", header: "Warehouse" },
      { id: "available", field: "available", header: "Available", type: "number" },
    ],
  },
];
const config = { rowId: "sku" };
const rows = [{
  sku: "INV-100",
  product: "Keyboard",
  warehouses: [
    { id: "LON", warehouse: "London", available: 80 },
    { id: "BRS", warehouse: "Bristol", available: 18 },
  ],
}];

<DataGrid config={config} columns={columns} rows={rows} />
```

An entry with `columns` is a detail-table definition, not an ordinary parent
column. It requires `id`, `field`, `rowId` and a nonempty child `columns` array;
`header` is optional and defaults to `id`. Its `id` must be unique alongside
the other parent definitions. Scalar-only settings such as parent filtering,
pinning and editing do not apply to a detail entry. Multiple detail entries
render their tables in definition order beneath the same row chevron.

Config is behavior-only: `rowDetails: { enabled: false }` hides expansion without
removing the child models. The default is enabled; no `rowDetails` config is
needed when definitions are present. This switch also controls custom
`renderRowDetails` content. Partial overrides inherit the shared defaults.

Detail tables are deliberately limited to **read-only cell displays and
independent sorting**. Click a heading to cycle ascending/descending/unsorted;
set a child column's `sortable: false` to disable its sorting. They inherit
the parent grid's formatting and theme, including currency/date formatting,
tags and rich displays. Child columns use field-based JSON definitions.
There are no child search, filters, editing, selection, exports, pagination,
column-settings controls, pinning, grouped headers or recursive expansion.

Parent selection, filtering, CSV, pagination, grouping and pinned-column offsets
still operate on scalar parent columns/records only. Detail definitions do not
appear in parent Column Settings, charts or Add Row forms. They do not contribute
width or enter scalar record/query validation. Detail tables have their own bounded
scroller. Expanded row IDs live only in the mounted grid; child sorting resets
when the child table is closed or otherwise unmounted. Missing/null child
fields show **No detail records**; malformed arrays or duplicate/missing child
IDs show an error. Child IDs need only be unique within their own table and parent.

For API-backed grids, include the configured child-array field in each returned
parent record. Expansion itself does not make an additional API request.
Omit detail-column definitions and `renderRowDetails` to retain flat-grid behavior.
Use `renderRowDetails(row)` for custom API-backed detail components, as in the
Employee tab; it takes precedence over embedded detail definitions.

Migration: `config.rowDetails.field`, `rowId`, `title` and `columns` are no longer
supported. Move them into a detail entry in the `columns` prop, add its unique
`id`, and rename `title` to `header`. Invalid optional detail definitions produce
configuration warnings and are omitted rather than rendered as scalar cells.
Child definitions must be scalar; recursive detail tables remain unsupported.

## Advanced grid capabilities

The grid also includes custom sorting, fuzzy search, aggregates and summary rows,
XLSX/PDF export, reversible API mutations, a High contrast design, and grid-level
RTL. Row drag-and-drop is intentionally not implemented.

### Comparators, fuzzy search and aggregates

```jsx
const columns = [
  { id: "name", field: "name", comparator: "length" },
  { id: "priority", field: "priority", comparator: "priority", sortValues: ["Urgent", "Normal", "Low"] },
  { id: "amount", field: "amount", type: "number", format: "currency", aggregate: "sum" },
  { id: "score", field: "score", type: "number", aggregate: "avg" },
  { id: "spread", field: "price", type: "number", aggregate: "range" },
];
```

Client-only programmatic columns may instead use
`comparator(leftValue, rightValue, leftRow, rightRow, column)` or
`aggregate(nonNullValues)`. Comparators must return a finite number; aggregate
functions return a finite number or `null`. Missing sort values stay last in
both directions and ties retain their existing order.

Register shared/server functions in [packages/core/src/data/grid-functions.js](./packages/core/src/data/grid-functions.js).
APIs accept registered **names**, never executable functions. Built-in
aggregates are `sum`, `avg`, `min`, `max`, and non-null `count`; `range` is the
included custom example. Numeric aggregates ignore nulls; empty sum/count is
zero and empty average/min/max/range is null. Unknown functions and invalid
aggregate values fail explicitly.

Set `filtering.searchMode: "fuzzy"` in configuration to enable fuzzy matching.
There is no search-mode selector in the grid UI. Substring matching remains
the default (`"substring"`).
Fuzzy matching tolerates one insertion/deletion/substitution/transposition in
4-8 character words, and two edits in longer words. Short words are not fuzzy.
Column filters remain unchanged. Configuration controls the mode for client
queries, server queries and exports; saved preferences and shared URLs cannot
override it. The mode is not saved as a view preference.

The sticky **Filtered totals** footer covers every filtered record before
pagination. Group summary rows describe **loaded rows only**, matching the
existing grouping scope. Products demonstrates full server-side stock totals and
average price; Market watch demonstrates a named custom price-range aggregate.
The query extensions are `searchMode`, `comparators` (column ID to
`{ name, sortValues? }`), and `aggregations` (column ID to operation name).
When aggregates are requested, return `aggregates: { [columnId]: number | null }`
alongside the normal paged response. Missing/malformed totals are an API error,
not silently replaced with totals from the visible page.

### Optional rows above the table

The reusable grid supports the demo's column chips and aggregate summary without
requiring page-level controls:

```js
toolbar: {
  showColumnVisibility: true,
  showAggregateSummary: true
}
```

Both settings default to `false` in the core defaults and may be enabled
independently. Put them in behavior config, not column definitions. The rows sit
below the main toolbar/custom toolbar content, with column chips before the
summary.

- **Column visibility:** shows all scalar columns in their configured preference
  order, with pressed/unpressed chips and a visible/total count. At least one
  column must remain visible. Detail-table definitions are excluded. Changes
  use the same preferences as Column Settings and participate in Undo/Redo.
  Preference keys enable browser persistence; without a key, changes stay local
  to the mounted grid. The strip scrolls horizontally on narrow grids and follows
  the current design, locale and direction.
- **Aggregate summary:** appears only when enabled and at least one column has an
  active aggregation. It shows the full filtered row count and each configured
  aggregate's field name, operation and formatted value, including aggregates
  on hidden columns. Count results are numbers rather than currency; currency
  aggregates inherit field formatting. Null results show a dash. Column Settings
  aggregation changes update the strip.
- Client summaries use all matching rows before paging/lazy slicing. Server
  summaries use validated full-query `aggregates` and the response's total count;
  they are never estimated from the loaded page. Loading and unavailable totals
  are reported explicitly rather than shown as zero.

`renderSummary({ aggregates, total, loading })` can replace the enabled strip's
presentation. Existing custom-summary consumers must opt in with
`toolbar.showAggregateSummary: true`; disabling the option also disables that
slot. These switches do **not** disable or change the totals row inside the
table or grouped summary rows.

### Excel and PDF exports

The icon-only **Export** action first offers **CSV**, **Excel**, and **PDF**.
With no selection, choosing a format exports filtered records immediately.
With selected rows, a second menu offers **Export filtered rows** and
**Export selected rows**, with **Back to formats** to change the format.
All preserve visible-column order and export raw values rather than renderer
markup. Selected exports include selected records hidden by the current filters.
Server exports operate on the whole matching dataset, not the current page.

Demo GET endpoints accept `format=csv|xlsx|pdf`, JSON-encoded `columns`, optional
JSON-encoded `ids`, and `direction=ltr|rtl`, alongside the existing query.
Products accepts the equivalent fields on `POST /api/products/query`; bind that
endpoint with `api.exportUrl`. Custom adapters can implement
`exportRows(query, { format, columns, ids?, direction })` returning a Blob.

Server XLSX/PDF generation is streamed with backpressure and cancellation.
XLSX keeps numbers/booleans typed and formula-like input as text. It supports
1,048,575 records plus its header; larger exports must use CSV. PDF repeats
headings across pages and embeds licensed Noto fonts for supported Latin/Arabic
glyphs. Unsupported glyphs or rows too tall for one PDF page fail explicitly;
use XLSX/CSV for those records. Font files and their license are in
[apps/showcase/public/fonts/](./apps/showcase/public/fonts/). Exports do not include synthetic group/summary
rows or renderer-specific styling.

### Configuration-based dynamic forms

Open **Forms > Components** (`/dynamic-form/components`) for an ordered catalog of individual inputs and
supported interaction patterns. Each example has independent values, validation,
a redacted value preview and its configuration. The catalog includes native
inputs, choices, phone/identifier/unit controls, API options/autocomplete,
matching, conditions, nested/repeated sections and a stepper. Examples use three
columns on wide screens, two at 1200px and below, and one at 900px and below.

Open **Forms > Showcase** (`/dynamic-form/showcase`) for curated registration,
onboarding and project-request workflows without the configuration editor.

Open **Forms > Playground** (`/dynamic-form/playground`) for the complete interactive
examples: connected fields, registration, the
onboarding wizard, project requests, JSON editing and DataGrid Add Row.
The legacy playground URLs redirect there. Applying JSON resets the preview; ordinary
display controls preserve answers. Lookups, username checks and configured
step submissions call this app's demo APIs. The step APIs validate without
storing records; final previews/added rows remain in memory. Sensitive previews
are redacted.

The implementation uses stable **RJSF 6 / AJV 8**, not the RJSF 7 beta.
Application configuration keeps each field's validation and display properties
together; the engine's validation/presentation split is generated internally:

- **`schema`**: JSON Schema Draft 7 object schema, defaults, required keys,
  numeric/string/array limits, formats, trusted patterns, nested objects,
  local references and conditional schemas. Named properties also accept
  `required: true/false`, `width: 1-12`, `placeholder`, `widget`, `help`,
  autocomplete and array-control settings.
- **Form options**: density, design, validation timing, actions and wizard steps.
- **React props**: handlers, custom widgets/fields/templates and custom validators.
  Functions never go inside JSON, and configuration is never evaluated as code.

Internally this follows [RJSF's schema/UI-schema separation](https://rjsf-team.github.io/react-jsonschema-form/docs/api-reference/uiSchema/),
[JSON Schema conditional validation](https://json-schema.org/understanding-json-schema/reference/conditionals)
and [WAI's inline/summary error feedback guidance](https://www.w3.org/WAI/tutorials/forms/notifications/).
RJSF is a better fit for generating unknown forms from configuration than a
toolkit aimed mainly at hand-authored field JSX; the project supplies its own
scoped layout, styling, wizard and submission integration. Application configs
do not contain a separate `uiSchema`.

```jsx
import { DynamicForm } from "@datagrid/dynamic-form";

const config = {
  schema: {
    type: "object",
    title: "Contact us",
    additionalProperties: false,
    properties: {
      name: {
        type: "string", title: "Name", required: true,
        width: 6, placeholder: "Full name", minLength: 1, pattern: "\\S"
      },
      email: {
        type: "string", title: "Email", required: true,
        width: 6, placeholder: "you@example.com", format: "email",
        autocomplete: "email"
      },
      message: {
        type: "string", title: "Message", required: false,
        width: 12, placeholder: "How can we help?", maxLength: 1000,
        widget: "textarea", rows: 4
      }
    }
  },
  actions: {
    submitLabel: "Send message",
    successMessage: "Your message was sent.",
    failureMessage: "Your message could not be sent."
  }
};

<DynamicForm
  config={config}
  initialValues={{ name: "Example" }}
  onSubmit={async (values) => {
    // Validate and save through your application's API.
    await saveContact(values);
  }}
/>;
```

In Next.js, handlers/custom registries belong in a Client Component. Configuration
and initial values can be serializable props from a Server Component.

| Option | Default / behavior |
| --- | --- |
| `layout.density` | `"comfortable"` or `"compact"` |
| `appearance.design` | `"inherit"`; also light, dark, graphite, contrast and minimalist |
| `appearance.showFrame` | `true`; turns border/background on or off together |
| `appearance.showTitle`, `showDescription` | `true`; control the root heading/description, not individual field help |
| `appearance.showStepper` | `true`; show numbered step controls; `false` hides navigation without disabling the multi-step flow |
| `validation.mode` | `"submit"`; single-page forms also support `"change"` and `"blur"` |
| `validation.showSummary` | `true`; linked error summary plus inline field messages |
| `behavior.disabled`, `readOnly` | `false`; read-only wizards still allow browsing steps |
| `behavior.omitExtraData` | `true`; omit data no longer represented by rendered schema branches, including on submit |
| `behavior.resetOnSuccess` | `false`; otherwise retain entered values after a successful submit |
| `actions.showSubmit`, `showReset` | `true` |
| `actions` labels | Optional `submitLabel`, `submittingLabel`, `resetLabel`, `nextLabel`, `backLabel`, `successMessage`, `failureMessage` |
| `locale`, `direction` | Inherit provider; locale/direction props override config; Arabic defaults RTL |
| `schema.stepper` | `true` renders each top-level object property as a step, in property order; omitted/false renders a regular form |
| `steps` | Legacy explicit step list, retained for compatibility; do not combine it with `schema.stepper` |

#### Field-level options

Every row is divided into **12 grid units**. Define these options directly on a
field under `schema.properties`, including nested sections and repeated items:

| Property | Behavior |
| --- | --- |
| `required: true` | Adds the property to its containing object's required fields and displays the engine's required-field indicator |
| `required: false` | Makes it optional in that object's required list; omitted flags preserve standard object-level `required` arrays |
| `width` | Integer from **1 through 12**; `6` is half a row, `4` is one third, `12` is a full row; widths wrap naturally |
| `placeholder` | Hint for controls that support placeholders; never pre-fills or submits a value |
| `widget` | Built-in control name, such as `"textarea"`, `"radio"` or `"checkboxes"`, or a registered custom widget |
| `help`, `description` | Field guidance and description |
| `autocomplete`, `inputType` | Native autocomplete hint and optional input type, such as `"tel"` |
| `rows`, `inline` | Positive textarea row count and optional inline radio/checkbox layout |
| `disabled`, `readOnly`, `autofocus` | Field interaction settings; read-only does not replace server authorization |
| `addable`, `removable`, `orderable`, `copyable` | Array item controls |
| `accept` | Accepted file types for a file widget; uploads remain application-owned |
| `visibleWhen`, `requiredWhen` | Declarative field conditions; examples below |
| `whenInactive` | `"omit"` by default: retain an inapplicable draft answer but exclude it from validation/submission; `"clear"` also removes it from the draft |
| `dataSource` | Inline JSON options or a registered API provider |
| `validators` | Named asynchronous field checks with optional declared parameters and debounce |
| `matchesField` | Absolute JSON pointer or `./sibling` reference; values must match |
| `leadingIcon`, `trailingIcon` | Decorative icon names at the logical start/end inside the control |
| `hidden` | Hide presentation only; use `submit: false` to exclude a still-active hidden value from the record |
| `submit` | Defaults to `true`; `false` validates the field but omits it from the submitted record |
| `sensitive` | Redact a field/group in callback preview metadata; password/identifier widgets are automatically redacted |

Widths are relative to the containing section, including when a section itself
has an explicit width. Fields stack full-width on small screens. Without a
width, every field uses **12 units**. There is no global column-count/default-width
setting. The showcase demonstrates 6+6, 4+4+4 and 8+4 rows. Arrange fields in the
desired `properties` order.

Field-level `disabled: false` does not override a disabled parent or the
submission lock. Disabled/read-only controls still follow their schema's
validation rules; supply valid initial values or conditional schemas when a
field cannot be edited.

These are convenience extensions. `readFormConfig` validates the author-facing
configuration and returns form defaults while preserving inline field settings.
`prepareFormConfig` additionally produces a standard validation `schema` and the
engine's internal presentation settings. Boolean flags become required arrays;
display-only settings never become submitted data. The source config is not
mutated. `prepareFormConfig(config).schema` is the underlying complete Draft 7
schema, not a standalone implementation of workflow extensions. Business rules
such as conditional applicability, matching, async option membership and
submission projection also need authoritative backend enforcement. Validate
the API's record shape after projection and do not compile the unprocessed
convenience syntax as though its extensions were standard keywords.
Standard object-level required arrays remain supported.

Migration: move old `uiSchema` settings into the corresponding property, for
example `ui:widget` becomes `widget` and `ui:help` becomes `help`. Use `width`
instead of `layout.columns` or `columnSpan`. The removed public settings produce
an explicit migration error rather than being silently ignored.

An inline `required: false` only changes the containing object's list; it does
not cancel independent requirements in `if`/`then`/`else` or other schema
constraints. Inline presentation must be consistent when multiple conditional
branches define the same field path; conflicting display settings produce
a configuration error instead of choosing one silently. Put shared presentation
on the base property or use a custom widget for more involved behavior.

Schema numbers remain numbers, booleans remain booleans, and dates remain
format-validated strings. A required flag means the key must exist; use
`minLength` and a trusted `pattern: "\\S"` when blank/whitespace strings must
also fail. Field-level regexes follow JSON Schema/JavaScript semantics; accept
schemas/patterns only from trusted developers. Syntax validation does not make
arbitrary regexes or extremely complex schemas safe to execute.

Nested objects provide sections. Built-in widgets include text, textarea,
email, URL, password, dates/times, color, select, radio, checkboxes and numeric
inputs/ranges. Array `items` schemas create repeatable records; use `minItems`,
`maxItems`, `uniqueItems` and the inline array-control flags to control them.
Every field's width is set directly on its definition.
Array fields using `widget: "select"` render a collapsed multi-select dropdown
with searchable checkboxes and a Done action, not a native scrolling list.
Selections remain typed arrays; multiple choices need no Ctrl/Command key.
`widget: "checkboxes"` remains an always-visible checkbox group.
Nonstandard controls can be registered by name:

```jsx
// config.schema.properties.score = { type: "integer", widget: "ScoreWidget", width: 6 }
<DynamicForm config={config} widgets={{ ScoreWidget }} onSubmit={save} />;
```

The widget implements RJSF's widget contract (`value`, `onChange`, `id`,
disabled/read-only and accessible labeling). `fields`, `templates`,
`formContext`, synchronous `customValidate` and `transformErrors` are also
extension props. Use a Client Component for these functions. Registered option
and validator providers supply API behavior without executable JSON. Uploads
remain application-owned: RJSF's built-in file widget represents file content
as data URLs, not an uploaded file reference. No automatic draft persistence
is enabled.

#### Conditional fields and cross-field matching

All settings stay on the corresponding property:

```js
company: {
  type: "string",
  title: "Company",
  width: 12,
  visibleWhen: { field: "/accountType", operator: "equals", value: "business" },
  requiredWhen: { field: "/accountType", operator: "equals", value: "business" },
  whenInactive: "omit"
},
confirmation: {
  type: "string",
  title: "Confirm password",
  widget: "password",
  required: true,
  matchesField: "/password",
  submit: false
}
```

Conditions support `equals`, `notEquals`, `in`, `notIn`, `empty` and `notEmpty`.
Use `{ all: [conditions] }`, `{ any: [conditions] }` or `{ not: condition }`
for composition. `in`/`notIn` take an array `value`. No expression is evaluated
as JavaScript.

References use JSON pointers (`/contact/email`) or sibling references
(`./country`), including within repeated object items. Unknown references and
cyclic option/visibility dependencies produce configuration errors. Conditions
belong on named properties, not on an entire repeated item; hide the containing
array or fields inside its item instead. Conditional fields **inside repeated
items require `whenInactive: "clear"`**: retaining answers by index could attach
a hidden answer to another row after a reorder/remove. Unsupported per-row
retention fails explicitly rather than mixing records. Non-repeated fields
retain answers by default.

Inapplicable fields are hidden, excluded from validation, and removed from the
submission. Their answers are retained for toggling back unless `whenInactive`
is `"clear"`. Retained inactive answers do not drive other fields' active
conditions. `requiredWhen` controls presence and the required indicator;
independent schema rules still apply. Statically `hidden: true` does **not**
make a field inapplicable or bypass its rules.

`matchesField` compares values without trimming/case-folding. Confirmation
feedback appears after blur and is enforced on Next/Submit. The backend must
own the real password policy; this package does not create accounts or hash
passwords.

#### JSON/API options and asynchronous validation

```js
country: {
  type: "string", required: true, width: 6,
  dataSource: { name: "countries" }
},
state: {
  type: "string", width: 6,
  requiredWhen: { field: "/country", operator: "notEmpty" },
  dataSource: {
    name: "states",
    params: { country: { field: "/country" } },
    cacheMs: 30000
  }
},
city: {
  type: "string", widget: "autocomplete", width: 6,
  dataSource: {
    name: "cities",
    params: { country: { field: "/country" }, state: { field: "/state" } },
    debounceMs: 250
  }
},
username: {
  type: "string", minLength: 3, width: 6,
  validators: [{ name: "usernameAvailable", debounceMs: 350 }]
}
```

Changing a dependency through a field control clears stale selected descendants
by default. Set `resetOnDependencyChange: false` to retain the selected value;
it must still pass membership validation. Dependent options wait for nonempty
parameters. Controlled applications remain responsible for supplying coherent
external value replacements. Countries without subdivisions need an
application-appropriate optional-state rule.

Register behavior outside the JSON:

```jsx
const providers = {
  options: {
    countries: async ({ signal, locale, context }) => loadCountries({ signal, locale, context }),
    states: async ({ params, signal }) => loadStates(params.country, signal),
    cities: async ({ params, query, selectedValue, signal }) =>
      findCities({ ...params, query, selectedValue, signal })
  },
  validators: {
    usernameAvailable: async ({ value, params, signal, locale, context }) =>
      checkUsername({ value, params, signal, locale, context })
  }
};

<DynamicForm config={config} providers={providers} onSubmit={save} />;
```

An option provider may instead be a local JSON array. For self-contained JSON
config use `dataSource: { items: [{ value: "employee", label: "Employee" }] }`.
Option responses are arrays or `{ items: [...] }`; values are nonempty strings,
finite numbers or booleans, with unique values, text labels and optional
`disabled` booleans. Native dropdown responses must be complete and contain at
most 1,000 items. For larger sets, use bounded autocomplete searches;
nonempty `nextCursor` responses are rejected rather than silently truncated.

Autocomplete stores selected IDs by default. Providers must honor
`selectedValue` to resolve prefilled labels and validate an ID outside the
current search result. Set `freeText: true` to store the entered/selected
**text label** instead; such values are not restricted to option membership.
Keyboard arrows, Enter, Escape, Tab, listbox/active-descendant semantics and
separate loading/error/empty states are included.

Requests are debounced and aborted when superseded/unmounted; old results cannot
replace a newer query. Completed options have a per-form bounded cache, default
30 seconds; `cacheMs: 0` disables it. Keep provider registries/config objects
stable and replace them when their authorization/context changes. Catalog
labels and backend messages are application-translated.

Validator providers return `{ valid: boolean, message?: string }`. They receive
the value and explicitly declared `params`, not the complete form. Local schema
syntax checks precede live requests. Checks run while typing and run again for
the current wizard step or final submission. Option membership is also checked;
a completed catalog cache may satisfy the client check. Network failures remain
visible and block that required check instead of becoming successful defaults.
The server must enforce current allowed options and atomic username uniqueness;
an availability response is never a reservation.

The showcase APIs use small sample catalogs and a read-only reserved-name list.
They are not an authentication/registration database or a complete geography
service.

#### Icons, identifiers, phone numbers and units

- `leadingIcon` / `trailingIcon` place decorative registered icons inside a
  control. Built-ins are `user`, `grid`, `mail`, `lock`, `phone` and `search`;
  provide additional React components with `icons={{ name: Icon }}`.
  Positions are logical start/end and mirror in RTL. Do not put executable
  SVG/HTML into JSON.
- `widget: "identifier"` formats canonical digit strings with a `mask`, default
  `"#### #### ####"`. It preserves leading zeroes, supports editing/paste,
  validates the exact digit count, and masks on blur by default.
  `maskOnBlur: false` shows the formatted value; `visibleDigits` defaults to 4.
  This is **not Aadhaar identity verification**; use dummy identifiers in demos.
- `widget: "phone"` puts a country/calling-code selector inside the input.
  Its compact closed control shows only the dialing code (such as `+91`);
  country names and dialing codes appear in the native dropdown, not beside the
  entered phone number. Optional `defaultCountry: "IN"` selects an initial country. Values use
  international E.164 representation, with maintained libphonenumber metadata
  for formatting/validation. Changing country clears the previous number.
  Number-pattern validity does not establish ownership or deliverability.
- `widget: "measurement"` uses an object value `{ value: 12, unit: "cm" }`.
  Configure `units: ["px", "cm", "m"]` and optional `defaultUnit`.
  Numeric limits belong in `properties.value`; the unit is an allowlisted
  string. The selector sits at the logical end of the input. **Changing units
  keeps the number unchanged**; there is no implicit px/physical-unit conversion.

```js
length: {
  type: "object",
  title: "Length",
  widget: "measurement",
  width: 6,
  units: ["px", "cm", "m"],
  defaultUnit: "cm",
  properties: {
    value: { type: "number", minimum: 0 },
    unit: { type: "string" }
  }
}
```

Read-only and disabled controls remain subject to schema validation. Hidden
values are not secrets, and client flags are not authorization.
`submit: false` removes a validated field from the record payload; it is useful
for confirmations and UI-only metadata. It is not supported on individual
array-item schemas: mark the containing array or named properties instead.
Unset optional object fields are omitted from submitted JSON; invalid/unset
array items are not silently changed to null.

Password/identifier fields and `sensitive: true` fields/groups are redacted in
callback preview metadata, including conditionally defined fields. This does
not encrypt values or make it safe to log raw form state/store credentials in
grid rows/history. The application still receives its intended record values.

OTP, CAPTCHA, upload services, bot protection, form countdown/auto-submission
timers and a true headless controller are **not implemented in this extension**.

#### Multi-step configuration

Set `schema.stepper: true` and put each section's fields and submission behavior
on its property. The flag is beside `properties`, not a pretend data field inside
it:

```js
schema: {
  type: "object",
  stepper: true,
  properties: {
    personal: {
      type: "object",
      title: "Personal",
      required: true,
      properties: {
        name: { type: "string", title: "Name", required: true, minLength: 1, width: 12 }
      },
      onSubmit: {
        api: "savePersonal",
        submitLabel: "Save personal and continue",
        successMessage: "Personal details saved.",
        failureMessage: "Personal details could not be saved."
      }
    },
    employment: {
      type: "object",
      title: "Employment",
      properties: {
        department: { type: "string", title: "Department", enum: ["Engineering", "Sales"], width: 12 }
      }
    }
  }
}
```

`api` is a registered `providers.actions` name, not a URL or executable
configuration. Each handler receives that section's projected value plus
declared parameters, step ID, cancellation signal, locale/context and an
idempotency key:

```jsx
const providers = {
  actions: {
    savePersonal: async ({ values, signal, idempotencyKey }) => {
      const response = await fetch("/api/profile/personal", {
        method: "POST",
        signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ values, idempotencyKey })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "The personal step failed.");
      return result; // must include success: true or success: false
    }
  }
};
```

Next validates the current section, including its async checks, then awaits its
configured action. Failure shows the section's `failureMessage` plus the actual
reason and keeps the failed step open; success shows its `successMessage` and
advances. A section without `onSubmit` only performs local/registered field
validation before advancing. Optional `onSubmit.submittingLabel` controls the
busy label. Explicit `schema.stepper: false` disables the step UI/actions while
retaining the section definitions for a regular form.

The visible step controls display numbers only; section names remain as tooltips,
accessible labels and the current section heading. Set
`appearance: { showStepper: false }` to hide the number navigation/progress while
keeping Next/Back, validation and section API submissions. This differs from
`schema.stepper: false`, which disables the multi-step mode itself.
The Forms playground includes a **Show stepper** checkbox for stepper presets.

Handlers must return `{ success: boolean, message?: string }`; returning void or
an unchecked Fetch response does not count as success. They can throw
`FormSubmissionError` with full form pointers such as `/personal/email`.
`onSubmit.params` uses the same literal/field-reference parameter format as
option providers. No other section's values are implicitly sent. Require the
section if the endpoint cannot accept an unset optional value.

The final button validates the whole form, runs the last section's action,
then calls the normal form-level `onSubmit` when provided. If every derived
step has an API action, a separate final callback is optional. Form-level
`actions.successMessage`/`failureMessage` still apply to that final callback;
section messages apply to section API calls.

API calls still occur on each explicit step submission. An unchanged section
payload/params reuses its idempotency key within the mounted form, including
after a failed final callback, but it does not skip the server response.
Reset/remount creates a new attempt. The backend must enforce idempotency;
partial step saves are not a cross-endpoint transaction or automatically rolled
back. Responses do not silently overwrite other fields. Use HTTPS/localhost
for Web Crypto's keys and payload fingerprints.

The Playground onboarding preset uses `/api/forms/step` as a stateless validating
demo. Enter `reject` as its personal name to exercise step failure. Its
"Reject final submission" switch separately exercises the final callback.

For compatibility, the previous top-level `steps` array still supports explicit
section grouping/navigation. Do not mix it with `schema.stepper`; section API
metadata uses the new derived-section mode. `prepareFormConfig` returns the
derived `steps` alongside `config`, `schema` and internal presentation metadata
without inserting generated step data into the authored config.

Back retains answers; earlier steps can be revisited. Wizard validation timing
is `"submit"`; navigation performs explicit validation. Put conditions inside
step sections, not on step membership or at the wizard root. Remount with a new
React `key` when replacing the form/schema, as the Playground Apply action does.

#### Values, async submission and server errors

`initialValues` initializes an uncontrolled form; Reset restores those values
and schema defaults. To control values, pass `value` and `onChange(values, meta)`;
`meta` includes engine errors/changed field and a redacted preview for field
changes, or `reset: true` for reset notifications. `onReset(values)` is optional.
Keep config/initial values immutable. Controlled forms require `onChange`.
`onBusyChange(busy)` reports explicit Next/Submit processing, so an enclosing
drawer can prevent closing during a mutation. Background lookups do not lock
the whole form.

Async submission disables the form and prevents duplicate requests. A rejected
promise preserves answers and shows its error; only a resolved handler reports
success. `actions.successMessage` customizes successful submissions;
`actions.failureMessage` customizes the submission-failure heading. The actual
error reason and any field errors remain visible, so a custom message does not
hide server feedback. Validation errors are shown before calling the submission
handler and do not trigger a success/failure submission message.
Use `FormSubmissionError` for field errors keyed by JSON pointers:

The submit callback receives `(recordValues, { signal, redactedValues })`.
`recordValues` excludes inactive fields and `submit: false` fields, after their
applicable validation. Use `redactedValues`, not raw values, for demo previews;
the signal permits an application-owned request to react to unmounting.
Submission guards are not a substitute for backend idempotency.

```jsx
import { DynamicForm, FormSubmissionError } from "@datagrid/dynamic-form";

async function submit(values) {
  const response = await saveProfile(values);
  if (response.fieldErrors) {
    throw new FormSubmissionError("Please review your details.", {
      "/contact/email": "This email is already registered."
    });
  }
}
```

Messages can be strings or arrays; `""` addresses a form-level error. Errors are
shown inline and in the summary, with wizard navigation/focus targeting the
affected field. App-provided schema labels, descriptions, custom errors and
widget content are app-translated. Built-in controls and AJV errors support
English, Arabic and German; other locales use English built-ins.

Invalid configuration produces an explicit alert rather than silently dropping
fields. `readFormConfig(config)` is exported for validating an editor or stored
configuration before rendering; `prepareFormConfig(config)` is available from
the main package and `/config` entry for the normalized validation schema.
`/schema.json` and `/defaults.json` expose the owned config contract and defaults.
Only local schema references are supported.
Client validation is UX, not authorization: the receiving server must validate
the same data schema, enforce permissions and reject invalid responses.

The existing `<DynamicForm config={gridConfig} columns={columns}
onCreate={createRecord} />` interface remains supported. `AddRecordDrawer` keeps
using the unchanged column-based record form and shared record validation;
its direct `/drawer` entry does not pull in the schema-form renderer.
The package's existing default export remains `AddRecordDrawer`; use the named
`DynamicForm` export or the `/form` entry for the standalone form.

#### The same form in DataGrid Add Row

Pass `addFormConfig` and optional runtime extensions separately from grid
behavior/columns:

```jsx
const addFormProps = { providers };

<DataGrid
  rows={rows}
  columns={columns}
  config={gridConfig}
  addFormConfig={employeeFormConfig}
  addFormProps={addFormProps}
/>;
```

The schema renderer loads only when this configured drawer is opened.
Without `addFormConfig`, the existing column-based drawer remains unchanged.
Creation still requires the grid's normal capability/callback or its supported
client-local fallback. Server grids never gain an implicit local fallback.

The configured drawer validates both the form and grid record constraints,
uses the same creation/history/page-reset path, blocks close during explicit
submission and closes only after success. Extra business fields must map to
grid columns; mark non-record fields `submit: false`. The generated row ID is
not a form input.

Use an application-owned `addFormProps.mapValues(values, context)` function for
nested/composite data. For example, a measurement object can map to separate
numeric amount and string unit columns. Unknown/unmapped top-level form fields
produce a configuration error instead of being silently dropped. The grid
owns config/onSubmit/onCreate; do not override those in `addFormProps`.

The custom `renderAddForm` slot additionally receives `onCreate`, `columns`,
`config` and `locale`, alongside `onClose`. It remains backward-compatible for
callbacks using only `onClose`. Creation capability may be null.
`ApiGrid` consumers can also compose the exported `SchemaFormDrawer` through
their existing `renderCreateForm` slot, supplying `formConfig`, `recordConfig`,
`columns`, `onCreate` and `onClose`. The `/schema-drawer` package entry exposes
that adapter directly. Do not pass `onCreate` to standalone `DynamicForm` when
you intend the schema renderer; that prop retains its legacy dispatch meaning.

### Integrated charts

Open **Charts > Showcase** (`/charts/showcase`) for an illustrative business dashboard,
or **Charts > Playground** (`/charts/playground`) for a focused chart-type and display-settings workspace.
Open **Charts > Components** (`/charts/components`) for a standalone gallery of all
16 chart types with deterministic dummy data. The gallery uses `@datagrid/charts`
directly, without a DataGrid, and includes hover/click/keyboard interactions,
exact-value tables and editable Quadrant dividers. Gallery checkboxes toggle
titles, metadata, legends, data toggles and frames for every example; all start on.
Its sample data lives in
[apps/showcase/src/configs/chart-examples.js](./apps/showcase/src/configs/chart-examples.js).

The icon-only **Create chart** action opens a data-first, grid-themed dialog.
The dialog omits introductory copy, the data-step label, the general units hint,
and the preview eyebrow. Standalone `ChartFigure` retains its preview eyebrow
unless `showPreviewLabel={false}` is passed. Titles and aggregation/count metadata
default to visible and can be disabled independently. Explanatory chart-type
sentences are omitted from figures and picker tooltips in every language.
Choose a category, numeric value fields, and **Sum**, **Average**, or **Row count**,
then select **Find compatible charts**. Row count works without numeric columns.
After reading the actual selected or filtered data, the dialog displays
70-by-70-pixel thumbnail cards for 16 types: **Bar**, **Horizontal bar**, **Stacked bar**,
**Line**, **Area**, **Scatter**, **Bubble**, **Pie**, **Donut**, **Radar**,
**Heatmap**, **Waterfall**, **Venn**, **Quadrant**, **Nightingale**, and **Slope**,
instead of a chart-type dropdown.

The chart chooser sits below the visualization in a single-row horizontal
carousel, with previous/next arrows, touch/trackpad scrolling and no wrapping.
It has no visible heading, compatibility count or instruction paragraph;
chart names and compatibility details remain available through labels/tooltips.
Compatible cards are enabled, a suitable chart is recommended and previewed,
and tooltips/accessibility descriptions explain disabled cards. Compatible types
always appear before incompatible types, preserving their relative order within
each group; this also applies to choices supplied directly to `ChartTypePicker`.
Switching cards reuses
the analyzed result without another API request or silently changing chosen
fields. Changing the data settings clears the old recommendations until analyzed
again. The selected thumbnail receives keyboard focus after analysis without scrolling
past the visualization; the selected thumbnail is kept within the carousel viewport.
At desktop widths (1024px and up), the chart dialog stays within the viewport
with no scrolling on the modal body. Data controls, oversized charts, long
legends and the expanded data table have bounded internal scroll areas.
Ordinary charts scale to fit their preview area. Smaller screens retain a
scrollable modal body.

- Bar and Horizontal bar support negative values and multiple series.
- Line and Area need values in at least two adjacent categories of a series.
  Date categories favor a Line recommendation; missing values leave gaps.
- Stacked bar needs at least two non-negative series with Sum aggregation and
  finite category totals.
- Scatter needs exactly two measures and at least two categories with complete
  value pairs. Each point is an aggregated category, not an individual record;
  categories missing either value remain in the data table but are not plotted.
- Bubble needs exactly three measures, in selection order: X, Y, then bubble
  area. Sizes must be non-negative, and at least two categories need complete
  values with positive sizes. Missing values and zero-size points stay in the
  data table but are not drawn. Field-number badges show the selection order.
- Radar needs 3-12 category axes, at most six value-field profiles, complete
  non-negative values and a positive maximum. All axes share a zero-based value
  scale; measures should use compatible units.
- Heatmap needs at least two measures and two categories. Rows represent the
  selected measures and columns represent categories. Positive/negative color
  intensity shares one absolute-value scale; crossed cells are missing values,
  not zero. Exact values remain in tooltips and the data table.
- Waterfall needs one complete Sum or Row count series and at least two
  categories. It uses label order, shows increases/decreases and adds a calculated
  final total. Intermediate running totals must remain finite; the calculated
  total also appears in the data table.
- Pie and Donut need one non-negative Sum or Row count series, a positive total,
  and at most 12 categories. Average is not treated as an additive composition.
- Quadrant needs two measures and at least two complete category pairs. Its four
  regions compare aggregated categories, not individual records. Dividers start
  at the midpoints of the observed X/Y ranges and can be edited with **Apply
  dividers**. Values must be finite and inside the displayed axis ranges.
  Points on a divider use the high side. Legend counts are category counts.
  Heatmap remains the separate matrix-style visualization.
- Nightingale is a polar-area chart with equal-angle sectors. Radius is scaled
  by the square root of the value, so sector **area** encodes magnitude. It needs
  one complete, non-negative Sum/Average/Row count series, a positive value, and at most
  24 categories. It does not silently convert missing values to zero.
- Slope compares the first and second selected measures for each category on a
  shared scale. At least one complete pair is needed; incomplete pairs stay in
  the data table. Category labels are vertically packed, and larger results
  scroll rather than overlap. Endpoint values and changes are available on marks.

All 16 chart types share an interaction layer:
hover/focus for a themed detail card, click/tap or Enter/Space to pin a mark, and
Escape or a background click to dismiss. Focus the SVG and use arrow keys,
Home/End to navigate marks in data order without scrolling the surrounding page.
Other marks dim while one is inspected. Detail cards reposition within the plot,
support pointer interaction, and respect reduced-motion preferences. Exact data
tables remain available to assistive technology even when visually hidden.
Mouse/touch selection does not draw a focus rectangle around the clicked mark;
keyboard navigation retains its visible focus indicator.

#### Exact Venn set overlaps

Venn does not infer intersections from category sums. Declare explicit binary
membership columns, independently of other chart measures:

```js
{ id: "knowsReact", field: "knowsReact", header: "React skill",
  type: "number", min: 0, max: 1, chartSet: true }
```

In Create chart, choose **Data model → Set overlaps**, then select two or three
membership fields. This mode counts exact memberships over the full filtered or
selected record scope; category and numeric-aggregation selectors are not used.
`venn` and `count` must be allowed. The series limit must accommodate the selected
sets, and the category limit must allow all four/two-set or eight/three-set regions.
Every analyzed record needs an explicit `0` or `1` for every selected field.
Missing/null memberships are errors, never silently counted as nonmembers.
`chartSet: true` also rejects nonbinary values in shared field validation.
Mark fields `required: true` if all newly added records must carry membership.

Venn circle geometry is deliberately **schematic**, not area-proportional.
Numbers show exact, mutually exclusive regions; the outside count belongs to no
selected set. The legend shows each full set's size, including its overlaps.
The data table includes every region, including zero counts and the outside region.
No rows are duplicated in region totals, and no fabricated overlaps are displayed.

The data source is **Selected rows** or **All filtered records**. Selected rows
include selections hidden by filters or on other pages. All filtered records
means the entire matching dataset, including rows not currently loaded by lazy
or server pagination. Charts aggregate values by category; null numeric values
are ignored and groups with no numeric values remain missing, not artificial
zeroes. Exact aggregated values are available in **View chart data**.

Charts support up to 50 distinct categories and 12 numeric series. Requests over
these limits show an error instead of silently truncating records or categories.
Choose compatible units for shared axes; Scatter has separate X/Y axes.
Chart controls do not modify grid
filters, grouping, data, or selection. Close cancels pending chart requests.
Set `features.allowCharts: false` to hide the chart action.

Configure chart behavior separately from the column model:

```js
charts: {
  allowedTypes: ["bar", "line", "pie", "donut"],
  allowedAggregations: ["sum", "avg", "count"],
  defaultScope: "auto",
  defaultType: "auto",
  defaultAggregation: "auto",
  showTitle: true,
  showDescription: true,
  showLegend: true,
  showDataTable: true,
  showFrame: true,
  limits: { maxCategories: 50, maxSeries: 12 }
}
```

Omitted settings inherit the shared defaults, which allow all 16 types and all
three aggregations. There is no second chart-enabled switch. Automatic scope
uses the current selection when nonempty, otherwise all filtered records.
An explicit selected scope requires selected rows. Automatic aggregation chooses
the first allowed operation compatible with the columns; sum/average need numeric
fields. An unavailable numeric preference falls back with a visible explanation,
or shows an error when no allowed operation works.

The preferred type must be allowed, but never overrides mathematical
compatibility. If it cannot plot the result, the dialog explains its compatible
replacement. The chooser contains only allowed types. Invalid configuration
produces the standard configuration warning; the strict configuration validator
rejects it. Partial limit overrides preserve the other configured limits.

Set `chartable: false` on a scalar column to exclude it from both chart categories
and measures. This belongs in the columns model, not in `charts`. Detail-table
definitions and array-valued mini bar charts are excluded automatically. With no
eligible fields, the chart dialog explains why it cannot generate a chart.
These settings do not grant or replace API authorization.

`showTitle`, `showDescription`, `showLegend` and `showDataTable` all default to
`true`. `showDescription` controls aggregation/field metadata, record/category
counts only, not explanatory prose. Legends are centered at the top inside the
chart frame; the muted **View chart data** toggle is start-aligned at the bottom of that
same frame. `showDataTable: false` hides the expandable visual panel but retains
an exact-value table for assistive technology. Hiding the visual title retains
the chart's accessible name and does not remove saved-card action icons.
Set `showFrame: false` to remove the outer border and background together,
including the saved/gallery card and data footer background. It defaults to
`true` and does not remove chart marks, legends, controls or data.
For example: `<Charts type="bar" data={chartData} config={{ showFrame: false }} />`.
Standalone `ChartFigure` accepts the same visibility/frame flags as props.
`getChartChoices(data, category, locale, charts)` accepts
the same optional chart policy for restricted, compatibility-aware choices.
Custom `renderCharts` integrations receive chart settings as `controls.config`,
alongside `columns`, current `selectedIds`, `locale`, `dataVersion`, `persistenceKey`,
and `contentHost`. `controls.getData(spec, scope, signal)` supplies
`{ kind: "rows", rows }` for client data or `{ kind: "aggregated", data }` for
remote chart results. The chart workspace owns analysis and response validation;
the grid does not implement chart algorithms. The default composition connects
these controls to `@datagrid/charts/workspace`.

Limits may be lowered, never raised beyond 50 categories/12 series. Reduced
limits travel as `chart.limits` in server requests; servers intersect those with
their own configured caps and reject overflow instead of truncating results.
The client also validates the returned dimensions. API owners must use the same
column eligibility/aggregation rules and configure server-side `charts` policy:
the shared `readChartOptions`, `buildChartData` and `validateChartData` functions
accept it as an optional final argument after `locale`. Client-only settings
cannot expand a server's allowed aggregations, fields or limits.

#### Pin charts and copy definitions into config

After generating a chart, choose **Pin above table** to display it above the
entire grid, including its title and toolbar. Each saved card shows its title
with icon-only **Copy settings** and **Remove chart** actions at the trailing
edge, followed by aggregation/fields and record/category counts on the next row.
The icons retain accessible labels and hover tooltips. **Copy settings** copies
that chart's JSON definition; paste it into `config.charts.items`. The
**Copy all chart settings** icon copies the entire items array. The browser does
not edit project files.

```js
charts: {
  items: [{
    id: "salary-by-department",
    title: "Average salary by department",
    type: "bar",
    scope: "filtered",
    category: "department",
    fields: ["salary"],
    aggregation: "avg"
  }],
  persistence: { enabled: true, key: "employees" }
}
```

Default `items` is empty. Definitions use **column IDs**, not duplicated columns
or rows. Each needs a unique `id`, a supported `type`, `fields` and `aggregation`;
category mode also needs `category`. `scope` defaults to `filtered`. Venn
definitions use `type: "venn"`, `mode: "sets"`, `aggregation: "count"` and two/three
membership field IDs, with no category. Optional `showTitle`, `showDescription`,
`showLegend`, `showDataTable` and `showFrame` override global presentation and are preserved
when copying or saving a chart. Quadrant definitions may include finite
`dividers: { x, y }`; edited dividers are included in copied/saved settings.
Saved fixed dividers expand the plotted axes when needed rather than silently
moving as data changes.

Browser persistence defaults to enabled and inherits the grid's nonempty
`stateKey` or `columnSettingsKey`. Set `charts.persistence.key` to choose an
independent namespace. Without a stable key, or when persistence is disabled,
runtime pins are temporary and the workspace reports that explicitly.
Only chart definitions are saved—never row data, result values, filters or
selected record IDs.

Configured definitions form the baseline. Browser changes override matching IDs,
new config IDs still appear, and removed configured charts remain hidden until
**Reset saved charts**. Reset clears only this workspace's chart preferences and
restores `config.charts.items`; it does not change grid preferences or records.
Storage failures stay visible and failed writes are not reported as saved.
Clipboard failures expose selectable JSON for manual copying.

Pinned charts follow the current filtered/selected view and refresh after data
changes. They cover all matching records, not the current page; paging alone does
not reload their data. A selected-scope chart waits with a selection message when
no rows are selected. Changed columns, incompatible values, disallowed types and
API failures appear on the affected card—saved chart types are never silently
substituted with another kind.

#### Standalone charts without DataGrid

Use the chart package directly for reusable display:

```jsx
import Charts, { buildChartData } from "@datagrid/charts";

const chartData = buildChartData(rows, columns, {
  category: "department",
  fields: ["salary", "bonus"],
  aggregation: "avg"
});

<Charts
  type="radar"
  data={chartData}
  columns={columns}
  config={{ showTitle: true, showDescription: true, showLegend: true, showDataTable: true }}
/>;
```

`data` is the prepared chart-data contract; raw records must first go through
`buildChartData` or the server chart API. `columns` supplies field metadata and labels;
when omitted, IDs are used as labels. Renderer config supports `title`,
`showTitle`, `showDescription`, `showLegend`, `showDataTable`, `showFrame`, `showPreviewLabel`
and Quadrant `dividers`.
`ChartFigure` remains available as the lower-level renderer. `ChartWorkspace`
owns the builder, pinned cards and copying/persistence; its `getData` adapter
connects those UI features to a host's current view without importing DataGrid.
All these implementations, their data engine, defaults/schema and translations
live in the charts package. Only common UI and foundation utilities are shared.

The workflow is comparable to
[AG Grid Integrated Charts](https://www.ag-grid.com/react-data-grid/integrated-charts/),
and the gallery draws on the chart families documented by
[MUI X Charts](https://mui.com/x/react-charts/) and
[AG Charts](https://www.ag-grid.com/charts/react/bubble-series/).
These are independent SVG implementations, not third-party chart integrations
or a claim of full vendor feature parity. Histogram/box-plot distributions,
OHLC/candlestick prices, flow links and hierarchical charts need additional
data contracts; they are not fabricated from category aggregates.

Client grids aggregate their full filtered rows locally. Built-in demo server
adapters aggregate on the server and return only the bounded chart result, not a
download of every record. Demo GET endpoints accept a JSON-encoded `chart`
parameter alongside the normal `query`. Products uses `api.chartUrl` bound to
`POST /api/products/query`, with the normal query plus:

```json
{ "chart": { "category": "category", "fields": ["stock"], "aggregation": "sum" } }
```

Add `ids` inside `chart` for selected records; otherwise the current filters apply.
When using lower caps, `chart` also contains
`"limits": { "maxCategories": 10, "maxSeries": 4 }`, for example. Custom servers
must honor the supplied limits together with their own caps, or explicitly reject
unsupported requests; a page-only or truncated success response is not a substitute.
Custom server adapters implement `chartData(query, options, signal)`, or direct
DataGrid consumers supply `server.chartData`. Category-mode `options` contains `category`,
`fields`, `aggregation` (`sum`, `avg`, `count`) and optional `ids`/`limits`. A JSON endpoint
configured through `api.chartUrl` receives the same query and chart payload.
Responses have this shape:

```json
{
  "category": "category",
  "aggregation": "sum",
  "series": ["stock"],
  "rowCount": 2,
  "groups": [{ "label": "Office", "values": [15] }]
}
```

Set-overlap requests instead use explicit membership field IDs and no category:

```json
{ "chart": { "mode": "sets", "aggregation": "count", "fields": ["knowsReact", "knowsSql"] } }
```

They support the same optional selected `ids` and restrictive `limits`. The server
must count memberships from actual matching records, not from already aggregated
numeric series. The shared `buildChartData` handles both modes. A two-set response
has this form:

```json
{
  "mode": "sets",
  "category": "__sets",
  "aggregation": "count",
  "series": ["__count"],
  "setFields": ["knowsReact", "knowsSql"],
  "rowCount": 4,
  "groups": [
    { "mask": 0, "label": "Outside all sets", "values": [1] },
    { "mask": 1, "label": "React only", "values": [1] },
    { "mask": 2, "label": "SQL only", "values": [1] },
    { "mask": 3, "label": "React + SQL only", "values": [1] }
  ]
}
```

Bits follow `setFields` order. Every mask from zero through three (or seven for
three sets) must occur exactly once, including zero-count regions. Counts must be
non-negative safe integers summing exactly to `rowCount`; selected scope must also
match the requested ID count. The client validates this contract and localizes
region labels from its current column headings. Older/custom servers without
set-mode support must reject the request rather than invent overlaps.

For category data, series IDs follow the requested value-field order. Row count uses `fields: []`
and returns `series: ["__count"]`; its group values sum to `rowCount`. Responses
are validated, and deleted/missing selections produce an error. Custom servers
without a chart adapter show an explicit integration message; visible-page data
is never substituted for all filtered records.

### Undo and redo

Every grid exposes icon-only **Undo/Redo**, enabled when a corresponding step is
available. Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z (or Ctrl+Y) operate on the same per-grid
timeline. Text inputs, textareas and native selects keep their native keyboard
behavior; shortcuts also work when a settings checkbox has focus.

The timeline includes:

- Search, column filters, advanced rules and their match mode, sorting and Clear all.
- Column visibility, order, width, pinning, aggregation and Reset columns.
- Row grouping and its ordered levels, group collapse/expand, and row details.
- Page navigation, page size, manual Load more, and row selection.
- Built-in local cell saves and row creation.
- Successful API edits, bulk subsets, creation and deletion when the adapter
  supplies history. Products supports its existing update/delete operations.

Consecutive typing in one search/filter field merges within an 800ms pause.
A column-resize drag is one step, even if the pointer pauses; separate drags
remain separate. No-op settings and failed saves do not add steps. Opening or
closing menus, scrolling, automatic lazy-load batches, downloads, and unsaved
cell/Add Row drafts are not recorded. Custom toolbar widgets and independent
chart/form/detail-table controls are not implicitly added to the grid timeline.

History retains up to 100 steps across undo/redo and is not saved to browser
storage. New committed actions after undo clear redo. Undoing preferences writes
the restored values through the normal storage/URL mechanisms. Changing the data
source, preference namespace or structural grid configuration resets UI history;
replacing a standalone client's `rows` array also resets its local-data history.
Reloading/remounting resets UI history. Client API grids keep their last validated
rows mounted while history reloads, preserving UI entries; reload errors are
visible with Retry, and writes/history replay wait for a successful refresh.

Mutation bodies are unchanged; successful responses include `X-Grid-History`.
Replay uses POST to the demo endpoint (including its scenario), or to
`api.historyUrl` for external APIs:

```json
{ "history": { "token": "<server token>", "direction": "undo" } }
```

Return `{ "history": true }` after replay. SQLite journals retain authoritative
before/after values and original IDs. Replay is atomic, checks current API
permissions and rejects conflicts with HTTP 409 instead of overwriting later
changes. Undoing/restoring creation or deletion requires both creation and
deletion permissions. Failed replay retains the relevant history entry and shows
its error. Custom adapters opt in with `subscribeHistory(listener)` and
`replay(token, direction)`; adapters without replay still have UI history, but
their remote writes are not presented as undoable.

For direct `DataGrid` integrations, the optional `history` object can expose a
stable `source`, `subscribe(listener)`, `past`/`future` token arrays, and the existing
`canUndo`, `canRedo`, `busy`, `error`, `undo()` and `redo()` members. Subscribe
notifications identify new successful mutations, not replays. Undo/redo must
throw or resolve `false` on failure. A synchronous `clearRedo()` discards abandoned
data-redo entries when a UI action starts a new branch. `ApiGrid` supplies this
bridge automatically.
Legacy history objects without a subscription retain their data actions as a
fallback when no UI step is available; a subscription is needed to interleave
external data commits chronologically.

### High contrast and RTL

Choose **High contrast** in Design, or use `appearance.design: "contrast"`.
It uses white/yellow on black, overrides custom tag colors, and has tested core
text contrast. This is not a WCAG conformance certification.
Arabic locales use RTL by default. Set `appearance.direction: "rtl"` or `"ltr"`
in the grid configuration to override the locale-derived direction.
There is no direction selector in the toolbar; the setting is configuration-only.
Reading order, utility columns, resize gestures, panels and portaled filters
follow the direction; pinned `left`/`right` remain physical sides. App navigation
is unchanged. Direction is configuration, not part of shared query URLs.

The website's dark mode uses black and neutral charcoal surfaces, including
inherited grids, headers, panels and editors. Light-mode colors and intentional
independent grid designs such as Graphite retain their own palettes.

## Run

Use Node.js 24.15 or later in the Node.js 24 release line.

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Product homepage

The index page is the suite landing page, independent of workspace chrome.
Product cards link only to their showcases; playgrounds, components and
documentation remain available through the product navigation and footer.
The live-preview section uses Data Grid, Forms and Charts tabs, with one
full-width preview visible at a time. Tabs support arrow/Home/End keys and
standard Tab focus movement. There are no carousel arrows, dots or blurred
side previews. Visited previews retain their state in hidden tab panels.
The portfolio preview supports search, sector filters, sorting and shared
rich-cell renderers. Form/chart components load on first selection,
and the copyable integration example follows the selected product.
Sample market values are illustrative, not live quotes.
The closing developer credit uses a minimalist cyberpunk panel with cut corners,
compact signature typography, a geometric circuit monogram and restrained lime accents.
Decorative artwork is hidden from assistive technology and omitted on small
screens; its optional hover motion respects reduced-motion preferences.

The page lives in [apps/showcase/src/app/page.js](./apps/showcase/src/app/page.js) and
[apps/showcase/src/components/HomePage/](./apps/showcase/src/components/HomePage/), with copy in `placeholders.site`.
It does not load a demo API on entry. The workspace brand links back to `/`;
dataset routes and their shared providers remain intact.

## Switch demo datasets

Switch products and sections in the sidebar, or choose a workflow tab inside the
grid showcase. The retained Default, Employees, Sales, Products and Blogs
integrations and APIs remain available to consuming pages; their former dataset
page routes have not been restored. Navigation supports direct loads, refresh,
new tabs and browser Back/Forward.
Each product's **Documentation** entry opens its dedicated guide. The grid's
**Configuration** documentation at `/advanced-data-grid/documentation/configuration`
supports inspecting and copying the complete configuration document.
The page heading remains **Configuration**. The cell-tag guide
appears once after the settings references, outside their tables.
A sticky **On this page** table of contents sits on the right, linking to the
overview, every settings section, and cell tags. It moves above the content
when the available documentation width is 900px or less.
The shared root workspace preserves each template's demo selection during navigation.
Configuration uses an interactive, color-coded JSON tree. Objects and arrays start
collapsed with property/item counts; click a variable or use Enter/Space on its
disclosure to expand it. The root starts expanded, and primitive values remain
visible. Native disclosure controls reuse the shared chevron icon without a
third-party viewer dependency.
Below the JSON tree, schema-driven references explain every grid setting,
including supported values, saved defaults, and practical behavior.
The workspace uses light surfaces, a custom grid mark, and an indigo accent for
primary controls and active navigation. Use the header's **Dark mode** switch
to change the workspace and grid palettes. The preference is saved in this
browser; until you choose a mode, the workspace follows the system setting.
Rows and guide sections gradually fade
in as they enter view in browsers with scroll-driven animation support. Content
remains fully visible without animations when reduced motion is enabled.
At tablet and mobile widths (1024px or less), the header hamburger opens the
sidebar over the page and pauses workspace scrolling until the sidebar closes.
The sidebar itself scrolls only when its links do not fit. Select a link, click
outside, or press Escape to close it.
The legacy integrating-app default remains in [apps/showcase/src/configs/app.json](./apps/showcase/src/configs/app.json);
it does not replace the standalone index homepage:

```json
"activeDataset": "default"
```

### Live session configuration

The header's **Configs** button opens a live editor with controls for global
feature flags, table appearance, selection, and navigation, plus a full JSON editor.
Configs remains an app-owned, 400px sliding workspace panel.
Column Settings and Add employee/sale/blog belong to each grid: they open a
280px panel beside its table, taking space rather than overlaying rows, and
follow the grid theme. Each grid has its own panel host; opening another grid
panel replaces the current one unless its Add form is saving. These panels
are nonmodal. Close with the close button or Escape while focus is inside.
When the grid is at most 640px wide, its panel takes the full grid width and
temporarily hides the table without discarding its state. The app Configs
panel uses the full workspace on screens up to 800px. Header and navigation
stay visible in both cases.
Grid panels fill the available workspace height. While one is open, the table,
pagination, and main workspace do not scroll; only the panel scrolls, keeping
its header and close button visible. On tablet and desktop, the grid behind
the panel is shown at half contrast. Closing the panel restores normal contrast
and scrolling.
Valid edits apply immediately to the grids and Configuration page. App dataset
bindings override generic formatting and page-size defaults. Invalid JSON or unsupported
values show an error without replacing the last valid preview; **Restore valid
JSON** discards that invalid draft.

The preview uses `sessionStorage` in this tab: it survives refresh and internal
navigation, but ends when the tab closes. It never writes to the configuration
file, local storage, or server configuration. Storage and clipboard failures are
shown explicitly. **Reset session** restores the saved defaults. **Copy
configuration**, in both the editor and Configuration page, copies the full,
valid document ready to paste into `packages/data-grid/src/schema/grid.json`.

Supported JSON edits include design, feature/table/navigation/editing/selection
options, filter placement, and formatting defaults. Page-size choices must be a
subset of the saved choices, and the default must be included.
Row ID, filter operators, default match, persistence, and column
sizing limits are read-only in the preview. Change saved default definitions in
[packages/data-grid/src/schema/grid.json](./packages/data-grid/src/schema/grid.json).
Column models are not part of that session JSON; edit the separate
[columns.json](./packages/data-grid/src/schema/columns.json) fallback or pass the
`columns` prop. API endpoints, app startup selection,
and dataset-specific column/settings overrides are in
[apps/showcase/src/configs/app.json](./apps/showcase/src/configs/app.json). Backend permissions remain enforced; enabling an
editing control here does not grant an API permission. Demo definitions and API
permissions live in [apps/showcase/src/configs/demo-api.json](./apps/showcase/src/configs/demo-api.json), outside the
preview document. Use the saved files for changes to read-only settings.
Session documents saved in the previous format are rejected with an explicit
restore error; use **Reset session** and reapply any preview changes.

Available demo datasets:

| Template | Data | Row ID | Currency | Timezone |
| --- | --- | --- | --- | --- |
| `default` | 100 showcase records | `id` | USD | UTC |
| `employees` | 100 employees | `id` | USD | UTC |
| `sales` | 100 sales records | `orderId` | GBP | Europe/London |
| `blogs` | 100 blog posts | `slug` | JPY | Asia/Tokyo |

No component, hook, reducer, or API-service changes are needed to switch.
The heading, table labels, loading/errors, columns, filters, sorting, page sizes,
formatting, and API response handling follow the selected template.
Rebuild after configuration changes in production.

### Demo dataset sizes

The **Demo API response** selector is on the right of the application header and
works for every template:

| Option | Processing |
| --- | --- |
| Normal data | Complete local dataset; client-side filtering, sorting, and pagination |
| Empty dataset / API failure | Explicit empty or HTTP 503 response. Retry in the simulated failure switches to Normal data; real failures retry the same request. |
| 10,000 records | All 10,000 records loaded once; client-side processing |
| 1 million records | Only the requested page is downloaded; API-side processing |

Options are defined in [apps/showcase/src/configs/demo-api.json](./apps/showcase/src/configs/demo-api.json), separate
from the reusable grid configuration.
Only the million-row option has `serverSide: true`. Changing scenarios clears
selection. Large scenarios have separate saved query state and SQLite edits,
deletions, creations, and ID sequences; column preferences remain shared within
each template. Normal demo data is not changed by large-demo mutations.

The million-row API accepts a JSON `query` parameter containing search, basic
filters, advanced conditions, sorting, page, and page size. It returns the usual
records property plus `pagination` with `total`, `page`, `pageCount`, `start`, and
`end`. Page sizes are restricted to the template's configured choices. Filtering
and sorting always cover the entire dataset before pagination.

Server mode keeps selection across pages, retries failed queries without losing
controls, cancels outdated requests, and refreshes the current query after a
mutation. CSV downloads use `format=csv`, visible column IDs in `columns`, and
optional selected `ids`; the API streams all matching records in the chosen
column order rather than exporting only the current page.

## Configuration and text

### Reusable settings versus demo integration

[packages/data-grid/src/schema/grid.json](./packages/data-grid/src/schema/grid.json) is a complete default config:
`rowId`, appearance, features, table, pagination, editing, selection,
filtering, persistence, column sizing, and formatting. Consumers do not need a template
collection or the demo app. Column definitions live separately in
[columns.json](./packages/data-grid/src/schema/columns.json).

[apps/showcase/src/configs/app.json](./apps/showcase/src/configs/app.json) owns the demo's `activeDataset`, dataset
collection, API bindings, ID types/creation rules, and optional dataset-specific
row IDs, columns, and settings. Default omits columns and row ID to inherit
them from the fallback column model and behavioral defaults respectively.
Other datasets retain their own definitions.
[apps/showcase/src/configs/app.schema.json](./apps/showcase/src/configs/app.schema.json) validates that app-only
document and reuses the grid schema's option and column definitions.

The [tabbed demo profiles](./apps/showcase/src/components/DemoPage/demo-datasets.jsx) supply their
own rows, columns and grid options. Reusable `RecordsGrid` integrations can pass
`useSessionConfig={false}` to avoid live Configs previews. The retained sample
APIs keep their contracts in `datasets`; they do not depend on dedicated pages.
Keep field names, row IDs and server page sizes compatible with the chosen API.

### Schema, validation, and overrides

[packages/data-grid/src/schema/grid.json](./packages/data-grid/src/schema/grid.json) references
[packages/data-grid/src/schema/grid.schema.json](./packages/data-grid/src/schema/grid.schema.json) through `$schema`. VS Code
uses the local schema for completion, descriptions, allowed values, and structural
errors. No editor extension or remote schema is required.

The same schema is used at runtime through Ajv. Invalid optional grid settings
show a warning above the grid with the affected path and fallback. Valid sibling
settings still apply. In particular, invalid values never enable editing, adding,
exporting, deleting, or URL sharing by accident. Invalid optional column settings
such as width, editor, or tag fall back to their normal omitted behavior.
If a caller supplies no usable row ID or column identity, the grid shows an
inline error rather than guessing how to identify records.
Live Configs edits are stricter: invalid edits are not saved and the last valid
preview remains active.
Additional semantic checks reject duplicate column IDs or record fields, unknown
active datasets, defaults outside `pageSizes`, invalid Intl formatting,
out-of-range widths, missing select choices, and incompatible column formats.
Cross-field checks run at runtime; JSON Schema alone cannot express all of them.
Errors identify the relevant configuration path.

[packages/data-grid/src/data/grid-config.js](./packages/data-grid/src/data/grid-config.js) owns reusable validation and resolution.
[packages/data-grid/src/schema/grid.js](./packages/data-grid/src/schema/grid.js) exports the validated complete default config,
both as `gridConfig` and its default export. [apps/showcase/src/configs/app.js](./apps/showcase/src/configs/app.js)
validates the demo datasets and exports `datasetConfigs` and `activeDatasetName`.
For datasets that inherit shared defaults, the app's UI and server APIs start
from the same dataset definition:

1. Start with the global option sections.
2. Override individual settings from the app dataset.
3. Replace arrays as a whole; do not concatenate choices or page sizes.

An omitted dataset `columns` array or `rowId` inherits the default from the grid
config. This keeps the Default example and the reusable default config in sync.

Mergeable sections are `appearance`, `features`, `table`, `pagination`, `editing`,
`selection`, `filtering`, and `formatting`. The app JSON allows dataset-specific
filter placement. A complete grid config, such as Sales, can also specify its
own filter operators and default AND/OR match.

The format changes are intentional: remove `selection.enabled` and use
`features.allowSelection`; replace `values`/`editor.options` in configuration
columns with one `options` array; move `demoApi` into the separate demo file.
Move `activeTemplate`/`templates` out of grid settings into the demo app's
`activeDataset`/`datasets` fields.
Legacy `values` and `editor.options` remain supported for programmatic columns
passed directly to the reusable grid, but not in the validated JSON document.

### Record navigation

The top-level `pagination` defaults in [packages/data-grid/src/schema/grid.json](./packages/data-grid/src/schema/grid.json)
control how rows are displayed:

```json
"pagination": {
  "mode": "pagination",
  "lazyLoadTrigger": "scroll",
  "showNavigationIcons": true
}
```

| `mode` | Behavior |
| --- | --- |
| `"pagination"` | Labeled rows-per-page dropdown, then Previous icon, current page number, and Next icon; the default |
| `"none"` | All filtered client-side rows, with no pagination footer |
| `"lazy"` | Progressively append batches without numbered-page controls |

For lazy loading, set `lazyLoadTrigger` to `"scroll"` for automatic loading near
the bottom of the table, or `"button"` to load only when **Load more** is clicked.
Scroll mode also keeps the button available for keyboard access and browsers
without Intersection Observer. The table scroll area is capped at 65% of the
viewport height. A template's `defaultPageSize` determines the batch size.

Each template's existing `pagination` object can override these defaults.
Direct `DataGrid` consumers can use the `paginationOptions` prop. Invalid modes
or triggers produce an explicit configuration error.

Previous and Next are icon-only chevron buttons with accessible labels.
Set `showNavigationIcons` to `false` globally, per dataset, or in
`paginationOptions` to hide these buttons and navigate using the current-page button.
The option must be a boolean and applies only to pagination mode.
The current page is a plain number button without a dropdown caret or visible
Go-to-page label, for example `< 41 >`. Its accessible name identifies the page.
**Rows per page** and its dropdown appear before these navigation controls.

While a server-side page request is pending, the previous page's rows and
pagination metadata stay visible. Rows are dimmed and interaction is disabled;
a spinner beside the page indicator and a screen-reader announcement signal
loading without inserting a layout-shifting message. The new page replaces the
old one only after a successful response. A failed page request retains the
previous page and shows an explicit error with Retry. Changing search, filters,
sorting, page size, or dataset does not reuse unrelated results.

Click the current page number to open a small scrollable menu listing all pages,
with room for ten values at a time (fewer in short viewports). Long lists render
only the nearby options while scrolling, so large server datasets do not mount
one element per page. The current page is selected and initially visible.
Use Up/Down, Page Up/Down, Home/End, or type a page number; Enter chooses it.
Escape dismisses the menu and restores focus. Arabic digits are also accepted.
The record count stays left and the pagination controls stay right on one line.
The footer uses 8px vertical padding and 32px-high navigation/select controls
on both desktop and narrow screens.
The footer scrolls horizontally on narrow grids instead of wrapping controls.
The page button accommodates the last page's digit count without changing width
when the current page changes.
Sticky grids keep a fixed 60dvh row viewport, preventing shorter last pages from
moving the pagination footer vertically.
Chevrons and the page button have accessible labels and are disabled during
server page requests. There is no separate Go button or text input. Choosing a
page closes the menu and restores focus to the current-page button.

Lazy mode resets to the first batch after reloading or changing search, filters,
sorting, or the server dataset revision. Other query preferences still persist.
Server-side batches are appended without discarding already loaded rows; failures
retain those rows and require Retry before loading continues.

The million-row server demo explicitly rejects `"none"` with an on-screen
message instead of downloading a million rows or silently showing only one page.
Use `"pagination"` or `"lazy"` for that dataset. Client-side `"none"` really
renders every filtered row, which can be expensive for a large dataset.

### Table appearance and sticky layout

Grid design is configuration-only. Set `appearance.design` in saved configuration,
the app's Configs editor, or `appearanceOptions`; the grid has no design selector.
Six designs are supported:

| Design | Configuration value | Treatment |
| --- | --- | --- |
| Inherit | `inherit` | Follows the app's color scheme and shared appearance tokens |
| Graphite | `graphite` | Fixed dark slate surfaces with light text and controls |
| High contrast | `contrast` | Fixed black surfaces, white text and yellow accents |
| Light | `light` | Neutral light surfaces, regardless of app color scheme |
| Dark | `dark` | Black background with neutral near-black secondary surfaces, regardless of app color scheme |
| Minimalist | `minimalist` | Grayscale surfaces and actions following the app color scheme |

Minimalist follows the shared button hierarchy rather than highlighting
every button: secondary controls (including Export, Column Settings, Advanced
filters, and Go) use light-gray backgrounds, dark text, and subtle borders.
Primary actions such as Add, form submission and the current page use black
backgrounds in light mode and white backgrounds in dark mode. Other pagination
buttons stay transparent.

Each design coordinates primary actions, tinted secondary buttons (including
Export, Column Settings, and pagination), hover, focus, and disabled states.
Grid-owned Column Settings and Add panels follow the theme too.
Only the app header and Configs panel retain independent styling.

```json
"appearance": {
  "design": "inherit"
}
```

Changing the configured design preserves records, query state, selection and
column settings. The Configs editor keeps changes in its tab-session configuration,
so copied JSON includes the configured design. Standalone grids read the current
`appearance.design` or `appearanceOptions.design` directly; old per-grid session
design preferences no longer override configuration. The legacy
`showDesignSwitcher` option is accepted for compatibility but ignored.
Grid filter popovers and grid-owned panels follow the chosen design; the app
shell and Configs panel keep their independent styling. Closing the tab ends
the preview. Minimalist also renders configured colored cell tags in grayscale.
Retired names (`classic`, `ocean`, `forest`, `plum`, `amber`) are no longer valid
configuration values. Replace retired values in saved configuration with one
of the supported names above.

Top-level `table` settings are boolean options that can be combined. Templates
can override individual settings through their own `table` object; direct
`DataGrid` consumers can pass `tableOptions`.

```json
"table": {
  "striped": true,
  "bordered": true,
  "compact": false,
  "hover": true,
  "sticky": true
}
```

- `striped`: alternating row backgrounds.
- `bordered`: vertical data-column borders. Horizontal row separators remain,
  and the checkbox placeholder never gets a vertical divider.
- `compact`: reduces vertical cell padding from 8px to 4px and horizontal
  padding from 16px to 12px without changing column minimum widths. Rich content
  can still increase a row's height.
- `hover`: row highlighting on pointer hover.
- `sticky`: a scrolling row area fixed at 60% of viewport height, sticky column
  headers, and a full-width footer pinned below the rows inside the grid.
  The footer stays outside horizontal row scrolling. It is not fixed to the
  browser viewport. With `mode: "none"` there is still no footer.

The saved demo enables striped, bordered, hover, and sticky; compact is disabled. All settings
are documented beneath the Configuration JSON; unknown names and nonboolean values
produce explicit configuration errors.

[apps/showcase/src/configs/app.json](./apps/showcase/src/configs/app.json) holds `activeDataset` and the app-only
`datasets` object. Datasets can define the following settings (Sales keeps
grid settings in its own complete config):

| Setting | Meaning |
| --- | --- |
| `labelKey` | Text group under `templates` in the placeholders file |
| `rowId` | Field containing a unique, stable row ID |
| `rowIdType` | `"number"` for positive integer IDs or `"string"` for nonblank IDs |
| `api.url` | API endpoint |
| `api.dataKey` | Property containing the records array; omit for a root-array response |
| `api.bulkUrl` / `api.deleteUrl` / `api.createUrl` | Optional mutation endpoints; default to `api.url` |
| `creation.idPrefix` | Prefix for server-generated string IDs in the included demo APIs; empty for numeric IDs |
| `formatting` | `locale`, `currency`, `maximumFractionDigits`, `timeZone`, `dateStyle` |
| `pagination` | `defaultPageSize` and `pageSizes` |
| `columns` | Ordered display fields, sorting types, filters, formats, and validation rules |
| `features` | Optional overrides for the global feature switches below |

### Feature switches

Set these top-level defaults in [packages/data-grid/src/schema/grid.json](./packages/data-grid/src/schema/grid.json):

```json
"features": {
  "allowEditing": true,
  "allowResize": true,
  "allowColumnReorder": true,
  "allowSelection": true,
  "allowExport": true,
  "allowCharts": true,
  "allowAddRow": true,
  "allowAdvancedFilters": true,
  "syncUrl": false
}
```

Set a flag to `false` to disable its feature. A template's `features` object can
override any subset, for example `"features": { "allowExport": false }` under
`datasets.blogs` in the app document. Direct `DataGrid` consumers can pass the same `features` prop.
At render time, unknown flags are ignored with a warning and nonboolean values
are replaced with a stated default. The Configs editor rejects both.

- `allowEditing`: enables inline editing for non-ID columns with an `editor`.
  Client grids save locally when no `onCellSave` callback is supplied; API grids
  still require a writable adapter. Bulk editing additionally needs its callback.
  Set it to `false` to display read-only cells without removing their editor
  configuration. Selection, deletion, and row creation use their own switches.
- `allowResize`: shows or hides header resize handles.
- `allowColumnReorder`: enables drag grips, dropping, and keyboard reordering in
  Column Settings. Show/hide controls remain available.
- `allowSelection`: the single switch for the selection column. `selection`
  configures its bulk-edit and delete actions; there is no second `enabled` switch.
- `allowExport`: shows or hides the export-format menu.
- `allowCharts`: shows or hides the integrated, 16-type chart gallery.
- `allowAddRow`: shows or hides Add Row and its built-in creation drawer.
  Client grids add locally by default; API grids require a creation callback or
  writable adapter. Custom `renderAddForm` and `onAdd` integrations take precedence.
- `allowAdvancedFilters`: shows or hides the icon-only advanced builder and its tags.
  Saved advanced conditions do not filter rows while this feature is disabled;
  search and basic column filters remain available.
- `syncUrl`: off by default. Turn on **Sync grid state with URL** in Configs
  to share the current search, filters, sorting, page, and page size. Row
  selection is not shared. Only enable this for views where search and filter
  values are safe to include in a URL.

A valid shared URL initializes the grid ahead of locally saved preferences.
After that, the grid reducer owns the live state and mirrors its changes to
the current URL without adding history entries or reloading the route.
Invalid links fall back to saved preferences or defaults with a warning.
Turning sync off removes the grid's parameters without resetting the grid.
Other parameters and the hash are preserved.

Example: `/employees?page=2&search=Morgan&filter.department=Sales&sort=salary.desc`.
Only active, non-default query settings are written:

| Parameter | What it shares |
| --- | --- |
| `page`, `pageSize` | Current numbered page and a non-default page size. Page 1 is omitted. Lazy links start with the first batch. |
| `search` | The global search text. |
| `filter.<columnId>` | A basic column filter, such as `filter.department=Sales`. |
| `sort` | A column ID and direction, such as `sort=salary.desc`. Repeat `sort` in priority order for multi-column sorting. |
| `rule.<columnId>.<operator>`, `match` | Active advanced rules, such as `rule.salary.greaterThan=90000`. Repeat rules as needed; `match=or` groups them with OR when the default is AND. |

Themes, column settings, feature flags, row selection, and record data are not
shared. Old JSON links are still accepted and rewritten in the readable format.
App dataset pages use unprefixed keys. For multiple standalone grids, use
distinct `stateKey` values (or `columnSettingsKey` as a fallback) to prefix each
grid's keys. Use the `urlPrefix` prop to override the prefix independently.
The backend API still receives a separate query; these browser parameters do not
change its request format.

Existing saved column widths and order remain in effect until reset.
Feature switches control the UI only. Demo API permissions are independently
defined in [apps/showcase/src/configs/demo-api.json](./apps/showcase/src/configs/demo-api.json):

```json
"permissions": {
  "editing": false,
  "bulkEdit": true,
  "deletion": true,
  "creation": true,
  "export": true,
  "advancedFilters": true
}
```

Editing requires the API's `editing` permission, and bulk editing also requires
`bulkEdit`. Disabled API operations return HTTP 403 even if the corresponding UI
flag is enabled in a session. Hiding a UI action does not revoke API permission.
Base permissions keep editing disabled for the existing datasets, while
creation, deletion, export, and advanced filtering remain available. The Default
showcase has an explicit per-dataset override:

```json
"datasetPermissions": {
  "default": { "editing": true }
}
```

Dataset permissions merge over base permissions; unknown options and nonboolean
values are rejected. Default's UI inherits enabled feature flags from the grid
config; Employees, Sales, and Blogs explicitly keep `features.allowEditing: false`.
These demo permissions are not a replacement for authentication or per-user
authorization in a production API.

Column example:

```json
{
  "id": "revenue",
  "field": "amount",
  "type": "number",
  "format": "currency",
  "filter": "text",
  "min": 0
}
```

- `id` identifies the column and its text label.
- `field` names the top-level record property to read.
- `columns` together with `rowId` identifies a detail-only child-table entry;
  its child model belongs here rather than in the behavior config. See
  [Expandable row details](#expandable-row-details) for its supported properties.
- `type`: `"text"` (default), `"number"`, or `"date"`.
- `format`: `"currency"` or `"date"`; omit for plain values.
- `filter`: `"text"` or `"select"`; omit for no filter control.
- `sortable`: defaults to `true`.
- `required`: set to `true` to require a nonempty value when adding a row.
  Defaults to `false`; required fields show a red asterisk in the form only.
- `nullable`: set to `true` to accept explicit `null` values and clear cell edits
  to `null`. This is independent of whether an Add Row field is required.
  Missing optional record fields are allowed; supplied values are still validated.
- `pattern` and `patternMessage`: optional text-format rule and custom failure
  message, shared by creation, cell/bulk editing and API record validation.
- `chartable`: defaults to `true`; set `false` to exclude a scalar field from
  chart categories and measures without hiding it from the table.
- `min`: optional minimum for numeric fields.
- `max`: optional maximum for numeric fields.
- `options`: one optional list of permitted values, reused for select filters,
  select editors, bulk editing, creation, and record validation.

### Cell tags

Set `tag` on a column to display its existing value as a label with no remove
button. `tag: {}` uses the current theme. Default colors can be overridden by
exact raw values:

```json
{
  "id": "status",
  "field": "status",
  "tag": {
    "background": "#eeeeee",
    "color": "black",
    "colors": {
      "Active": { "background": "#e4f4e8", "color": "darkgreen" },
      "On leave": { "background": "#fff0d6", "color": "#754600" }
    }
  }
}
```

Colors accept lowercase CSS named colors or 3/4/6/8-digit hex values.
Set both background and text colors for readable contrast. Invalid colors
produce a configuration error. Missing overrides fall back to column defaults,
then theme colors. Minimalist deliberately ignores custom tag colors.
Tags do not change record values, filtering, sorting, CSV output, or existing
cell-editing behavior. The Config page includes this example below the settings
reference. This is a column option, not a global setting.

[apps/showcase/src/configs/placeholders.js](./apps/showcase/src/configs/placeholders.js) contains text, including
`templates.employees`, `templates.sales`, and `templates.blogs`.
Each text group defines its sidebar `navigation`, `add` button label, `pageTitle`, table `title`, accessible `region`,
`loading` text, error-message `subject`/`apiName`, and `columns` labels.
Shared buttons, pagination messages, and errors are composed from package-owned
English catalogs; metadata and dataset-specific labels remain in the showcase.
Dynamic messages use small functions rather than a template engine.

To add another dataset:

1. Add its binding under `datasets` in the app JSON file.
2. Add its text group in the placeholders file.
3. Supply an API returning flat records with the configured fields.
4. Add its route and link to it from the workspace. The index remains the product homepage.

For example, the sales API returns:

```json
{
  "sales": [
    {
      "orderId": "ORD-1",
      "customer": "North shop",
      "region": "North",
      "amount": 1250.5,
      "soldAt": "2024-06-01T23:30:00Z"
    }
  ]
}
```

The blog API instead returns `{ "posts": [...] }`, with `slug`, `title`, `author`,
`earnings`, and `publishedAt`. No employee fields are required for either dataset.
Nested objects must be flattened by the API; this intentionally keeps field
mapping simple.

Dates accept ISO `YYYY-MM-DD` strings or ISO timestamps with `Z`/a numeric offset.
Timestamps display in the template timezone. Date-only strings represent midnight
UTC, so a timezone west of UTC may display the previous day. Use UTC for fields
whose original calendar date must remain unchanged.

## Advanced filtering and saved state

The toolbar starts with an always-visible search box, **Advanced filters**,
removable filter tags, and **Clear all**. Controls share a row and wrap when
space runs out. Search matches raw values across all configured columns,
including hidden columns, ignoring case and surrounding whitespace. It combines
with column and advanced filters before sorting and pagination.

Basic column filters open from the filter icon on the right of each configured
column header. Active filters highlight their icons. Popovers support text or
dropdown inputs, individual clearing, Escape, and outside-click dismissal.
Set top-level `filtering.placement` to `"header"` (default) or `"toolbar"` in
[packages/data-grid/src/schema/grid.json](./packages/data-grid/src/schema/grid.json). A template can override it with its own
`filtering.placement`; direct `DataGrid` consumers use `filteringOptions`.

Basic column filters combine with AND. **Advanced filters** opens an anchored,
nonmodal dropdown on desktop and a full-grid-width panel like Column Settings
at viewport widths up to 640px. Both use a condition builder for any configured
column, including hidden columns. Choose
**All conditions (AND)** or **Any condition (OR)** for that group; basic filters
still apply to the group's results.

- Text supports contains, equals, does not equal, starts with, and ends with.
- Numbers support equality and ordered comparisons; dates support calendar-day
  comparisons in the template timezone.
- Dropdowns use configured choices, falling back to values in the dataset.
- Every field supports **Is empty** and **Is not empty**.
- Blank value inputs are unfinished conditions and do not filter rows.
- Applied search, column filters, and completed advanced conditions appear as
  removable tags after **Advanced filters**. Blank draft conditions have no tag.
- **Clear all** resets search, column filters, advanced conditions, sorting, and
  the current page. Page size, selection, and column preferences are preserved.
- Sort direction and priority stay in the header icons, without a separate
  sorting summary or Clear sorting button.

Top-level `filtering` in [packages/data-grid/src/schema/grid.json](./packages/data-grid/src/schema/grid.json) defines the
default AND/OR match and available operators for each field type.

Search, filters, conditions, AND/OR match, sorting priorities, page, and page size are
saved per template/API in browser local storage. Column visibility, order, and
widths are saved separately. Selection and unsaved cell drafts are not persisted.
No grid preferences are put in the URL.

Top-level `persistence` configures the query-state storage prefix and schema
version. Invalid saved state falls back to defaults with a visible warning;
obsolete fields, dropdown values, or page sizes are discarded while compatible
preferences are kept. **Reset grid preferences** clears an invalid configuration.
Read/write failures are reported without disabling local grid controls.

## Cell editing

Add an `editor` to a default column in [columns.json](./packages/data-grid/src/schema/columns.json),
a dataset override in [apps/showcase/src/configs/app.json](./apps/showcase/src/configs/app.json), or your own column definitions:

```json
{ "id": "authorEmail", "field": "authorEmail", "editor": { "type": "email" } }
```

Supported editor types are `text`, `email`, `number`, `date`, `url`, `textarea`,
and `select`. Dropdowns define their shared allowed values once in `options`:

```json
{
  "id": "region",
  "field": "region",
  "options": ["North", "South"],
  "editor": { "type": "select" }
}
```

- Omit `editor` to keep a column read-only. Row IDs cannot be edited.
- Set the column's `type` to `number` or `date` for those editors.
- `editor.maxLength` limits text length; `editor.step` sets a numeric input's step.
- Click an editable value to open the editor. Save commits; Cancel or Escape
  discards the draft. Enter submits single-line inputs; textareas retain newlines.
- Values are validated in the browser and, for API writes, on the server. Clearing a
  `nullable` column saves `null`; other empty values are rejected.
- Save failures keep the draft and show an error for retry. Saved values are
  included immediately in filtering, sorting, and pagination.
- Date editors use date-only `YYYY-MM-DD` values. Timestamp columns in the sample
  templates stay read-only to avoid accidental timezone conversions.

Editors overlay the cell without changing its layout dimensions. Save (tick)
and Cancel (cross) float on the right, with accessible labels and tooltips.
Validation errors appear above the cell without moving rows or columns.

**Optional text patterns** belong in column definitions, not shared config:

```js
{
  id: "employeeCode",
  field: "employeeCode",
  header: "Employee ID",
  required: true,
  pattern: "^EMP-[0-9]{5}$",
  patternMessage: "Use the format EMP-00001.",
  editor: { type: "text", maxLength: 9 }
}
```

Patterns are JavaScript regex source strings, compiled with the Unicode flag,
without slash delimiters or configurable flags. Use `^`/`$` for whole-value
matching; double backslashes when escaping inside JSON/JavaScript strings.
They supplement built-in email/URL/type/choice validation rather than replacing
it. Length limits are applied before the custom regex. Valid patterns are cached;
syntax errors, non-text patterns, over-1024-character sources and orphaned
`patternMessage` values are configuration errors. Runtime grid recovery reports
and removes invalid rules; strict server configuration validation rejects them.

Optional blank Add Row fields are still omitted, required fields still reject
empty values, and nullable edits can still save `null`. Regex rules also apply to
creation fields without an inline editor. Pattern failure uses `patternMessage`
when supplied, otherwise the built-in localized message. Applications translate
their own custom messages and must use the same trusted column rules on the API;
do not accept regex code from untrusted request bodies.

Only use trusted, reviewed patterns. JavaScript regex has no built-in execution
timeout: caching and source-length bounds do not prevent catastrophic
backtracking. Avoid ambiguous nested quantifiers and use sensible input-length
limits; untrusted-pattern support would need a different, bounded execution model.

The top-level `editing` settings in [packages/data-grid/src/schema/grid.json](./packages/data-grid/src/schema/grid.json)
control all grids:

```json
"editing": {
  "actionDisplay": "icons",
  "actionPosition": "right"
}
```

Use `actionDisplay: "text"` for labeled buttons, or `actionPosition: "left"` to
move the actions. A template's `editing` object overrides these settings for that
template. Direct `DataGrid` consumers can pass the same options as `editingOptions`.

Saving sends `PATCH` to `api.updateUrl`, or `api.url` when omitted:

```json
{ "id": "post-1", "field": "title", "value": "Updated article" }
```

The API returns `{ "record": { ...updatedRecord } }`. A custom API must implement
this contract and validate edits on its server. The grid updates the saved field
from the response, preserving other independently saved cells.

Locally, the included demo APIs store edits in **`.data/grid.sqlite`**, ignored by Git.
Local edits survive page reloads and server restarts. `GRID_DATABASE_PATH` can override
the database path. Tests use isolated in-memory databases and separately verify
real file persistence by closing and reopening a temporary database.
Sales and blog GET handlers await Next.js `connection()` before synchronous
SQLite reads so Cache Components cannot prerender a stale database snapshot.
The employee GET handler already reads request-specific scenario parameters.

Persistent SQLite storage is intended for a local, single-server demo with
writable persistent disk. Vercel uses temporary, instance-local SQLite storage
by default, so edits and history can reset or differ between instances.
Ephemeral/serverless or multi-host deployments need a shared database/API for
durable, consistent storage.
There is no authentication or conflict-resolution UI; concurrent writes to the
same cell use the last database write. Add authorization before exposing editing
to untrusted users.

## Row selection and bulk actions

The left checkbox column always reserves its space. Checkboxes appear when a row
is hovered or keyboard-focused; after selecting any row, all checkboxes stay
visible. Touch devices show them without requiring hover.

- Selection follows stable row IDs across sorting, pages, and filters, including
  selected rows currently hidden by a filter.
- The header checkbox selects or deselects **only the current page**, without
  changing selections on other pages. It shows a mixed state for a partial page.
- Selecting rows reveals an action bar immediately below the search/filter toolbar.
- **Bulk edit** defaults to configured `select` editors. Set
  `selection.bulkEditAllFields: true` only with an adapter supporting other
  typed editor values. Choose a column
  and value, then Apply once to update every selected row in one request.
- Selection stays after a successful bulk edit. Filters, sorting, and page totals
  use the saved values immediately.
- **Delete** requires confirmation for the full selection, including hidden rows.
  Successful deletion removes those rows permanently and clamps the current page
  when necessary. Cancel sends no deletion request.
- Failures preserve the selection and entered value for retry. Clear selection
  removes the selection; switching datasets or remounting starts fresh.

Configure defaults in [packages/data-grid/src/schema/grid.json](./packages/data-grid/src/schema/grid.json):

```json
"selection": {
  "bulkEdit": true,
  "delete": true
}
```

Each template can override `selection`. Enable selection with
`features.allowSelection`; the API separately enforces demo permissions.
Direct `DataGrid` consumers configure actions with `selectionOptions`, provide
async `onBulkEdit(ids, column, value)` / `onDelete(ids)` callbacks for the actions
they support, and update their parent-owned `rows` after success.

Bulk editing sends `PATCH` to `api.bulkUrl` (or `api.url`):

```json
{ "ids": ["ORD-1", "ORD-2"], "field": "region", "value": "West" }
```

The response is `{ "records": [ ...updatedRecords ] }`. Deletion sends `DELETE`
to `api.deleteUrl` (or `api.url`) with `{ "ids": ["ORD-1", "ORD-2"] }`, returning
`{ "deletedIds": ["ORD-1", "ORD-2"] }`.

The original mock APIs validate every ID and the dropdown value before writing. Missing
rows reject the entire operation. SQLite transactions roll back every affected
row if a write fails; edits and deletions survive database reopen/server restart.
Custom APIs must implement equivalent validation and atomicity, or explicitly
return a complete `{ records, failed, retry? }` partition for partial operations.
The shared bulk UI retains successful updates and retries only retryable failed
IDs. Employee Management demonstrates that partial-result contract.

## Toolbar and drawers

Add actions use the selected design's primary-button treatment; the other toolbar actions stay
neutral. On desktop, Advanced filters open beneath their trigger like the Export
menu, without a backdrop or drawer. The popover stays within the viewport, scrolls
when necessary, and repositions with scrolling, resizing, or added conditions.
Click outside, tab away, press Escape, or use Close to dismiss it.
Escape and Close return focus to the trigger. Form controls use normal Tab
navigation rather than menu-item arrow-key navigation.
Filter changes apply immediately and remain applied after closing.
At viewport widths up to 640px, Advanced filters uses the same full-width,
scrollable grid panel as Column Settings instead of an anchored popup. Close or
Escape returns to the filtered grid. Resizing between mobile and desktop keeps
the current conditions.
Column Settings, Row Settings and Add forms use the grid's own nested
PushPanelProvider, with no slide animation. Column Settings and Row Settings
use a wider 480px panel; Add forms keep the 280px panel. Long settings labels
wrap instead of being cut off. Surfaces, text, controls,
and focus follow the grid theme. The table takes the remaining width and scrolls
horizontally when needed. Add forms prevent closing or replacement while saving;
validation and API errors retain the draft. Configs stays in the app workspace,
using its original sliding interaction, soft slate surface, white groups,
and dark navy JSON editor.

The application shell occupies the viewport; the document itself does not scroll.
The main content, open push panel, and navigation can scroll independently, so
the header and sidebar stay in place. The main workspace scrollbar is hidden
without disabling scrolling.
A root PushPanelProvider and outlet allocate the panel space.
Standalone grids have the same contained Column Settings panel without requiring
the application shell. At grid widths up to 640px, the panel takes its full width.

Grid tables, detail tables, panels, popovers and the pagination footer use thin,
rounded scrollbars. Grid and detail tables use overlay thumbs: 50px tall vertically
and 50px wide horizontally, with a 6px thickness and fully transparent tracks so
the table remains visible underneath. Thumbs only shrink when the viewport is
too small to fit 50px. They support dragging, track clicks and keyboard scrolling,
including RTL. Horizontal table thumbs remain visible whenever content overflows.
Vertical thumbs appear while scrolling and hide after one second of inactivity,
remaining visible while dragged or keyboard-focused; scroll activity does not
rerender grid records. Other scroll areas retain their idle-hidden native thumbs.
The Clear all action uses a list-clearing icon rather than the design brush.

Column Settings, Row Settings and Advanced filters show a top-right count badge
when active. Column Settings counts distinct columns with visibility, order,
width, pinning or aggregation changes relative to the supplied column defaults;
Reset columns clears those changes. Row Settings counts selected grouping levels.
Advanced filters counts applied rules, excluding blank value-based drafts.
Empty-value operators count immediately. Badges update when changes are removed,
include restored preferences, and expose localized counts to assistive technology.

The report title and toolbar actions share a row, wrapping on narrow screens.
The header uses 8px vertical padding and a compact 16px title.
The first toolbar **Search** icon is collapsed by default in every grid.
Click it to smoothly expand only the search field inline beside the other
toolbar actions. The icon and input form one joined, bordered control; the icon
stays at its trailing edge. Reduced-motion preferences disable the animation.
Search receives focus on expansion. Clicking outside an empty search collapses
it. Clicking outside a nonempty search keeps the query visible and replaces the
magnifying glass with a close icon. Clicking that icon clears the search and
collapses it; focusing the input restores the magnifying glass while editing.
Escape collapses search without clearing its query and returns focus to the
control. Independent **Row grouping** and
**Advanced filters** icon-only buttons remain in the toolbar when those features
are enabled. Row grouping opens the Row Settings side panel. Advanced filters
uses an anchored filter editor on desktop and a full-width grid panel on mobile.
**Undo**, **Redo**, and **Clear all** are icon-only controls with
accessible labels and tooltips. Clear all uses a list-clearing icon and also
collapses search. When enabled, Add Row is the final toolbar action, after Clear
all, at the far right in LTR layouts; RTL layouts mirror the action order.
Column Settings uses three thick vertical lines; Row grouping uses three thick
horizontal lines.
Collapsing search does not clear the query, grouping,
selection or advanced conditions. Applied filter tags remain visible and
removable below the toolbar. Toolbar-placed column filters remain visible.
Toolbar actions, advanced filters, and search use shared decorative icons;
their accessible labels and behavior remain unchanged.
Demo API response and Rows per page use native selects with consistent
chevron spacing.

- **Export:** an icon-only button with an accessible label and tooltip, opening
  **CSV**, **Excel**, and **PDF** format choices. Without selected rows, choosing
  a format exports filtered rows. Otherwise, a second step offers
  **Export filtered rows**, **Export selected rows**, and **Back to formats**.
  Filtered export includes all matching pages,
  regardless of selection. Selected export includes all selected rows, including
  selections hidden by filters or on another page.
  Both use current sorting, visible columns in their display order,
  and raw values rather than formatted currency/date strings. Quotes, commas,
  and line breaks are escaped; formula-like text is neutralized for spreadsheets.
  CSV downloads use UTF-8 with a BOM.
- **Column Settings:** an icon-only button with an accessible label and tooltip,
  opening a borderless list with an eight-dot grip, checkbox, and
  column name. Drag a grip up or down onto another row to change order, or focus
  the grip and use Arrow Up/Arrow Down. At least one column stays
  visible. Preferences are saved per template/API in this browser; Reset columns
  restores configuration defaults. Invalid or unavailable browser storage is
  reported explicitly. Hidden columns still participate in active filters/sorts.
- **Add employee/sale/blog:** opens a form generated from every configured field
  except the row ID. Dropdowns and input types follow the column configuration,
  including fields that are read-only in the table. Date inputs create date-only
  values. Only columns with `required: true` are mandatory and show a red asterisk
  beside their form label. Optional blank inputs are omitted from the new record.
  Errors retain the draft for retry.
  Closing or Escape cancels before saving; closing is disabled while saving.

Top-level `columnSettings` in [packages/data-grid/src/schema/grid.json](./packages/data-grid/src/schema/grid.json) controls
`storagePrefix`, `defaultWidth`, `minWidth`, `maxWidth`, and `widthStep`.
Column definitions can set an initial `width`.

Resize columns by dragging the right edge of their table headers. Focus a resize
handle and use Arrow Left/Arrow Right for keyboard resizing; Home/End select the
configured minimum/maximum width. Resizing does not trigger sorting.
Data columns have a 250px minimum. The last visible column always fills the
remaining table width, including after resizing, hiding, or reordering columns.
Other columns keep their independent pixel widths; only the last column absorbs
spare space. The table fills its container and scrolls horizontally when the
combined preferred widths exceed it. Resize handles highlight only
the divider, without an outline box. The selection placeholder stays fixed at
44px, without a vertical divider beside it. Widths remain saved per template
alongside visibility and order. Older widths below the minimum are raised to
250px without discarding the saved order or visibility. Vertical borders between
data columns run continuously through header and body cells.

Creation sends `POST` to `api.createUrl`, or `api.url` when omitted:

```json
{ "values": { "customer": "New shop", "region": "West", "amount": 25.5, "soldAt": "2026-11-24" } }
```

The server validates supplied fields and requires columns marked `required: true`, rejecting client-supplied IDs and
unknown fields inside `values`, and returns HTTP 201 with `{ "record": { ... } }`.
The included SQLite store allocates IDs transactionally above the seed maximum,
persists sequence counters across restarts, and never reuses deleted IDs.
New rows, edits, and deletions survive server restarts. Added rows enter the
existing filter/sort/page pipeline, so active filters may hide a new row.
Custom APIs must implement the creation response contract and generate their
own unique IDs.

## Project structure

```text
apps/showcase/
  package.json                Next.js app and workspace dependencies
  next.config.mjs             Workspace compilation and Turbopack root
  public/                     Website assets and export fonts
  src/
    app/                      Pages, layout, and API routes
    components/               Website, documentation, and demo orchestration
    configs/                  Sample datasets, app schema, and website copy
    lib/                      Demo scenarios and session-preview restrictions
    server/                   Demo handlers, fixtures, and SQLite persistence
packages/
  core/src/
    data/                     Aggregation, query contracts, and shared rules
    validation/               Record and field-value validation
    i18n/                     Scoped LocaleProvider and message hooks
    locales/                  English, Arabic and German messages
  ui/src/
    components/               Dialogs, panels, popovers, selects, and icons
    theme/                    Scoped design/direction contexts and CSS
    locales/                  English, Arabic and German UI messages
  charts/src/
    components/               Charts renderer, builder, saved workspace and plots
    data/                     Chart engine, definition/policy validation and loading
    schema/                   Chart defaults and JSON Schema
    locales/                  Chart-owned English, Arabic and German catalogs
    state/                    Browser chart-definition persistence
  dynamic-form/src/
    components/               Schema form/wizard, templates and legacy Add Row adapter
    config/                   Configuration schema, defaults and validation
    locales/                  Form-owned English, Arabic and German catalogs
  data-grid/src/
    components/               Grid and grid-specific controls
    data/                     Grid configuration, filtering, and pagination
    schema/                   Grid schema, defaults, and feature switches
    hooks/                    React state and data-loading hooks
    state/                    Reducer and preference/URL serialization
    adapters/                 HTTP adapters and response validation
    exports/                  CSV and optional Excel/PDF generators
    integrations/             Thin public-package composition adapters
    locales/                  Grid translations and message hooks
```

Each package has an explicit `exports` map and a public `src/index.js`.
Cross-package imports use `@datagrid/*`; relative imports stay inside their
own package. The `@/` alias belongs only to the showcase. Tests stay beside
their implementation, with shared Vitest/ESLint configuration at the root.

`@datagrid/core` has no React or Next.js dependency. Shared React primitives
live in `@datagrid/ui`. Charts and forms depend on core/UI, never on the grid
or showcase. The grid composes core/UI/forms/charts through their public exports.
Its base imports only pure chart policy/schema/catalog entries, not chart
renderers; the builder/workspace is composed by `@datagrid/data-grid/charts`.
Chart data APIs now live at `@datagrid/charts/data`, not the removed
`@datagrid/core/chart-data` entry. Custom JSON Schema validators must register
`@datagrid/charts/schema.json` (`urn:datagrid:charts`) before the grid schema,
as the showcase and grid validators do.

## Behavior

- Search is immediate, case-insensitive, and ignores surrounding whitespace.
- Select filters match exactly, ignoring case and whitespace. Columns combine
  with AND.
- Unsorted headings have no sort icon. Click a heading to show an up arrow
  (ascending), then a down arrow (descending), then clear sorting and hide the
  icon again. This also applies to detail-table headers. Additional columns add sort
  priorities, shown beside the icons when multiple columns are sorted.
- Numbers and dates sort by raw values, not formatted text. Missing values stay
  last. Ties preserve input order.
- Filtering and sorting run on the complete dataset before pagination.
- Filters, sorting, and page-size changes reset to page one. Shrinking data clamps
  the current page.
- Each grid owns local state. No grid state is read from or written to the page URL.
- Switching templates loads the new schema and its browser preferences.
  Selection resets, and old responses cannot overwrite newer data.
- Loading, failures/retry, empty datasets, and no matches have separate states.
- API validation checks configured fields and unique row IDs. Invalid data fails
  explicitly, rather than appearing as a successful empty grid.

Default, Employees, Sales, and Blogs support the header's demo scenarios. Products
demonstrates the client API contract instead. Retry repeats the same
request, including the current scenario and server query when applicable.

## Reuse in another page

Consumers can use the grid directly without the demo app or its datasets:

```jsx
"use client";

import DataGrid from "@datagrid/data-grid";

const columns = [
  { id: "name", field: "name", header: "Name", filter: "text" },
  { id: "amount", field: "amount", header: "Amount", type: "number" },
];
const config = {
  rowId: "id",
  appearance: { design: "graphite" },
};

export default function Report({ rows }) {
  return <DataGrid rows={rows} columns={columns} config={config} title="Report"
    stateKey="report" columnSettingsKey="report" />;
}
```

Multiple configured grids can coexist without sharing controls or formatting.
Keep column definitions and configuration objects stable.
`RecordsGrid` adapts the app's original demo endpoints to a showcase composition
of the reusable `ApiGrid`.
It is not a requirement for using either `ApiGrid` or `DataGrid`.
For an API-backed integration inside this app, declare `config` and
return `<RecordsGrid config={config} useSessionConfig={false} />`. The config
provides the API URL, response key, row ID, and columns; the page does not
fetch rows or write grid event handlers. Use an existing demo `labelKey` for
UI text and a compatible API endpoint. Add a new page and navigation link only
when the integrating application needs that route; dataset registration alone
does not create a page or navigation entry.

For a standalone page or a different app, use `<DataGrid rows={rows}
columns={columns} config={config} />` as above. It needs no app providers, demo labels, or
registration. Your app supplies the rows.

For already-loaded data, pass `rows` and optionally a partial config.
Supply the `columns` prop and `config.rowId` when replacing their independent defaults.
Each column's `field` names the record property; `format: "currency"`
or `format: "date"` uses `config.formatting`. An optional `accessor` or `render`
function supports custom programmatic columns. The core has no employee fields
or implicit demo API binding.
Existing explicit props such as `columns`, `getRowId`, `paginationOptions`,
and `appearanceOptions` remain optional overrides; they are not required for
the normal config-based integration.

### Integrating your own API

Declare the columns, unique
`rowId` field, and `api` endpoints, then render `<ApiGrid columns={columns} config={config} />`.
Import it with `import { ApiGrid } from "@datagrid/data-grid"` or
`import ApiGrid from "@datagrid/data-grid/api"`.
`ApiGrid` does not need the demo providers, labels, or dataset registration.
The [standalone Products API contract](./apps/showcase/src/app/api/products/README.md) includes
complete sample requests, responses, field types, and error statuses. Its
routes use only the Products directory and platform APIs, not the shared demo
handlers or store.

| Config key | Request | Successful response |
| --- | --- | --- |
| `listUrl` (`mode: "client"`) | `GET` with no grid query | `{ "rows": [...] }` containing the full dataset |
| `queryUrl` (`mode: "server"`) | `POST` with the grid query as JSON | `{ "rows": [...], "total": 42 }` containing only the page and the count after filtering, before pagination |
| `updateUrl` (optional) | `PATCH` with `{ "id": "SKU-1", "field": "price", "value": 12.5 }` | `{ "record": {...} }` with the complete saved row and the same ID |
| `deleteUrl` (optional) | `DELETE` with `{ "ids": ["SKU-1"] }` | `{ "deletedIds": ["SKU-1"] }`; delete all requested IDs together or return an error |

Supply only the read endpoint for the chosen mode. The Products example provides
both and uses server mode; change `mode` to `"client"` to use its list endpoint.
Set `api.dataKey` if your read responses use a key other than `rows`.
Buttons for unconfigured mutations are not shown. In server mode, successful
mutations reload the current query. Full server CSV export is not part of this
contract; client mode can export the rows it has already loaded.

A server query contains one-based `page`, `pageSize`, `search`, basic `filters`
keyed by column ID, ordered `sorting` entries (`columnId`, `direction`), and
advanced `conditions` (`id`, `columnId`, `operator`, `value`) with a `match`
of `and` or `or`. Use the IDs declared in the config, not the visible column
headings. Apply the filters and sort to the entire dataset before slicing the
page. If the requested page is too high, return the last valid page. An empty
result is `{ "rows": [], "total": 0 }`. Return non-2xx statuses for failures.

If your API already uses another contract, provide an `adapter` prop instead
of `config.api`. Define the adapter in a Client Component so it can use your
own authentication and request/response mapping:

| Adapter property | Contract |
| --- | --- |
| `mode` | `"client"` or `"server"` |
| `list(signal)` | Client mode: resolve to a row array |
| `query(query, signal)` | Server mode: resolve to `{ rows, total }` |
| `update({ id, field, value })` | Optional: resolve to the saved row |
| `remove(ids)` | Optional: resolve to the confirmed deleted IDs |

Forward the read `AbortSignal` to your HTTP client and throw or reject on
failure. Keep the adapter and config stable across renders. If one page has
multiple grids, give them distinct `gridKey` and `urlPrefix` props.
With `features.allowEditing: true`, client grids edit columns that have `field`
and `editor` definitions without requiring callbacks. Row IDs and columns without
editors remain read-only. With `features.allowAddRow: true`, the toolbar includes
**Add row**, opening the shared creation form. The form includes field-based
scalar columns, including noneditable fields; it omits the generated row ID,
accessor-only columns, detail-table definitions and array-valued bar-chart columns. Missing chart/detail
data remains empty until supplied by the application.

Set creation requirements on columns, not on the shared behavior config:

```js
const columns = [
  { id: "name", field: "name", header: "Name", required: true, editor: { type: "text" } },
  { id: "email", field: "email", header: "Email", editor: { type: "email" } },
];
```

Name shows a red asterisk beside its Add Row label and must be provided. Email
is optional, but a supplied email must be valid. Table headings are unchanged.
Native required-control semantics expose the requirement to assistive technology;
the asterisk is decorative. Missing required values show a localized field-specific
error. Optional blank/whitespace inputs are omitted, not converted to fabricated
values. Explicit `null` is accepted only for nullable fields; required creation
fields reject `null` even if nullable. Existing cell-edit rules are unchanged.
Applications that previously relied on every non-nullable Add Row field being
mandatory must now mark those columns `required: true`.

Local changes are held inside the mounted grid; the supplied array and row
objects are not mutated. Edits participate in sorting, filtering, totals, charts
and exports. Added rows are prepended, the grid returns to page 1, and a success
message appears; active filters and sorting still apply. Numeric IDs increment
past the current maximum; string IDs use UUIDs. The ID type comes from existing
records, or the ID column for an empty grid. Custom `getRowId` results must still
be nonempty/finite and unique.

Refreshing/remounting the grid or replacing the `rows` array resets local changes.
Keep that array stable across unrelated parent renders. Local changes are not
saved to an API, browser storage or the original fixture module.

For persisted edits, provide `onCellSave(row, column, value)`. For persisted
creation using the built-in form, provide `onCreate(values)`. In either case the
parent owns updating `rows` after a successful request; throw on failure so the
draft remains available for retry. Set either callback explicitly to `null` to
disable that local fallback. Server-backed grids never fall back to local writes;
`ApiGrid` only enables the write methods its adapter supports.
To enable CSV, column settings, and saved grid preferences, pass a unique
`columnSettingsKey` and optional `exportFileName`. Omit preference keys for
in-memory query/column state; design previews still use tab-session storage.
Optionally provide `addLabel` and `renderAddForm={({ onClose }) => ...}` to render an
`AddRecordDrawer` or another `PushPanel` inside the grid-owned panel host.
The grid owns opening/closing state and panel placement; the integrating app
supplies the form fields, validation, and persistence callback. An optional
`onAdd` callback remains available for integrations that manage a custom action
instead of a contained form.

## Employee fixture playground

The `/test` page renders an employee grid using three separate fixture modules:

- [config.js](./apps/showcase/src/app/test/config.js) contains consumer-facing
  grid behavior and formatting choices, without child-table model imports. Schema
  metadata, deprecated flags, storage namespaces/versions and the default
  operator catalog stay in the library defaults.
- [columns.js](./apps/showcase/src/app/test/columns.js) defines the employee model,
  shared dropdown choices and the assignments detail entry, including its child
  row ID, heading and child columns.
- [rows.js](./apps/showcase/src/app/test/rows.js) generates 10,000 synthetic
  employees using the existing mock-data factory, with deterministic IDs,
  compensation, performance, employment information and project assignments.

The assignments detail definition lives entirely in `columns.js`, including its
private `assignmentColumns` list. The corresponding records come from each
employee's `assignments` array in `rows.js`; config does not import column models.

The configured example uses 25 records per page, not a 10,000-row DOM. The page
uses the chart-enabled grid entry point and dedicated preference keys.
Add Row and configured cell editors work through the grid's built-in local state
without save/add callbacks. It does not connect to a write API, and reloading
restores the original fixture. Name demonstrates `required: true`; other fields
are optional when creating a record. Bulk editing and deletion still require callbacks.
Employee ID demonstrates the `EMP-00001` regex format and its custom error text.
The internal ID and Employee ID are excluded from charts through `chartable: false`.
The fixture's behavior config lists every supported chart control with the default
automatic preferences and engine ceilings, ready for consumer-side overrides.
The three Skills columns (`knowsReact`, `knowsSql`, `knowsPython`) are deterministic
synthetic 0/1 memberships with `chartSet: true`. Choose **Set overlaps** and two or
three of them to exercise exact Venn regions. The independent binary cycles cover
all eight three-set regions equally in the full 10,000-row fixture; filtering and
selection recompute their actual counts.
It also lists both `toolbar` row switches as `false`; enable either to exercise
the same reusable column-strip and aggregate-summary UI used by the demo.

## Tests and checks

Install the browser used by responsive layout regressions after `npm ci`:

```bash
npx playwright install chromium
```

```bash
npm test
npm test -- apps/showcase/src/components/RecordsGrid/RecordsGrid.test.jsx packages/data-grid/src/adapters/records-api.test.js
npm run test:watch
npm run test:coverage
npm run check
npm run build
```

Vitest and React Testing Library cover the demo datasets and Products, actual mock API
contracts, currency/timezone changes, sorting/filtering/pagination combinations,
invalid data, string/numeric IDs, loading/errors/retry, request races, independent
instances, advanced AND/OR conditions, CSV scopes, and versioned browser
preferences with URL sync both off and on. Architecture tests also cover inherited Default
columns, separate UI/API permissions, session configuration validation and
recovery, grid designs, pagination modes, lazy loading, stable
server-page loading, grid-owned panels, and shared documentation.
The Chromium browser project exercises native scroll locking, keyboard
navigation, and narrow/short viewport layouts using the real grid and shell styles.

API-backed component and route tests use [apps/showcase/src/test-utils.jsx](./apps/showcase/src/test-utils.jsx) to
render the real `ConfigProvider` and `AppShell`; standalone `DataGrid` tests need
neither provider. Frontend routes pass the saved `datasetConfigs` from
[apps/showcase/src/configs/app.js](./apps/showcase/src/configs/app.js), while API tests use its fully resolved
`datasets`. Mutation tests explicitly enable API editing when needed, rather
than treating a UI feature switch as permission.

Optional live-server tests verify direct dataset routes and server-rendered
documentation against an already-running app:

```bash
GRID_TEST_URL=http://localhost:3000 npm test -- apps/showcase/src/app/documentation-rendering.test.jsx
```

These integration tests are skipped when `GRID_TEST_URL` is unset.

Each measured source file must reach 80% statements, branches, functions, and
lines. `npm run check` enforces coverage and runs ESLint.
[AGENTS.md](./AGENTS.md) requires red -> green -> refactor for AI-authored behavior
changes. [CI](./.github/workflows/check.yml) also runs a production build.

## Limits

Normal and 10,000-record demos return complete datasets. The million-row demo
generates rows on demand, scans integer row indices on the server, and only
materializes a page or a bounded filtering/CSV batch at a time. Sorting keeps
indices rather than one million row objects. This demonstrates server-side query
synchronization, not an indexed production query engine; use indexed database
queries for production-scale workloads.

Nested field paths and virtualization remain outside the current scope.
