import { songSectionRegex } from "../constants";

const text = (html: string) =>
  html
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#39;|&#x27;|&rsquo;/g, "'");

type Segment = { chord: string; lyric: string };

function segments(lineHtml: string): Segment[] {
  return lineHtml
    .split('class="chord-pro-segment"')
    .slice(1)
    .map((html) => ({
      chord: text(html.match(/data-original-chord="([^"]*)"/)?.[1] ?? "")
        // Bar lines like "| Ab / / Db |" keep only the chords.
        .replace(/(^|\s)[|/](?=\s|$)/g, " ")
        .replace(/\s+/g, " ")
        .trim(),
      lyric: text(
        html.match(/class="chord-pro-lyric">([\s\S]*?)<\/div>/)?.[1] ?? "",
      ),
    }));
}

/** Puts each chord over the lyric it starts on, as a chord line above a lyric line. */
function lined(parts: Segment[]) {
  let chords = "";
  let lyrics = "";

  for (const { chord, lyric } of parts) {
    if (chord) {
      const column = Math.max(lyrics.length, chords ? chords.length + 1 : 0);
      chords = chords.padEnd(column) + chord;
      lyrics = lyrics.padEnd(column);
    }

    lyrics += lyric;
  }

  return [chords.trimEnd(), lyrics.trimEnd()].filter(Boolean);
}

/**
 * Worship Together marks each line of a chart as segments, each a chord and
 * the lyric it starts on. Rebuilds them as a plain chord-over-lyric chart.
 */
export function worshipTogetherChart(lineHtmls: string[]) {
  const out: string[] = [];

  for (const html of lineHtmls) {
    const parts = segments(html);
    const isHeading =
      parts.length === 1 &&
      !parts[0]!.chord &&
      songSectionRegex.test(parts[0]!.lyric.trim());

    if (isHeading && out.length) out.push("");
    out.push(...lined(parts));
  }

  return out.join("\n");
}
