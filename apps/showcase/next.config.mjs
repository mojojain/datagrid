import { fileURLToPath } from "node:url";

/** @type {import('next').NextConfig} */
const nextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  transpilePackages: [
    "@datagrid/core", "@datagrid/ui", "@datagrid/charts",
    "@datagrid/dynamic-form", "@datagrid/data-grid",
  ],
  turbopack: { root: fileURLToPath(new URL("../..", import.meta.url)) },
};

export default nextConfig;
