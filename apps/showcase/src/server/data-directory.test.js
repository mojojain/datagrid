// @vitest-environment node
import { join } from "node:path";
import { expect, test, vi } from "vitest";

const root = process.cwd();

test.each([root, join(root, "apps", "showcase")])(
  "showcase commands preserve repository databases and assets when started from %s",
  async (directory) => {
    vi.resetModules();
    vi.spyOn(process, "cwd").mockReturnValue(directory);
    const { dataDirectory, publicDirectory } = await import("./data-directory.js");
    expect(dataDirectory).toBe(join(root, ".data"));
    expect(publicDirectory).toBe(join(root, "apps", "showcase", "public"));
  },
);
