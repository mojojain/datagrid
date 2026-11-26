import placeholders from "@/config/placeholders";
import styles from "./GridConfigNotice.module.css";

// Show recovery decisions before the grid, or an inline error when it cannot render.
export default function GridConfigNotice({ error, warnings = [] }) {
  if (error) return <p role="alert" className={styles.notice}>{error}</p>;
  if (!warnings.length) return null;
  return (
    <div role="alert" className={styles.notice}>
      <strong>{placeholders.configuration.warning}</strong>
      <ul>{[...new Set(warnings)].map((warning) => <li key={warning}>{warning}</li>)}</ul>
    </div>
  );
}
