# Understanding the Dynamic Data Grid

## 1. The project in one minute

This project is an employee directory with a table that lets someone:

- Search employees by name.
- Filter by department and employment status.
- Sort by one or more columns.
- Move between pages and choose how many rows to show.
- Share a link that opens the same search, filters, sorting, and page.
- See clear messages when data is loading, unavailable, or empty.

The employee directory is the example. The main reusable piece is the **data grid**:
a table with built-in controls for exploring data.

> "I built a reusable table and demonstrated it with employee records. The table
> does not know what an employee is. The employee-specific part supplies the data
> and column instructions, while the table handles filtering, sorting, and pages."

## 2. A few words used in this guide

| Word | Simple meaning |
| --- | --- |
| Component | A reusable piece of the screen, such as a table. |
| Browser/client | The part running on the user's device. |
| Server | The part that responds to requests for pages or data. |
| API | An agreed way for one part of the application to request data from another. |
| JSON | A structured text format used to send the employee data. |
| State | What the application currently remembers, such as selected filters. |
| Hook | A React helper that manages a particular job, such as loading data. |
| Reducer | A function containing rules for how an action changes state. |
| Rendering | Turning data and current settings into what appears on screen. |

## 3. What is real, and what is simulated?

The browser makes a real HTTP request to a local API in this same Next.js
application. However, the employee information is fictional.

The API generates the same 100 records using fixed rules. There is no database,
external employee service, login system, or saved employee editing in this project.

The **Demo API response** dropdown deliberately lets us demonstrate:

| Selection | What the API does |
| --- | --- |
| Normal data | Returns the 100 fictional employees. |
| Empty dataset | Successfully returns an empty list. |
| API failure | Returns an HTTP 503 error, meaning unavailable. |

An empty list is a successful response with no records. A failed request means we
could not successfully load the records. The screen treats these differently.

## 4. Architecture: the big picture

Architecture means **how the responsibilities are divided and connected**.

```text
USER'S BROWSER
|
+-- Employee directory page
    |
    +-- Employee feature: coordinates the employee screen
        |
        +-- Request helper: loading, errors, retry, cancellation
        |   |
        |   +-- API adapter: requests and checks employee data
        |       |
        |       | HTTP request / JSON response
        |       v
        |   NEXT.JS SERVER
        |   /api/employees
        |   Generates fictional employee records; no database
        |
        +-- URL helper: remembers the current view in the address bar
        |   |
        |   +-- Query helpers: read, validate, and write URL settings
        |
        +-- Reusable DataGrid: displays controls and table
            |
            +-- State rules: decide how actions change settings
            |
            +-- Data-processing helpers
                Filter -> Sort -> Paginate
```

The browser and API server are parts of the same application, not two separately
maintained services.

### Think of it like a restaurant

- **API:** the kitchen supplying the employee records.
- **API adapter:** the person checking that the delivery is usable.
- **Request helper:** tracks whether the delivery is pending, ready, or failed.
- **Employee feature:** the manager connecting everything for this particular menu.
- **DataGrid:** a reusable serving system, not tied to one kind of food.
- **URL:** a written note of the customer's current choices.

The important point is not the analogy itself: **each part has one clear job**.

## 5. The main files and their jobs

You do not need to memorize every file. Start with these:

| File | Job in everyday language |
| --- | --- |
| [app/page.js](./app/page.js) | Opens the employee directory and places the employee feature on the page. |
| [RecordsGrid.jsx](./features/records/RecordsGrid.jsx) | Connects employee data, column definitions, demo controls, and the reusable grid. |
| [use-records.js](./features/records/use-records.js) | Tracks loading, success, failure, and retry; cancels outdated requests. |
| [records-api.js](./features/records/records-api.js) | Makes the request and checks the response before the screen uses it. |
| [route.js](./app/api/employees/route.js) | Supplies the fictional employee data or a selected demo response. |
| [use-grid-query.js](./features/records/use-grid-query.js) | Connects grid settings with the URL and browser navigation. |
| [grid-query.js](./components/data-grid/grid-query.js) | Converts between URL text and usable grid settings, checking invalid values. |
| [DataGrid.jsx](./components/data-grid/DataGrid.jsx) | Shows filter inputs, headings, rows, result counts, and page controls. |
| [grid-state.js](./components/data-grid/grid-state.js) | Defines rules such as "changing a filter returns to page one." |
| [grid-model.js](./components/data-grid/grid-model.js) | Calculates matching rows, sorting order, and the current page. |

Supporting pieces:

- [app/layout.js](./app/layout.js) provides the shared page shell, fonts, and metadata.
- [app/globals.css](./app/globals.css) provides application-wide styling.
- [DataGrid.module.css](./components/data-grid/DataGrid.module.css) styles the grid.
  CSS Modules keep those style names scoped to the component.

## 6. What happens when the page first opens?

```text
Open the page
    |
Show the employee directory and a loading message
    |
Request /api/employees?scenario=success
    |
API responds with employee records
    |
Check the HTTP response, JSON, and employee fields
    |
Read current grid choices from the URL
    |
Filter all records -> Sort matches -> Select the current page
    |
Display the table and result count
```

Step by step:

1. The page places the employee feature on screen. A React `Suspense` boundary
   provides a loading fallback while that part is not ready.
2. The employee feature starts in the **Normal data** demo scenario.
3. The request helper starts loading. The feature also has its own loading message
   while the API request is pending.
4. The API adapter requests the employees and checks the result.
5. On success, the employee table reads any saved view settings from the URL.
6. The grid calculates and displays the right rows.

With no saved URL settings, the first view has no filters, no active sorting,
page one, and five rows per page. Its count is **1-5 of 100 records**.

## 7. The most important rule: filter, then sort, then paginate

```text
All 100 employees
       |
       v
FILTER: keep employees matching every active filter
       |
       v
SORT: arrange the matching employees
       |
       v
PAGINATE: take the rows for the selected page
       |
       v
Display rows and the matching total
```

**Why does the order matter?**

Imagine searching only the five employees already visible on page one. You could
incorrectly say "no matches" even though a matching employee is on another page.

Similarly, sorting just five visible employees would not find the highest-paid
employees in the whole matching list.

> "I apply filtering and sorting to the complete dataset before selecting a page.
> This keeps the displayed order and totals correct."

The original employee list is not rearranged or overwritten by these operations.
The displayed rows are calculated from the source records and current settings.

## 8. What happens during each user action?

### Searching and filtering

- Name search finds text anywhere in the name, ignoring case and extra spaces
  around the search.
- Department and status dropdowns select exact values, also ignoring case and
  surrounding spaces when matching.
- Multiple filters work together using **AND**: an employee must satisfy all of them.
- Changing a filter returns to page one.
- **Clear filters** removes filters without removing sorting.

For example, department **Engineering** and status **Active** means:
"Show only employees who are both in Engineering and Active."

Dropdown options come from the full supplied dataset, not just the current page
or current matches.

### Sorting

Each column-heading click cycles through:

```text
Ascending -> Descending -> Not sorted by this column
```

Ascending means A to Z for names, lowest to highest for salary, and oldest to newest
for joined dates. Descending reverses those orders.

Clicking a different heading adds another sorting rule:

1. Sort department ascending.
2. Sort salary descending.
3. Employees are grouped by department; within each department, higher salary comes first.

The visible numbers beside sorted headings show priority. If all active sorting
values tie, employees keep their original relative order.

Missing salary or joined-date values appear as **Not provided** and stay at the
bottom of their applicable sort group in either direction. A real salary of zero
is a number, not a missing value.

Changing sorting returns to page one. **Clear sorting** keeps the filters.

### Pagination

Pagination means showing a small section of the matching list at a time.

- The employee view offers 5, 10, or 20 rows per page.
- Previous and Next move through the matching list.
- Buttons are disabled when there is nowhere further to go.
- Changing page size returns to page one.
- If the requested page no longer exists, the application moves to the last
  available page and remembers that correction.

For example, if only two pages remain, a saved request for page eight becomes page
two. It does not show a misleading blank page.

## 9. Where are the current choices remembered?

There are different kinds of information, with different owners:

| Information | Where it belongs |
| --- | --- |
| Employee records and request status | Request helper. |
| Demo response selection | Employee feature, in temporary browser memory. |
| Employee grid filters, sorting, page, and page size | URL, with a temporary draft while typing search text. |
| A standalone grid's choices without URL integration | Inside that grid. |
| Visible rows and totals | Calculated from records and settings, rather than separately stored. |

Keeping visible rows calculated avoids maintaining two lists that might disagree.

The reducer is the shared rulebook. For example:

```text
User changes department
    |
Action: "change this filter"
    |
Reducer: keep other choices, update department, set page to 1
    |
URL helper records the new choices
    |
Grid calculates the new visible rows
```

In the employee view, the URL helper owns the settings and passes them into the
grid. In standalone use, the grid can own its settings itself. These are two modes,
not two competing sources of truth.

## 10. Why is the URL involved?

A link can describe the view:

```text
/?department=Engineering&status=Active&sort=salary:desc&pageSize=10
```

This means: Engineering employees who are Active, highest salary first, ten rows
per page. Page one is implied because it is the default.

Benefits:

- Refreshing restores the same grid choices.
- Someone else can open the same view using the link.
- Browser Back and Forward restore earlier views.

**Important distinction:** the link stores the choices, not a copy of the records.
If the underlying data changes, the same choices may show different results.

Search updates the visible results immediately, but waits **250 milliseconds after
typing pauses** before updating the address bar. This avoids one history entry
per keystroke. Other controls update the URL immediately and include any unfinished
search.

An old search timer is cancelled or ignored when navigation makes it outdated.
Otherwise, typing and then pressing Back could unexpectedly overwrite the view
the user returned to.

Ordinary grid changes do **not** reload the page or request the employees again.
They process the records already loaded in the browser.

Invalid URL settings are corrected, with a developer-console warning. Corrections
replace the current history entry rather than adding a new user step. Unrelated
URL parameters and the page fragment are preserved.

The demo response selection is **not** saved in the URL. Refresh starts it at
Normal data again.

## 11. Loading, empty results, errors, and outdated requests

| Situation | What the user sees |
| --- | --- |
| Request still pending | Loading employees... |
| Successful response with no employees | No records available. |
| Records exist, but none match the filters | No matching records. |
| Request or response validation fails | An error message and Retry button. |

With no matching records, the count is **0-0 of 0 records** and both page-navigation
buttons are disabled.

The adapter checks more than "did something come back?" It checks that:

- The HTTP request succeeded.
- The response contains readable JSON and an employee array.
- Employee IDs are unique positive integers.
- Required names, departments, and statuses are valid.
- Salary and joined date have the expected values or allowed missing values.

Bad data becomes an explicit error, not a successful-looking empty table.

### Why cancel an old request?

Suppose someone changes the demo response while an earlier request is still
pending. The older request might finish last and overwrite the newer result.

The request helper cancels superseded requests and checks whether they were
cancelled before accepting their results. It therefore ignores outdated successes
and failures even if the network does not actually stop the request.

During a new request or retry, old data is hidden and loading appears immediately.
When the table returns, grid choices are restored from the URL; choices that no
longer make sense for the returned data are corrected.

**Retry repeats the same request.** In the intentional API failure demo, Retry will
keep failing until Normal data is selected. This is expected.

## 12. What makes the grid reusable?

Employee-specific decisions stay outside the generic grid:

- Which API supplies the records.
- Which fields an employee has.
- Which columns to show.
- How salary and dates should look.
- Which field uniquely identifies a row.

The grid receives:

1. **Rows:** the complete validated dataset.
2. **Columns:** instructions for reading and displaying each field.
3. **Row identity:** a way to identify each record consistently.
4. Optionally, externally managed settings and an action handler.

A column's **accessor** reads its underlying value. Its optional **renderer**
controls how that value looks.

For salary, the underlying number is used for sorting, while the cell displays
formatted US dollars. Dates are compared chronologically but displayed in a
friendlier format. Display formatting does not decide the sort order.

To show projects instead, supply project rows, project columns, and project IDs.
The table's core filtering, sorting, and pagination logic does not need to change.
A separate project API adapter would validate that different kind of data.

## 13. Why these tools and this structure?

| Choice | Purpose in this project |
| --- | --- |
| Next.js | Provides the application structure, page, and local API route in one project. |
| React | Builds the interactive screen from components. |
| JavaScript | Implements the behavior; JSDoc comments describe some expected data shapes. |
| CSS Modules | Keeps component styling separate and locally scoped. |
| Reducer | Keeps connected control rules together instead of scattering them across event handlers. |
| Separate calculation helpers | Makes filter, sort, and page behavior easier to understand and test without a browser. |
| No external grid or state-management library | Uses React and focused helpers for the current feature set. |

Accessibility is also part of the design: labelled controls, real table markup,
keyboard-operable buttons, visible focus, and screen-reader announcements for
sorting and result counts. Narrow screens can scroll the table horizontally.

## 14. How is correctness checked?

The repository includes several levels of automated tests:

| Area | What the tests check |
| --- | --- |
| Page behavior | Loading, combined controls, totals, errors, and URL navigation. |
| Grid reuse | A different project schema, custom cells, and independent grid instances. |
| Calculation helpers | Matching, correct sorting, missing values, and page boundaries. |
| API adapter and request helper | Invalid responses, cancellation, and late responses. |
| API route | The actual normal, empty, failure, and unknown-scenario responses. |
| URL helpers | Reading, writing, normalizing, and preserving URL settings. |

Vitest runs the tests. React Testing Library helps interact with the interface as
a user would.

The configured check requires at least 80% coverage for statements, branches,
functions, and lines in each measured source file, then runs ESLint for code
checks. Coverage measures code exercised by tests; it does not prove that every
possible bug is covered.

GitHub Actions is configured to run checks and a production build on pushes and
pull requests. This describes the setup, not the result of a particular run.

## 15. What are the limitations and future improvements?

This is a read-only demonstration with 100 records, not a full employee-management
system. Editing, selection, export, login, a database, and virtualization
(rendering only the rows currently in view) are not implemented.

All records are downloaded and processed in the browser. That is suitable for the
small demo, but not a promise that it will handle millions of records efficiently.

For a much larger dataset, a future design would be:

```text
Browser sends filters + sort order + page + page size
                         |
                         v
Server filters and sorts the full matching dataset
                         |
                         v
Server returns the requested page + total matching count
```

Filtering, sorting, and pagination must move together. Downloading just one page
and sorting it in the browser would not sort the full dataset correctly.

## 16. A mentor-friendly demo sequence

1. **Start with the purpose.**
   "This is an employee directory built around a reusable data grid."
2. **Show the initial screen.**
   Point out the employee fields and the first five of 100 records.
3. **Search a name, then clear it.**
   Explain that search checks the whole dataset, not just the visible rows.
4. **Combine Engineering and Active.**
   Explain AND filtering and point out the updated total.
5. **Sort department, then click salary twice.**
   Explain that department has first priority and salary descending has second.
6. **Change rows per page and navigate.**
   Change a filter from a later page to demonstrate the reset to page one.
7. **Copy the URL, refresh, then use Back and Forward.**
   Explain that the URL remembers the view, not a separate copy of the data.
8. **Demonstrate the different messages.**
   Search for a nonexistent name, then use the empty and failure demo scenarios.
   Explain why Retry still fails in the intentional failure scenario.
9. **Return to Normal data and explain the architecture.**
   Use the diagram in section 4 and the pipeline in section 7.
10. **Finish with reuse and scale.**
    "I can supply another dataset and columns without rewriting the grid. For
    very large data, I would move the entire query pipeline to the server."

## 17. Likely mentor questions

**Is this only an employee table?**  
The example is employee-specific. The reusable grid is not.

**Does changing a filter call the API?**  
No. The complete employee dataset is already loaded. Grid controls process it
locally. Initial loading, changing the demo response, and Retry request data.

**Why not store the filtered rows separately?**  
They can be calculated from the source rows and settings. Storing both creates
extra opportunities for them to disagree.

**Why use a reducer?**  
One action can affect several settings. Changing a filter must also reset the
page. A reducer keeps these rules together and consistent.

**Why validate data if the API belongs to this project?**  
The UI still depends on a response contract. Checking it prevents malformed data
from becoming misleading results and gives a clear failure if that contract breaks.

**How do you prevent old requests from replacing newer data?**  
Cancel them and refuse to accept their results after cancellation.

**Is a bookmarked link a permanent snapshot?**  
No. It restores the choices and applies them to the data returned at that time.

**What is the main architectural benefit?**  
The page coordinates, the API adapter validates, the request helper manages the
request, the URL helper remembers the view, and the grid displays calculated
results. Each part can be understood and tested without taking on every other job.

## 18. A short closing explanation

> "The application first loads and validates the complete employee dataset. The
> employee feature supplies that data and column instructions to a reusable grid.
> The grid filters the records, sorts the matches, and then selects a page.
> A shared rulebook keeps the controls consistent, while the URL remembers the
> employee view so refresh, sharing, and browser navigation work. Loading, empty
> results, failures, and outdated requests are handled explicitly. The current
> implementation is designed for a small dataset; larger datasets would need the
> same filtering, sorting, and paging pipeline on the server."

For setup commands and the detailed component contract, see the [README](./README.md).
