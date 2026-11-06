export type CatalogEntry = {
  id: string;
  code: string;
  description: string;
  unit: string;
  owner_id: string | null;
};

export const normalizeSearch = (value: string) =>
  value.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

// Search hints only. Selecting a result always returns its existing ID.
const synonyms = [
  ["hormigon", "concreto"],
  ["acero", "fierro", "hierro", "armadura"],
  ["mamposteria", "ladrillo", "ladrillos", "pared", "muro"],
  ["excavacion", "excavar", "zanja"],
  ["revoque", "revocado", "enlucido"],
  ["pintura", "pintado", "pintar"],
];

// One insertion, deletion, substitution or adjacent transposition.
function nearWord(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  if (a.length === b.length) {
    const different: number[] = [];
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) different.push(i);
    return different.length <= 1 ||
      (different.length === 2 && different[1] === different[0] + 1 &&
        a[different[0]] === b[different[1]] && a[different[1]] === b[different[0]]);
  }
  const [short, long] = a.length < b.length ? [a, b] : [b, a];
  let i = 0, j = 0, skipped = false;
  while (i < short.length && j < long.length) {
    if (short[i] === long[j]) { i++; j++; }
    else if (skipped) return false;
    else { skipped = true; j++; }
  }
  return true;
}

export function searchCatalog<T extends CatalogEntry>(rows: T[], query: string): T[] {
  const text = normalizeSearch(query);
  if (!text) return rows;
  const tokens = text.split(" ");
  return rows.map((entry, index) => {
    const code = normalizeSearch(entry.code).replaceAll(" ", "");
    const compact = text.replaceAll(" ", "");
    if (code && code === compact) return {entry, index, score: 1000};
    const description = normalizeSearch(entry.description);
    const words = description.split(" ");
    const hints = synonyms.filter(group => group.some(word => words.includes(word))).flat();
    const fields = `${description} ${normalizeSearch(entry.code)} ${normalizeSearch(entry.unit)}`;
    let score = 0;
    for (const token of tokens) {
      if (fields.includes(token)) score += 10;
      else if (code.includes(token)) score += 8;
      else if (hints.includes(token)) score += 5;
      else if (token.length >= 4 && !/\d/.test(token) &&
        [...words, ...hints].some(word => nearWord(word, token))) score += 1;
      else return {entry, index, score: -1};
    }
    return {entry, index, score};
  }).filter(match => match.score >= 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map(match => match.entry);
}
