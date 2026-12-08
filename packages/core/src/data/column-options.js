export function getColumnOptions(column) {
  return column.options ?? column.editor?.options ?? column.values;
}

export function isDetailColumn(column) {
  return Object.hasOwn(column, "columns");
}
