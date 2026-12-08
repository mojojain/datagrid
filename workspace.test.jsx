// @vitest-environment node
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { expect, test } from "vitest";

const root = dirname(fileURLToPath(import.meta.url));
const readJson = (path) => JSON.parse(readFileSync(join(root, path), "utf8"));
const packages = ["core", "ui", "charts", "dynamic-form", "data-grid"];

function sourceFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? sourceFiles(path)
      : /\.(js|jsx|mjs)$/.test(path) && !/\.test\./.test(path) ? [path] : [];
  });
}

test("the showcase and reusable packages are installable workspaces with public entry points", () => {
  expect(readJson("package.json").workspaces).toEqual(["apps/*", "packages/*"]);
  expect(existsSync(join(root, "apps/showcase/src/app/demo/page.js"))).toBe(true);
  for (const name of packages) {
    const manifestPath = `packages/${name}/package.json`;
    expect(existsSync(join(root, manifestPath)), `${name} has a workspace manifest`).toBe(true);
    const manifest = readJson(manifestPath);
    expect(manifest.name).toBe(`@datagrid/${name}`);
    expect(existsSync(resolve(root, `packages/${name}`, manifest.exports["."]))).toBe(true);
  }
});

test("production packages do not depend on showcase aliases, Next.js, or private cross-package paths", () => {
  for (const name of packages) {
    const directory = join(root, "packages", name, "src");
    expect(existsSync(directory), `${name} has independent source`).toBe(true);
    const manifest = readJson(`packages/${name}/package.json`);
    const dependencies = {
      ...manifest.dependencies, ...manifest.peerDependencies,
    };
    for (const file of sourceFiles(directory)) {
      const source = readFileSync(file, "utf8");
      const imports = [...source.matchAll(/(?:from\s*|import\s*\(|import\s*)["']([^"']+)["']/g)];
      for (const [, specifier] of imports) {
        expect(specifier, file).not.toMatch(/^@\/|^next(?:\/|$)|apps\/showcase|@datagrid\/[^/]+\/src\//);
        if (specifier.startsWith(".")) {
          expect(resolve(dirname(file), specifier).startsWith(`${directory}/`), file).toBe(true);
        } else if (!specifier.startsWith("node:")) {
          const dependency = specifier.startsWith("@")
            ? specifier.split("/").slice(0, 2).join("/") : specifier.split("/")[0];
          expect(dependencies, `${file} declares ${dependency}`).toHaveProperty(dependency);
        }
      }
    }
    if (name === "core") {
      expect(Object.keys(dependencies)).not.toContain("react");
    }
    if (name === "data-grid") {
      expect(Object.keys(manifest.dependencies ?? {})).not.toContain("@datagrid/charts");
      expect(Object.keys(manifest.dependencies ?? {})).not.toContain("@datagrid/dynamic-form");
    }
  }
});

test("core runs in Node without React, a browser, or a Next.js alias resolver", () => {
  const result = execFileSync(process.execPath, ["--input-type=module", "-e", `
    import { aggregateRows, processingColumns } from "@datagrid/core";
    const columns = processingColumns({ aggregations: { amount: "sum" } },
      [{ id: "amount", field: "amount", type: "number" }]);
    console.log(JSON.stringify(aggregateRows([{ amount: 2 }, { amount: 3 }], columns)));
  `], { cwd: root, encoding: "utf8" });
  expect(JSON.parse(result)).toEqual({ amount: 5 });
});
