import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import AddRecordDrawer from "./AddRecordDrawer.jsx";

test("creates a record for an independent consumer without registered demo labels", async () => {
  const onCreate = vi.fn().mockResolvedValue(undefined);
  const onClose = vi.fn();
  const columns = [{ id: "quantity", field: "quantity", header: "Quantity", type: "number", editor: { type: "number" } }];
  render(<AddRecordDrawer title="Add inventory item" config={{ rowId: "uuid", columns }}
    columns={columns} onCreate={onCreate} onClose={onClose} />);
  expect(screen.getByRole("region", { name: "Add inventory item" })).toBeVisible();
  fireEvent.change(screen.getByRole("spinbutton", { name: "Quantity" }), { target: { value: "12" } });
  fireEvent.click(screen.getByRole("button", { name: "Create" }));
  await vi.waitFor(() => expect(onCreate).toHaveBeenCalledWith({ quantity: 12 }));
  await vi.waitFor(() => expect(onClose).toHaveBeenCalledOnce());
});
