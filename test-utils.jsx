import { render } from "@testing-library/react";
import ConfigProvider from "@/components/ConfigProvider/ConfigProvider";
import AppShell from "@/components/AppShell/AppShell";

export function AppTestProviders({ children }) {
  return <ConfigProvider><AppShell>{children}</AppShell></ConfigProvider>;
}

export function renderWithApp(ui) {
  return render(ui, { wrapper: AppTestProviders });
}
