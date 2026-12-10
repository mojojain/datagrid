import { isEmpty, readValue, resolveParameters } from "./fields.js";

export function normalizeOptions(payload) {
  const items = Array.isArray(payload) ? payload : payload?.items;
  if (!Array.isArray(items) || items.length > 1000 ||
      !Array.isArray(payload) && payload?.nextCursor != null) {
    throw new TypeError("Options must be a complete array of at most 1000 items; use bounded autocomplete searches for larger catalogs.");
  }
  const keys = new Set();
  return items.map((item) => {
    if (!item || typeof item.label !== "string" || !item.label.trim() ||
        !["string", "number", "boolean"].includes(typeof item.value) ||
        typeof item.value === "string" && !item.value ||
        typeof item.value === "number" && !Number.isFinite(item.value) ||
        item.disabled !== undefined && typeof item.disabled !== "boolean") {
      throw new TypeError("Each option requires a scalar value, a label, and an optional disabled boolean.");
    }
    const key = JSON.stringify([typeof item.value, item.value]);
    if (keys.has(key)) throw new TypeError("Option values must be unique.");
    keys.add(key);
    return { value: item.value, label: item.label, disabled: item.disabled === true };
  });
}

export function createFieldServices(providers = {}, locale, context) {
  const cache = new Map();
  async function requestOptions(source, params, { signal, query = "", selectedValue } = {}) {
    if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
    const key = JSON.stringify({ source, params, query, selectedValue });
    const cached = cache.get(key);
    if (cached && cached.expiresAt > Date.now()) return cached.items;
    const provider = source.items ?? providers.options?.[source.name];
    if (!provider) throw new RangeError(`No options provider is registered as ${source.name}.`);
    const payload = typeof provider === "function"
      ? await provider({ params, query, selectedValue, signal, locale, context }) : provider;
    if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
    const items = normalizeOptions(payload);
    const lifetime = source.cacheMs ?? 30000;
    if (lifetime > 0) {
      if (cache.size >= 100) cache.delete(cache.keys().next().value);
      cache.set(key, { items, expiresAt: Date.now() + lifetime });
    }
    return items;
  }

  function loadOptions(source, values, path, options) {
    const { params, ready } = resolveParameters(source, values, path);
    return ready ? requestOptions(source, params, options) : Promise.resolve([]);
  }

  async function checkValue(specs, value, parameters, signal, labels) {
    if (isEmpty(value)) return null;
    for (const [index, spec] of specs.entries()) {
      const provider = providers.validators?.[spec.name];
      if (typeof provider !== "function") throw new RangeError(`No validator is registered as ${spec.name}.`);
      const { params, ready } = parameters[index];
      if (!ready) return labels.dependencies;
      const result = await provider({ value, params, signal, locale, context });
      if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
      if (!result || typeof result.valid !== "boolean" ||
          result.message !== undefined && typeof result.message !== "string") {
        throw new TypeError(`Validator ${spec.name} must return { valid, message? }.`);
      }
      if (!result.valid) return result.message || labels.invalidValue;
    }
    return null;
  }

  function checkField(field, values, signal, labels) {
    const specs = field.options.validators ?? [];
    return checkValue(specs, readValue(values, field.path),
      specs.map((spec) => resolveParameters(spec, values, field.path)), signal, labels);
  }

  async function validateFields(model, values, signal, labels, roots) {
    const errors = {};
    await Promise.all(model.fields.filter((field) =>
      field.active && (!roots || roots.includes(String(field.path[0])))).map(async (field) => {
      const value = readValue(values, field.path);
      if (isEmpty(value)) return;
      try {
        const failure = await checkField(field, values, signal, labels);
        if (failure) { errors[field.pointer] = failure; return; }
        const source = field.options.dataSource;
        if (source && field.options.freeText !== true) {
          if (!resolveParameters(source, values, field.path).ready) {
            errors[field.pointer] = labels.dependencies;
            return;
          }
          const items = await loadOptions(source, values, field.path, {
            signal, selectedValue: field.options.widget === "autocomplete" ? value : undefined,
          });
          if (!items.some((item) => Object.is(item.value, value) && !item.disabled)) errors[field.pointer] = labels.invalidOption;
        }
      } catch (error) {
        if (signal.aborted) throw error;
        errors[field.pointer] = error instanceof Error && error.message ? error.message : labels.checkFailed;
      }
    }));
    return errors;
  }
  async function runAction(action, values, params, stepId, idempotencyKey, signal, labels) {
    if (signal.aborted) throw new DOMException("Aborted", "AbortError");
    const provider = Object.hasOwn(providers.actions ?? {}, action.api) ? providers.actions[action.api] : undefined;
    if (typeof provider !== "function") throw new RangeError(`No action provider is registered as ${action.api}.`);
    const result = await provider({ values: structuredClone(values), params: structuredClone(params),
      stepId, idempotencyKey, signal, locale, context });
    if (signal.aborted) throw new DOMException("Aborted", "AbortError");
    if (!result || typeof result.success !== "boolean") {
      throw new TypeError(`Action ${action.api} must return { success: boolean }.`);
    }
    if (!result.success) throw new Error(typeof result.message === "string" && result.message ? result.message : labels.failed);
    return result;
  }
  return { loadOptions, requestOptions, checkField, checkValue, validateFields, runAction };
}
