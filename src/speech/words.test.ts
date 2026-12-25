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
