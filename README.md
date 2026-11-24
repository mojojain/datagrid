# Dynamic Data Grid

A reusable React data grid with employee, sales, and blog templates.
Built with Next.js, JavaScript, and CSS Modules.

## Run

Use Node.js 24.15 or later in the Node.js 24 release line.

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Switch templates

Choose Employees, Sales, or Blogs in the sidebar. Switching loads the new
dataset and restores its saved filters, sorting, pagination, and columns.
Row selection starts empty when switching templates or reloading.
Each template has its own page: `/employees`, `/sales`, and `/blogs`. The root
URL redirects to the configured `activeTemplate`. Sidebar links support direct
loads, refresh, new tabs, and browser Back/Forward without storing grid state in
the URL. Each template opens its grid directly, with no child pages.
**Config**, after Blogs in the sidebar, opens the single `/configuration`
page for inspecting and copying the complete configuration document.
The shared root workspace preserves each template's demo selection during navigation.
Configuration uses an interactive, color-coded JSON tree. Objects and arrays start
collapsed with property/item counts; click a variable or use Enter/Space on its
disclosure to expand it. The root starts expanded, and primitive values remain
visible. Native disclosure controls reuse the shared chevron icon without a
third-party viewer dependency.
Below the JSON tree, a pagination reference lists the available modes,
lazy-loading triggers, page-size settings, and the million-row demo limitation.
The compact header and minimalist sidebar use dark navy backgrounds, simple template icons, and subtle
active states, with keyboard focus and reduced-motion support.
Set the initially selected template in [config/grid.json](./config/grid.json):

```json
"activeTemplate": "sales"
```

### Live session configuration

The header's **Configs** button opens a live editor with controls for global
feature flags, table appearance, selection, and navigation, plus a full JSON editor.
Configs, Column Settings, and Add employee/sale/blog slide in from the right of the content workspace as
400px push panels. The table resizes into the remaining width, with horizontal
scrolling when its columns cannot fit. Only one panel is open at a time; opening
another replaces it, except while an Add form is saving. These panels are nonmodal, so the grid remains usable for
live previews. Close them with the close button or Escape while focus is inside.
On screens up to 800px wide, the panel uses the entire content area and the page
is temporarily hidden without discarding its state. The header and navigation
stay visible.
Valid edits apply immediately to the grids and Configuration page. Template
overrides take precedence over global controls. Invalid JSON or unsupported
values show an error without replacing the last valid preview; **Restore valid
JSON** discards that invalid draft.

The preview uses `sessionStorage` in this tab: it survives refresh and internal
navigation, but ends when the tab closes. It never writes to the configuration
file, local storage, or server configuration. Storage and clipboard failures are
shown explicitly. **Reset session** restores the saved defaults. **Copy
configuration**, in both the editor and Configuration page, copies the full,
valid document ready to paste into `config/grid.json`.

Supported JSON edits include global and template feature/table/navigation/
editing/selection options, filter placement, template titles and formatting, and
column headers, `sortable`, and `width`. Widths still respect saved column
preferences; use Column Settings' reset to discard those preferences.
Page-size choices must be a subset of the API's configured sizes, and the default
must be one of those choices. Server-owned settings (API endpoints, record schemas,
filter operators, persistence, demo definitions, and the startup template) are
read-only in the preview. Backend permissions remain enforced; enabling an
editing control here does not grant an API permission disabled in the saved file.
Use the saved configuration file for those changes.

Available templates:

| Template | Data | Row ID | Currency | Timezone |
| --- | --- | --- | --- | --- |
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
| Empty dataset / API failure | Explicit empty or HTTP 503 response |
| 10,000 records | All 10,000 records loaded once; client-side processing |
| 1 million records | Only the requested page is downloaded; API-side processing |

Options are defined under `demoApi` in [config/grid.json](./config/grid.json).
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
| `"pagination"` | Previous/Next, page size, and a Go to page input; the default |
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

Previous and Next show chevron icons by default. Set `showNavigationIcons` to
`false` globally, per template, or in `paginationOptions` for text-only buttons.
The option must be a boolean and applies only to pagination mode.

While a server-side page request is pending, the previous page's rows and
pagination metadata stay visible. Rows are dimmed and interaction is disabled;
a spinner beside the page indicator and a screen-reader announcement signal
loading without inserting a layout-shifting message. The new page replaces the
old one only after a successful response. A failed page request retains the
previous page and shows an explicit error with Retry. Changing search, filters,
sorting, page size, or dataset does not reuse unrelated results.

Go to page accepts whole numbers from 1 through the last page, using Enter or
the **Go** button. Invalid values show a field error.

Lazy mode resets to the first batch after reloading or changing search, filters,
sorting, or the server dataset revision. Other query preferences still persist.
Server-side batches are appended without discarding already loaded rows; failures
retain those rows and require Retry before loading continues.

The million-row server demo explicitly rejects `"none"` with an on-screen
message instead of downloading a million rows or silently showing only one page.
Use `"pagination"` or `"lazy"` for that dataset. Client-side `"none"` really
renders every filtered row, which can be expensive for a large dataset.

### Table appearance and sticky layout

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
- `sticky`: a scrolling row area capped at 60% of viewport height, sticky column
  headers, and a full-width footer pinned below the rows inside the grid.
  The footer stays outside horizontal row scrolling. It is not fixed to the
  browser viewport. With `mode: "none"` there is still no footer.

Defaults preserve the existing table: only `bordered` is enabled. All settings
are documented beneath the Configuration JSON; unknown names and nonboolean values
produce explicit configuration errors.

[config/grid.json](./config/grid.json) holds `activeTemplate` and the `templates`
object. Each template defines:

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
  "allowAdvancedFilters": true
}
```

Set a flag to `false` to disable its feature. A template's `features` object can
override any subset, for example `"features": { "allowExport": false }` under
`templates.blogs`. Direct `DataGrid` consumers can pass the same `features` prop.
Unknown flags and nonboolean values produce an explicit configuration error.

- `allowEditing`: enables inline and bulk editing of columns with an `editor`.
  Set it to `false` to display read-only cells without removing their editor
  configuration. Selection, deletion, and row creation use their own switches.
- `allowResize`: shows or hides header resize handles.
- `allowColumnReorder`: enables drag grips, dropping, and keyboard reordering in
  Column Settings. Show/hide controls remain available.
- `allowSelection`: enables the selection column and bulk actions, subject to
  the existing `selection` settings.
- `allowExport`: shows or hides the CSV menu.
- `allowAddRow`: shows or hides Add and its creation drawer.
- `allowAdvancedFilters`: shows or hides the advanced builder and its tags.
  The toggle's chevron points up when open and down when closed.
  Saved advanced conditions do not filter rows while this feature is disabled;
  search and basic column filters remain available.

Existing saved column widths and order remain in effect until reset. The demo
APIs also reject edits when editing is disabled, reject row creation when adding
is disabled, and reject bulk edits or deletes when selection is disabled.
These feature switches are not a replacement
for authentication or authorization in a production API.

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
- `values`: optional list of permitted values, such as employee statuses.

[config/placeholders.js](./config/placeholders.js) contains text, including
`templates.employees`, `templates.sales`, and `templates.blogs`.
Each text group defines its sidebar `navigation`, `add` button label, `pageTitle`, table `title`, accessible `region`,
`loading` text, error-message `subject`/`apiName`, and `columns` labels.
Shared buttons, pagination messages, metadata, and errors also live there.
Dynamic messages use small functions rather than a template engine.

To add another dataset:

1. Add its template under `templates` in the JSON file.
2. Add its text group in the placeholders file.
3. Supply an API returning flat records with the configured fields.
4. Set `activeTemplate` to the new template name.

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

Add an `editor` to a column in [config/grid.json](./config/grid.json):

```json
{ "id": "authorEmail", "field": "authorEmail", "editor": { "type": "email" } }
```

Supported editor types are `text`, `email`, `number`, `date`, `url`, `textarea`,
and `select`. Dropdowns define their allowed values in `editor.options`:

```json
{
  "id": "region",
  "field": "region",
  "editor": { "type": "select", "options": ["North", "South"] }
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
  "enabled": true,
  "bulkEdit": true,
  "delete": true
}
```

Each template can override `selection`. The included APIs enforce disabled bulk
actions too. Direct `DataGrid` consumers opt in with `selectionOptions`, provide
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

Add actions use a blue primary-button treatment; the other toolbar actions stay
neutral. Advanced filters open beneath their trigger like the Export to CSV menu,
without a backdrop or drawer. The popover stays within the viewport, scrolls
when necessary, and repositions with scrolling, resizing, or added conditions.
Click outside, tab away, press Escape, or use Close to dismiss it.
Escape and Close return focus to the trigger. Form controls use normal Tab
navigation rather than menu-item arrow-key navigation.
Filter changes apply immediately and remain applied after closing.
Configs, Column Settings, and Add forms use the shared right-side nonmodal
PushPanel, sharing the existing form and control styles. Add forms prevent
closing or replacement while saving; validation and API errors retain the draft.
All three panels use a soft blue-gray surface, a lightly tinted header, subtle
borders, and navy accents. Configuration groups stay white for separation, with
a dark navy JSON editor. Panel styling does not change grid or popover surfaces.

The application shell occupies the viewport. Only the main content, open push
panel, and navigation's own overflow scroll; the header and sidebar do not move
with the page. A root PushPanelProvider and outlet allocate the panel space.
Standalone grids without this shell render column settings inline instead.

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
  page.js                     Redirects to the configured default template
  employees/                  Employee grid page
  sales/                      Sales grid page
  blogs/                      Blog grid page
  configuration/page.js       Single application-wide configuration page
  api/employees/route.js      Mock employee API
  api/sales/route.js          Mock sales API
  api/blogs/route.js          Mock blog API
config/
  grid.json                   Active template and dataset settings
  grid.js                     Resolves the selected template
  grid-features.js            Validates and merges global/template feature switches
  placeholders.js             Shared and template-specific text
components/
  TemplateWorkspace/
    TemplateWorkspace.jsx     Shared header, route navigation, and demo context
    TemplateWorkspace.module.css  Application shell and sidebar styles
  TemplatePage/
    TemplatePage.jsx          Renders the current template's configured grid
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
    GoToPage.jsx               Validated direct-page navigation
  LazyLoadControl/
    LazyLoadControl.jsx        Scroll-triggered or button-triggered row loading
  RecordsGrid/
    RecordsGrid.jsx           Config-to-columns mapping and API states
    RecordsGrid.module.css    Loading/error styles
    RecordsGrid.test.jsx      API-backed UI tests; related tests live here too
  AddRecordDrawer/
    AddRecordDrawer.jsx        Configured add-row form
  DemoApiSelect/
    DemoApiSelect.jsx          Header scenario and record-count selector
  GridStructure/
    GridStructure.jsx          Shared Configuration page and option reference
  common/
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
  session-config.js           Session-edit validation and effective template options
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

All three templates support the header's demo scenarios. Retry repeats the same
request, including the current scenario and server query when applicable.

## Reuse in another page

```jsx
"use client";

import RecordsGrid from "@/components/RecordsGrid/RecordsGrid";
import settings from "@/config/grid.json";

export default function SalesReport() {
  return <RecordsGrid config={settings.templates.sales} />;
}
```

Multiple configured grids can coexist without sharing controls or formatting.
Keep configuration objects stable, such as imported JSON objects.

For already-loaded data, use `DataGrid` directly with `rows`, `columns`,
`getRowId`, and optional `title`, `initialPageSize`, `pageSizeOptions`, `locale`,
and `timeZone`.
Its column definitions use accessor functions and optional renderers. It has no
employee-specific fields or API dependency.
To enable editing, supply column `field`/`editor` definitions and an async
`onCellSave(row, column, value)` callback. The parent owns `rows`: replace the
saved field after a successful request, and throw on failure so the draft remains
available for retry. Without a save callback the grid remains read-only.
To enable CSV, column settings, and saved grid preferences, pass a unique
`columnSettingsKey` and optional `exportFileName`. Omit the key for an
in-memory-only grid. An `onAdd` callback with `addLabel` supplies the third action;
the parent owns the creation form and API persistence.

## Tests and checks

```bash
npm test
npm test -- components/RecordsGrid/RecordsGrid.test.jsx services/records-api.test.js
npm run test:watch
npm run test:coverage
npm run check
npm run build
```

Vitest and React Testing Library cover all three templates, actual mock API
contracts, currency/timezone changes, sorting/filtering/pagination combinations,
invalid data, string/numeric IDs, loading/errors/retry, request races, independent
instances, advanced AND/OR conditions, CSV scopes, and versioned browser
preferences without URL state.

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
