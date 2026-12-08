import { expect, test } from "vitest";
import { datasetConfigs } from "@/configs/app";
import placeholders from "@/configs/placeholders";

const serverUrl = process.env.GRID_TEST_URL;

test.runIf(Boolean(serverUrl))("serves a standalone product demo with four grid tabs", async () => {
  const response = await fetch(new URL("/demo", serverUrl), { cache: "no-store" });
  expect(response.status).toBe(200);
  const document = new DOMParser().parseFromString(await response.text(), "text/html");
  expect(document.querySelector("h1").textContent).toBe("DataGrid, in action.");
  expect(document.querySelector('table caption').textContent).toBe("Employee Management");
  expect(document.querySelectorAll('[role="tab"]')).toHaveLength(4);
  expect(document.querySelector('option[value="rtl"]')).toBeNull();
  expect(document.querySelector('nav[aria-label="Navigation"]')).toBeNull();
  expect(document.querySelector('a[href="/demo"][aria-current="page"]')).not.toBeNull();
});

test.runIf(Boolean(serverUrl))("serves shared documentation with expandable JSON, column options, and a TOC", async () => {
  const response = await fetch(new URL("/configuration", serverUrl), { cache: "no-store" });
  expect(response.status).toBe(200);
  const document = new DOMParser().parseFromString(await response.text(), "text/html");
  const json = document.querySelector('[role="region"][aria-label="Configuration"]');
  expect(json.querySelector("details[open]")).not.toBeNull();
  expect(json.textContent).toContain('"columns"');
  const columns = document.querySelector('table[aria-label="Column options"]');
  expect(columns.textContent).toContain("columns[].editor.type");
  expect(columns.textContent).toContain("columns[].tag.colors");
  expect(document.querySelector('a[href="#config-columns"]').textContent).toBe("Default columns");
});

test.runIf(Boolean(serverUrl)).each(Object.entries(datasetConfigs))(
  "serves the %s dataset directly without a redirect",
  async (name, config) => {
    const response = await fetch(new URL(`/${name}`, serverUrl), { cache: "no-store", redirect: "manual" });
    expect(response.status).toBe(200);
    const document = new DOMParser().parseFromString(await response.text(), "text/html");
    const labels = placeholders.templates[config.labelKey];
    expect(document.querySelector("main h2").textContent).toBe(labels.pageTitle);
    expect(document.querySelector(`a[href="/${name}"]`).getAttribute("aria-current")).toBe("page");
  },
);
