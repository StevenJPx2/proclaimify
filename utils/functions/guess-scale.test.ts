import { describe, expect, it } from "vitest";
import { guessScale } from "./guess-scale";

describe("guessScale", () => {
  it.each([
    [{ verse1: ["C F", "Am G"], chorus1: ["F C", "G C"] }, "C"],
    [{ verse1: ["Gm", "Eb", "Bb", "F"], chorus1: ["Gm", "Eb", "Bb", "F"] }, "Bb"],
    [{ verse1: ["Bb F/A", "Eb/G Bb"], chorus1: ["F C", "G Bb"] }, "Bb"],
    [{ verse1: ["G D", "Em C"], chorus1: ["C D", "G"] }, "G"],
    [{ verse1: ["D A/C#", "Bm G"], chorus1: ["G A", "D"] }, "D"],
    [{ verse1: ["E B", "C#m A"], chorus1: ["A B", "E"] }, "E"],
    [{ verse1: ["Ab Eb/G", "Fm Db"], chorus1: ["Db Eb", "Ab"] }, "Ab"],
  ])("guesses %j as %s", (state, scale) => {
    expect(guessScale(state)).toBe(scale);
  });

  it("returns an empty scale when there are no chords", () => {
    expect(guessScale({ verse1: ["", ""] })).toBe("");
  });
});
