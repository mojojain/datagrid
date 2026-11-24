import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import RecordsGrid from "./RecordsGrid";
import settings from "@/config/grid.json";
import { DELETE, GET, PATCH } from "@/app/api/blogs/route";

afterEach(() => vi.unstubAllGlobals());

test("bulk edits and deletes selected rows across pages and filters through single API requests", async () => {
  vi.stubGlobal("fetch", vi.fn((url, options) => {
    const request = new Request(`http://localhost${url}`, options);
    if (options?.method === "PATCH") return PATCH(request);
    if (options?.method === "DELETE") return DELETE(request);
    return GET();
  }));
  const { unmount } = render(<RecordsGrid config={settings.templates.blogs} />);
  await screen.findByRole("table", { name: "Blog posts" });
  fireEvent.click(screen.getByRole("checkbox", { name: "Select row post-1" }));
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Select row post-6" }));
  fireEvent.change(screen.getByLabelText("Filter Title"), { target: { value: "Article 100" } });
  expect(screen.getByText("2 selected")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Bulk edit" }));
  fireEvent.change(screen.getByLabelText("Bulk edit value"), { target: { value: "Yuki" } });
  fireEvent.click(screen.getByRole("button", { name: "Apply" }));
  await waitFor(() => expect(screen.queryByRole("form")).not.toBeInTheDocument());
  expect(fetch.mock.calls.filter(([, options]) => options?.method === "PATCH")).toEqual([
    ["/api/blogs", expect.objectContaining({
      body: JSON.stringify({ ids: ["post-1", "post-6"], field: "author", value: "Yuki" }),
    })],
  ]);
  fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
  const first = screen.getByRole("checkbox", { name: "Select row post-1" }).closest("tr");
  expect(within(first).getByRole("button", { name: "Edit Author" })).toHaveTextContent("Yuki");

  fireEvent.click(screen.getByRole("button", { name: "Delete", exact: true }));
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(fetch.mock.calls.filter(([, options]) => options?.method === "DELETE")).toHaveLength(0);
  fireEvent.click(screen.getByRole("button", { name: "Delete", exact: true }));
  fireEvent.click(screen.getByRole("button", { name: "Confirm delete" }));
  await screen.findByText("1-5 of 98 records");
  expect(screen.queryByRole("region", { name: "Selection actions" })).not.toBeInTheDocument();
  expect(fetch.mock.calls.filter(([, options]) => options?.method === "DELETE")).toEqual([
    ["/api/blogs", expect.objectContaining({
      body: JSON.stringify({ ids: ["post-1", "post-6"] }),
    })],
  ]);
  unmount();
  render(<RecordsGrid config={settings.templates.blogs} />);
  await screen.findByText("1-5 of 98 records");
  expect(screen.queryByRole("checkbox", { name: "Select row post-1" })).not.toBeInTheDocument();
});
