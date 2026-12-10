# Products API contract

This standalone API can be connected to [ApiGrid](../../../components/ApiGrid/ApiGrid.jsx).
The former dedicated Products page has been removed; the endpoints remain available.
You can implement the same HTTP contract in any language or database; your
server does not need to import anything from the grid project.

## Product row

```json
{
  "sku": "SKU-50",
  "name": "Product 50",
  "category": "Electronics",
  "price": 132.5,
  "stock": 34
}
```

| Field | Type and rules |
| --- | --- |
| `sku` | Nonblank string. Unique, stable row ID; not editable. |
| `name` | Nonblank string, at most 100 characters. |
| `category` | `Office`, `Electronics`, or `Home`. |
| `price` | Finite, nonnegative number, not a formatted currency string. |
| `stock` | Finite, nonnegative number. |

Send JSON with `Content-Type: application/json` for requests with a body.
Every endpoint returns JSON. The examples below show the seed data.

## List all products: `GET /api/products`

No query parameters or request body. Returns **200** with all rows; the grid
filters, sorts, and paginates locally in client mode. The array below shows
the first example row; a real list response includes all products.

```json
{
  "rows": [
    { "sku": "SKU-1", "name": "Product 1", "category": "Office", "price": 10, "stock": 25 }
  ]
}
```

## Query products: `POST /api/products/query`

For server mode, submit a JSON body. `page` (one-based positive integer) and
`pageSize` (`5`, `10`, or `20` in this example) are required.

```json
{
  "page": 1,
  "pageSize": 5,
  "search": "Product 50",
  "filters": { "name": "Product", "category": "Electronics" },
  "sorting": [
    { "columnId": "price", "direction": "desc" },
    { "columnId": "name", "direction": "asc" }
  ],
  "conditions": [
    { "id": 1, "columnId": "price", "operator": "greaterOrEqual", "value": "100" },
    { "id": 2, "columnId": "stock", "operator": "lessThan", "value": "40" }
  ],
  "match": "and"
}
```

| Optional property | Default | Meaning |
| --- | --- | --- |
| `search` | `""` | Case-insensitive substring search across name, category, price, and stock. |
| `filters` | `{}` | `name` is a substring filter; `category` is an exact category choice. Both values are strings. |
| `sorting` | `[]` | Ordered unique column IDs (`name`, `category`, `price`, `stock`), with `asc` or `desc` direction. |
| `conditions` | `[]` | Rules with a unique positive integer `id`, a column ID, an operator, and a string `value`. Numeric values are sent as strings, for example `"100"`. |
| `match` | `"and"` | `"and"` requires all active rules; `"or"` requires any active rule. Search and basic filters always combine with the result using AND. |

All columns support `equals`, `notEquals`, `isEmpty`, and `isNotEmpty`.
`name` also supports `contains`, `startsWith`, and `endsWith`. `price` and
`stock` also support `greaterThan`, `greaterOrEqual`, `lessThan`, and
`lessOrEqual`. Use `value: ""` for `isEmpty` and `isNotEmpty`; blank values
for other operators represent unfinished rules and are ignored. The grid
may include `version` metadata, which this server ignores.

Returns **200**:

```json
{
  "rows": [
    { "sku": "SKU-50", "name": "Product 50", "category": "Electronics", "price": 132.5, "stock": 34 }
  ],
  "total": 1
}
```

Count **after filtering but before pagination**. Return only the requested
page, or the last valid page if the request is past the end. No matches
returns `{ "rows": [], "total": 0 }`.

## Update one product: `PATCH /api/products/update`

Send a row ID and one changed field. `field` must be `name`, `category`,
`price`, or `stock`.

```json
{ "id": "SKU-50", "field": "price", "value": 135.5 }
```

Returns **200** with the complete saved product, not just the changed field:

```json
{
  "record": {
    "sku": "SKU-50",
    "name": "Product 50",
    "category": "Electronics",
    "price": 135.5,
    "stock": 34
  }
}
```

## Delete products: `DELETE /api/products/delete`

Send a nonempty array of unique IDs. The server deletes all requested rows
together or deletes none if any ID does not exist.

```json
{ "ids": ["SKU-50", "SKU-51"] }
```

Returns **200**:

```json
{ "deletedIds": ["SKU-50", "SKU-51"] }
```

## Errors and sample storage

Errors use `{ "error": "A message describing the failure." }`. Invalid JSON
or values return **400**; an unknown ID in an update or deletion returns
**404**; a database failure returns **500**.

The example seeds its own SQLite database at `.data/products.sqlite` locally.
`PRODUCTS_DATABASE_PATH` can override the file location. Local changes persist
across restarts. On Vercel, the default is `/tmp/datagrid/products.sqlite`:
temporary, instance-local storage whose changes can reset or differ between
function instances. Use a shared database/API for durable hosted inventory.
The standalone example does not read or migrate data from the
previous shared demo store. Add your own authentication and authorization
before exposing a real inventory API.
