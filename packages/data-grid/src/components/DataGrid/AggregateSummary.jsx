"use client";

import { useLocale } from "@datagrid/core/i18n";
import { useMessages } from "../../locales/use-messages.js";
import { formatAggregateValue } from "../../data/column-aggregations.js";
import styles from "@datagrid/ui/styles/grid.css";

export default function AggregateSummary({ columns, values, total, formatting, loading }) {
  const { locale } = useLocale();
  const messages = useMessages();
  const labels = messages.aggregateSummary;
  const aggregateColumns = columns.filter((column) => column.aggregate);
  const available = values !== null && typeof values === "object" && !Array.isArray(values) && aggregateColumns.every((column) =>
    Object.hasOwn(values, column.id) && (values[column.id] === null || Number.isFinite(values[column.id])));
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: formatting.maximumFractionDigits });

  return (
    <section className={styles.aggregateSummary} aria-label={labels.title} aria-busy={loading || undefined}>
      {loading ? <p role="status">{labels.loading}</p>
        : !available ? <p role="alert">{labels.unavailable}</p>
          : <dl className={styles.summaryValues}>
            <div><dt>{labels.rows}</dt><dd>{total.toLocaleString(locale)}</dd></div>
            {aggregateColumns.map((column) => {
              const operation = typeof column.aggregate === "function" ? messages.aggregations.configured
                : messages.aggregations.operations[column.aggregate] ?? column.aggregate;
              return (
                <div key={column.id}>
                  <dt>{labels.metric(column.header, operation)}</dt>
                  <dd>{values[column.id] === null ? "-" : formatAggregateValue(values[column.id], column, number)}</dd>
                </div>
              );
            })}
          </dl>}
    </section>
  );
}
