import { Key, Note } from "tonal";
import { isChord, majorTonic } from "./chords";

const numberChordPattern =
  /^[b#]?[1-7](?:\([^)\s]*\)|(?:maj|min|dim|aug|sus|add|m|M|\+|°|ø|\d|b|#|-)*)(?:\/[b#]?[1-7])?$/;

export function isNumberChord(token: string) {
  return numberChordPattern.test(token);
}

const isNumberLine = (line: string) =>
  line.trim() !== "" && line.trim().split(/\s+/).every(isNumberChord);
const isLetterLine = (line: string) =>
  line.trim() !== "" && line.trim().split(/\s+/).every(isChord);
const inlineNumbers = (line: string) =>
  [...line.matchAll(/\[([^\]\s]+)\]/g)].filter(([, chord]) =>
    isNumberChord(chord),
  ).length;

/** Whether the chart writes its chords in numbers (1, 4, 6m, 5/7) rather than letters. */
export function hasNumberChords(text: string) {
  const lines = text.split("\n");
  const numbered = lines.filter(
    (line) => isNumberLine(line) || inlineNumbers(line) > 0,
  ).length;
  const lettered = lines.filter(isLetterLine).length;
  return numbered >= 2 && numbered > lettered;
}

/** A numbered chord in letters for the key, like "5(7)/7" in C becoming "G7/B". */
export function letterChord(chord: string, key: string) {
  const tonic = majorTonic(key);
  if (!tonic || Note.chroma(tonic) === undefined) return chord;
  const scale = Key.majorKey(tonic).scale;

  return chord
    .split("/")
    .map((part) => {
      const match = part.match(/^([b#]?)([1-7])(?:\((.*)\)|(.*))$/);
      if (!match) return part;
      const [, accidental, degree, wrapped, quality = ""] = match;
      let note = scale[Number(degree) - 1];
      if (accidental === "b") note = Note.transpose(note, "-1A");
      if (accidental === "#") note = Note.transpose(note, "1A");
      return Note.simplify(note) + (wrapped ?? quality);
    })
    .join("/");
}

/** Rewrites a numbered chart in letters for the key, keeping chords over the same words. */
export function lettersFromNumbers(text: string, key: string) {
  return text
    .split("\n")
    .map((line) => {
      if (isNumberLine(line)) {
        let out = "";
        for (const { 0: chord, index } of line.matchAll(/\S+/g)) {
          const column = Math.max(index, out.length ? out.length + 1 : 0);
          out = out.padEnd(column) + letterChord(chord, key);
        }
        return out;
      }
      return line.replace(/\[([^\]\s]+)\]/g, (match, chord: string) =>
        isNumberChord(chord) ? `[${letterChord(chord, key)}]` : match,
      );
    })
    .join("\n");
}
