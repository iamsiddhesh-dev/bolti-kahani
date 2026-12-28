/**
 * What everyone in the stories needs to talk with a child: Prism checks things, Sarvam 105B makes up words,
 * and Bulbul speaks. Who they are and what they look for is in their own file.
 */
import { askForMeaning, HOMES, isExplained, readMeaning, type Language } from './meaning.ts'

const SARVAM_URL = 'https://api.sarvam.ai'
export const TIME_LIMIT_MS = 4_000
const TRIES = 2
/** After this many tries that didn't fit, the next one ends with saying the line together. */
export const LAST_TRY = 2

/** They say something made up, or recorded lines one after the other. The game knows which voice file each one is. */
export type Answer<Recorded extends string = string> = {
  /** The child has told enough, so the story goes on. */
  believes: boolean
  /** It was a good answer, in English. If not, the game helps them a little more each time. */
  fits: boolean
} & (
  /** `say` is what the child meant, in English, for them to say. */
  | { made: { en: string; meaning: string; voice: string; say?: string } }
  | { recorded: Recorded[] }
)

export type SarvamOptions = {
  getKey: () => string
  sarvamUrl?: string
  timeLimitMs?: number
}

export type MadeUp = {
  en: string
  hi: string
  /** Their own idea, without the English they help the child to say. */
  idea: string
  say?: string
}

type Writing = {
  /** Who they are, and what they do now. */
  system: string
  /** What the child said and what they answer, the newest last. */
  examples: { asks: string; answers: object }[]
  asks: string
  /** The names of the texts to write. */
  names: string[]
  /** Gives nothing if the words can't be used. */
  read: (json: string) => MadeUp | undefined
  /** A yes or no question about the words. A yes means that no child should hear them. */
  isBad: (words: MadeUp) => { state: object; question: object }
}

type Voice = { speaker: string; [setting: string]: unknown }

export function createSarvam({ getKey, sarvamUrl = SARVAM_URL }: SarvamOptions) {
  async function sarvam(path: string, body: object, signal: AbortSignal): Promise<any> {
    const response = await fetch(sarvamUrl + path, {
      method: 'POST',
      headers: { 'api-subscription-key': getKey(), 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal,
    })
    if (!response.ok) throw new Error(`${path} answered ${response.status}`)
    return response.json()
  }

  /** Yes or no questions. Each answer is how likely a yes is, from 0 to 1. */
  async function judge<Name extends string>(state: object, questions: Record<Name, object>, signal: AbortSignal) {
    const { answers } = await sarvam('/v2/systemone', { model: 'sarvam-prism', state, questions }, signal)
    const chances = {} as Record<Name, number>
    for (const name in questions) {
      const chance = answers[name].noul
      if (typeof chance !== 'number') throw new Error('Prism gave no answer')
      chances[name] = chance
    }
    return chances
  }

  async function makeUp({ system, examples, asks, names, read, isBad }: Writing, signal: AbortSignal) {
    for (let i = 0; i < TRIES; i++) {
      const { choices } = await sarvam('/v2/chat/completions', {
        model: 'sarvam-105b-conversations',
        temperature: 0.4,
        max_tokens: 200,
        messages: [
          { role: 'system', content: system },
          ...examples.flatMap(({ asks, answers }) => [
            { role: 'user', content: asks },
            { role: 'assistant', content: JSON.stringify(answers) },
          ]),
          { role: 'user', content: asks },
        ],
        response_format: { type: 'json_schema', json_schema: { name: 'answer', strict: true, schema: shapeOf(names) } },
      }, signal)
      const words = read(choices[0].message.content)
      if (!words) continue
      const { state, question } = isBad(words)
      const { unkind } = await judge(state, { unkind: question }, signal)
      if (unkind < 0.5) return words
    }
    throw new Error('no answer was good enough')
  }

  /** What the words mean in the child's language. Without it the child still hears and reads the English. */
  async function explain({ hi, idea, say }: MadeUp, language: Language, who: string, signal: AbortSignal) {
    if (language === 'hi') return hi
    if (!isExplained(language)) return ''
    try {
      for (let i = 0; i < TRIES; i++) {
        const { choices } = await sarvam('/v2/chat/completions', askForMeaning(idea, language, who), signal)
        const meaning = readMeaning(choices[0].message.content, idea, language)
        if (meaning) return say ? `${meaning} ${HOMES[language].sayInEnglish} ${say}` : meaning
      }
    } catch {
      // Sarvam is slow or down. The words are ready, so they don't wait for this.
    }
    return ''
  }

  async function makeVoice(text: string, voice: Voice, signal: AbortSignal): Promise<string> {
    const { audios } = await sarvam('/text-to-speech', { ...voice, text }, signal)
    if (!audios?.[0]) throw new Error('Bulbul gave no sound')
    return audios[0]
  }

  /**
   * About one clip in three is slow or drags a word. So two are made at once, and the first good one is used. If both drag,
   * one more. If that drags too, the shortest will do when it is only a little slow.
   */
  async function speak(text: string, voice: Voice, signal: AbortSignal) {
    const longest = longestFor(text)
    const made: string[] = []
    const makeGood = async () => {
      const clip = await makeVoice(text, voice, signal)
      if (secondsOf(clip) <= longest) return clip
      made.push(clip)
      throw new Error('the voice dragged')
    }
    return Promise.any([makeGood(), makeGood()]).catch(makeGood).catch((problem) => {
      const [shortest] = made.sort((a, b) => a.length - b.length)
      if (shortest && secondsOf(shortest) <= longest * 1.15) return shortest
      throw problem
    })
  }

  return { judge, makeUp, explain, speak }
}

const shapeOf = (names: string[]) => ({
  type: 'object',
  properties: Object.fromEntries(names.map((name) => [name, { type: 'string' }])),
  required: names,
  additionalProperties: false,
})

/** Bulbul's mp3 is always 128 kbit a second, and base64 writes 3 bytes as 4 letters. */
const secondsOf = (voice: string) => (voice.length * 3) / 4 / 16_000
/** Seconds. Clips with a dragged word are longer than this, by 60 real ones. A sentence ends with a short pause, and so does a colon. */
const longestFor = (text: string) => 1.3 + text.length / 18 + 0.4 * (text.match(/[.!?:]+/g)?.length ?? 1)

/**
 * Prism does not read `criteria` when there is a question: swapping yes and no there changed nothing (Dec 28 2026).
 * So what counts as yes and no stands in the question itself.
 */
export const yesOrNo = (question: string, yes: string, no: string) => ({ type: 'noul', instructions: `${question} Yes: ${yes}. No: ${no}.` })

/** What the child may speak in place of English. All of them may know some Hindi. */
export const homeLanguage = (language: Language) => (isExplained(language) ? `Hindi or ${HOMES[language].name}` : 'Hindi')
