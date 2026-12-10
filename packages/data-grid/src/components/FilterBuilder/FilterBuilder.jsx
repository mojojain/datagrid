"use client";

import { filterOperatorLabel, filterOperators, filterType, needsFilterValue } from "../../data/filter-model.js";
import { getColumnOptions, getOptionLabel } from "@datagrid/core/column-options";
import { useMessages } from "../../locales/use-messages.js";
import styles from "@datagrid/ui/styles/grid.css";

export default function FilterBuilder({ id, columns, rows, conditions, match, dispatch, operators }) {
  const placeholders = useMessages();
  const labels = placeholders.filtering;
  return (
    <div id={id} role="group" aria-label={labels.title} className={styles.filterBuilder}>
          <label>
            {labels.combine}
            <select value={match} onChange={(event) => dispatch({ type: "matchConditions", value: event.target.value })}>
              <option value="and">{labels.and}</option>
              <option value="or">{labels.or}</option>
            </select>
          </label>
          {!conditions.length && <p className={styles.filterHint}>{labels.emptyConditions}</p>}
          {conditions.map((condition, index) => {
            const column = columns.find((column) => column.id === condition.columnId);
            const type = filterType(column);
            const update = (changes) => dispatch({ type: "updateCondition", id: condition.id, changes });
            const options = getColumnOptions(column) ??
              [...new Set(rows.map(column.accessor).filter((value) => value != null))];
            return (
              <div key={condition.id} role="group" aria-label={labels.condition(index + 1)} className={styles.condition}>
                <label>
                  {labels.field}
                  <select aria-label={labels.fieldAt(index + 1)} value={column.id} onChange={(event) => {
                    const next = columns.find((column) => column.id === event.target.value);
                    update({ columnId: next.id, operator: filterOperators(next, operators)[0], value: "" });
                  }}>
                    {columns.map((column) => <option key={column.id} value={column.id}>{column.header}</option>)}
                  </select>
                </label>
                <label>
                  {labels.operator}
                  <select aria-label={labels.operatorAt(index + 1)} value={condition.operator}
                    onChange={(event) => update({ operator: event.target.value })}>
                    {filterOperators(column, operators).map((operator) => (
                      <option key={operator} value={operator}>
                        {filterOperatorLabel(column, operator, labels)}
                      </option>
                    ))}
                  </select>
                </label>
                {needsFilterValue(condition.operator) && (
                  <label>
                    {labels.value}
                    {type === "select" ? (
                      <select aria-label={labels.valueAt(index + 1)} value={condition.value}
                        onChange={(event) => update({ value: event.target.value })}>
                        <option value="">{placeholders.edit.chooseOption}</option>
                        {options.map((option) => <option key={option} value={option}>{getOptionLabel(column, option)}</option>)}
                      </select>
                    ) : (
                      <input aria-label={labels.valueAt(index + 1)} type={type === "date" || type === "number" ? type : "text"}
                        step={type === "number" ? "any" : undefined} value={condition.value}
                        onChange={(event) => update({ value: event.target.value })} />
                    )}
                  </label>
                )}
                <button type="button" className={styles.button} aria-label={labels.removeAt(index + 1)}
                  onClick={() => dispatch({ type: "removeCondition", id: condition.id })}>{labels.remove}</button>
              </div>
            );
          })}
          <button type="button" className={styles.button} disabled={!columns.length} onClick={() => dispatch({
            type: "addCondition", columnId: columns[0].id, operator: filterOperators(columns[0], operators)[0],
          })}>{labels.add}</button>
    </div>
  );
}
