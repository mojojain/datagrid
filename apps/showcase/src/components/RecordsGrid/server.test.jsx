import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { renderWithApp as render } from "@/test-utils";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import RecordsGrid from "./RecordsGrid.jsx";
import settings from "@/configs/app";
import demoApi from "@/configs/demo-api.json";
import * as route from "@/app/api/blogs/route";

const editing = demoApi.permissions.editing;
beforeEach(() => { demoApi.permissions.editing = true; });
afterEach(() => {
  demoApi.permissions.editing = editing;
  vi.unstubAllGlobals();
});

test("bulk edits, deletes, and creates million-row records without changing the normal demo", async () => {
  const config = settings.datasets.blogs;
  const previous = config.features;
  config.features = { ...previous, allowEditing: true };
  const fetch = vi.fn((url, options) => route[options?.method ?? "GET"](new Request(`http://localhost${url}`, options)));
  vi.stubGlobal("fetch", fetch);
  try {
    render(<RecordsGrid config={config} scenario="1000000" />);
    await screen.findByText("1-5 of 1000000 records");
    fireEvent.click(screen.getByRole("checkbox", { name: "Select row post-1" }));
    fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    await screen.findByText("6-10 of 1000000 records");
    fireEvent.click(screen.getByRole("checkbox", { name: "Select row post-6" }));
    fireEvent.click(screen.getByRole("button", { name: "Bulk edit" }));
    fireEvent.change(screen.getByLabelText("Bulk edit value"), { target: { value: "Yuki" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    await waitFor(() => expect(screen.queryByRole("form", { name: "Bulk edit selected rows" })).not.toBeInTheDocument());
    await screen.findByText("6-10 of 1000000 records");
    expect(fetch.mock.calls.filter(([, options]) => options?.method === "PATCH")).toEqual([
      ["/api/blogs?scenario=1000000", expect.objectContaining({
        body: JSON.stringify({ ids: ["post-1", "post-6"], field: "author", value: "Yuki" }),
      })],
    ]);

    fireEvent.click(screen.getByRole("button", { name: "Delete", exact: true }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm delete" }));
    await screen.findByText("6-10 of 999998 records");
    expect(screen.queryByRole("region", { name: "Selection actions" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Search and filters" }));
    fireEvent.change(screen.getByRole("searchbox", { name: "Search all columns" }), { target: { value: "Large demo added" } });
    await screen.findByText("No matching records.");
    fireEvent.click(screen.getByRole("button", { name: "Add blog post" }));
    const drawer = screen.getByRole("region", { name: "Add blog post" });
    fireEvent.change(within(drawer).getByLabelText("Title"), { target: { value: "Large demo added" } });
    fireEvent.change(within(drawer).getByLabelText("Author"), { target: { value: "Yuki" } });
    fireEvent.click(within(drawer).getByRole("button", { name: "Create" }));
    await screen.findByRole("checkbox", { name: "Select row post-1000001" });
    expect((await (await route.GET()).json()).posts).toHaveLength(100);
  } finally {
    config.features = previous;
  }
});
