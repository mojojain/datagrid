"use client";

import { FormSubmissionError } from "@datagrid/dynamic-form/config";

async function readResponse(url, signal) {
  const response = await fetch(url, { signal, cache: "no-store" });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error ?? `Demo request failed (${response.status}).`);
  return payload;
}

function optionsSource(name) {
  return ({ params, query, selectedValue, signal }) => {
    const search = new URLSearchParams({ source: name, query });
    for (const [key, value] of Object.entries(params)) search.set(key, String(value));
    if (selectedValue !== undefined) search.set("selectedValue", String(selectedValue));
    return readResponse(`/api/forms/options?${search}`, signal);
  };
}

function stepSource(step) {
  return async ({ values, stepId, idempotencyKey, signal }) => {
    const response = await fetch("/api/forms/step", {
      method: "POST", signal, headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ step, values, idempotencyKey }),
    });
    const payload = await response.json();
    if (!response.ok) {
      const prefix = `/${stepId.replace(/~/g, "~0").replace(/\//g, "~1")}`;
      const errors = Object.fromEntries(Object.entries(payload.fieldErrors ?? {}).map(([path, message]) => [`${prefix}${path}`, message]));
      throw new FormSubmissionError(payload.error ?? `Step request failed (${response.status}).`, errors);
    }
    return payload;
  };
}

export const formProviders = {
  options: {
    countries: optionsSource("countries"),
    states: optionsSource("states"),
    cities: optionsSource("cities"),
  },
  validators: {
    usernameAvailable: ({ value, signal }) =>
      readResponse(`/api/forms/username?${new URLSearchParams({ value })}`, signal),
  },
  actions: {
    savePersonal: stepSource("personal"),
    saveEmployment: stepSource("employment"),
    saveEquipment: stepSource("equipment"),
  },
};
