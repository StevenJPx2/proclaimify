import { describe, expect, it, vi } from "vitest";
import { determineScale, scaleInstructions } from "./determine-scale";

describe("determineScale", () => {
  it("asks Codex for the root as an enum and returns it", async () => {
    const complete = vi.fn().mockResolvedValue({ root: "Bb" });
    const state = {
      verse1: ["Bb F/A", "Eb/G Bb"],
      chorus1: ["F C", "G Bb"],
    };

    await expect(determineScale(state, complete)).resolves.toBe("Bb");
    expect(complete).toHaveBeenCalledWith({
      name: "song_scale",
      instructions: scaleInstructions,
      input: JSON.stringify(state),
      schema: expect.objectContaining({
        properties: {
          root: { type: "string", enum: expect.arrayContaining(["C", "Bb"]) },
        },
      }),
    });
  });

  it("rejects a root outside the scale list", async () => {
    const complete = vi.fn().mockResolvedValue({ root: "H" });
    await expect(determineScale({ v: ["C"] }, complete)).rejects.toThrow();
  });
});
