import { songSectionRegex } from "../constants";
import type { EncodedLyrics } from "../lyric-types/types";

export type SongInfo = { title: string; artist: string };

function isHeading(line: string) {
  return line.length <= 30 && songSectionRegex.test(line) && !/[,.!?]/.test(line);
}

/** The song as a Proclaim lyrics file: a header block, then each section's sung lines. */
export function makeProclaimSong(encodedLyrics: EncodedLyrics, { title, artist }: SongInfo) {
  const sections: { name: string; lines: string[] }[] = [];

  for (const line of encodedLyrics) {
    const text = line.map(({ lyrics }) => lyrics.join("")).join("").replace(/\s+/g, " ").trim();
    if (!text) continue;
    if (isHeading(text)) {
      sections.push({ name: text.replace(/^[[({]|[\])}]$|:$/g, "").trim(), lines: [] });
      continue;
    }
    if (!sections.length) sections.push({ name: "Verse 1", lines: [] });
    sections.at(-1)!.lines.push(text);
  }

  const header = [`Title: ${title}`, `Author: ${artist}`, "Copyright: ", "CCLI: "];
  const body = sections
    .filter(({ lines }) => lines.length)
    .map(({ name, lines }) => [name, ...lines].join("\n"));

  return [header.join("\n"), ...body].join("\n\n") + "\n";
}
