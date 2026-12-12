import { Chord, Key, Note } from "tonal";

export function isChord(token: string) {
  return /^[A-G]/.test(token) && !Chord.get(token).empty;
}

/** The chords in a line with their surrounding spaces, or null when any word is not a chord. */
export function chordTokens(line: string) {
  const tokens = line.match(/\s*\S+\s*/g);
  if (!tokens?.every((token) => isChord(token.trim()))) return null;
  return tokens;
}

function transposeNote(note: string, increment: number) {
  const chroma = Note.chroma(note);
  if (chroma === undefined) return note;
  const midi = 60 + ((((chroma + increment) % 12) + 12) % 12);
  return Note.pitchClass(
    note.includes("b") ? Note.fromMidi(midi) : Note.fromMidiSharps(midi),
  );
}

export function transposeChord(chords: string, increment: number): string {
  return chords.replace(/\S+/g, (chord) =>
    isChord(chord)
      ? chord
          .split("/")
          .map((part) =>
            part.replace(/^[A-G][b#]?/, (note) =>
              transposeNote(note, increment),
            ),
          )
          .join("/")
      : chord,
  );
}

/** Semitone position of a chord's root, counting from A. */
export function findChordStepIndex(chord: string): number {
  const root = chord.match(/[A-G][b#]?/)?.[0];
  if (!root) return 0;
  return ((Note.chroma(root) ?? 0) + 3) % 12;
}

const degreeNames = [
  "1",
  "b2",
  "2",
  "b3",
  "3",
  "4",
  "#4",
  "5",
  "b6",
  "6",
  "b7",
  "7",
];

/** The tonic of the major key a scale is numbered from; a minor scale counts from its relative major. */
export function majorTonic(scale: string) {
  const match = scale.trim().match(/^([A-Ga-g][b#]?)(m(?!aj)|min)?/);
  if (!match) return null;
  const tonic = match[1][0].toUpperCase() + match[1].slice(1);
  return match[2] ? Key.minorKey(tonic).relativeMajor : tonic;
}

/**
 * The chord in Nashville numbers for the scale, like "G7/B" in C becoming "5(7)/7".
 * Notes outside the key get a flat or sharp degree, like Bb in C becoming "b7".
 */
export function numberChord(chord: string, scale: string) {
  const tonic = majorTonic(scale);
  const tonicChroma = tonic === null ? undefined : Note.chroma(tonic);
  if (tonicChroma === undefined) return chord;

  return chord
    .split("/")
    .map((part) =>
      part.replace(
        /^([A-G][b#]?)(\d.*)?/,
        (_, root: string, extension?: string) => {
          const chroma = Note.chroma(root);
          if (chroma === undefined) return _;
          const degree = degreeNames[(chroma - tonicChroma + 12) % 12];
          return extension ? `${degree}(${extension})` : degree;
        },
      ),
    )
    .join("/");
}
