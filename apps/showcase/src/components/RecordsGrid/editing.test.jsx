import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { renderWithApp as render } from "@/test-utils";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import RecordsGrid from "./RecordsGrid.jsx";
import settings from "@/configs/app";
import demoApi from "@/configs/demo-api.json";
import { GET, PATCH } from "@/app/api/blogs/route";

const config = {
  ...settings.datasets.blogs,
  features: { ...settings.datasets.blogs.features, allowEditing: true },
  filtering: { placement: "toolbar" },
};
const editing = demoApi.permissions.editing;
beforeEach(() => { demoApi.permissions.editing = true; });
afterEach(() => {
  demoApi.permissions.editing = editing;
  vi.unstubAllGlobals();
});

test("persists a configured edit and recomputes filtering, sorting, and pagination", async () => {
  vi.stubGlobal("fetch", vi.fn((url, options) => options?.method === "PATCH"
    ? PATCH(new Request(`http://localhost${url}`, options))
    : Promise.resolve(GET())));
  const { unmount } = render(<RecordsGrid config={config} />);
  const table = await screen.findByRole("table", { name: "Blog posts" });
  fireEvent.change(screen.getByLabelText("Filter Title"), { target: { value: "Article 1" } });
  fireEvent.click(screen.getByRole("button", { name: "Sort by Title" }));
  fireEvent.click(within(table).getAllByRole("button", { name: "Edit Title" })[0]);
  fireEvent.change(screen.getByRole("textbox", { name: "Edit Title" }), { target: { value: "Revised article" } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(screen.getByText("1-5 of 11 records")).toBeInTheDocument());
  expect(fetch).toHaveBeenLastCalledWith("/api/blogs", expect.objectContaining({
    method: "PATCH",
    body: JSON.stringify({ id: "post-1", field: "title", value: "Revised article" }),
  }));
  fireEvent.change(screen.getByLabelText("Filter Title"), { target: { value: "Revised article" } });
  expect(screen.getByText("1-1 of 1 records")).toBeInTheDocument();
  expect(within(table).getByText("Revised article")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Edit Published" })).not.toBeInTheDocument();
  unmount();

  render(<RecordsGrid config={config} />);
  expect(await screen.findByText("Revised article")).toBeInTheDocument();
});
