import { validateFieldFeatures } from "../runtime/fields.js";

const object = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const pointerPart = (value) => value.replace(/~/g, "~0").replace(/\//g, "~1");
const presentationOptions = {
  width: ["gridWidth", "number"],
  placeholder: ["placeholder", "string"],
  widget: ["widget", "string"],
  help: ["help", "string"],
  autocomplete: ["autocomplete", "string"],
  autofocus: ["autofocus", "boolean"],
  disabled: ["disabled", "boolean"],
  rows: ["rows", "number"],
  inline: ["inline", "boolean"],
  inputType: ["inputType", "string"],
  accept: ["accept", "string"],
  addable: ["addable", "boolean"],
  removable: ["removable", "boolean"],
  orderable: ["orderable", "boolean"],
  copyable: ["copyable", "boolean"],
  visibleWhen: ["visibleWhen", "object"],
  requiredWhen: ["requiredWhen", "object"],
  whenInactive: ["whenInactive", "string"],
  dataSource: ["dataSource", "object"],
  validators: ["validators", "array"],
  matchesField: ["matchesField", "string"],
  resetOnDependencyChange: ["resetOnDependencyChange", "boolean"],
  freeText: ["freeText", "boolean"],
  leadingIcon: ["leadingIcon", "string"],
  trailingIcon: ["trailingIcon", "string"],
  mask: ["mask", "string"],
  maskOnBlur: ["maskOnBlur", "boolean"],
  visibleDigits: ["visibleDigits", "number"],
  defaultCountry: ["defaultCountry", "string"],
  units: ["units", "array"],
  defaultUnit: ["defaultUnit", "string"],
  hidden: ["hidden", "boolean"],
  sensitive: ["sensitive", "boolean"],
  submit: ["submit", "boolean"],
  onSubmit: ["onSubmit", "object"],
};

export function normalizeFieldOptions(config) {
  // Reused field objects must normalize independently.
  const schema = JSON.parse(JSON.stringify(config.schema));
  const rootUi = {};
  const assigned = new Map();

  function childUi(ui, key) {
    if (ui[key] !== undefined && !object(ui[key])) throw new RangeError(`UI schema for ${key} must be an object.`);
    ui[key] = { ...ui[key] };
    return ui[key];
  }

  function remember(path, key, value) {
    const identity = JSON.stringify([path, key]);
    if (assigned.has(identity) && JSON.stringify(assigned.get(identity)) !== JSON.stringify(value)) {
      throw new RangeError(`Use one ${key} for field ${path.join(".")}; conditional branches cannot define conflicting presentation.`);
    }
    assigned.set(identity, value);
  }

  function walk(node, ui, schemaPath, fieldPath, repeated = false, itemRoot = false) {
    if (!object(node)) return;
    if (Object.hasOwn(node, "stepper")) {
      if (schemaPath !== "#") throw new RangeError("stepper belongs directly on schema.");
      delete node.stepper;
    }
    if (node.onSubmit && fieldPath.length !== 1) {
      throw new RangeError("Section onSubmit settings belong on a top-level step property.");
    }
    validateFieldFeatures(node, schemaPath);
    if (itemRoot && (node.visibleWhen || node.requiredWhen || node.submit === false)) {
      throw new RangeError("Put visibility, required and submission settings on named properties or the whole array.");
    }
    if (repeated && node.visibleWhen && node.whenInactive !== "clear") {
      throw new RangeError("Conditional fields inside repeated items require whenInactive: clear to avoid retaining answers against a different row.");
    }
    const widget = node.widget;
    if (widget === "identifier") {
      const length = ((node.mask ?? "#### #### ####").match(/#/g) ?? []).length;
      node.minLength = length;
      node.maxLength = length;
    }
    if (widget === "measurement") {
      if (node.type !== "object" || Object.keys(node.properties ?? {}).some((key) => !["value", "unit"].includes(key))) {
        throw new RangeError("Measurement fields require an object with value and unit properties.");
      }
      const units = node.units ?? node.properties?.unit?.enum ?? ["px", "cm", "m"];
      if (!Array.isArray(units) || !units.length || !units.every((unit) => typeof unit === "string" && unit.trim()) ||
          new Set(units).size !== units.length || node.defaultUnit !== undefined && !units.includes(node.defaultUnit) ||
          node.units && node.properties?.unit?.enum && JSON.stringify(node.units) !== JSON.stringify(node.properties.unit.enum)) {
        throw new RangeError(`Invalid measurement units at ${schemaPath}.`);
      }
      node.properties = {
        value: { type: "number", ...node.properties?.value },
        unit: { type: "string", enum: units, ...node.properties?.unit },
      };
      if (!["number", "integer"].includes(node.properties.value.type) || node.properties.unit.type !== "string") {
        throw new RangeError("Measurement value must be numeric and unit must be a string.");
      }
      node.required = [...new Set([...(node.required ?? []), "value", "unit"])];
      node.additionalProperties ??= false;
      ui["ui:field"] = "MeasurementField";
      ui["ui:options"] = { units, defaultUnit: node.defaultUnit ?? units[0] };
    }
    if (node.required !== undefined && !Array.isArray(node.required)) {
      throw new RangeError(`Boolean required belongs on a named property, not ${schemaPath}.`);
    }
    if (Object.keys(node).some((key) => key.startsWith("ui:"))) {
      throw new RangeError(`Use direct field settings such as widget, help and placeholder at ${schemaPath}, not ui: keys.`);
    }
    for (const [name, [option, type]] of Object.entries(presentationOptions)) {
      if (!Object.hasOwn(node, name)) continue;
      const value = node[name];
      if ((type === "array" ? !Array.isArray(value) : type === "object" ? !object(value) : typeof value !== type) ||
          name === "width" && (!Number.isInteger(value) || value < 1 || value > 12) ||
          name === "rows" && (!Number.isInteger(value) || value < 1) ||
          (name === "widget" || name === "inputType") && !value.trim()) {
        throw new RangeError(`Invalid ${name} setting at ${schemaPath}.`);
      }
      remember(fieldPath, name, value);
      if (name !== "disabled" || value) {
        ui["ui:options"] = { ...ui["ui:options"], [option]: value };
      }
      delete node[name];
    }
    if (ui["ui:options"]?.dataSource && (!widget || widget === "select")) {
      ui["ui:options"].widget = "remoteSelect";
    }
    if (["password", "identifier"].includes(widget)) {
      ui["ui:options"] = { ...ui["ui:options"], sensitive: true };
    }
    if (ui["ui:options"]?.hidden) ui["ui:options"].widget = "hidden";
    for (const [name, field] of Object.entries(node.properties ?? {})) {
      if (object(field) && typeof field.required === "boolean") {
        const required = node.required ?? [];
        node.required = field.required
          ? required.includes(name) ? required : [...required, name]
          : required.filter((entry) => entry !== name);
        delete field.required;
      }
      walk(field, childUi(ui, name), `${schemaPath}/properties/${pointerPart(name)}`, [...fieldPath, name], repeated);
    }
    if (Array.isArray(node.items)) {
      const current = ui.items;
      ui.items = node.items.map((item, index) => {
        const itemUi = { ...(Array.isArray(current) ? current[index] : current) };
        walk(item, itemUi, `${schemaPath}/items/${index}`, [...fieldPath, "items", index], true, true);
        return itemUi;
      });
    } else if (object(node.items)) {
      walk(node.items, childUi(ui, "items"), `${schemaPath}/items`, [...fieldPath, "items"], true, true);
    }
    for (const key of ["if", "then", "else", "not"]) {
      if (object(node[key])) walk(node[key], ui, `${schemaPath}/${key}`, fieldPath, repeated);
    }
    for (const key of ["allOf", "anyOf", "oneOf"]) {
      node[key]?.forEach((branch, index) => walk(branch, ui, `${schemaPath}/${key}/${index}`, fieldPath, repeated));
    }
    for (const [name, dependency] of Object.entries(node.dependencies ?? {})) {
      walk(dependency, ui, `${schemaPath}/dependencies/${pointerPart(name)}`, fieldPath, repeated);
    }
    for (const key of ["definitions", "$defs"]) {
      for (const [name, definition] of Object.entries(node[key] ?? {})) {
        const reference = `${schemaPath}/${key}/${pointerPart(name)}`;
        rootUi["ui:definitions"] = { ...rootUi["ui:definitions"] };
        walk(definition, childUi(rootUi["ui:definitions"], reference), reference, ["definition", reference]);
      }
    }
    for (const key of ["additionalProperties", "additionalItems", "contains", "propertyNames"]) {
      if (object(node[key])) walk(node[key], childUi(ui, key), `${schemaPath}/${key}`, [...fieldPath, key],
        repeated || key === "additionalItems", key === "additionalItems");
    }
    for (const [name, field] of Object.entries(node.patternProperties ?? {})) {
      walk(field, childUi(ui, name), `${schemaPath}/patternProperties/${pointerPart(name)}`, [...fieldPath, name], repeated);
    }
  }

  walk(schema, rootUi, "#", []);
  return { schema, uiSchema: rootUi };
}

