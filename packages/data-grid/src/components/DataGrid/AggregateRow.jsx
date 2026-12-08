import styles from "@datagrid/ui/styles/grid.css";
import { calculateColumnAggregates, formatAggregateValue } from "../../data/column-aggregations.js";

export default function AggregateRow({
  label, columns, values, rows, aggregationColumns = columns,
  leadingCount = 0, pinned, pinnedStyles, formatting,
}) {
  const number = new Intl.NumberFormat(formatting.locale, { maximumFractionDigits: formatting.maximumFractionDigits });
  const result = values === undefined && rows !== undefined
    ? calculateColumnAggregates(rows, aggregationColumns) : { values };
  if (result.error) {
    return <tr className={styles.aggregateRow} aria-label={label}>
      <td colSpan={columns.length + leadingCount} className={styles.aggregateError}>
        <span role="alert">{result.error}</span>
      </td>
    </tr>;
  }
  return (
    <tr className={styles.aggregateRow} aria-label={label}>
      {leadingCount > 0 && <td colSpan={leadingCount} />}
      {columns.map((column, index) => {
        const value = column.aggregate ? result.values[column.id] : undefined;
        const content = formatAggregateValue(value, column, number);
        const Cell = index === 0 ? "th" : "td";
        return <Cell key={column.id} scope={index === 0 ? "row" : undefined}
          data-pinned={pinned[column.id] || undefined} style={pinnedStyles.get(column.id)}>
          {index === 0 && <span className={styles.aggregateLabel}>{label}</span>}
          {content}
        </Cell>;
      })}
    </tr>
  );
}
