import { describe, expect, it } from "vitest";
import { worshipTogetherChart } from "./worship-together-chart";

const lines = [
  "<div class=\"chord-pro-line\"> <div class=\"chord-pro-segment\"> <div class=\"chord-pro-note\"><span class=\"matchedChordContainer\"><span class=\"matchedChord\" chordnumber=\"???\" haspipe=\"false\"></span><span class=\"ignored\">&nbsp;</span></span></div> <div class=\"chord-pro-lyric\">Intro</div> </div> </div>",
  "<div class=\"chord-pro-line\"> <div class=\"chord-pro-segment\"> <div class=\"chord-pro-note\" data-original-chord=\"| Ab / / Db | Ab / / / |\">| <span>Ab</span> / / </div> </div> </div>",
  "<div class=\"chord-pro-line\"> <div class=\"chord-pro-segment\"> <div class=\"chord-pro-note\"><span class=\"ignored\">&nbsp;</span></div> <div class=\"chord-pro-lyric\">Verse 1</div> </div> </div>",
  "<div class=\"chord-pro-line\"> <div class=\"chord-pro-segment\"> <div class=\"chord-pro-note\"><span class=\"ignored\">&nbsp;</span></div> <div class=\"chord-pro-lyric\">Oh Your </div> </div> <div class=\"chord-pro-segment\"> <div class=\"chord-pro-note\" data-original-chord=\"Db\"><span>Db</span></div> <div class=\"chord-pro-lyric\">mercy never </div> </div> <div class=\"chord-pro-segment\"> <div class=\"chord-pro-note\" data-original-chord=\"Ab\"><span>Ab</span></div> <div class=\"chord-pro-lyric\">fails me</div> </div> </div>",
  "<div class=\"chord-pro-line\"> <div class=\"chord-pro-segment\"> <div class=\"chord-pro-note\" data-original-chord=\"Eb/G\"><span>Eb</span>/<span>G</span></div> <div class=\"chord-pro-lyric\">All my </div> </div> <div class=\"chord-pro-segment\"> <div class=\"chord-pro-note\" data-original-chord=\"Fm\"><span>F</span></div> <div class=\"chord-pro-lyric\">days</div> </div> </div>"
];

describe("worshipTogetherChart", () => {
  it("puts each chord over the lyric it starts on", () => {
    expect(worshipTogetherChart(lines)).toBe(
      [
        "Intro",
        "Ab Db Ab",
        "",
        "Verse 1",
        "        Db          Ab",
        "Oh Your mercy never fails me",
        "Eb/G   Fm",
        "All my days",
      ].join("\n"),
    );
  });

  it("keeps lyric-only lines together within a section", () => {
    const lyric = (text: string) =>
      `<div class="chord-pro-line"> <div class="chord-pro-segment"> <div class="chord-pro-note"></div> <div class="chord-pro-lyric">${text}</div> </div> </div>`;
    const chart = [
      "Verse 1",
      "Tear down the walls",
      "Is there something",
      "Chorus",
      "Here I am",
    ];

    expect(worshipTogetherChart(chart.map(lyric))).toBe(
      [...chart.slice(0, 3), "", ...chart.slice(3)].join("\n"),
    );
  });
});
