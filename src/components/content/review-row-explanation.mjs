// A multiple-answer row represents every question in the group, so its review
// must include each question's explanation and evidence.
export function reviewRowExplanation(explanations, row, part = row?.part) {
  if (!row) return undefined;
  const explicit = explanations[row.numbers];
  if (explicit?.part === part) return explicit;
  const numbers = /^\d+$/.test(String(row.numbers))
    ? [row.numbers]
    : row.questionNumbers || [];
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
