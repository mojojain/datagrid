"use client";

import JsonTree from "@/components/common/JsonTree/JsonTree";
import { useState } from "react";
import Link from "next/link";
import { useConfig } from "@/components/ConfigProvider/ConfigProvider";
import placeholders from "@/configs/placeholders";
import schema from "@datagrid/data-grid/schema.json";
import gridDefaults from "@datagrid/data-grid/defaults.json";
import chartDefaults from "@datagrid/charts/defaults.json";
import chartSchema from "@datagrid/charts/schema.json";
import defaultColumns from "@datagrid/data-grid/default-columns.json";
import styles from "./GridStructure.module.css";
const defaults = { ...gridDefaults, charts: chartDefaults };

// Resolve schema references and merge combined definitions for the reference tables.
function expand(node) {
  if (node.$ref) {
    const external = node.$ref.startsWith("urn:datagrid:charts");
    const fragment = external ? node.$ref.slice("urn:datagrid:charts".length) : node.$ref;
    const target = !fragment || fragment === "#" ? chartSchema
      : fragment.slice(2).split("/").reduce((value, key) => value[key], external ? chartSchema : schema);
    return { ...expand(target), ...node };
  }
  if (node.allOf) return Object.assign({}, ...node.allOf.map(expand), node);
  return node;
}

// Flatten nested settings into table rows with dotted paths and saved values.
function options(node, value, path) {
  const resolved = expand(node);
  if (resolved.properties) {
    return Object.entries(resolved.properties).flatMap(([key, child]) =>
      options(child, value?.[key], `${path}.${key}`));
  }
  return [{ path, schema: resolved, value }];
}

// Turn schema constraints into readable examples, types, and ranges.
function supportedValues(node) {
  node = expand(node);
  if (node.$ref === "#/definitions/tagColor") return schema.definitions.tagColor.description;
  if (node.const !== undefined) return JSON.stringify(node.const);
  if (node.anyOf) return node.anyOf.map(supportedValues).join(" / ");
  if (node.oneOf) return node.oneOf.map((item) => supportedValues(expand(item))).join(" / ");
  if (node.enum) return node.enum.map((value) => JSON.stringify(value)).join(" / ");
  if (node.type === "boolean") return "true / false";
  if (node.type === "array") {
    const item = expand(node.items);
    return item.type === "object" || item.oneOf?.every((entry) => expand(entry).type === "object")
      ? placeholders.structure.objectArray : `[${supportedValues(item)}]`;
  }
  return [
    node.type,
    node.minimum !== undefined && `min: ${node.minimum}`,
    node.maximum !== undefined && `max: ${node.maximum}`,
    node.exclusiveMinimum !== undefined && `greater than: ${node.exclusiveMinimum}`,
  ].filter(Boolean).join("; ");
}

const references = [{
  ...placeholders.structure.sections.columns,
  name: "columns",
  id: "grid-columns",
  options: options({
    type: "array", minItems: 1, items: { $ref: "#/definitions/column" },
    description: "Column model passed through the columns prop, separately from config.",
  }, defaultColumns, "columns"),
}, ...Object.entries(schema.properties).map(([name, node]) => ({
  ...placeholders.structure.sections[name],
  name,
  id: `config-${name.replace(/^\$/, "")}`,
  options: options(node, defaults[name], name),
}))];
const columnOptions = [
  ...options(schema.definitions.scalarColumn, undefined, "columns[]"),
  ...["rowId", "columns"].flatMap((key) =>
    options(schema.definitions.detailColumn.properties[key], undefined, `columns[].${key}`)),
];
const tagExample = {
  id: "status",
  field: "status",
  tag: {
    background: "#eeeeee",
    color: "black",
    colors: {
      Active: { background: "#e4f4e8", color: "darkgreen" },
      "On leave": { background: "#fff0d6", color: "#754600" },
    },
  },
};

// Show the copyable session config beside the schema reference and table of contents.
export default function GridStructure() {
  const { settings } = useConfig();
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);
  return (
    <section className={styles.page}>
      <div className={styles.layout}>
      <div className={styles.content}>
      <div id="config-overview" tabIndex={-1} className={styles.actions}>
        <h2 className={styles.heading}>{placeholders.app.configuration}</h2>
        <button type="button" onClick={async () => {
          try {
            await navigator.clipboard.writeText(JSON.stringify(settings, null, 2));
            setMessage(placeholders.configs.copied);
            setError(null);
          } catch {
            setError(placeholders.configs.copyError);
          }
        }}>{placeholders.configs.copy}</button>
      </div>
      <p className={styles.introduction}>{placeholders.configs.description}</p>
      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error}</p>}
      <JsonTree value={settings} label={placeholders.app.configuration} />
      <p className={styles.introduction}>{placeholders.structure.introduction}</p>
      <section id="config-integration" tabIndex={-1} className={styles.reference}>
        <h3>{placeholders.structure.integration.title}</h3>
        <p className={styles.introduction}>{placeholders.structure.integration.intro}</p>
        <p className={styles.introduction}>{placeholders.structure.integration.overrides}</p>
        <p className={styles.introduction}>{placeholders.structure.integration.url}</p>
        <p className={styles.guideLinks}>
          <Link href="/advanced-data-grid/documentation/api">{placeholders.app.apis}</Link>
          <Link href="/advanced-data-grid/documentation/architecture">{placeholders.app.architecture}</Link>
        </p>
      </section>
      {references.map((reference) => (
        <section key={reference.name} id={reference.id} tabIndex={-1} className={styles.reference}>
          <h3>{reference.title}</h3>
          <p className={styles.introduction}>{reference.introduction}</p>
          <div className={styles.tableScroll}>
            <table className={styles.options} aria-label={reference.title}>
              <thead>
                <tr>
                  {Object.entries(placeholders.structure.columns).map(([key, label]) =>
                    <th key={key} scope="col">{label}</th>)}
                </tr>
              </thead>
              <tbody>
                {reference.options.map((option) => (
                  <tr key={option.path}>
                    <th scope="row"><code>{option.path}</code></th>
                    <td><code>{supportedValues(option.schema)}</code></td>
                    <td>{option.path === "columns"
                      ? <JsonTree value={option.value} label={option.path} />
                      : <code>{JSON.stringify(option.value)}</code>}</td>
                    <td>{option.schema.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {reference.name === "columns" && (
            <>
              <h4>{placeholders.structure.columnOptions.title}</h4>
              <p className={styles.introduction}>{placeholders.structure.columnOptions.description}</p>
              <div className={styles.tableScroll}>
                <table className={styles.options} aria-label={placeholders.structure.columnOptions.title}>
                  <thead>
                    <tr>
                      <th scope="col">{placeholders.structure.columns.setting}</th>
                      <th scope="col">{placeholders.structure.columns.value}</th>
                      <th scope="col">{placeholders.structure.columns.behavior}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {columnOptions.map((option) => (
                      <tr key={option.path}>
                        <th scope="row"><code>{option.path}</code></th>
                        <td><code>{supportedValues(option.schema)}</code></td>
                        <td>{option.schema.description}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      ))}
      <section id="config-cell-tags" tabIndex={-1} className={styles.reference}>
        <h3>{placeholders.structure.tags.title}</h3>
        <p className={styles.introduction}>{placeholders.structure.tags.description}</p>
        <JsonTree value={tagExample} label={placeholders.structure.tags.title} />
      </section>
      </div>
      <nav className={styles.toc} aria-labelledby="config-toc-title">
        <h3 id="config-toc-title">{placeholders.structure.toc.title}</h3>
        <ul>
          <li><a href="#config-overview">{placeholders.structure.toc.overview}</a></li>
          <li><a href="#config-integration">{placeholders.structure.integration.title}</a></li>
          {references.map((reference) => (
            <li key={reference.name}><a href={`#${reference.id}`}>{reference.title}</a></li>
          ))}
          <li><a href="#config-cell-tags">{placeholders.structure.tags.title}</a></li>
        </ul>
      </nav>
      </div>
    </section>
  );
}
