import { describe, expect, it } from "vitest";
import type { EncodedLyrics } from "../lyric-types/types";
import { guessScale } from "./guess-scale";

/** Each stanza is a section heading followed by lines of chords. */
function song(stanzas: Record<string, string[]>): EncodedLyrics {
  return Object.entries(stanzas).flatMap(([heading, lines]) => [
    [{ lyrics: ["", heading] }],
    ...lines.map((chord) => [{ chord, lyrics: ["", ""] as [string, string] }]),
  ]);
}

describe("guessScale", () => {
  it.each([
    [{ "Verse 1": ["C F", "Am G"], "Chorus 1": ["F C", "G C"] }, "C"],
    [{ "Verse 1": ["Gm", "Eb", "Bb", "F"], "Chorus 1": ["Gm", "Eb", "Bb", "F"] }, "Bb"],
    [{ "Verse 1": ["Bb F/A", "Eb/G Bb"], "Chorus 1": ["F C", "G Bb"] }, "Bb"],
    [{ "Verse 1": ["G D", "Em C"], "Chorus 1": ["C D", "G"] }, "G"],
    [{ "Verse 1": ["D A/C#", "Bm G"], "Chorus 1": ["G A", "D"] }, "D"],
    [{ "Verse 1": ["E B", "C#m A"], "Chorus 1": ["A B", "E"] }, "E"],
    [{ "Verse 1": ["Ab Eb/G", "Fm Db"], "Chorus 1": ["Db Eb", "Ab"] }, "Ab"],
  ])("guesses %j as %s", (stanzas, scale) => {
    expect(guessScale(song(stanzas))).toBe(scale);
  });

  it("returns an empty scale when there are no chords", () => {
    expect(guessScale(song({ "Verse 1": ["", ""] }))).toBe("");
  });
});
