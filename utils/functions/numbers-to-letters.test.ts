import { describe, expect, it } from "vitest";
import { numberChord } from "./chords";
import {
  hasNumberChords,
  letterChord,
  lettersFromNumbers,
} from "./numbers-to-letters";

describe("letterChord", () => {
  it.each([
    ["1", "C", "C"],
    ["6m7", "C", "Am7"],
    ["5(7)/7", "C", "G7/B"],
    ["b7", "C", "Bb"],
    ["#4m7b5", "C", "F#m7b5"],
    ["5/7", "G", "D/F#"],
    ["4/6", "Bb", "Eb/G"],
    ["b7", "F", "Eb"],
    ["4", "Am", "F"],
    ["2m", "E", "F#m"],
  ])("%s in %s is %s", (chord, key, letters) => {
    expect(letterChord(chord, key)).toBe(letters);
  });

  it("undoes numberChord", () => {
    for (const chord of [
      "C",
      "Dm7",
      "G7/B",
      "Bb",
      "Fmaj7",
      "Am/G",
      "Gsus4",
      "C2",
    ]) {
      expect(letterChord(numberChord(chord, "C"), "C")).toBe(chord);
    }
  });
});

describe("lettersFromNumbers", () => {
  it("keeps chords over the same words", () => {
    expect(
      lettersFromNumbers(
        "Verse 1\n1        5/7\nAmazing grace\n6m   4\nhow sweet",
        "G",
      ),
    ).toBe("Verse 1\nG        D/F#\nAmazing grace\nEm   C\nhow sweet");
  });

  it("converts inline numbers", () => {
    expect(lettersFromNumbers("[1]Amazing [4]grace how [1/3]sweet", "D")).toBe(
      "[D]Amazing [G]grace how [D/F#]sweet",
    );
  });
});

describe("hasNumberChords", () => {
  it("spots numbered charts", () => {
    expect(hasNumberChords("1    5\nAmazing grace\n6m   4\nhow sweet")).toBe(
      true,
    );
    expect(hasNumberChords("C    G\nAmazing grace\nAm   F\nhow sweet")).toBe(
      false,
    );
    expect(hasNumberChords("Verse 1\nIn 1 day\nwe sing")).toBe(false);
  });
});
