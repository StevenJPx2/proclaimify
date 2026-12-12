/**
 * Chord charts stretch words to fit chords, like "cre - ation". Joins those back
 * into words, leaving dashes between whole words ("Holy - holy") alone.
 */
export function joinSyllables(text: string) {
  return text.replace(
    /([A-Za-z']+) +- +(?=([a-z][A-Za-z']*))/g,
    (match, left: string, _, offset: number, whole: string) => {
      const right = whole
        .slice(offset + match.length)
        .match(/^[a-z][A-Za-z']*/)![0];
      return left.length <= 4 || right.length <= 4 ? left : match;
    },
  );
}
