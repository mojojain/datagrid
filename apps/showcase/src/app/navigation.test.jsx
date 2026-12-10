import { fireEvent, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { usePathname } from "next/navigation";
import { renderWithApp } from "@/test-utils";
import RecordsGrid from "@/components/RecordsGrid/RecordsGrid";
import DemoApiSelect from "@/components/DemoApiSelect/DemoApiSelect";
import { useDemoScenario } from "@/components/AppShell/AppShell";
import { datasetConfigs } from "@/configs/app";
import ConfigurationPage from "./advanced-data-grid/documentation/configuration/page.js";
import { GET as sales } from "./api/sales/route.js";
import { GET as blogs } from "./api/blogs/route.js";
import { GET as employees } from "./api/employees/route.js";
import { GET as defaults } from "./api/default/route.js";

vi.mock("next/navigation", () => ({ usePathname: vi.fn() }));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

function ScenarioGrid({ name }) {
  const config = datasetConfigs[name];
  const [scenario, setScenario] = useDemoScenario(config);
  return <><DemoApiSelect value={scenario} onChange={setScenario} /><RecordsGrid config={config} /></>;
}

test.each([
  ["default", "Default grid", "Add record", defaults],
  ["employees", "Employees", "Add employee", employees],
  ["sales", "Sales report", "Add sale", sales],
  ["blogs", "Blog posts", "Add blog post", blogs],
])("preserves the %s scenario context while swapping grid integrations and documentation", async (
  name, title, addLabel, handler,
) => {
  vi.stubGlobal("fetch", vi.fn((url) => handler(new Request(`http://localhost${url}`))));
  usePathname.mockReturnValue("/advanced-data-grid/documentation/configuration");
  const view = renderWithApp(<ScenarioGrid name={name} />);
  const scenario = screen.getByRole("combobox", { name: "Demo API response" });
  expect(within(scenario).getByRole("option", { name: "10,000 records" })).toBeInTheDocument();
  expect(within(scenario).getByRole("option", { name: "1 million records" })).toBeInTheDocument();
  await screen.findByRole("table", { name: title });
  expect(screen.getByRole("button", { name: addLabel })).toBeInTheDocument();

  fireEvent.change(scenario, { target: { value: "empty" } });
  await screen.findByText("No records available.");
  usePathname.mockReturnValue("/advanced-data-grid/documentation/configuration");
  view.rerender(<ConfigurationPage />);
  expect(screen.getByRole("table", { name: "Column options" })).toBeInTheDocument();
  const navigation = within(screen.getByRole("group", { name: "Advanced Data Grid" }));
  expect(navigation.getByRole("link", { name: "Documentation" })).toHaveAttribute("aria-current", "location");
  expect(screen.queryByLabelText("Demo API response")).not.toBeInTheDocument();

  view.rerender(<ScenarioGrid name={name} />);
  await screen.findByText("No records available.");
  expect(screen.getByLabelText("Demo API response")).toHaveValue("empty");
  expect(new URLSearchParams(location.search).has("scenario")).toBe(false);
});
