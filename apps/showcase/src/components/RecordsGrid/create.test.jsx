import { fireEvent, screen, within } from "@testing-library/react";
import { renderWithApp as render } from "@/test-utils";
import { afterEach, expect, test, vi } from "vitest";
import RecordsGrid from "./RecordsGrid.jsx";
import settings from "@/configs/app";
import * as route from "@/app/api/sales/route";
import * as blogs from "@/app/api/blogs/route";

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
});

test("validates an add form, retains it on API failure, and inserts the saved row", async () => {
  let attempts = 0;
  vi.stubGlobal("fetch", vi.fn((url, options) => {
    if (options?.method !== "POST") return route.GET();
    attempts += 1;
    if (attempts === 1) return Promise.resolve({ ok: false, status: 503 });
    return route.POST(new Request(`http://localhost${url}`, options));
  }));
  render(<RecordsGrid config={settings.datasets.sales} />);
  await screen.findByRole("table", { name: "Sales report" });
  fireEvent.click(screen.getByRole("button", { name: "Add sale" }));
  const drawer = screen.getByRole("region", { name: "Add sale" });
  fireEvent.click(within(drawer).getByRole("button", { name: "Create" }));
  expect(within(drawer).getByRole("alert")).toHaveTextContent("Customer");
  fireEvent.change(within(drawer).getByLabelText("Customer"), { target: { value: "New shop" } });
  fireEvent.change(within(drawer).getByLabelText("Region"), { target: { value: "West" } });
  fireEvent.change(within(drawer).getByLabelText("Revenue"), { target: { value: "25.5" } });
  fireEvent.change(within(drawer).getByLabelText("Sold"), { target: { value: "2026-11-24" } });
  fireEvent.click(within(drawer).getByRole("button", { name: "Create" }));
  expect(await within(drawer).findByRole("alert")).toHaveTextContent("HTTP 503");
  expect(within(drawer).getByLabelText("Customer")).toHaveValue("New shop");
  fireEvent.click(within(drawer).getByRole("button", { name: "Create" }));
  await screen.findByText("1-10 of 101 records");
  expect(screen.queryByRole("region", { name: "Add sale" })).not.toBeInTheDocument();
  expect(screen.getByRole("checkbox", { name: "Select row ORD-101" })).toBeInTheDocument();
});

test("prevents duplicate submissions and closing while creation is pending", async () => {
  let finish;
  const pending = new Promise((resolve) => { finish = resolve; });
  const fetch = vi.fn((url, options) => options?.method === "POST" ? pending : route.GET());
  vi.stubGlobal("fetch", fetch);
  render(<RecordsGrid config={settings.datasets.sales} />);
  await screen.findByRole("table", { name: "Sales report" });
  fireEvent.click(screen.getByRole("button", { name: "Add sale" }));
  const drawer = screen.getByRole("region", { name: "Add sale" });
  for (const [label, value] of Object.entries({ Customer: "New shop", Region: "West", Revenue: "0", Sold: "2026-11-24" })) {
    fireEvent.change(within(drawer).getByLabelText(label), { target: { value } });
  }
  fireEvent.click(within(drawer).getByRole("button", { name: "Create" }));
  fireEvent.submit(drawer.querySelector("form"));
  fireEvent.keyDown(drawer, { key: "Escape" });
  fireEvent.click(screen.getByRole("button", { name: "Column Settings" }));
  expect(screen.queryByRole("region", { name: "Column Settings" })).not.toBeInTheDocument();
  expect(drawer).toBeInTheDocument();
  expect(within(drawer).getByRole("button", { name: "Close" })).toBeDisabled();
  expect(within(drawer).getByRole("button", { name: "Creating..." })).toBeDisabled();
  expect(fetch.mock.calls.filter(([, options]) => options?.method === "POST")).toHaveLength(1);
  finish({ ok: false, status: 503 });
  await within(drawer).findByRole("alert");
  expect(within(drawer).getByRole("button", { name: "Close" })).toBeEnabled();
  fireEvent.click(within(drawer).getByRole("button", { name: "Close" }));
  expect(screen.queryByRole("region", { name: "Add sale" })).not.toBeInTheDocument();
});

test("creates a blog using textarea/email inputs and nullable number/date fields", async () => {
  let submitted;
  vi.stubGlobal("fetch", vi.fn((url, options) => {
    if (options?.method !== "POST") return blogs.GET();
    submitted = JSON.parse(options.body);
    return blogs.POST(new Request(`http://localhost${url}`, options));
  }));
  render(<RecordsGrid config={settings.datasets.blogs} />);
  await screen.findByRole("table");
  fireEvent.click(screen.getByRole("button", { name: "Add blog post" }));
  const drawer = screen.getByRole("region", { name: "Add blog post" });
  fireEvent.change(within(drawer).getByLabelText("Title"), { target: { value: "New post\nSecond line" } });
  fireEvent.change(within(drawer).getByLabelText("Author"), {
    target: { value: settings.datasets.blogs.columns.find((column) => column.id === "author").options[0] },
  });
  fireEvent.change(within(drawer).getByLabelText("Author email"), { target: { value: "writer@example.com" } });
  fireEvent.click(within(drawer).getByRole("button", { name: "Create" }));
  await screen.findByRole("checkbox", { name: "Select row post-101" });
  expect(submitted.values).toMatchObject({
    title: "New post\nSecond line", authorEmail: "writer@example.com", earnings: null, publishedAt: null,
  });
  expect(screen.queryByRole("region", { name: "Add blog post" })).not.toBeInTheDocument();
});
