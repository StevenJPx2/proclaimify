import { describe, expect, it } from "vitest";
import inset from "./inset-chords";
import lined from "./lined-chords";

describe("lined chords", () => {
  it("keeps the blank lines between sections", () => {
    const chart = [
      "Verse 1",
      "C       F",
      "Amazing grace",
      "",
      "Chorus",
      "G",
      "My chains are gone",
    ];

    expect(inset.decodeLyrics(lined.encodeLyrics(chart))).toBe(
      ["Verse 1", "[C]Amazing [F]grace", "", "Chorus", "[G]My chains are gone"].join(
        "\n",
      ),
    );
  });
});
