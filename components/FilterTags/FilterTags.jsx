"use client";

import { filterOperatorLabel, needsFilterValue } from "@/lib/filter-model";
import placeholders from "@/config/placeholders";
import styles from "@/components/common/Grid.module.css";

function FilterTag({ label, onRemove }) {
  return (
    <span className={styles.filterTag}>
      <span title={label}>{label}</span>
      <button type="button" aria-label={placeholders.filtering.removeTag(label)} onClick={onRemove}>
        <svg aria-hidden="true" focusable="false" width="12" height="12" viewBox="0 0 12 12"
          fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
          <path d="m3 3 6 6m0-6-6 6" />
        </svg>
      </button>
    </span>
  );
}

export default function FilterTags({ columns, state, dispatch }) {
  const labels = placeholders.filtering;
  const conditions = state.conditions.filter((condition) =>
    !needsFilterValue(condition.operator) || condition.value.trim());

  return (
    <>
      {state.search.trim() && (
        <FilterTag label={labels.searchTag(state.search.trim())}
          onRemove={() => dispatch({ type: "search", value: "" })} />
      )}
      {columns.filter((column) => state.filters[column.id]?.trim()).map((column) => (
        <FilterTag key={column.id} label={labels.tag(column.header,
          labels.operators[column.filter === "select" ? "equals" : "contains"], state.filters[column.id].trim())}
        onRemove={() => dispatch({ type: "filter", columnId: column.id, value: "" })} />
      ))}
      {conditions.length > 0 && (
        <span className={styles.conditionTags} role="group" aria-label={labels[state.match]}>
          {conditions.map((condition, index) => {
            const column = columns.find((column) => column.id === condition.columnId);
            const label = labels.tag(column.header, filterOperatorLabel(column, condition.operator),
              needsFilterValue(condition.operator) ? condition.value.trim() : "");
            return (
              <span className={styles.conditionTag} key={condition.id}>
                {index > 0 && <span className={styles.tagJoin} aria-hidden="true">{labels.joiners[state.match]}</span>}
                <FilterTag label={label} onRemove={() => dispatch({ type: "removeCondition", id: condition.id })} />
              </span>
            );
          })}
        </span>
      )}
    </>
  );
}
