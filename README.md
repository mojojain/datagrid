# Dynamic Data Grid

A reusable React data grid with a complete Default showcase and employee, sales,
and blog demos.
Built with Next.js, JavaScript, and CSS Modules.

## Start here: data and config

The flow is explicit:

1. A page chooses its dataset: `<RecordsGrid config={datasetConfigs.sales} />`.
2. `RecordsGrid` fetches the records and applies the live session preview
   unless the page supplies an independent grid config, as Sales does.
3. It renders `<DataGrid rows={rows} config={config} />`, plus mutation callbacks.
4. `DataGrid` reads `config.columns` and `config.rowId`, and handles the table UI.

| What you want to change | Where it lives |
| --- | --- |
| Default columns, headers, and row ID | `columns` and `rowId` in [config/grid.json](./config/grid.json) |
| Sales columns, API binding, and grid settings | The `config` object in [app/sales/page.js](./app/sales/page.js) |
| Products example with separate API endpoints | The `config` object in [app/products/page.js](./app/products/page.js) |
| Sales API validation, page-size limits, and server-generated IDs | `datasets.sales` in [config/app.json](./config/app.json) |
| Employee or blog columns | `datasets.employees.columns` / `datasets.blogs.columns` in the same file |
| Column headings and other UI text | [config/placeholders.js](./config/placeholders.js) |
| Shared grid defaults, themes, and feature switches | [config/grid.json](./config/grid.json) |
| API loading, errors, retries, and mutation wiring | [RecordsGrid](./components/RecordsGrid/RecordsGrid.jsx) |
| Table rendering and interaction | [DataGrid](./components/DataGrid/DataGrid.jsx) |
| Demo seed records | [services/mock-data.js](./services/mock-data.js) |
| App header, navigation, and demo selector | [AppShell](./components/AppShell/AppShell.jsx) |

Open **Documentation** (`/configuration`) for settings, **APIs** (`/apis`)
for the reusable Products API contract, and **Architecture** (`/architecture`)
for an annotated folder tree and a flowchart of the grid's client and server paths.
The [Mermaid source](./app/architecture/datagrid-flow.mmd) is checked in alongside
the [rendered SVG](./public/datagrid-flow.svg), so the page needs no Mermaid runtime.
To regenerate the SVG, run the following with a Puppeteer-compatible browser:

```bash
npx --yes --package=@mermaid-js/mermaid-cli@11.12.0 mmdc \
  -i app/architecture/datagrid-flow.mmd -o public/datagrid-flow.svg -b transparent
```

Dataset pages are normal components that explicitly pass their config. They do
not forward to a shared template page or rely on the current URL to choose grid
columns. The home page renders the configured default dataset without redirecting.
The shell uses the URL only for navigation highlighting and the demo selector.
`config/app.js` validates the saved app file; its named `datasetConfigs` export
contains dataset definitions with default columns/row ID filled in when omitted,
while its default export resolves all grid settings for the demo API handlers.

### Default showcase

Open **Default** in the sidebar (`/default`). The home page also opens this
dataset by default. Its columns are defined once in
[config/grid.json](./config/grid.json), not duplicated in the app config.

The 100 sample records demonstrate:

- Text, email, numeric, date, URL, textarea, and select editors.
- Plain numbers, formatted currency/dates, nullable values, colored tags,
  theme-based tags, and a read-only, unsortable reference column.
- Search, basic/advanced filters, multi-sort, pagination, resize/reorder,
  selection, inline/bulk editing, creation, deletion, and CSV export.

All feature flags are enabled for Default. Alternate designs, compact spacing,
and pagination/lazy/none modes remain selectable rather than being forced into
one incompatible combination. Default's mock API permits editing and bulk editing;
the existing Employees, Sales, and Blogs demos retain their read-only cells and
previous API permissions. Mutations use the same persistent SQLite store, with
separate dataset/scenario scopes.

The reusable integration is still:

```jsx
import config from "@/config/grid";
import DataGrid from "@/components/DataGrid/DataGrid";

<DataGrid rows={rows} config={config} />
```

Editing and other write actions also require their save/add/delete callbacks;
the config never creates API permissions by itself. Use `RecordsGrid` in this
demo app to supply those callbacks and API states.

## Run

Use Node.js 24.15 or later in the Node.js 24 release line.

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Switch demo datasets

Choose Default, Employees, Sales, or Blogs in the sidebar. Switching loads the new
dataset and restores its saved filters, sorting, pagination, and columns.
Row selection starts empty when switching templates or reloading.
Each dataset has its own page: `/default`, `/employees`, `/sales`, `/products`, and `/blogs`. The root
URL renders the app's configured `activeDataset` directly. Sidebar links support direct
loads, refresh, new tabs, and browser Back/Forward without storing grid state in
the URL. Each template opens its grid directly, with no child pages.
**Documentation**, under a **Config** eyebrow after Blogs in the sidebar, opens the single `/configuration`
page for inspecting and copying the complete configuration document.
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
The compact header and minimalist sidebar use dark navy backgrounds, simple template icons, and subtle
active states, with keyboard focus and reduced-motion support.
At tablet and mobile widths (1024px or less), the header hamburger opens the
sidebar over the page and pauses workspace scrolling until the sidebar closes.
The sidebar itself scrolls only when its links do not fit. Select a link, click
outside, or press Escape to close it.
Set the initially selected dataset in [config/app.json](./config/app.json):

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
valid document ready to paste into `config/grid.json`.

Supported JSON edits include design, feature/table/navigation/editing/selection
options, filter placement, and formatting defaults. Page-size choices must be a
subset of the saved choices, and the default must be included.
Default columns, row ID, filter operators, default match, persistence, and column
sizing limits are read-only in the preview. Change saved default definitions in
[config/grid.json](./config/grid.json). API endpoints, app startup selection,
and dataset-specific column/settings overrides are in
[config/app.json](./config/app.json). Backend permissions remain enforced; enabling an
editing control here does not grant an API permission. Demo definitions and API
permissions live in [config/demo-api.json](./config/demo-api.json), outside the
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

Options are defined in [config/demo-api.json](./config/demo-api.json), separate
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

[config/grid.json](./config/grid.json) is a complete default config:
`rowId`, `columns`, appearance, features, table, pagination, editing, selection,
filtering, persistence, column sizing, and formatting. Consumers do not need a template
collection or the demo app.

[config/app.json](./config/app.json) owns the demo's `activeDataset`, dataset
collection, API bindings, ID types/creation rules, and optional dataset-specific
row IDs, columns, and settings. Default omits columns and row ID to inherit
them from the grid config. Other datasets retain their own definitions.
[config/app.schema.json](./config/app.schema.json) validates that app-only
document and reuses the grid schema's option and column definitions.

The [Sales page](./app/sales/page.js) declares its complete grid config in the
page file and passes it directly to `RecordsGrid`. It does not inherit shared
grid defaults or live Configs previews. Its design dropdown still works and
saves its own tab preference. The mock Sales API keeps its own contract in
`datasets.sales` and does not import the page. If you change field names, row
IDs, or server page sizes, keep the page compatible with that API contract.

### Schema, validation, and overrides

[config/grid.json](./config/grid.json) references
[config/grid.schema.json](./config/grid.schema.json) through `$schema`. VS Code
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

[lib/grid-config.js](./lib/grid-config.js) owns reusable validation and resolution.
[config/grid.js](./config/grid.js) exports the validated complete default config,
both as `gridConfig` and its default export. [config/app.js](./config/app.js)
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

The top-level `pagination` defaults in [config/grid.json](./config/grid.json)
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
| `"pagination"` | Previous, numbered pages, ellipses, last page, Next, and page-size selection; the default |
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
`paginationOptions` to hide these buttons and navigate with page numbers only.
The option must be a boolean and applies only to pagination mode.
Only the current page has a filled background; other page numbers and chevrons
have transparent backgrounds in every theme, including Minimalist.

While a server-side page request is pending, the previous page's rows and
pagination metadata stay visible. Rows are dimmed and interaction is disabled;
a spinner beside the page indicator and a screen-reader announcement signal
loading without inserting a layout-shifting message. The new page replaces the
old one only after a successful response. A failed page request retains the
previous page and shows an explicit error with Retry. Changing search, filters,
sorting, page size, or dataset does not reuse unrelated results.

Numbered pagination always includes the first and last pages and a small range
near the current page, with ellipses for skipped ranges. Grids with more than
seven pages always reserve seven equal-width number/ellipsis slots; smaller
grids show all pages. Slot widths accommodate the last page's digit count.
The record count stays left and the pagination controls stay right on one line.
The footer scrolls horizontally on narrow grids instead of wrapping controls.
Fixed-width page slots keep the controls stable as the current page changes.
Sticky grids keep a fixed 60dvh row viewport, preventing shorter last pages from
moving the pagination footer vertically.
Chevrons use a slightly heavier stroke. It does not construct
one button per page, even for the million-row dataset. The current page uses
`aria-current="page"`; all page buttons have accessible labels. Previous/Next
and page buttons are disabled while a server request is pending.
Go to page and its Go button are available alongside the numbered controls.
Enter or click Go to navigate to a whole-number page from 1 through the last page;
invalid values show a field error. These controls are disabled during page requests.

Lazy mode resets to the first batch after reloading or changing search, filters,
sorting, or the server dataset revision. Other query preferences still persist.
Server-side batches are appended without discarding already loaded rows; failures
retain those rows and require Retry before loading continues.

The million-row server demo explicitly rejects `"none"` with an on-screen
message instead of downloading a million rows or silently showing only one page.
Use `"pagination"` or `"lazy"` for that dataset. Client-side `"none"` really
renders every filtered row, which can be expensive for a large dataset.

### Table appearance and sticky layout

The **Design** dropdown in the grid's own header offers seven designs:

| Design | Treatment |
| --- | --- |
| Classic | Crisp neutral surfaces and blue actions |
| Ocean | Soft blue headers, cool accents, rounded surface |
| Forest | Warm cream surfaces and green accents |
| Plum | Blush surfaces, purple accents, softer corners |
| Graphite | Dark slate surfaces with light text and controls |
| Amber | Warm ivory surfaces, honey headers, and bronze actions |
| Minimalist | Classic's button hierarchy in grayscale; primary actions use black |

Minimalist follows Classic's shared button hierarchy rather than highlighting
every button: secondary controls (including Export, Column Settings, Advanced
filters, and Go) use light-gray backgrounds, dark text, and subtle borders.
Primary actions such as Add and form submission use black backgrounds.
The current page remains black; other pagination buttons stay transparent.

Each design coordinates primary actions, tinted secondary buttons (including
Export, Column Settings, and pagination), hover, focus, and disabled states.
Grid-owned Column Settings and Add panels follow the theme too.
Only the app header and Configs panel retain independent styling.

```json
"appearance": {
  "design": "classic",
  "showDesignSwitcher": true
}
```

Changing designs preserves records, query state, selection, and column settings.
The demo stores the choice in the existing tab-session configuration, so copied
JSON includes the chosen design. Standalone grids use a separate session key
derived from `stateKey`, `columnSettingsKey`, or `"default"`; provide distinct
keys for independent grids. Pass `appearanceOptions` to set the initial design
or hide the selector. To control it yourself, provide `onDesignChange` and feed
the chosen design back through `appearanceOptions.design`.
Grid filter popovers and grid-owned panels follow the chosen design; the app
shell and Configs panel keep their independent styling. Closing the tab ends
the preview. Minimalist also renders configured colored cell tags in grayscale.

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
- `compact`: reduced cell padding without changing column minimum widths.
- `hover`: row highlighting on pointer hover.
- `sticky`: a scrolling row area fixed at 60% of viewport height, sticky column
  headers, and a full-width footer pinned below the rows inside the grid.
  The footer stays outside horizontal row scrolling. It is not fixed to the
  browser viewport. With `mode: "none"` there is still no footer.

The saved demo enables striped, bordered, hover, and sticky; compact is disabled. All settings
are documented beneath the Configuration JSON; unknown names and nonboolean values
produce explicit configuration errors.

[config/app.json](./config/app.json) holds `activeDataset` and the app-only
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

Set these top-level defaults in [config/grid.json](./config/grid.json):

```json
"features": {
  "allowEditing": true,
  "allowResize": true,
  "allowColumnReorder": true,
  "allowSelection": true,
  "allowExport": true,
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

- `allowEditing`: shows inline and bulk editing controls for columns with an `editor`.
  Set it to `false` to display read-only cells without removing their editor
  configuration. Selection, deletion, and row creation use their own switches.
- `allowResize`: shows or hides header resize handles.
- `allowColumnReorder`: enables drag grips, dropping, and keyboard reordering in
  Column Settings. Show/hide controls remain available.
- `allowSelection`: the single switch for the selection column. `selection`
  configures its bulk-edit and delete actions; there is no second `enabled` switch.
- `allowExport`: shows or hides the CSV menu.
- `allowAddRow`: shows or hides Add and its creation drawer.
- `allowAdvancedFilters`: shows or hides the advanced builder and its tags.
  The toggle's chevron points up when open and down when closed.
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
defined in [config/demo-api.json](./config/demo-api.json):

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
- `type`: `"text"` (default), `"number"`, or `"date"`.
- `format`: `"currency"` or `"date"`; omit for plain values.
- `filter`: `"text"` or `"select"`; omit for no filter control.
- `sortable`: defaults to `true`.
- `nullable`: set to `true` to accept `null`; absent fields remain invalid.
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

[config/placeholders.js](./config/placeholders.js) contains text, including
`templates.employees`, `templates.sales`, and `templates.blogs`.
Each text group defines its sidebar `navigation`, `add` button label, `pageTitle`, table `title`, accessible `region`,
`loading` text, error-message `subject`/`apiName`, and `columns` labels.
Shared buttons, pagination messages, metadata, and errors also live there.
Dynamic messages use small functions rather than a template engine.

To add another dataset:

1. Add its binding under `datasets` in the app JSON file.
2. Add its text group in the placeholders file.
3. Supply an API returning flat records with the configured fields.
4. Add its route and optionally set `activeDataset` to the new dataset name.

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
[config/grid.json](./config/grid.json). A template can override it with its own
`filtering.placement`; direct `DataGrid` consumers use `filteringOptions`.

Basic column filters combine with AND. **Advanced filters** opens an anchored,
nonmodal dropdown with a condition builder for any configured column, including hidden columns. Choose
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

Top-level `filtering` in [config/grid.json](./config/grid.json) defines the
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

Add an `editor` to a default column in [config/grid.json](./config/grid.json),
a dataset override in [config/app.json](./config/app.json), or your own column definitions:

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
- Values are validated both in the browser and on the server. Clearing a
  `nullable` column saves `null`; other empty values are rejected.
- Save failures keep the draft and show an error for retry. Saved values are
  included immediately in filtering, sorting, and pagination.
- Date editors use date-only `YYYY-MM-DD` values. Timestamp columns in the sample
  templates stay read-only to avoid accidental timezone conversions.

Editors overlay the cell without changing its layout dimensions. Save (tick)
and Cancel (cross) float on the right, with accessible labels and tooltips.
Validation errors appear above the cell without moving rows or columns.

The top-level `editing` settings in [config/grid.json](./config/grid.json)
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

The included demo APIs store edits in **`.data/grid.sqlite`**, ignored by Git.
Edits survive page reloads and server restarts. `GRID_DATABASE_PATH` can override
the database path. Tests use isolated in-memory databases and separately verify
real file persistence by closing and reopening a temporary database.
Sales and blog GET handlers await Next.js `connection()` before synchronous
SQLite reads so Cache Components cannot prerender a stale database snapshot.
The employee GET handler already reads request-specific scenario parameters.

This storage is intended for a local, single-server demo with writable persistent
disk. Ephemeral/serverless or multi-host deployments need a shared database/API.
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
- **Bulk edit** is offered only for configured `select` editors. Choose a column
  and value, then Apply once to update every selected row in one request.
- Selection stays after a successful bulk edit. Filters, sorting, and page totals
  use the saved values immediately.
- **Delete** requires confirmation for the full selection, including hidden rows.
  Successful deletion removes those rows permanently and clamps the current page
  when necessary. Cancel sends no deletion request.
- Failures preserve the selection and entered value for retry. Clear selection
  removes the selection; switching datasets or remounting starts fresh.

Configure defaults in [config/grid.json](./config/grid.json):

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

The mock APIs validate every ID and the dropdown value before writing. Missing
rows reject the entire operation. SQLite transactions roll back every affected
row if a write fails; edits and deletions survive database reopen/server restart.
Custom APIs must implement equivalent validation and atomicity.

## Toolbar and drawers

Add actions use the selected design's primary-button treatment; the other toolbar actions stay
neutral. Advanced filters open beneath their trigger like the Export to CSV menu,
without a backdrop or drawer. The popover stays within the viewport, scrolls
when necessary, and repositions with scrolling, resizing, or added conditions.
Click outside, tab away, press Escape, or use Close to dismiss it.
Escape and Close return focus to the trigger. Form controls use normal Tab
navigation rather than menu-item arrow-key navigation.
Filter changes apply immediately and remain applied after closing.
Column Settings and Add forms use the grid's own nested PushPanelProvider and
a fixed 280px right-side panel, with no slide animation. Surfaces, text, controls,
and focus follow the grid theme. The table takes the remaining width and scrolls
horizontally when needed. Add forms prevent closing or replacement while saving;
validation and API errors retain the draft. Configs stays in the app workspace,
using its original sliding interaction, soft blue-gray surface, white groups,
and dark navy JSON editor.

The application shell occupies the viewport; the document itself does not scroll.
The main content, open push panel, and navigation can scroll independently, so
the header and sidebar stay in place. The main workspace scrollbar is hidden
without disabling scrolling.
A root PushPanelProvider and outlet allocate the panel space.
Standalone grids have the same contained Column Settings panel without requiring
the application shell. At grid widths up to 640px, the panel takes its full width.

The report title and three toolbar actions share a row, wrapping on narrow screens:
Toolbar actions, advanced filters, and search use shared decorative icons;
their accessible labels and behavior remain unchanged.

- **Export to CSV:** opens a menu with **Export filtered rows** and
  **Export selected rows**. Filtered export includes all matching pages,
  regardless of selection. Selected export includes all selected rows, including
  selections hidden by filters or on another page; it is disabled with no
  selection. Both use current sorting, visible columns in their display order,
  and raw values rather than formatted currency/date strings. Quotes, commas,
  and line breaks are escaped; formula-like text is neutralized for spreadsheets.
  Downloads use UTF-8 with a BOM.
- **Column Settings:** a borderless list with an eight-dot grip, checkbox, and
  column name. Drag a grip up or down onto another row to change order, or focus
  the grip and use Arrow Up/Arrow Down. At least one column stays
  visible. Preferences are saved per template/API in this browser; Reset columns
  restores configuration defaults. Invalid or unavailable browser storage is
  reported explicitly. Hidden columns still participate in active filters/sorts.
- **Add employee/sale/blog:** opens a form generated from every configured field
  except the row ID. Dropdowns and input types follow the column configuration,
  including fields that are read-only in the table. Date inputs create date-only
  values; nullable empty fields become `null`. Errors retain the draft for retry.
  Closing or Escape cancels before saving; closing is disabled while saving.

Top-level `columnSettings` in [config/grid.json](./config/grid.json) controls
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

The server validates all configured fields, rejects client-supplied IDs and
unknown fields inside `values`, and returns HTTP 201 with `{ "record": { ... } }`.
The included SQLite store allocates IDs transactionally above the seed maximum,
persists sequence counters across restarts, and never reuses deleted IDs.
New rows, edits, and deletions survive server restarts. Added rows enter the
existing filter/sort/page pipeline, so active filters may hide a new row.
Custom APIs must implement the creation response contract and generate their
own unique IDs.

## Project structure

```text
app/
  page.js                     Renders the configured default dataset directly
  default/                    Default grid showcase page
  employees/                  Employee grid page
  sales/                      Sales grid page
  blogs/                      Blog grid page
  configuration/page.js       Single application-wide configuration page
  api/employees/route.js      Mock employee API
  api/default/route.js        Default showcase API with dataset-scoped editing
  api/sales/route.js          Mock sales API
  api/blogs/route.js          Mock blog API
config/
  grid.json                   Complete default grid: columns, row ID, and settings
  grid.schema.json            Shared editor/runtime JSON Schema
  app.json                    Demo datasets, columns, bindings, and startup selection
  app.schema.json             App-only metadata schema using shared grid definitions
  app.js                      Validated app metadata and resolved datasets
  demo-api.json               Demo scenarios and independent API permissions
  grid.js                     Validated reusable settings only
  grid-features.js            Validates and merges global/template feature switches
  placeholders.js             Shared and template-specific text
components/
  AppShell/
    AppShell.jsx              Header, navigation, and demo scenario context only
    AppShell.module.css       Application shell and sidebar styles
  ConfigProvider/
    ConfigProvider.jsx        Validated tab-session configuration store
  ConfigEditor/
    ConfigEditor.jsx          Live controls, JSON editor, copy, and reset
  DataGrid/
    DataGrid.jsx              Reusable table and controls
    DataGrid.test.jsx          Core component tests; related tests live here too
  EditableCell/
    EditableCell.jsx           Configured editors, validation, and save feedback
  SelectionToolbar/
    SelectionToolbar.jsx       Bulk dropdown edits and confirmed deletion
  ColumnSettingsDrawer/
    ColumnSettingsDrawer.jsx   Visibility and drag/keyboard column order
  ColumnResizeHandle/
    ColumnResizeHandle.jsx     Pointer/keyboard resizing from table headers
  ColumnFilter/
    ColumnFilter.jsx           Header filter popovers or toolbar inputs
  FilterBuilder/
    FilterBuilder.jsx          Typed AND/OR conditions and individual removal
  AdvancedFilters/
    AdvancedFilters.jsx        Trigger and anchored advanced-filter dropdown
  FilterTags/
    FilterTags.jsx             Removable search and filter tags
  ExportMenu/
    ExportMenu.jsx             Filtered/selected CSV choices
  GoToPage/
    GoToPage.jsx               Validated direct-page input beside numbered pagination
  CellTag/
    CellTag.jsx                Non-removable value tags with configured colors
  LazyLoadControl/
    LazyLoadControl.jsx        Scroll-triggered or button-triggered row loading
  RecordsGrid/
    RecordsGrid.jsx           Explicit dataset config, session preview, and API states
    RecordsGrid.test.jsx      API-backed UI tests; related tests live here too
  AddRecordDrawer/
    AddRecordDrawer.jsx        Configured add-row form
  DemoApiSelect/
    DemoApiSelect.jsx          Header scenario and record-count selector
  GridStructure/
    GridStructure.jsx          Shared Configuration page and option reference
  common/
    GridDesign/
      GridDesign.jsx           Grid-local design context for portaled popovers
      GridDesign.module.css    Seven scoped design token sets and shared button tokens
    AnchoredPopover/
      AnchoredPopover.jsx      Shared viewport-aware column/advanced filter popovers
    JsonTree/
      JsonTree.jsx             Color-coded, collapsible JSON objects and arrays
      JsonTree.module.css      Shared JSON tree styles
    Icons/
      Icons.jsx               All application SVGs, imported as named icons
    Grid.module.css           Shared grid and nested-control styles
    Dialog/
      Dialog.jsx              Shared native modal and drawer behavior
      Dialog.module.css       Modal, drawer, and form styles
    PushPanel/
      PushPanel.jsx           Shared nonmodal panel, provider, and workspace outlet
      PushPanel.module.css    Sliding panel and independent scrolling
    Drawer/
      Drawer.jsx              Drawer variant of the shared Dialog
      Drawer.test.jsx         Drawer behavior tests
lib/
  grid-config.js              Shared schema validation and grid option resolution
  column-options.js           Shared choices, including legacy programmatic columns
  session-config.js           Additional read-only restrictions for session edits
  table-options.js            Validates global/template table appearance settings
  pagination.js               Navigation configuration and client-side row windows
  demo-config.js              Shared scenario lookup and request configuration
  grid-model.js               Pure search -> filter -> sort -> paginate functions
  grid-model.test.js          Grid-model tests
  filter-model.js             Typed condition validation and matching
state/
  grid-state.js               Grid reducer
  grid-preferences.js         Versioned preference validation and serialization
hooks/
  use-server-records.js       Paged server results, retry, and cancellation
  use-records.js              Loading, retry, saved rows, and stale-response handling
  use-column-settings.js     Per-template browser column preferences
  use-grid-state.js           Per-template saved filters, sorting, and pagination
services/
  demo-records.js             Large-dataset queries and streaming CSV responses
  records-api.js              Generic GET/POST/PATCH/DELETE requests
  csv-export.js               CSV escaping, formula protection, and download
  record-validation.js       Shared record and edit validation
  record-handlers.js         Shared GET/POST/PATCH/DELETE response handling
  record-store.js            Persistent rows, ID sequences, edits, and deletions
  mock-data.js               Employee, sales, and blog seed records
```

Each component has a named folder, with component-specific styles and tests
beside its implementation. Shared UI and styles live in
[components/common](./components/common). Grid styles stay together because
parent-scoped selectors also style nested controls; moving them does not change
their behavior. UI-independent grid logic lives in [lib](./lib), keeping state
and data processing independent of React components. Cross-folder imports use
the `@/` alias; imports within a component folder stay relative.

## Behavior

- Search is immediate, case-insensitive, and ignores surrounding whitespace.
- Select filters match exactly, ignoring case and whitespace. Columns combine
  with AND.
- Click headings to cycle the neutral sort icon to an up arrow (ascending),
  a down arrow (descending), and back to neutral. Additional columns add sort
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

import DataGrid from "@/components/DataGrid/DataGrid";

const config = {
  title: "Report",
  rowId: "id",
  columns: [
    { id: "name", field: "name", header: "Name", filter: "text" },
    { id: "amount", field: "amount", header: "Amount", type: "number" },
  ],
  appearance: { design: "ocean", showDesignSwitcher: true },
};

export default function Report({ rows }) {
  return <DataGrid rows={rows} config={config}
    stateKey="report" columnSettingsKey="report" />;
}
```

Multiple configured grids can coexist without sharing controls or formatting.
Keep column definitions and configuration objects stable.
`RecordsGrid` adapts the app's original demo endpoints to the reusable `ApiGrid`.
It is not a requirement for using either `ApiGrid` or `DataGrid`.
For an API-backed page inside this app, copy the pattern from
[app/sales/page.js](./app/sales/page.js): declare `config` in the page file and
return `<RecordsGrid config={config} useSessionConfig={false} />`. The config
provides the API URL, response key, row ID, and columns; the page does not
fetch rows or write grid event handlers. Use an existing demo `labelKey` for
UI text and a compatible API endpoint. Register the route only if it should
appear in the app's dataset navigation and demo selector.

For a standalone page or a different app, use `<DataGrid rows={rows}
config={config} />` as above. It needs no app providers, demo labels, or
registration. Your app supplies the rows.

For already-loaded data, pass `rows` and a config containing `columns` and
`rowId`. Each column's `field` names the record property; `format: "currency"`
or `format: "date"` uses `config.formatting`. An optional `accessor` or `render`
function supports custom programmatic columns. The core has no employee fields
or implicit demo API binding.
Existing explicit props such as `columns`, `getRowId`, `paginationOptions`,
and `appearanceOptions` remain optional overrides; they are not required for
the normal config-based integration.

### Integrating your own API

Copy [app/products/page.js](./app/products/page.js): declare the columns, unique
`rowId` field, and `api` endpoints, then render `<ApiGrid config={config} />`.
`ApiGrid` does not need the demo providers, labels, or dataset registration.
The [standalone Products API contract](./app/api/products/README.md) includes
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
To enable editing, supply column `field`/`editor` definitions and an async
`onCellSave(row, column, value)` callback. The parent owns `rows`: replace the
saved field after a successful request, and throw on failure so the draft remains
available for retry. Without a save callback the grid remains read-only.
To enable CSV, column settings, and saved grid preferences, pass a unique
`columnSettingsKey` and optional `exportFileName`. Omit preference keys for
in-memory query/column state; design previews still use tab-session storage.
Provide `addLabel` and `renderAddForm={({ onClose }) => ...}` to render an
`AddRecordDrawer` or another `PushPanel` inside the grid-owned panel host.
The grid owns opening/closing state and panel placement; the integrating app
supplies the form fields, validation, and persistence callback. An optional
`onAdd` callback remains available for integrations that manage a custom action
instead of a contained form.

## Tests and checks

Install the browser used by responsive layout regressions after `npm ci`:

```bash
npx playwright install chromium
```

```bash
npm test
npm test -- components/RecordsGrid/RecordsGrid.test.jsx services/records-api.test.js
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
recovery, grid designs, numbered/Go-to-page navigation, lazy loading, stable
server-page loading, grid-owned panels, and shared documentation.
The Chromium browser project exercises native scroll locking, keyboard
navigation, and narrow/short viewport layouts using the real grid and shell styles.

API-backed component and route tests use [test-utils.jsx](./test-utils.jsx) to
render the real `ConfigProvider` and `AppShell`; standalone `DataGrid` tests need
neither provider. Frontend routes pass the saved `datasetConfigs` from
[config/app.js](./config/app.js), while API tests use its fully resolved
`datasets`. Mutation tests explicitly enable API editing when needed, rather
than treating a UI feature switch as permission.

Optional live-server tests verify direct dataset routes and server-rendered
documentation against an already-running app:

```bash
GRID_TEST_URL=http://localhost:3000 npm test -- app/documentation-rendering.test.jsx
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
