import { render } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { redirect } from "next/navigation";
import settings from "@/config/grid.json";
import Home from "./page";

vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
afterEach(() => vi.clearAllMocks());

test("redirects the root page to the configured default template", () => {
  render(<Home />);
  expect(redirect).toHaveBeenCalledWith(`/${settings.activeTemplate}`);
});
