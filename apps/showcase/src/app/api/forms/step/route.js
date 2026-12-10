import { createSchemaUtils } from "@rjsf/utils";
import validator from "@rjsf/validator-ajv8";
import { prepareFormConfig } from "@datagrid/dynamic-form/config";
import { examples } from "@/components/FormsPlayground/examples";

const config = examples.find((entry) => entry.id === "onboarding").config;
const { schema } = prepareFormConfig(config);
const utils = createSchemaUtils(validator, schema);
const headers = { "Cache-Control": "no-store" };

function fieldErrors(node, path = []) {
  const result = {};
  if (node.__errors?.length) {
    const pointer = path.length ? `/${path.map((part) => part.replace(/~/g, "~0").replace(/\//g, "~1")).join("/")}` : "";
    result[pointer] = node.__errors;
  }
  for (const [name, child] of Object.entries(node)) {
    if (name !== "__errors" && child && typeof child === "object") Object.assign(result, fieldErrors(child, [...path, name]));
  }
  return result;
}

export async function POST(request) {
  let input;
  try { input = await request.json(); } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    return Response.json({ error: "Send valid JSON." }, { status: 400, headers });
  }
  if (!input || typeof input !== "object" || Array.isArray(input) ||
      !["personal", "employment", "equipment"].includes(input.step) ||
      typeof input.idempotencyKey !== "string" || !input.idempotencyKey.trim()) {
    return Response.json({ error: "Provide a known step and an idempotency key." }, { status: 400, headers });
  }
  const section = utils.retrieveSchema({ ...schema.properties[input.step], additionalProperties: false }, input.values);
  const result = validator.validateFormData(input.values, section);
  if (result.errors.length) {
    return Response.json({ error: "Review this step's values.", fieldErrors: fieldErrors(result.errorSchema) }, { status: 422, headers });
  }
  if (input.step === "personal" && input.values.name.toLowerCase() === "reject") {
    return Response.json({ error: "The demo rejected the personal step.", fieldErrors: { "/name": "Choose a different demo name." } },
      { status: 422, headers });
  }
  return Response.json({ success: true, step: input.step }, { headers });
}
