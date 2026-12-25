export const wordsIn = (text: string): string[] =>
  text.toLowerCase().match(/[\p{L}\p{M}']+/gu) ?? []

/** For each word of the line, whether it has been heard. */
export function lightUp(line: string, heard: string): boolean[] {
  const said = new Set(wordsIn(heard))
  return wordsIn(line).map((word) => said.has(word))
}
