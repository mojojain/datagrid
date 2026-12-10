import { existsSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const directory = process.cwd();
const manifest = join(directory, "package.json");
const inShowcase = existsSync(manifest) &&
  JSON.parse(readFileSync(manifest, "utf8")).name === "@datagrid/showcase";

// npm workspace scripts run in the app; root-level tests run in the repository.
export const workspaceRoot = inShowcase ? resolve(directory, "../..") : directory;
export const dataDirectory = process.env.VERCEL === "1"
  ? join(tmpdir(), "datagrid")
  : join(workspaceRoot, ".data");
export const publicDirectory = join(workspaceRoot, "apps", "showcase", "public");
