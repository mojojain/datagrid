import Ajv from "ajv";
import { customizeValidator } from "@rjsf/validator-ajv8";
import { createSchemaUtils, getUiOptions } from "@rjsf/utils";
import schema from "./form.schema.json";
import defaults from "./defaults.json";
import { normalizeFieldOptions } from "./field-options.js";

const ajv = new Ajv({ allErrors: true });
const validate = ajv.compile(schema);

function inspectJson(value, ancestors = new Set()) {
  if (value === null || typeof value === "string" || typeof value === "boolean" ||
      typeof value === "number" && Number.isFinite(value)) return;
  if (!value || typeof value !== "object" || ancestors.has(value) ||
      !Array.isArray(value) && ![Object.prototype, null].includes(Object.getPrototypeOf(value))) {
    throw new TypeError("Form configuration must contain JSON values only. Pass functions through component props.");
  }
  ancestors.add(value);
  for (const [key, child] of Object.entries(value)) {
    if (["__proto__", "prototype", "constructor"].includes(key)) throw new TypeError(`Unsupported configuration key: ${key}.`);
    inspectJson(child, ancestors);
  }
  ancestors.delete(value);
}

function inspectSchema(node) {
  if (!node || typeof node !== "object") return;
  if (node.$ref !== undefined && (typeof node.$ref !== "string" || !node.$ref.startsWith("#"))) {
    throw new RangeError("Form schemas support local references only.");
  }
  if (node.$schema !== undefined && !["http://json-schema.org/draft-07/schema#", "https://json-schema.org/draft-07/schema"].includes(node.$schema)) {
    throw new RangeError("Use JSON Schema Draft 7.");
  }
  for (const key of ["properties", "patternProperties", "definitions", "$defs", "dependencies"]) {
    if (node[key] && typeof node[key] === "object") Object.values(node[key]).forEach(inspectSchema);
  }
  for (const key of ["items", "additionalItems", "additionalProperties", "contains", "propertyNames", "not", "if", "then", "else"]) {
    if (Array.isArray(node[key])) node[key].forEach(inspectSchema);
    else inspectSchema(node[key]);
  }
  for (const key of ["allOf", "anyOf", "oneOf"]) node[key]?.forEach(inspectSchema);
}

export function prepareFormConfig(value) {
  inspectJson(value);
  if (value?.uiSchema !== undefined) throw new RangeError("Move uiSchema settings into each field under schema.properties.");
  if (value?.layout?.columns !== undefined) throw new RangeError("Use per-field width (1-12), not layout.columns.");
  if (!validate(value)) throw new RangeError(ajv.errorsText(validate.errors, { separator: "; " }));
  const source = normalizeFieldOptions(value);
  inspectSchema(source.schema);
  if (!ajv.validateSchema(source.schema)) throw new RangeError(ajv.errorsText(ajv.errors, { separator: "; " }));
  const validator = customizeValidator();
  const { validationError } = validator.rawValidation(source.schema, {});
  if (validationError) throw new RangeError(validationError.message);
  const config = { ...defaults, ...value };
  for (const key of ["layout", "appearance", "validation", "behavior", "actions"]) {
    config[key] = { ...defaults[key], ...value[key] };
  }
  if (config.locale !== undefined) new Intl.Locale(config.locale);
  let steps = config.steps;
  if (config.schema.stepper !== undefined && config.steps.length) {
    throw new RangeError("Use schema.stepper or the legacy steps array, not both.");
  }
  if (config.schema.stepper === true) {
    const utils = createSchemaUtils(validator, source.schema);
    steps = Object.entries(source.schema.properties).map(([id, field]) => {
      const section = utils.retrieveSchema(field, undefined);
      if ((section.type !== "object" && section.type !== undefined) || !section.properties) {
        throw new RangeError(`Stepper section "${id}" must be an object with properties.`);
      }
      const options = getUiOptions(source.uiSchema[id]);
      if (options.visibleWhen) throw new RangeError("Keep step sections stable; put visibleWhen on fields inside a section.");
      return {
        id, title: section.title ?? id, description: section.description, fields: [id],
        onSubmit: options.onSubmit,
      };
    });
  } else if (config.schema.stepper !== false && Object.values(config.schema.properties).some((field) => field?.onSubmit)) {
    throw new RangeError("Section onSubmit requires schema.stepper: true.");
  }
  if (steps.length) {
    const properties = Object.keys(config.schema.properties);
    const fields = steps.flatMap((step) => step.fields);
    if (new Set(steps.map((step) => step.id)).size !== steps.length ||
        new Set(fields).size !== fields.length || fields.length !== properties.length ||
        fields.some((field) => !properties.includes(field))) {
      throw new RangeError("Wizard steps must have unique IDs and include every top-level property exactly once.");
    }
    if (config.validation.mode !== "submit") throw new RangeError("Wizards use validation.mode: submit; Next validates the current step.");
    if (config.schema.dependencies || config.schema.if || config.schema.allOf || config.schema.oneOf || config.schema.anyOf) {
      throw new RangeError("Put wizard conditional schemas inside a top-level object assigned to a step.");
    }
  }
  return { config, schema: source.schema, uiSchema: source.uiSchema, steps };
}

export function readFormConfig(value) {
  return prepareFormConfig(value).config;
}

export class FormSubmissionError extends Error {
  constructor(message, fieldErrors = {}) {
    super(message);
    this.name = "FormSubmissionError";
    this.fieldErrors = fieldErrors;
    this.errorSchema = fieldErrorsToSchema(fieldErrors);
  }
}

export function fieldErrorsToSchema(fieldErrors) {
  const result = {};
  for (const [pointer, value] of Object.entries(fieldErrors)) {
    const messages = Array.isArray(value) ? value : [value];
    if ((!pointer.startsWith("/") && pointer !== "") || !messages.length ||
        !messages.every((message) => typeof message === "string" && message.trim())) {
      throw new TypeError("Field errors must map JSON pointers to nonempty error messages.");
    }
    const path = pointer === "" ? [] : pointer.slice(1).split("/").map((part) => part.replace(/~1/g, "/").replace(/~0/g, "~"));
    let node = result;
    for (const part of path) {
      if (["__proto__", "constructor", "prototype", "__errors"].includes(part)) throw new TypeError("Unsupported field-error path.");
      if (!Object.hasOwn(node, part)) node[part] = {};
      node = node[part];
    }
    node.__errors = [...(node.__errors ?? []), ...messages];
  }
  return result;
}
