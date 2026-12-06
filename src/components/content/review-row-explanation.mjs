// A multiple-answer row represents every question in the group, so its review
// must include each question's explanation and evidence.
export function reviewRowExplanation(explanations, row, part = row?.part) {
  if (!row) return undefined;
  const explicit = explanations[row.numbers];
  if (explicit?.part === part) return explicit;
  const individual = /^\d+$/.test(String(row.numbers));
  const numbers = individual
    ? [row.numbers]
    : row.questionNumbers || [];
  // Checkbox rows can list every number (28–29–30), while the authored
  // explanation uses a range (28–30). Match only the complete contiguous group.
  const groupNumbers = [...new Set(numbers.map(Number))].sort((a, b) => a - b);
  if (!individual && groupNumbers.length > 1 && groupNumbers.every((n, i) =>
    Number.isInteger(n) && n > 0 && (!i || n === groupNumbers[i - 1] + 1))) {
    for (const separator of ['–', '-']) {
      const group = explanations[`${groupNumbers[0]}${separator}${groupNumbers.at(-1)}`];
      if (group?.part === part) return group;
    }
  }
  const entries = numbers
    .map(number => explanations[number])
    .filter(entry => entry?.part === part);
  if (!entries.length) return undefined;
  if (entries.length === 1) return entries[0];
  const unique = values => [...new Set(values.filter(Boolean))];
  const merged = {
    ...entries[0],
    quotes: unique(entries.flatMap(entry =>
      entry.quotes?.length ? entry.quotes : entry.quote ? [entry.quote] : [])),
    location: {},
    translationProvenance: {},
  };
  for (const language of ['en', 'ru', 'uz']) {
    merged[language] = unique(entries.map(entry => entry[language] || entry.en)).join('\n\n');
    const location = unique(entries.map(entry => entry.location?.[language] || entry.location?.en)).join(' · ');
    if (location) merged.location[language] = location;
    const translated = entries.find(entry => entry.translationProvenance?.[language]);
    if (translated) merged.translationProvenance[language] = translated.translationProvenance[language];
  }
  return merged;
}
