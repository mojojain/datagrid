import { deleteProducts, productHistory, productsUnavailable } from "../store.js";

// DELETE accepts { ids: ["SKU-1"] } and returns { deletedIds: ["SKU-1"] }.
export async function DELETE(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Send a valid JSON deletion." }, { status: 400 });
  }

  const ids = body?.ids;
  if (!Array.isArray(ids) || !ids.length || new Set(ids).size !== ids.length ||
      !ids.every((id) => typeof id === "string" && id.trim())) {
    return Response.json({ error: "Send a nonempty array of unique product IDs." }, { status: 400 });
  }
  try {
    if (!deleteProducts(ids)) return Response.json({ error: "Product not found." }, { status: 404 });
    return Response.json({ deletedIds: ids }, { headers: { "X-Grid-History": productHistory().token } });
  } catch (error) {
    return productsUnavailable(error);
  }
}
