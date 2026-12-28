export const wordsIn = (text: string): string[] => text.toLowerCase().match(/[\p{L}\p{M}']+/gu) ?? []

/** Sarvam often spells a well said "wolf" as "ulf", "ulph" or "olff". */
const OTHER_SPELLINGS: Record<string, RegExp> = {
  wolf: /^[uo]l(f+|ph)$/,
}

const isWord = (word: string, heard: string) => heard === word || !!OTHER_SPELLINGS[word]?.test(heard)

/** Easy to miss, for the child and for the mic. They light up when heard, but the story doesn't wait for them. */
const SMALL_WORDS = new Set(['it', 'was', 'a', 'is', 'that', 'me'])

export const isSaid = (line: string, lit: boolean[]) =>
  wordsIn(line).every((word, i) => lit[i] || SMALL_WORDS.has(word))

/**
 * For each word of the line, whether it has been heard. The words must come in the right order, with any
 * pauses between them. After a new try, the newest words count, so an old "wolf" can't finish a new "Go away".
 */
export function lightUp(line: string, heard: string): boolean[] {
  const words = wordsIn(line)
  const said = wordsIn(heard)
  // most[i][j]: how many of the first i words are in the first j heard, in order.
  const most = [said.map(() => 0).concat(0)]
  words.forEach((word, i) => {
    const row = [0]
    said.forEach((other, j) => {
      row.push(isWord(word, other) ? most[i][j] + 1 : Math.max(most[i][j + 1], row[j]))
    })
    most.push(row)
  })
  const lit = words.map(() => false)
  let j = said.length
  for (let i = words.length; i > 0; i--) {
    if (most[i - 1][j] === most[i][j]) continue
    while (!isWord(words[i - 1], said[j - 1])) j--
    lit[i - 1] = true
    j--
  }
  return lit
}
