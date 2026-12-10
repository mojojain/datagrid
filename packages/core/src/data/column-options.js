export function getColumnOptions(column) {
  return column.options ?? column.editor?.options ?? column.values;
}

// Display text for a stored option value; the stored value itself is unchanged.
export function getOptionLabel(column, value) {
  const labels = column?.optionLabels;
  return labels && Object.hasOwn(labels, value) ? labels[value] : value;
}

export function isDetailColumn(column) {
  return Object.hasOwn(column, "columns");
}
