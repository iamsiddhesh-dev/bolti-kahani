import { expect, test } from 'vitest'
import { isSaid, lightUp } from './words'

test('words light up when heard, whatever the case or punctuation', () => {
  expect(lightUp('Help! A wolf!', 'help a')).toEqual([true, true, false])
  expect(lightUp('Help! A wolf!', 'Help, a WOLF.')).toEqual([true, true, true])
})

test('a word said once lights up once', () => {
  expect(lightUp('Wolf! Wolf!', 'Wolf')).toEqual([true, false])
  expect(lightUp('Wolf! Wolf!', 'wolf, wolf')).toEqual([true, true])
  expect(lightUp('Wolf! Wolf!', 'Wolf! Wolf! Wolf!')).toEqual([true, true])
})

test('close words do not count', () => {
  expect(lightUp('Wolf! Wolf!', 'golf wolf')).toEqual([true, false])
  expect(lightUp('Wolf! Wolf!', 'wolfish')).toEqual([false, false])
})

test('a wolf counts however Sarvam spells it', () => {
  for (const heard of ['Ulf Ulf.', 'Ulph, ulph.', 'Olff Olff.', 'Wolf Ulf.']) {
    expect(lightUp('Wolf! Wolf!', heard)).toEqual([true, true])
  }
  expect(lightUp('Wolf! Wolf!', 'Ulf ul')).toEqual([true, false])
  expect(lightUp('Wolf! Wolf!', 'Bhediya bhediya.')).toEqual([false, false])
})

test('the story does not wait for small words', () => {
  const isEnough = (line: string, heard: string) => isSaid(line, lightUp(line, heard))
  expect(isEnough('It was a joke.', 'it was joke')).toBe(true)
  expect(isEnough('It was a joke.', 'It was a')).toBe(false)
  expect(isEnough('Come here!', 'come')).toBe(false)
  expect(isEnough('Wolf! Wolf!', 'wolf')).toBe(false)
})

test('the whole line is needed, in order, and a new try starts again', () => {
  const line = 'Go away, wolf!'
  // Heard from a real player: "wolf" from the first try must not finish the second one.
  expect(lightUp(line, 'Now Wolf.')).toEqual([false, false, true])
  expect(lightUp(line, 'Now Wolf. Go away')).toEqual([true, true, false])
  expect(lightUp(line, 'Now Wolf. Go away Ulf.')).toEqual([true, true, true])
  expect(lightUp(line, 'wolf go')).toEqual([true, false, false])
  expect(lightUp(line, 'go wolf. away')).toEqual([true, true, false])
})

test('pauses and extra words between the words are fine', () => {
  expect(lightUp('Go away, wolf!', 'Go. Um, away. You, wolf.')).toEqual([true, true, true])
  expect(lightUp('Go away, wolf!', 'go go away wolf wolf')).toEqual([true, true, true])
})

test('“Yes, it is mine” is as good as “Yes, that is mine!”', () => {
  const line = 'Yes, that is mine!'
  for (const heard of ['Yes, it is mine.', 'Yes it is mine', 'yes, mine']) expect(isSaid(line, lightUp(line, heard))).toBe(true)
  for (const heard of ['Yes.', 'It is mine.', 'No, it is not mine.']) expect(isSaid(line, lightUp(line, heard))).toBe(false)
})
