import styles from "@/components/common/Grid.module.css";
import { validateCellTag } from "@/lib/grid-config";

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
