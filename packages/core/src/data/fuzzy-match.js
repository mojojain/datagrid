function closeWord(word, query) {
  const limit = query.length >= 9 ? 2 : 1;
  if (Math.abs(word.length - query.length) > limit) return false;
  let previous = Array.from({ length: query.length + 1 }, (_, index) => index);
  let beforePrevious;
  for (let i = 1; i <= word.length; i++) {
    const current = [i];
    for (let j = 1; j <= query.length; j++) {
      current[j] = Math.min(current[j - 1] + 1, previous[j] + 1,
        previous[j - 1] + (word[i - 1] === query[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && word[i - 1] === query[j - 2] && word[i - 2] === query[j - 1]) {
        current[j] = Math.min(current[j], beforePrevious[j - 2] + 1);
      }
    }
    beforePrevious = previous;
    previous = current;
  }
  return previous[query.length] <= limit;
}

export function matchesSearch(value, query, mode = "substring") {
  const text = String(value ?? "").toLowerCase();
  if (text.includes(query)) return true;
  if (mode !== "fuzzy") return false;
  const words = text.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  return query.split(/\s+/).every((term) => term.length >= 4 &&
    words.some((word) => word.includes(term) || closeWord(word, term)));
}
