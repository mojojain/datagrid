"use client";

import { createContext, useContext, useEffect, useMemo, useReducer, useState } from "react";
import { isEmpty, readValue, resolveParameters } from "../../runtime/fields.js";

export const FieldContext = createContext(null);

export function useFieldContext() {
  const context = useContext(FieldContext);
  if (!context) throw new Error("Form inputs require a field runtime context.");
  return context;
}

export function useFieldOptions(query = "", selectedValue, enabled = true) {
  const { field, runtime } = useFieldContext();
  const [attempt, retry] = useReducer((current) => current + 1, 0);
  const source = field.options.dataSource;
  const { ready, params } = resolveParameters(source, runtime.values, field.path);
  const key = JSON.stringify({ source, params, query, selectedValue, enabled, attempt, ready });
  const identity = useMemo(() => ({
    ...JSON.parse(key), services: runtime.services, failure: runtime.labels.optionsFailed,
  }), [key, runtime.services, runtime.labels.optionsFailed]);
  const [result, setResult] = useState(null);
  useEffect(() => {
    if (!identity.source || !identity.ready || !identity.enabled) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      identity.services.requestOptions(identity.source, identity.params, {
        signal: controller.signal, query: identity.query, selectedValue: identity.selectedValue,
      }).then((items) => {
        if (!controller.signal.aborted) setResult({ identity, items });
      }).catch((error) => {
        if (!controller.signal.aborted) setResult({
          identity, items: [], error: error instanceof Error && error.message ? error.message : identity.failure,
        });
      });
    }, identity.query ? identity.source.debounceMs ?? 250 : 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [identity]);
  const current = result?.identity === identity ? result : null;
  return {
    items: current?.items ?? [], error: current?.error, loading: enabled && ready && !current,
    ready, retry,
  };
}

export function useLiveFieldValidation(field, runtime, hidden) {
  const specs = field?.options.validators ?? [];
  const value = field ? readValue(runtime.values, field.path) : undefined;
  const params = specs.map((spec) => resolveParameters(spec, runtime.values, field.path));
  const enabled = !hidden && field?.active && specs.length > 0 && !isEmpty(value) &&
    runtime.validator.isValid(field.schema, value, runtime.schema) && params.every((entry) => entry.ready);
  const key = JSON.stringify({ path: field?.path, specs, value, params, enabled });
  const identity = useMemo(() => ({
    ...JSON.parse(key), services: runtime.services, labels: runtime.labels,
  }), [key, runtime.services, runtime.labels]);
  const [result, setResult] = useState(null);
  useEffect(() => {
    if (!identity.enabled) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      identity.services.checkValue(identity.specs, identity.value, identity.params, controller.signal, identity.labels).then((error) => {
        if (!controller.signal.aborted) setResult({ identity, error });
      }).catch((error) => {
        if (!controller.signal.aborted) setResult({
          identity, error: error instanceof Error && error.message ? error.message : identity.labels.checkFailed,
        });
      });
    }, Math.max(...identity.specs.map((spec) => spec.debounceMs ?? 350)));
    return () => { clearTimeout(timer); controller.abort(); };
  }, [identity]);
  const current = result?.identity === identity ? result : null;
  return {
    pending: enabled && !current,
    error: enabled ? current?.error : null,
    success: enabled && current && !current.error ? specs.at(-1)?.successMessage ?? runtime.labels.validated : null,
  };
}
