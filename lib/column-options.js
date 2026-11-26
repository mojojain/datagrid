export function getColumnOptions(column) {
  return column.options ?? column.editor?.options ?? column.values;
}
