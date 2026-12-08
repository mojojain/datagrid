import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { createPortal } from "react-dom";
import { expect, test } from "vitest";
import { commands, page } from "vitest/browser";
import "@/app/globals.css";
import styles from "./AppShell.module.css";

function ShellLayout() {
  const [open, setOpen] = useState(false);
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <button type="button" className={styles.menuButton} onClick={() => setOpen(!open)}>Navigation menu</button>
      </header>
      <nav className={styles.sidebar} data-open={open} aria-label="Datasets">
        <div style={{ minHeight: 450 }}>
          <a href="#datasets" className={styles.templateLink} data-active="true" aria-current="page">Datasets</a>
        </div>
      </nav>
      <div className={styles.workspace}>
        <main className={styles.main}>
          <div style={{ minHeight: 1200 }}>Grid content</div>
        </main>
      </div>
    </div>
  );
}

test("the current sidebar link uses a background highlight without a left edge", async () => {
  await page.viewport(1200, 800);
  const view = render(<ShellLayout />);
  try {
    const active = screen.getByRole("link", { current: "page" });
    const styles = getComputedStyle(active);
    expect(styles.backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
    expect(styles.borderLeftWidth).toBe("0px");
    expect(styles.boxShadow).toBe("none");
  } finally {
    view.unmount();
  }
});

test("the main workspace scrolls without displaying a scrollbar", async () => {
  await page.viewport(1077, 800);
  const view = render(<ShellLayout />);
  try {
    const main = screen.getByRole("main");
    const { left, top } = main.getBoundingClientRect();
    await commands.wheel(left + 100, top + 100, 150);
    await expect.poll(() => main.scrollTop).toBeGreaterThan(0);
    expect(getComputedStyle(main).scrollbarWidth).toBe("none");
    expect(getComputedStyle(screen.getByRole("navigation", { name: "Datasets" })).scrollbarWidth).toBe("auto");
  } finally {
    view.unmount();
  }
});

test("overflow outside the shell cannot scroll the page past the sidebar", async () => {
  await page.viewport(1219, 768);
  const view = render(createPortal(<ShellLayout />, document.body));
  const outsideContent = document.createElement("div");
  outsideContent.style.flex = "0 0 520px";
  document.body.append(outsideContent);
  try {
    const root = document.scrollingElement;
    const sidebar = screen.getByRole("navigation", { name: "Datasets" });
    const before = sidebar.getBoundingClientRect();
    expect(root.scrollHeight).toBe(root.clientHeight);
    root.scrollTop = root.scrollHeight;
    expect(root.scrollTop).toBe(0);
    expect(sidebar.getBoundingClientRect().top).toBe(before.top);
    expect(sidebar.getBoundingClientRect().bottom).toBe(768);

    const main = screen.getByRole("main");
    const { left, top } = main.getBoundingClientRect();
    await commands.wheel(left + 100, top + 100, 150);
    await expect.poll(() => main.scrollTop).toBeGreaterThan(0);
    expect(sidebar.getBoundingClientRect().top).toBe(before.top);
  } finally {
    outsideContent.remove();
    view.unmount();
  }
});

test("the open tablet sidebar stays fixed and only its overflowing links can scroll", async () => {
  await page.viewport(768, 360);
  const view = render(<ShellLayout />);
  try {
    const main = screen.getByRole("main");
    const toggle = screen.getByRole("button", { name: "Navigation menu" });
    const workspacePoint = [750, main.getBoundingClientRect().top + 100];
    await commands.wheel(...workspacePoint, 100);
    await expect.poll(() => main.scrollTop).toBeGreaterThan(0);
    const before = main.scrollTop;

    fireEvent.click(toggle);
    const sidebar = screen.getByRole("navigation", { name: "Datasets" });
    const { top, bottom } = sidebar.getBoundingClientRect();
    await commands.wheel(...workspacePoint, 200);
    await commands.wheel(100, top + 100, 150);
    await expect.poll(() => sidebar.scrollTop).toBeGreaterThan(0);
    expect(main.scrollTop).toBe(before);
    expect(sidebar.getBoundingClientRect().top).toBe(top);
    expect(sidebar.getBoundingClientRect().bottom).toBe(bottom);

    fireEvent.click(toggle);
    expect(main.scrollTop).toBe(before);
    await commands.wheel(...workspacePoint, 100);
    await expect.poll(() => main.scrollTop).toBeGreaterThan(before);
  } finally {
    view.unmount();
  }
});
