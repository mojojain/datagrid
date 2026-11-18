# Dynamic Data Grid

A reusable React table demonstrated with a local employee REST API. Built with
Next.js, JavaScript, and CSS Modules. No grid or state-management library is
required.

For a plain-language explanation of the architecture, data flow, and a
mentor-demo script, read [Understanding the project](./PROJECT_EXPLAINED.md).

## Run

Use Node.js 24.15 or later in the Node.js 24 release line.

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Features

- Case-insensitive name search and department/status filters.
- Multi-column sorting with visible priorities.
- Numeric and chronological sorting, with missing values always last.
- Pagination with correct filtered totals and page-size controls.
- Loading, empty-dataset, no-matches, error, and retry states.
- Semantic table markup, keyboard-operable controls, unique input IDs, and
  screen-reader announcements for sort changes and result counts.
- Responsive horizontal table scrolling with a white background and black text,
  regardless of the system color scheme.

Use **Demo API response** to switch between normal data, an empty dataset, and
an HTTP failure. Retry repeats the same request; the intentional failure scenario
continues to fail until normal data is selected.

## Architecture

```text
Page
  RecordsGrid                 Employee column definitions and demo controls
    useRecords                Loading, errors, retry, and request cancellation
      fetchEmployees          HTTP checks, JSON parsing, and response validation
    useGridQuery               URL state, navigation, and debounced search
      grid-query              Query validation and serialization
    DataGrid                  Reusable table and controls
      gridReducer             Filters, ordered sorting, page, and page size
      grid-model              Pure filter -> sort -> paginate functions
```

- [DataGrid](./components/data-grid/DataGrid.jsx) knows nothing about employees
  or API URLs.
- [Grid model](./components/data-grid/grid-model.js) never mutates source rows.
  Stable sorting preserves input order when all active sort keys tie.
- [Grid state](./components/data-grid/grid-state.js) uses one reducer for related
  controls. The employee view reads its state from the URL; standalone grids use
  local state. Displayed rows and totals are derived, not stored as competing state.
- [Request hook](./features/records/use-records.js) cancels superseded requests and
  ignores their late responses or failures, even if cancellation is not honored
  by the network. URL changes and retries immediately show loading, not stale data.
- [API adapter](./features/records/records-api.js) rejects invalid records rather
  than silently displaying incomplete or misleading results.

### Synchronization rules

1. Filter the complete dataset. Filters combine with AND across columns.
2. Sort the filtered dataset by each active column in priority order.
3. Paginate the resulting rows and calculate totals from that same dataset.

Click a heading to cycle **ascending -> descending -> removed**. Clicking another
heading adds a secondary sort; no modifier key is required. Removing a sort
preserves the relative priority of the remaining sorts.

Text filters match substrings. Select filters match exactly. Both ignore case and
surrounding whitespace. Select options come from the complete input dataset.

Filters, sorting, clearing controls, and page-size changes return to page one.
If input rows shrink, the page is clamped and persisted so an old page does not
reappear when rows grow again. Empty results show `0-0 of 0 records`, with both
navigation buttons disabled.

The employee view restores its controls from the URL after loading or retry.
Select values unavailable in the returned dataset are reset. Updating `rows`
on an already mounted standalone grid preserves its controls and clamps its page.

## URL parameters

The employee view supports shareable and bookmarkable URLs:

```text
/?name=ada&department=Engineering&status=Active&sort=salary:desc,name:asc&page=1&pageSize=20
```

| Parameter | Meaning |
| --- | --- |
| `name` | Case-insensitive name search |
| `department` | Exact department filter, ignoring case and surrounding whitespace |
| `status` | Exact status filter |
| `sort` | Ordered `column:asc` / `column:desc` pairs, separated by commas |
| `page` | One-based page number; defaults to `1` |
| `pageSize` | `5`, `10`, or `20`; defaults to `5` |

Sort column IDs are `name`, `department`, `salary`, `joinedAt`, and `status`.
Defaults and empty filters are omitted from generated URLs. Unrelated query
parameters and the URL fragment are preserved.

The URL owns the employee grid state. Native History API updates integrate with
Next.js `useSearchParams`, without fetching another page or reloading the API.
Refresh and browser Back/Forward restore the corresponding view.

Search filters rows immediately, but updates the URL after a **250 ms** typing
pause. Each completed search adds one history entry. Other controls update the
URL immediately and include any unfinished search. Navigation and unmounting
cancel pending search writes so an older timer cannot overwrite the selected view.

Malformed numbers, unsupported page sizes, unavailable select values, duplicate
parameters, and invalid sort entries are reset and reported with a developer-console
warning. Valid sort entries retain their priority. Out-of-range pages are clamped
and persisted. Normalization replaces the current history entry; user actions
create new entries.

[Query helpers](./components/data-grid/grid-query.js) handle parsing and serialization;
[the URL hook](./features/records/use-grid-query.js) handles browser integration.
The reusable table itself has no Next.js or URL dependency.

## Reuse

Define columns in a Client Component module so accessors and renderers do not
cross the Next.js server/client serialization boundary.

```jsx
"use client";

import DataGrid from "@/components/data-grid/DataGrid";

const columns = [
  {
    id: "project",
    header: "Project",
    accessor: (row) => row.project,
    filter: "text",
    render: (value, row) => <a href={`/projects/${row.key}`}>{value}</a>,
  },
  {
    id: "owner",
    header: "Owner",
    accessor: (row) => row.owner,
    filter: "select",
    sortable: false,
  },
];

const getRowId = (row) => row.key;

export default function ProjectsGrid({ projects }) {
  return (
    <DataGrid
      title="Projects"
      rows={projects}
      columns={columns}
      getRowId={getRowId}
      initialPageSize={5}
    />
  );
}
```

### Component contract

| Prop | Meaning |
| --- | --- |
| `rows` | Complete dataset, already validated by its API adapter |
| `columns` | Nonempty array with unique `id`, `header`, and `accessor` |
| `getRowId` | Function returning a unique, stable string or number |
| `title` | Accessible table caption; defaults to `"Records"` |
| `initialPageSize` | Positive integer; defaults to `5`, used on initial mount |
| `state`, `onAction` | Optional controlled-mode pair; omit both for local state |

Controlled callers provide validated `filters`, ordered `sorting`, `page`, and
`pageSize`, and handle reducer actions through `onAction`. The caller owns page
clamping; the employee URL hook provides this. `initialPageSize` configures only
standalone local state.

Column options:

- `type`: `"text"` (default), `"number"`, or `"date"`.
- `filter`: `"text"` or `"select"`; omitted means no filter control.
- `sortable`: defaults to `true`.
- `render(value, row)`: optional cell renderer, independent of the sort value.

Accessors return text, numbers, or `null`. Numeric columns require finite numbers;
date columns require valid ISO date strings. Null values display as **Not
provided**. Keep column definitions and the row-ID function stable, and update
rows immutably.

[Reuse tests](./components/data-grid/DataGrid.test.jsx) demonstrate a project
schema, custom cell links, independent grid instances, and shrinking/growing data
without changing the grid implementation.

## Mock REST API

`GET /api/employees` returns `{ "employees": [...] }` with 100 fictional records.
Records are generated deterministically, with unique IDs and names.

| Query | Result |
| --- | --- |
| No query or `?scenario=success` | HTTP 200 with records |
| `?scenario=empty` | HTTP 200 with an empty array |
| `?scenario=error` | HTTP 503 with an error message |
| Unknown scenario | HTTP 400 |

Employee schema:

```json
{
  "id": 1,
  "name": "Ada Morgan",
  "department": "Engineering",
  "salary": 120000,
  "joinedAt": "2021-02-10",
  "status": "Active"
}
```

IDs must be unique positive integers. Names and departments must be nonempty
strings. Salary is a nonnegative finite number or `null`; joined date is a valid
`YYYY-MM-DD` string or `null`. Status is `"Active"` or `"On leave"`.

The API returns the complete dataset, so client-side processing is correct here.
For large or server-paginated datasets, move filtering, sorting, and pagination
together to the server, with the API returning filtered totals. Sorting only a
server-provided page would be incorrect.

## Tests and TDD

```bash
npm test                         # Run all tests once
npm test -- app/page.test.jsx     # Focus on user-visible grid behavior
npm run test:watch                # Watch during red/green development
npm run test:coverage             # Tests plus enforced coverage
npm run check                    # Coverage and ESLint
npm run build                    # Production build
```

Vitest, React Testing Library, and jest-dom provide the test setup. Coverage
includes the grid, model, reducer, request hook, API adapter, and mock route,
including untested files. Each source file must achieve at least **80% statements,
branches, functions, and lines**. Tests, styles, and test infrastructure are
excluded. Open `coverage/index.html` after a coverage run for details.

| Requirement | Evidence |
| --- | --- |
| Fetching, loading, failures, and retry | [Page behavior tests](./app/page.test.jsx) |
| Sorting, filtering, pagination, and combinations | [Page tests](./app/page.test.jsx), [model tests](./components/data-grid/grid-model.test.js) |
| Reuse and accurate updates | [Grid tests](./components/data-grid/DataGrid.test.jsx) |
| URL restoration, debounce, and Back/Forward | [Page tests](./app/page.test.jsx), [query tests](./components/data-grid/grid-query.test.js) |
| Cancellation and out-of-order requests | [Hook tests](./features/records/use-records.test.js) |
| Response validation | [API adapter tests](./features/records/records-api.test.js) |
| Actual REST response scenarios | [Route tests](./app/api/employees/route.test.js) |

[AGENTS.md](./AGENTS.md) requires AI-authored behavior changes and bug fixes to
follow **red -> green -> refactor**, including an actual failing test before
implementation. [Copilot instructions](./.github/copilot-instructions.md) point
to the same workflow.

[CI](./.github/workflows/check.yml) runs coverage, lint, and a production build.
Configure branch protection to require its `check` job to block failing merges.
Instructions guide AI agents that load them; CI checks final results, not the
order in which tests and implementation were written.

## Technical walkthrough

1. Load the directory and show the real `/api/employees` request.
2. Combine department and status filters; demonstrate updated totals.
3. Sort department, then salary; explain priority, ties, and missing values.
4. Change page size and filters from a later page; demonstrate synchronization.
5. Show no matching records, an empty dataset, and API failure/retry.
6. Share the current URL, refresh, and navigate Back/Forward.
7. Explain the reducer, URL state, pure model, API boundary, and request cancellation.
8. Run coverage and the project-schema reuse tests.
9. Discuss an additional scenario: server-side pagination must move the entire
   query pipeline to the API, not merely replace the local page slice.

Editing, row selection, exporting, virtualization, and server-side query
processing are intentionally outside this implementation.
