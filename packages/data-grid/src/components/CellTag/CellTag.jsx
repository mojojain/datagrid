import styles from "@datagrid/ui/styles/grid.css";
import { validateCellTag } from "../../data/grid-config.js";

export default function CellTag({ value, options, children }) {
  validateCellTag(options);
  const colors = options.colors?.[String(value)] ?? options;
  return (
    <span className={styles.cellTag} style={{
      "--cell-tag-background": colors.background ?? options.background,
      "--cell-tag-color": colors.color ?? options.color,
    }}>
      {children}
    </span>
  );
}
