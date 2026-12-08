import { connection } from "next/server";
import { listProducts, productHistory, productsUnavailable } from "./store.js";
import { replayHistoryResponse } from "@/server/mutation-history";

// GET takes no body and returns { rows: Product[] } for browser-side processing.
export async function GET() {
  await connection();
  try {
    return Response.json({ rows: listProducts() }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return productsUnavailable(error);
  }

}

export async function POST(request) {
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: "Send valid history JSON." }, { status: 400 }); }
  return replayHistoryResponse(body?.history, {
    get: (token) => productHistory().get("products", token),
    replay: (token, direction) => productHistory().replay("products", token, direction),
  }, { editing: true, bulkEdit: false, creation: true, deletion: true });
}
