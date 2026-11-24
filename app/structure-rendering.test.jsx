import { expect, test } from "vitest";

const serverUrl = process.env.GRID_TEST_URL;

test.runIf(Boolean(serverUrl)).each(["employees", "sales", "blogs"])(
  "serves highlighted JSON on a direct %s Structure request",
  async (template) => {
    const response = await fetch(new URL(`/${template}/structure`, serverUrl), { cache: "no-store" });
    expect(response.status).toBe(200);
    const document = new DOMParser().parseFromString(await response.text(), "text/html");
    const json = document.querySelector('pre[aria-label="Grid configuration"]');

    expect(json).not.toBeNull();
    expect(JSON.parse(json.textContent).labelKey).toBe(template);
    expect(json.querySelectorAll(".token.property").length).toBeGreaterThan(0);
    expect(json.querySelector(".token.property").style.color).not.toBe("");
  },
);
