import { describe, expect, it } from "vitest";
import { joinSyllables } from "./join-syllables";

describe("joinSyllables", () => {
  it.each([
    ["Your hidden glory in cre - ation", "Your hidden glory in creation"],
    ["Now re - vealed in You Our Christ", "Now revealed in You Our Christ"],
    ["Ho - san - na in the highest", "Hosanna in the highest"],
    ["Hallelujah - praise the Lord", "Hallelujah - praise the Lord"],
    ["Jesus - Messiah", "Jesus - Messiah"],
  ])("%s", (input, output) => {
    expect(joinSyllables(input)).toBe(output);
  });
});
