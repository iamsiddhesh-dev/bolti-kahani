export const wordsIn = (text: string): string[] => text.toLowerCase().match(/[\p{L}\p{M}']+/gu) ?? []

/** Sarvam often spells a well said "wolf" as "ulf", "ulph" or "olff". */
const OTHER_SPELLINGS: Record<string, RegExp> = {
  wolf: /^[uo]l(f+|ph)$/,
}

const isWord = (word: string, heard: string) => heard === word || !!OTHER_SPELLINGS[word]?.test(heard)

/** For each word of the line, whether it has been heard. "Wolf! Wolf!" needs two wolves. */
export function lightUp(line: string, heard: string): boolean[] {
  const unused = wordsIn(heard)
  return wordsIn(line).map((word) => {
    const found = unused.findIndex((other) => isWord(word, other))
    if (found >= 0) unused.splice(found, 1)
    return found >= 0
  })
}
