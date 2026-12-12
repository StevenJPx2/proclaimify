import { isChord } from "./chords";

/** Where a word was stretched to fit chords, like "cre - ation": the gap to remove. */
function syllableBreaks(text: string) {
  return [
    ...text.matchAll(/([A-Za-z']+)( +- +)(?=(\[[^\]]*\])?([a-z][A-Za-z']*))/g),
  ]
    .filter(([, left, , , right]) => left.length <= 4 || right.length <= 4)
    .map((match) => {
      const start = match.index + match[1].length;
      return { start, end: start + match[2].length };
    });
}

function removeBreaks(text: string, breaks: { start: number; end: number }[]) {
  return breaks.reduceRight(
    (out, { start, end }) => out.slice(0, start) + out.slice(end),
    text,
  );
}

const isChordLine = (line: string) =>
  line.trim() !== "" && line.trim().split(/\s+/).every(isChord);

/** Moves chords left by the gaps removed from the lyric under them, so they stay over the same letters. */
function shiftChords(
  chordLine: string,
  breaks: { start: number; end: number }[],
) {
  let out = "";
  for (const { 0: chord, index } of chordLine.matchAll(/\S+/g)) {
    let column = index;
    for (const { start, end } of breaks) {
      if (index >= end) column -= end - start;
      else if (index > start) column -= index - start;
    }
    column = Math.max(column, out.length ? out.length + 1 : 0);
    out = out.padEnd(column) + chord;
  }
  return out;
}

/**
 * Chord charts stretch words to fit chords, like "cre - ation". Joins those back
 * into words, leaving dashes between whole words ("Holy - holy") alone, and keeps
 * chords over the same letters.
 */
export function joinChartSyllables(chart: string) {
  const lines = chart.split("\n");
  return lines
    .map((line, i) => {
      if (isChordLine(line)) {
        const below = lines[i + 1] ?? "";
        return isChordLine(below)
          ? line
          : shiftChords(line, syllableBreaks(below));
      }
      return removeBreaks(line, syllableBreaks(line));
    })
    .join("\n");
}
