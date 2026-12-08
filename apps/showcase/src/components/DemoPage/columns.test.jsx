import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { GET } from "@/app/api/management/employees/route";
import DemoPage from "./DemoPage.jsx";

afterEach(() => vi.unstubAllGlobals());

test("changing visible employee columns does not refetch records or reset the current page", async () => {
  vi.stubGlobal("fetch", vi.fn((url, options) => GET(new Request(`http://localhost${url}`, options))));
  render(<DemoPage />);
  await screen.findByText("1-20 of 100 records", { exact: true });
  fireEvent.click(screen.getByRole("button", { name: "Next page", exact: true }));
  await screen.findByText("21-40 of 100 records", { exact: true });
  expect(fetch).toHaveBeenCalledTimes(2);
  fireEvent.click(screen.getByRole("button", { name: "Hide Email column", exact: true }));
  expect(screen.getByText("21-40 of 100 records", { exact: true })).toBeVisible();
  expect(fetch).toHaveBeenCalledTimes(2);
});
