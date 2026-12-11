import { Chord, Key, Note, Scale } from "tonal";
import { songSectionRegex } from "../constants";
import type { EncodedLyrics } from "../lyric-types/types";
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
export function guessScale(encodedLyrics: EncodedLyrics): string {
  const stanzas: string[][] = [[]];
  for (const line of encodedLyrics) {
    const text = line.map(({ lyrics }) => lyrics.join("")).join("").trim();
    if (songSectionRegex.test(text)) {
      stanzas.push([]);
      continue;
    }
    stanzas.at(-1)!.push(
      ...line.flatMap(({ chord }) => chord?.split(/\s+/).filter(isChord) ?? []),
    );
  }
  const chords = stanzas.flat();
  if (chords.length === 0) return "";

  const ranked = Scale.rank([], { chords }).filter(
    ({ type }) => type === "major" || type === "minor",
  );
  const best = ranked[0];
  if (!best) return "";

  const endings = stanzas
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
