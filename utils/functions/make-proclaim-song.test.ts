import { describe, expect, it } from "vitest";
import linedChords from "../lyric-types/lined-chords";
import { makeProclaimSong } from "./make-proclaim-song";

describe("makeProclaimSong", () => {
  it("keeps the sections and sung lines, without chords", () => {
    const encoded = linedChords.encodeLyrics(
      ["[Intro]", "C  F", "", "[Verse 1]", "C        F", "What gift of grace", "Am   G", "is Jesus", "", "Chorus", "F    C", "To this I hold"],
    );
    expect(makeProclaimSong(encoded, { title: "Yet Not I", artist: "CityAlight" })).toBe(
      "Title: Yet Not I\nAuthor: CityAlight\nCopyright: \nCCLI: \n\nVerse 1\nWhat gift of grace\nis Jesus\n\nChorus\nTo this I hold\n",
    );
  });
});
