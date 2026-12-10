"use client";

import { ChevronIcon, EmployeesIcon, GridIcon, LockIcon, MailIcon, PhoneIcon, SearchIcon } from "@datagrid/ui/icons";
import { useFieldContext } from "./field-context.jsx";
import styles from "../Form.module.css";

const icons = { user: EmployeesIcon, grid: GridIcon, lock: LockIcon, mail: MailIcon, phone: PhoneIcon, search: SearchIcon };

export function SelectControl({ children, className = "" }) {
  return <div className={`${styles.selectControl} ${className}`}>
    {children}<ChevronIcon width={20} className={styles.selectChevron} />
  </div>;
}

export default function InputFrame({ children, start, end }) {
  const { field, runtime } = useFieldContext();
  function icon(name) {
    if (!name) return null;
    const Icon = runtime.icons?.[name] ?? icons[name];
    if (!Icon) throw new RangeError(`Unknown form icon: ${name}.`);
    return <span className={styles.adornment} aria-hidden="true"><Icon /></span>;
  }
  return <div className={styles.inputFrame}>
    {icon(field.options.leadingIcon)}{start}
    <div className={styles.inputBody}>{children}</div>
    {end}{icon(field.options.trailingIcon)}
  </div>;
}
