// @vitest-environment node
import { join } from "node:path";
import { tmpdir } from "node:os";
import { afterEach, expect, test, vi } from "vitest";

const root = process.cwd();

afterEach(() => vi.unstubAllEnvs());

test.each([root, join(root, "apps", "showcase")])(
  "showcase commands preserve repository databases and assets when started from %s",
  async (directory) => {
    vi.resetModules();
    vi.stubEnv("VERCEL", undefined);
    vi.spyOn(process, "cwd").mockReturnValue(directory);
    const { dataDirectory, publicDirectory } = await import("./data-directory.js");
    expect(dataDirectory).toBe(join(root, ".data"));
    expect(publicDirectory).toBe(join(root, "apps", "showcase", "public"));
  },
);

test.each([root, join(root, "apps", "showcase")])(
  "Vercel uses writable temporary storage without relocating public assets when started from %s",
  async (directory) => {
    vi.resetModules();
    vi.stubEnv("VERCEL", "1");
    vi.spyOn(process, "cwd").mockReturnValue(directory);
    const { dataDirectory, publicDirectory } = await import("./data-directory.js");
    expect(dataDirectory).toBe(join(tmpdir(), "datagrid"));
    expect(publicDirectory).toBe(join(root, "apps", "showcase", "public"));
  },
);
