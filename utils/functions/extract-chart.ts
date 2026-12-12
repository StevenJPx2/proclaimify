import { isChord } from "./chords";

const junk = /[\u200b-\u200f\u2060\ufeff]/g;
const heading =
  /^\s*[\[(]?\s*(intro|verse|pre-?chorus|chorus|bridge|tag|outro|interlude|instrumental|ending|refrain|turnaround|vamp)\b[^\]\n]{0,20}[\])]?:?\s*$/i;
/** Notes about playing it, like "No Capo" or "Capo on 2", rather than words to sing. */
const note = /\b(capo|tuning|tuned|key of|transpose[ds]?)\b|^\s*key\s*:/i;
const inline = /\[([A-G][^\]\s]{0,8})\]/g;

function isChordLine(line: string) {
  const tokens = line
    .replace(/[|()]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .filter((t) => !/^(x\d+|\d+x|-+|N\.?C\.?)$/i.test(t));
  return tokens.length > 0 && tokens.every(isChord);
}
function isInlineLine(line: string) {
  return [...line.matchAll(inline)].some((m) => isChord(m[1]));
}

/** Takes section headings out of their brackets, "[Verse 1]" becoming "Verse 1". */
export function unbracketHeadings(chart: string) {
  return chart.replace(
    /^[ \t]*\[([^\]\n]+)\][ \t]*$/gm,
    (line, name: string) => (isChord(name.trim()) ? line : name.trim()),
  );
}

/** Finds the chord chart in a page's visible text: the longest stretch dense in chord lines. */
export function extractChart(pageText: string) {
  const lines = pageText
    .replace(junk, "")
    .replace(/\u00a0/g, " ")
    .replace(/\r/g, "")
    .split("\n")
    .map((l) => l.trimEnd());
  const hits = lines.map(
    (l) => (isChordLine(l) || isInlineLine(l)) && l.length < 200,
  );
  let best = { start: 0, end: -1, n: 0 },
    cur = { start: -1, end: -1, n: 0 };
  hits.forEach((hit, i) => {
    if (!hit) return;
    if (cur.start < 0 || i - cur.end > 8) cur = { start: i, end: i, n: 0 };
    cur.end = i;
    cur.n++;
    if (cur.n > best.n) best = { ...cur };
  });
  if (best.n < 3) return null;
  let { start, end } = best;
  while (
    start > 0 &&
    start > best.start - 3 &&
    (heading.test(lines[start - 1]) || lines[start - 1].trim() === "")
  )
    start--;
  // Chord legends and labels sit around the chart; it starts at a heading or the first chords with a sung line under them.
  const lyricLine = (line = "") =>
    line.trim().split(/\s+/).length >= 2 &&
    !isChordLine(line) &&
    !heading.test(line) &&
    !note.test(line);
  // A stack of lone chords is a list (A–Z index, chord legend), not chords over words.
  const lone = (line = "") => isChordLine(line) && !line.trim().includes(" ");
  /** The line the chords on line i are over, skipping one blank line. */
  const below = (i: number) => (lines[i + 1]?.trim() ? i + 1 : i + 2);
  const sung = (i: number) =>
    isInlineLine(lines[i]) ||
    (isChordLine(lines[i]) &&
      lyricLine(lines[below(i)]) &&
      !(lone(lines[i]) && lone(lines[i - 1])));
  const first = lines.findIndex((_, i) => i >= start && i <= end && sung(i));
  if (first < 0) return null;
  start = first;
  // Take in the headings and instrumental chord rows (an intro) just before the first sung line.
  while (
    start > 0 &&
    (heading.test(lines[start - 1]) ||
      !lines[start - 1].trim() ||
      (isChordLine(lines[start - 1]) && !lone(lines[start - 1])))
  )
    start--;
  while (!lines[start].trim()) start++;
  if (sung(end)) end = below(end);
  while (
    end > start &&
    !isInlineLine(lines[end]) &&
    !(
      lyricLine(lines[end]) &&
      [end - 1, end - 2].some((i) => sung(i) && below(i) === end)
    )
  )
    end--;
  // Some sites put a blank line between chords and their words, which would split them apart.
  return lines
    .slice(start, end + 1)
    .filter(
      (line, i, chart) =>
        line.trim() ||
        !isChordLine(chart[i - 1] ?? "") ||
        !lyricLine(chart[i + 1]),
    )
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
