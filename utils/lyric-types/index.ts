import { isChord } from "../functions/chords";
import type { Tuple } from "../types";
import insetChords from "./inset-chords";

import linedChords from "./lined-chords";
import type { ChordFormat, ChordLyricFormat } from "./types";

export function detectChordFormat(song: string): ChordFormat {
  // Regular expression to extract text within square brackets
  const bracketPattern = /\[.*?\]/g;
  let match;

  while ((match = bracketPattern.exec(song)) !== null) {
    // Extract the text inside the brackets
    const textInsideBrackets = match[0].slice(1, -1);

    // Split the text inside brackets into potential chords and lyrics parts
    const parts = textInsideBrackets.split(/\s+?/);

    for (const part of parts) {
      if (isChord(part)) {
        // If any part is a chord, it's likely an inset pattern
        return "Inset";
      }
    }
  }

  return "Lined";
}

export const chordTypesObj = {
  Lined: linedChords,
  Inset: insetChords,
} satisfies { [Key in ChordFormat]: ChordLyricFormat };

export type ChordTypesObj = typeof chordTypesObj;

export type ChordTypesTuple = Tuple<
  {
    [Key in ChordFormat]: { name: Key; format: ChordLyricFormat };
  }[ChordFormat]
>;

export const chordTypesTuple = [
  { name: "Lined", format: linedChords },
  { name: "Inset", format: insetChords },
] satisfies ChordTypesTuple;
