import { describe, expect, it } from "vitest";
import { joinChartSyllables } from "./join-syllables";

describe("joinChartSyllables", () => {
  it.each([
    ["Your hidden glory in cre - ation", "Your hidden glory in creation"],
    ["Now re - vealed in You Our Christ", "Now revealed in You Our Christ"],
    ["Ho - san - na in the highest", "Hosanna in the highest"],
    ["Hallelujah - praise the Lord", "Hallelujah - praise the Lord"],
    ["Jesus - Messiah", "Jesus - Messiah"],
  ])("%s", (input, output) => {
    expect(joinChartSyllables(input)).toBe(output);
  });

  it("keeps chords over the same letters in a chart", () => {
    expect(
      joinChartSyllables(
        [
          "Bm                  A/C#     D",
          "  Your hidden glory in cre - ation",
          "         G         Bm      A",
          "Now re - vealed in You Our Christ",
        ].join("\n"),
      ),
    ).toBe(
      [
        "Bm                  A/C#  D",
        "  Your hidden glory in creation",
        "      G         Bm      A",
        "Now revealed in You Our Christ",
      ].join("\n"),
    );
  });

  it("joins inline charts", () => {
    expect(
      joinChartSyllables("Your hidden glory in [A/C#]cre - [D]ation"),
    ).toBe("Your hidden glory in [A/C#]cre[D]ation");
  });
});
