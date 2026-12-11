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
            part.replace(/^[A-G][b#]?/, (note) => transposeNote(note, increment)),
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

const noteNames = [
  ...new Set(
    Array.from({ length: 12 }, (_, chroma) => [
      Note.pitchClass(Note.fromMidiSharps(60 + chroma)),
      Note.pitchClass(Note.fromMidi(60 + chroma)),
    ]).flat(),
  ),
];

/** Scale degree (1-7) of every note name that belongs to the major key. */
export function getChordNumbering(scale: string) {
  const chordNumbering: Record<string, number> = {};
  if (!noteNames.includes(scale)) return chordNumbering;

  const degrees = Key.majorKey(scale).scale.map((note) => Note.chroma(note));
  for (const name of noteNames) {
    const degree = degrees.indexOf(Note.chroma(name));
    if (degree !== -1) chordNumbering[name] = degree + 1;
  }
  return chordNumbering;
}
