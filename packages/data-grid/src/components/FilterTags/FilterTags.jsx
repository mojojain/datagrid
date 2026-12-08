"use client";

import { filterOperatorLabel, needsFilterValue } from "../../data/filter-model.js";
import { useMessages } from "../../locales/use-messages.js";
import styles from "@datagrid/ui/styles/grid.css";
import { CloseIcon } from "@datagrid/ui/icons";

function FilterTag({ label, onRemove }) {
  const placeholders = useMessages();
  return (
    <span className={styles.filterTag}>
      <span title={label}>{label}</span>
      <button type="button" aria-label={placeholders.filtering.removeTag(label)} onClick={onRemove}>
        <CloseIcon width={12} strokeWidth={3} />
      </button>
    </span>
  );
}

export default function FilterTags({ columns, state, dispatch }) {
  const placeholders = useMessages();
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
            const label = labels.tag(column.header, filterOperatorLabel(column, condition.operator, labels),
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
