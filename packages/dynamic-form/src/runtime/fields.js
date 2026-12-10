import { createErrorHandler, createSchemaUtils, getUiOptions, mergeObjects, toPath } from "@rjsf/utils";
import { isValidPhoneNumber } from "libphonenumber-js";

const forbidden = new Set(["__proto__", "prototype", "constructor"]);
export const isEmpty = (value) => value === undefined || value === null || value === "";
export const fieldPointer = (path) => `/${path.map((part) => String(part).replace(/~/g, "~0").replace(/\//g, "~1")).join("/")}`;
const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);

export function referencePath(reference, current = []) {
  if (typeof reference !== "string" || !/^(\.\/|\/)/.test(reference) || /~(?![01])/.test(reference)) {
    throw new RangeError("Field references must be JSON pointers or sibling references starting with ./.");
  }
  const relative = reference.startsWith("./");
  const parts = reference.slice(relative ? 2 : 1).split("/").map((part) => part.replace(/~1/g, "/").replace(/~0/g, "~"));
  if (parts.some((part) => !part || forbidden.has(part))) throw new RangeError("Invalid field-reference path.");
  return relative ? [...current.slice(0, -1), ...parts] : parts;
}

export function readValue(values, path) {
  let node = values;
  for (const part of path) {
    if (node == null || !Object.hasOwn(node, part)) return undefined;
    node = node[part];
  }
  return node;
}

export function writeValue(values, path, value) {
  if (!path.length) return value;
  const [part, ...rest] = path;
  if (forbidden.has(String(part))) throw new RangeError("Invalid value path.");
  if (value === undefined && (values == null || !Object.hasOwn(values, part))) return values;
  const result = Array.isArray(values) ? [...values] : { ...values };
  if (!rest.length && value === undefined) delete result[part];
  else result[part] = rest.length ? writeValue(values?.[part], rest, value) : value;
  return result;
}

export function conditionReferences(condition) {
  if (condition.all) return condition.all.flatMap(conditionReferences);
  if (condition.any) return condition.any.flatMap(conditionReferences);
  if (condition.not) return conditionReferences(condition.not);
  return [condition.field];
}

export function matchesCondition(condition, values, path) {
  if (!condition) return true;
  if (condition.all) return condition.all.every((entry) => matchesCondition(entry, values, path));
  if (condition.any) return condition.any.some((entry) => matchesCondition(entry, values, path));
  if (condition.not) return !matchesCondition(condition.not, values, path);
  const actual = readValue(values, referencePath(condition.field, path));
  switch (condition.operator) {
    case "equals": return same(actual, condition.value);
    case "notEquals": return !same(actual, condition.value);
    case "in": return condition.value.some((entry) => same(entry, actual));
    case "notIn": return !condition.value.some((entry) => same(entry, actual));
    case "empty": return isEmpty(actual);
    case "notEmpty": return !isEmpty(actual);
    default: throw new RangeError(`Unsupported condition operator: ${condition.operator}.`);
  }
}

export function parameterReferences(spec = {}) {
  return Object.values(spec.params ?? {}).flatMap((value) =>
    value && typeof value === "object" && Object.hasOwn(value, "field") ? [value.field] : []);
}

export function resolveParameters(spec = {}, values, path) {
  let ready = true;
  const params = Object.fromEntries(Object.entries(spec.params ?? {}).map(([key, value]) => {
    if (value && typeof value === "object" && Object.hasOwn(value, "field")) {
      const resolved = readValue(values, referencePath(value.field, path));
      if (isEmpty(resolved)) ready = false;
      return [key, resolved];
    }
    return [key, value];
  }));
  return { params, ready };
}

export function validateFieldFeatures(node, location) {
  function inspect(condition) {
    if (condition.all || condition.any) {
      (condition.all ?? condition.any).forEach(inspect);
      return;
    }
    if (condition.not) return inspect(condition.not);
    referencePath(condition.field);
    if (!["empty", "notEmpty"].includes(condition.operator) && !Object.hasOwn(condition, "value")) {
      throw new RangeError(`Condition at ${location} requires a value.`);
    }
    if (["in", "notIn"].includes(condition.operator) && !Array.isArray(condition.value)) {
      throw new RangeError(`Condition at ${location} requires an array value.`);
    }
  }
  if (node.visibleWhen) inspect(node.visibleWhen);
  if (node.requiredWhen) inspect(node.requiredWhen);
  if (node.matchesField) referencePath(node.matchesField);
  for (const spec of [node.dataSource, node.onSubmit, ...(node.validators ?? [])].filter(Boolean)) {
    for (const parameter of Object.values(spec.params ?? {})) {
      if (parameter && typeof parameter === "object" && Object.hasOwn(parameter, "field") &&
          Object.keys(parameter).length !== 1) throw new RangeError("A field parameter must contain only its field reference.");
    }
    for (const reference of parameterReferences(spec)) referencePath(reference);
  }
  if (["phone", "identifier", "autocomplete"].includes(node.widget) && node.type !== "string") {
    throw new RangeError(`${node.widget} at ${location} requires type: string.`);
  }
  if (["autocomplete", "remoteSelect"].includes(node.widget) && !node.dataSource) throw new RangeError("This widget requires a dataSource.");
  if (node.dataSource && (!["string", "number", "integer", "boolean"].includes(node.type) ||
      node.widget && !["select", "remoteSelect", "autocomplete"].includes(node.widget))) {
    throw new RangeError("dataSource supports scalar select and autocomplete fields.");
  }
  if (node.widget === "identifier") {
    const mask = node.mask ?? "#### #### ####";
    const length = (mask.match(/#/g) ?? []).length;
    if (!/^[# ()-]+$/.test(mask) || length < 1 || length > 64 ||
        node.visibleDigits !== undefined && node.visibleDigits > length ||
        node.minLength !== undefined && node.minLength !== length ||
        node.maxLength !== undefined && node.maxLength !== length) {
      throw new RangeError(`Invalid identifier mask or length at ${location}.`);
    }
  }
}

export function resolveFormModel(schema, uiSchema, values, validator) {
  const utils = createSchemaUtils(validator, schema);
  const fields = [];
  function visit(node, ui, path, parentActive, required, references) {
    if (!node || typeof node !== "object") return;
    const inherited = node.$ref ? uiSchema["ui:definitions"]?.[node.$ref] : undefined;
    const presentation = mergeObjects(inherited ?? {}, ui ?? {});
    const options = getUiOptions(presentation);
    if (path.some((part) => typeof part === "number") && options.visibleWhen && options.whenInactive !== "clear") {
      throw new RangeError("Conditional repeated fields require whenInactive: clear.");
    }
    const active = parentActive && matchesCondition(options.visibleWhen, values, path);
    const value = readValue(values, path);
    const resolved = utils.retrieveSchema(node, value);
    if (path.length) fields.push({
      path, pointer: fieldPointer(path), options, schema: resolved, active,
      baseRequired: required,
      required: options.requiredWhen ? matchesCondition(options.requiredWhen, values, path) : required,
    });
    if (node.$ref && references.has(node.$ref) && value === undefined) return;
    const nextRefs = new Set(references);
    if (node.$ref) nextRefs.add(node.$ref);
    for (const [name, property] of Object.entries(resolved.properties ?? {})) {
      visit(property, presentation[name], [...path, name], active, resolved.required?.includes(name) === true, nextRefs);
    }
    if (Array.isArray(value) && resolved.items) value.forEach((item, index) => {
      const itemSchema = Array.isArray(resolved.items) ? resolved.items[index] ?? resolved.additionalItems : resolved.items;
      const itemUi = Array.isArray(presentation.items) ? presentation.items[index] : presentation.items;
      visit(itemSchema, itemUi, [...path, index], active, false, nextRefs);
    });
  }
  visit(schema, uiSchema, [], true, false, new Set());
  const byPointer = new Map(fields.map((field) => [field.pointer, field]));
  const dependencies = new Map();
  for (const field of fields) {
    const refs = [
      ...parameterReferences(field.options.dataSource),
      ...parameterReferences(field.options.onSubmit),
      ...(field.options.validators ?? []).flatMap(parameterReferences),
      ...(field.options.matchesField ? [field.options.matchesField] : []),
      ...(field.options.visibleWhen ? conditionReferences(field.options.visibleWhen) : []),
      ...(field.options.requiredWhen ? conditionReferences(field.options.requiredWhen) : []),
    ];
    for (const ref of refs) {
      const target = fieldPointer(referencePath(ref, field.path));
      if (!byPointer.has(target)) throw new RangeError(`Unknown field reference ${ref} for ${field.pointer}.`);
    }
    dependencies.set(field.pointer, [
      ...parameterReferences(field.options.dataSource).map((ref) => fieldPointer(referencePath(ref, field.path))),
      ...(field.options.visibleWhen ? conditionReferences(field.options.visibleWhen).map((ref) =>
        fieldPointer(referencePath(ref, field.path))) : []),
      ...(field.path.length > 1 ? [fieldPointer(field.path.slice(0, -1))].filter((pointer) => byPointer.has(pointer)) : []),
    ]);
  }
  const visited = new Set();
  const visiting = new Set();
  function checkCycle(pointer) {
    if (visited.has(pointer)) return;
    if (visiting.has(pointer)) throw new RangeError(`Cyclic form dependencies at ${pointer}.`);
    visiting.add(pointer);
    for (const dependency of dependencies.get(pointer) ?? []) checkCycle(dependency);
    visiting.delete(pointer);
    visited.add(pointer);
  }
  for (const pointer of dependencies.keys()) checkCycle(pointer);
  return { fields, byPointer };
}

export function projectFormValues(values, model, submission = false) {
  let result = structuredClone(values ?? {});
  const omitted = model.fields.filter((field) => !field.active || submission && field.options.submit === false)
    .sort((left, right) => right.path.length - left.path.length);
  for (const field of omitted) result = writeValue(result, field.path, undefined);
  return submission ? cleanSubmissionValues(result) : result;
}

export function cleanSubmissionValues(value) {
  if (value === null || typeof value === "string" || typeof value === "boolean") return value;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (Array.isArray(value)) return value.map((item) => {
    if (item === undefined) throw new TypeError("Fill or remove unset array items before submitting.");
    return cleanSubmissionValues(item);
  });
  if (value && typeof value === "object" && [Object.prototype, null].includes(Object.getPrototypeOf(value))) {
    return Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined)
      .map(([name, item]) => [name, cleanSubmissionValues(item)]));
  }
  throw new TypeError("Submitted values must contain JSON values and finite numbers only.");
}

export function restoreInactiveValues(next, previous, model) {
  let result = next;
  const inactive = model.fields.filter((entry) => !entry.active).sort((a, b) => a.path.length - b.path.length);
  for (const field of inactive) {
    const clearedByParent = inactive.some((parent) => parent.path.length < field.path.length &&
      parent.options.whenInactive === "clear" && parent.path.every((part, index) => part === field.path[index]));
    if (field.options.whenInactive !== "clear" && !clearedByParent) {
      const old = readValue(previous, field.path);
      if (old !== undefined) result = writeValue(result, field.path, old);
    }
  }
  return result;
}

export function clearInactiveValues(values, model) {
  let result = values;
  for (const field of model.fields) if (!field.active && field.options.whenInactive === "clear") {
    result = writeValue(result, field.path, undefined);
  }
  return result;
}

export function resolveFormView(schema, uiSchema, values, validator) {
  let visible = values ?? {};
  let model = resolveFormModel(schema, uiSchema, visible, validator);
  for (let pass = 0; pass <= model.fields.length + 1; pass++) {
    const next = projectFormValues(values, model);
    if (same(visible, next)) return { ...model, values: next };
    visible = next;
    model = resolveFormModel(schema, uiSchema, visible, validator);
  }
  throw new RangeError("Form visibility conditions do not converge.");
}

export function resetDependentValues(previous, next, model, changedPath) {
  let result = next;
  const changedPaths = [changedPath];
  for (let pass = 0; pass < model.fields.length; pass++) {
    let changed = false;
    for (const field of model.fields) {
      if (!field.options.dataSource || field.options.resetOnDependencyChange === false) continue;
      const refs = parameterReferences(field.options.dataSource);
      if (refs.some((ref) => {
        const path = referencePath(ref, field.path);
        const affected = changedPaths.some((changed) => changed.every((part, index) => String(part) === String(path[index])) ||
          path.every((part, index) => String(part) === String(changed[index])));
        return affected && !same(readValue(previous, path), readValue(result, path));
      }) && readValue(result, field.path) !== undefined) {
        result = writeValue(result, field.path, undefined);
        changedPaths.push(field.path);
        changed = true;
      }
    }
    if (!changed) break;
  }
  return result;
}

export function validationPath(error) {
  const path = toPath(error.property ?? "");
  const missing = error.name === "required" ? error.params?.missingProperty : undefined;
  if (missing && path.at(-1) !== missing) path.push(missing);
  return path;
}

export function filterFieldErrors(errors, model) {
  return errors.filter((error) => {
    const path = validationPath(error);
    if (model.fields.some((field) => !field.active && field.path.every((part, index) => String(part) === String(path[index])))) return false;
    return error.name !== "required" || model.byPointer.get(fieldPointer(path))?.required !== false;
  });
}

export function synchronousFieldErrors(values, model, labels) {
  const result = {};
  for (const field of model.fields.filter((entry) => entry.active)) {
    const value = readValue(values, field.path);
    let message;
    if (field.options.requiredWhen && field.required && !field.baseRequired && isEmpty(value)) {
      message = labels.required(field.schema.title ?? field.path.at(-1));
    }
    else if (!isEmpty(value) && field.options.matchesField &&
        value !== readValue(values, referencePath(field.options.matchesField, field.path))) message = labels.mismatch;
    else if (!isEmpty(value) && field.options.widget === "phone" &&
        (typeof value !== "string" || !isValidPhoneNumber(value))) message = labels.invalidPhone;
    if (message) result[field.pointer] = message;
  }
  return result;
}

export function appendFieldErrors(handler, fieldErrors) {
  for (const [pointer, message] of Object.entries(fieldErrors)) {
    let node = handler;
    for (const part of referencePath(pointer)) {
      if (!node[part]) node[part] = createErrorHandler(undefined);
      node = node[part];
    }
    node.addError(message);
  }
  return handler;
}

export function redactFormValues(values, model) {
  let result = structuredClone(values ?? {});
  const redacted = [];
  for (const field of model.fields) {
    if (redacted.some((path) => path.every((part, index) => part === field.path[index]))) continue;
    if (readValue(result, field.path) !== undefined &&
        (field.options.sensitive || field.options.inputType === "password" || ["password", "identifier"].includes(field.options.widget))) {
      result = writeValue(result, field.path, "[redacted]");
      redacted.push(field.path);
    }
  }
  return result;
}
