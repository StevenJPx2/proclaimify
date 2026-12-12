import { describe, expect, it } from "vitest";
import { numberChord } from "./chords";

describe("numberChord", () => {
  it.each([
    ["C", "C", "1"],
    ["Dm", "C", "2m"],
    ["Am7", "C", "6m7"],
    ["Bdim", "C", "7dim"],
    ["G/B", "C", "5/7"],
    ["G7", "C", "5(7)"],
    ["G7/B", "C", "5(7)/7"],
    ["C2", "C", "1(2)"],
    ["Gsus4", "C", "5sus4"],
    ["Bb", "C", "b7"],
    ["Ab", "C", "b6"],
    ["Bb7", "C", "b7(7)"],
    ["F#m7b5", "C", "#4m7b5"],
    ["D/F#", "G", "5/7"],
    ["Eb/G", "Bb", "4/6"],
    ["D#m", "Eb", "1m"],
    ["F", "Am", "4"],
    ["G", "g", "1"],
    ["C", "", "C"],
  ])("%s in %s is %s", (chord, scale, numbered) => {
    expect(numberChord(chord, scale)).toBe(numbered);
  });
});
