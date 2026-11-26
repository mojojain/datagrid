import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";

export const categories = ["Office", "Electronics", "Home"];
const productFields = "sku, name, category, price, stock";
let database;

// Open the example database and seed it only when the table is first created.
function getDatabase() {
  if (database) return database;
  const path = process.env.PRODUCTS_DATABASE_PATH ?? join(process.cwd(), ".data", "products.sqlite");
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  try {
    db.exec("PRAGMA busy_timeout = 5000; BEGIN IMMEDIATE");
    try {
      if (!db.prepare("SELECT name FROM sqlite_schema WHERE type = 'table' AND name = 'products'").get()) {
        db.exec(`
          CREATE TABLE products (
            sku TEXT PRIMARY KEY NOT NULL,
            name TEXT NOT NULL,
            category TEXT NOT NULL,
            price REAL NOT NULL,
            stock REAL NOT NULL
          )
        `);
        const insert = db.prepare(`INSERT INTO products (${productFields}) VALUES (?, ?, ?, ?, ?)`);
        for (let index = 0; index < 100; index++) {
          const id = index + 1;
          insert.run(`SKU-${id}`, `Product ${id}`, categories[index % categories.length], 10 + index * 2.5, 25 + index % 20);
        }
      }
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  } catch (error) {
    db.close();
    throw error;
  }
  database = db;
  return db;
}

// Load the sample inventory in stable insertion order.
export function listProducts() {
  return getDatabase().prepare(`SELECT ${productFields} FROM products ORDER BY rowid`).all();
}

// Save one field and return the full row. Only fixed SQL statements can be selected.
export function updateProduct(id, field, value) {
  const statement = {
    name: `UPDATE products SET name = ? WHERE sku = ? RETURNING ${productFields}`,
    category: `UPDATE products SET category = ? WHERE sku = ? RETURNING ${productFields}`,
    price: `UPDATE products SET price = ? WHERE sku = ? RETURNING ${productFields}`,
    stock: `UPDATE products SET stock = ? WHERE sku = ? RETURNING ${productFields}`,
  }[field];
  return getDatabase().prepare(statement).get(value, id);
}

// Roll back the batch if any requested product does not exist.
export function deleteProducts(ids) {
  const db = getDatabase();
  const remove = db.prepare("DELETE FROM products WHERE sku = ?");
  db.exec("BEGIN IMMEDIATE");
  try {
    for (const id of ids) {
      if (remove.run(id).changes === 0) {
        db.exec("ROLLBACK");
        return false;
      }
    }
    db.exec("COMMIT");
    return true;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

// Report database failures without exposing internal details to the client.
export function productsUnavailable(error) {
  console.error("Products database request failed.", error);
  return Response.json({ error: "Products are temporarily unavailable." }, { status: 500 });
}
