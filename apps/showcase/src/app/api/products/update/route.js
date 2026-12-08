import { categories, productHistory, productsUnavailable, updateProduct } from "../store.js";

// Check the value against the editable field's type and limits.
function validValue(field, value) {
  if (field === "name") return typeof value === "string" && value.trim().length > 0 && value.length <= 100;
  if (field === "category") return categories.includes(value);
  return (field === "price" || field === "stock") && Number.isFinite(value) && value >= 0;
}

// PATCH accepts { id: "SKU-1", field: "price", value: 12.5 } and returns { record: Product }.
export async function PATCH(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Send a valid JSON update." }, { status: 400 });
  }

  const { id, field, value } = body ?? {};
  if (typeof id !== "string" || !id.trim() || Object.hasOwn(body, "ids") || !validValue(field, value)) {
    return Response.json({ error: "Send one product ID, an editable field, and a valid value." }, { status: 400 });
  }
  try {
    const record = updateProduct(id, field, value);
    if (!record) return Response.json({ error: "Product not found." }, { status: 404 });
    return Response.json({ record }, { headers: { "X-Grid-History": productHistory().token } });
  } catch (error) {
    return productsUnavailable(error);
  }
}
