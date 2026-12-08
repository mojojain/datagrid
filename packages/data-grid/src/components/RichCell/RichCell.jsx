import { BlogsIcon, CheckIcon, EmployeesIcon, GridIcon, SalesIcon } from "@datagrid/ui/icons";
import { getMessages } from "../../locales/index.js";
import styles from "./RichCell.module.css";

const icons = { business: GridIcon, person: EmployeesIcon, chart: SalesIcon, document: BlogsIcon, check: CheckIcon };
const clamp = (value, max) => Math.min(max, Math.max(0, value));

export default function RichCell({ value, row, column, formatted, locale }) {
  const placeholders = getMessages(locale);
  const options = column.display;
  const labels = placeholders.richCells;
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const invalid = <span role="alert">{labels.invalid}</span>;
  if (options.type === "icon") {
    const Icon = icons[options.icon];
    return <span className={styles.iconText}><Icon /><span>{formatted}</span></span>;
  }
  if (options.type === "barChart") {
    if (!Array.isArray(value) || !value.every(Number.isFinite)) return invalid;
    if (!value.length) return <span>{labels.emptyChart}</span>;
    const low = Math.min(0, ...value);
    const high = Math.max(0, ...value);
    const range = high - low || 1;
    const baseline = high / range * 30 + 2;
    const step = 100 / value.length;
    return (
      <svg className={styles.chart} viewBox="0 0 100 34" role="img"
        aria-label={labels.chart(column.header, value.map((item) => number.format(item)).join(", "))}>
        <line x1="0" x2="100" y1={baseline} y2={baseline} stroke="currentColor" opacity=".3" />
        {value.map((item, index) => {
          const height = Math.abs(item) / range * 30;
          return <rect key={index} x={index * step + step * .1} width={step * .8}
            y={item >= 0 ? baseline - height : baseline} height={height}
            className={item < 0 ? styles.negativeBar : styles.positiveBar} />;
        })}
      </svg>
    );
  }
  if (!Number.isFinite(value)) return invalid;
  if (options.type === "stock") {
    const change = row[options.changeField];
    if (change != null && !Number.isFinite(change)) return invalid;
    const direction = change == null || change === 0 ? "flat" : change > 0 ? "up" : "down";
    return (
      <span className={styles.stock}>
        <span>{formatted}</span>
        <span className={styles.change} data-direction={direction}>
          <span aria-hidden="true">{direction === "up" ? "\u2197" : direction === "down" ? "\u2198" : "\u2014"} </span>
          <span>{change == null ? placeholders.grid.notProvided : `${change > 0 ? "+" : ""}${number.format(change)}%`}</span>
        </span>
      </span>
    );
  }
  if (options.type === "progress") {
    const percentage = clamp(value, 100);
    return (
      <span className={styles.progress}>
        <span role="progressbar" aria-label={column.header} aria-valuemin={0} aria-valuemax={100}
          aria-valuenow={percentage} className={styles.track}>
          <span style={{ width: `${percentage}%` }} />
        </span>
        <span>{number.format(percentage)}%</span>
      </span>
    );
  }
  const max = options.max ?? 5;
  const rating = clamp(value, max);
  return (
    <span role="img" aria-label={labels.rating(column.header, number.format(rating), max)} className={styles.rating}>
      {Array.from({ length: max }, (_, index) => (
        <span key={index} className={styles.star} aria-hidden="true">
          {"\u2605"}<span style={{ width: `${clamp(rating - index, 1) * 100}%` }}>{"\u2605"}</span>
        </span>
      ))}
    </span>
  );
}
