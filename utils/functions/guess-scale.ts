import { Chord, Key, Note, Scale } from "tonal";
import type { ScaleState } from "./make-scale-state";
import { isChord } from "./chords";

function parentMajor(tonic: string, type: string) {
  return type === "minor" ? Key.minorKey(tonic).relativeMajor : tonic;
}

function root(chord: string) {
  return Chord.get(chord).tonic ?? "";
}

/**
 * Guesses the song's major key from its chords. Relative-minor songs give
 * their relative major, matching how the numbering works. Ties between keys
 * that fit the chords equally well go to the one the stanzas resolve to.
 */
export function guessScale(state: ScaleState): string {
  const lines = Object.values(state).map((stanza) =>
    stanza.flatMap((line) => line.split(/\s+/).filter(isChord)),
  );
  const chords = lines.flat();
  if (chords.length === 0) return "";

  const ranked = Scale.rank([], { chords }).filter(
    ({ type }) => type === "major" || type === "minor",
  );
  const best = ranked[0];
  if (!best) return "";

  const endings = lines
    .map((stanza) => stanza.at(-1))
    .filter((chord): chord is string => !!chord)
    .map(root);
  const resolvesTo = (tonic: string) =>
    endings.filter((note) => Note.chroma(note) === Note.chroma(tonic)).length;

  const [choice] = ranked
    .filter(
      (scale) =>
        scale.matched === best.matched &&
        scale.outside.length === best.outside.length,
    )
    .sort((a, b) => resolvesTo(b.tonic) - resolvesTo(a.tonic));

  return Note.simplify(parentMajor(choice!.tonic, choice!.type));
}
