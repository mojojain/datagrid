// Register named functions here when the same definition must run on the server.
export const sortComparators = {
  length: (left, right) => String(left).length - String(right).length,
  priority: (left, right, _leftRow, _rightRow, column) => {
    const rank = (value) => {
      const index = column.sortValues.indexOf(String(value));
      return index < 0 ? column.sortValues.length : index;
    };
    return rank(left) - rank(right);
  },
};

export const aggregateFunctions = {
  range: (values) => {
    let min = Infinity, max = -Infinity;
    for (const value of values) {
      if (!Number.isFinite(value)) throw new RangeError("Range requires finite numbers.");
      min = Math.min(min, value);
      max = Math.max(max, value);
    }
    return values.length ? max - min : null;
  },
};
