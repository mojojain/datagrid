import { ChevronIcon } from "../Icons/Icons.jsx";
import styles from "./Select.module.css";

export default function Select({ className, children, ...props }) {
  return (
    <span className={className ? `${styles.control} ${className}` : styles.control}>
      <select className={styles.select} {...props}>{children}</select>
      <ChevronIcon className={styles.chevron} />
    </span>
  );
}
