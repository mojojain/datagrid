import { connection } from "next/server";
import { listProducts, productsUnavailable } from "./store";

// GET takes no body and returns { rows: Product[] } for browser-side processing.
export async function GET() {
  await connection();
  try {
    return Response.json({ rows: listProducts() }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return productsUnavailable(error);
  }
}
