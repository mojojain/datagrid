export function getPinnedStyles(columns, widths, pinned, selectionWidth, direction = "ltr") {
  const styles = new Map();
  const physicalOrder = direction === "rtl" ? [...columns].reverse() : columns;
  let left = direction === "rtl" ? 0 : selectionWidth;
  for (const column of physicalOrder) {
    if (pinned[column.id] === "left") {
      styles.set(column.id, { left });
      left += widths[column.id];
    }
  }
  let right = direction === "rtl" ? selectionWidth : 0;
  for (const column of [...physicalOrder].reverse()) {
    if (pinned[column.id] === "right") {
      styles.set(column.id, { right });
      right += widths[column.id];
    }
  }
  return styles;
}

export function getColumnGroups(columns, pinned) {
  const groups = [];
  for (const column of columns) {
    const previous = groups.at(-1);
    if (column.group && previous?.label === column.group && previous.side === pinned[column.id]) {
      previous.columns.push(column);
    } else {
      groups.push({ id: column.id, label: column.group, side: pinned[column.id], columns: [column] });
    }
  }
  return groups;
}

export function groupLoadedRows(rows, column) {
  const groups = new Map();
  for (const row of rows) {
    const value = column.accessor(row) ?? null;
    const key = JSON.stringify([column.id, typeof value, String(value)]);
    if (!groups.has(key)) groups.set(key, { key, value, rows: [] });
    groups.get(key).rows.push(row);
  }
  return [...groups.values()];
}

export function groupPathKey(path) {
  return JSON.stringify(path.map(({ columnId, value }) => [columnId, typeof (value ?? null), value ?? null]));
}

export function groupRowTree(rows, columns, collapsed, summaries = new Map(), path = []) {
  const [column, ...remaining] = columns;
  return groupLoadedRows(rows, column).flatMap((group) => {
    const nextPath = [...path, { columnId: column.id, value: group.value }];
    const key = groupPathKey(nextPath);
    const summary = summaries.get(key);
    const entry = { ...group, key, column, path: nextPath, depth: path.length,
      count: summary?.count ?? group.rows.length, aggregates: summary?.aggregates, leaf: remaining.length === 0 };
    return [entry, ...(!entry.leaf && !collapsed.has(key)
      ? groupRowTree(group.rows, remaining, collapsed, summaries, nextPath) : [])];
  });
}
