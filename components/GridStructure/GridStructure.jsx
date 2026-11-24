"use client";

import JsonTree from "@/components/common/JsonTree/JsonTree";
import { useState } from "react";
import { useConfig } from "@/components/ConfigProvider/ConfigProvider";
import placeholders from "@/config/placeholders";
import styles from "./GridStructure.module.css";

export default function GridStructure() {
  const { settings } = useConfig();
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);
  const references = [placeholders.structure.pagination, placeholders.structure.table];
  return (
    <section>
      <div className={styles.actions}>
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
      {references.map((reference) => (
        <section key={reference.title} className={styles.reference}>
          <h3>{reference.title}</h3>
          <p className={styles.introduction}>{reference.introduction}</p>
          <div className={styles.tableScroll}>
            <table className={styles.options} aria-label={reference.title}>
              <thead>
                <tr>
                  <th scope="col">{reference.setting}</th>
                  <th scope="col">{reference.value}</th>
                  <th scope="col">{reference.behavior}</th>
                </tr>
              </thead>
              <tbody>
                {reference.options.map((option) => (
                  <tr key={`${option.setting}:${option.value}`}>
                    <th scope="row"><code>{option.setting}</code></th>
                    <td><code>{option.value}</code></td>
                    <td>{option.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className={styles.note}>{reference.note}</p>
        </section>
      ))}
    </section>
  );
}
