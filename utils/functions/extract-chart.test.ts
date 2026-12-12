import { describe, expect, it } from "vitest";
import { extractChart } from "./extract-chart";

describe("extractChart", () => {
  it("finds the chart among the page's other text", () => {
    const page = [
      "Home  Songs  Artists",
      "Bm",
      "Bm5+",
      "D9/F#",
      "G9",
      "5",
      "Next",
      "Key: D",
      "[Verse 1]",
      " D9           D9/F#",
      "You were the word at the beginning",
      "          G9          Bm      A",
      "One with God the Lord most high",
      "",
      "Chorus",
      "D                A",
      "What a beautiful name it is",
      "Bm     A      G",
      "The name of Jesus Christ my King",
      "A",
      "B",
      "C",
      "Share this song",
    ].join("\n");
    expect(extractChart(page)).toBe(page.split("\n").slice(8, 19).join("\n"));
  });

  it("joins chords to their words across a blank line", () => {
    expect(
      extractChart(
        "D   G\n\nYou were the word\n\nBm  A\n\nOne with God\n\nG   D\n\nNow revealed",
      ),
    ).toBe(
      "D   G\nYou were the word\n\nBm  A\nOne with God\n\nG   D\nNow revealed",
    );
  });

  it("finds inline chords", () => {
    const page =
      "Menu\n[G]Amazing [C]grace how [G]sweet the sound\nThat [G]saved a [D]wretch like me\n[G]I once was [C]lost\nFooter";
    expect(extractChart(page)).toBe(page.split("\n").slice(1, 4).join("\n"));
  });

  it("returns null for a page without chords", () => {
    expect(extractChart("Just some\nwords on\na page")).toBeNull();
  });
});
