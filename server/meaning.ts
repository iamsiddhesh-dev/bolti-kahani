/** What the child listens in. Dada ji speaks English, and the meaning under his words is in this. */
export const LANGUAGES = ['en', 'hi', 'mr', 'bn', 'ta', 'gu'] as const
export type Language = (typeof LANGUAGES)[number]

/** Hindi is not here, because Dada ji writes that himself. */
type Explained = Exclude<Language, 'en' | 'hi'>

const EXAMPLES = [
  'The wolf wants to eat your sheep!',
  'It is not a joke? What did you see?',
  'You want me to come up the hill!',
  'You like mangoes? I like tea!',
]

type Home = {
  name: string
  /** The wolf and the sheep, as a speech machine writes them in English letters. */
  wolf: RegExp
  sheep: RegExp
  letters: RegExp
  /** What comes before the English that the child can say. */
  sayInEnglish: string
  /** What the examples mean, in the same order. */
  examples: string[]
}

export const HOMES: Record<Explained, Home> = {
  mr: {
    name: 'Marathi',
    wolf: /\bl[au]a?ndg\w*/gi,
    sheep: /\bme[nm]?dh[iy]\w*/gi,
    letters: /^[\u0900-\u097F\s,.!?'’-]+$/,
    sayInEnglish: 'इंग्रजीत असं बोल:',
    examples: [
      'लांडग्याला तुझ्या मेंढ्या खायच्या आहेत!',
      'ही गंमत नाही? तू काय पाहिलंस?',
      'मी डोंगरावर यावं, असं तुला वाटतं!',
      'तुला आंबे आवडतात? मला चहा आवडतो!',
    ],
  },
  bn: {
    name: 'Bengali',
    wolf: /\bnek[dr]\w*/gi,
    sheep: /\bbh[ae]r[ae]\w*/gi,
    letters: /^[\u0980-\u09FF\u0964\s,.!?'’-]+$/,
    sayInEnglish: 'ইংরেজিতে এভাবে বলো:',
    examples: [
      'নেকড়ে তোমার ভেড়া খেতে চায়!',
      'এটা ঠাট্টা নয়? তুমি কী দেখেছ?',
      'তুমি চাও আমি পাহাড়ে আসি!',
      'তোমার আম ভালো লাগে? আমার চা ভালো লাগে!',
    ],
  },
  ta: {
    name: 'Tamil',
    wolf: /\boo?naa?[iy]\w*/gi,
    sheep: /\baadu\w*/gi,
    letters: /^[\u0B80-\u0BFF\s,.!?'’-]+$/,
    sayInEnglish: 'ஆங்கிலத்தில் இப்படிச் சொல்:',
    examples: [
      'ஓநாய் உன் ஆடுகளைச் சாப்பிட நினைக்கிறது!',
      'இது விளையாட்டு இல்லையா? நீ என்ன பார்த்தாய்?',
      'நான் மலைக்கு வர வேண்டும் என்கிறாய்!',
      'உனக்கு மாம்பழம் பிடிக்குமா? எனக்கு டீ பிடிக்கும்!',
    ],
  },
  gu: {
    name: 'Gujarati',
    wolf: /\bvaru\w*/gi,
    sheep: /\bghet[au]\w*/gi,
    letters: /^[\u0A80-\u0AFF\s,.!?'’-]+$/,
    sayInEnglish: 'અંગ્રેજીમાં આમ બોલ:',
    examples: [
      'વરુ તારાં ઘેટાં ખાવા માગે છે!',
      'આ મજાક નથી? તેં શું જોયું?',
      'તું ઇચ્છે છે કે હું ટેકરી પર આવું!',
      'તને કેરી ગમે છે? મને ચા ગમે છે!',
    ],
  },
}

export const isExplained = (language: Language): language is Explained => language in HOMES

export function askForMeaning(en: string, language: Explained) {
  const { name, examples } = HOMES[language]
  return {
    model: 'sarvam-105b-conversations',
    temperature: 0.1,
    max_tokens: 200,
    messages: [
      {
        role: 'system',
        content: `An old man in a story talks to a small child. Say the same in simple, everyday ${name}, only in ${name} letters. One sentence for each sentence. Add nothing.`,
      },
      ...EXAMPLES.flatMap((example, i) => [
        { role: 'user', content: example },
        { role: 'assistant', content: JSON.stringify({ meaning: examples[i] }) },
      ]),
      { role: 'user', content: en },
    ],
    response_format: {
      type: 'json_schema',
      json_schema: {
        name: 'answer',
        strict: true,
        schema: {
          type: 'object',
          properties: { meaning: { type: 'string' } },
          required: ['meaning'],
          additionalProperties: false,
        },
      },
    },
  }
}

const sentencesIn = (text: string) => text.match(/[.!?।]+/g)?.length ?? 0

/** The model sometimes adds a sentence of its own. A wrong meaning is worse than none, so that gives nothing. */
export function readMeaning(json: string, en: string, language: Explained) {
  let meaning: unknown
  try {
    meaning = JSON.parse(json).meaning
  } catch {
    return undefined
  }
  if (typeof meaning !== 'string') return undefined
  const text = meaning.replace(/\s+/g, ' ').trim()
  const isSame = sentencesIn(text) === sentencesIn(en) && text.length <= en.length * 1.8 + 10
  return isSame && HOMES[language].letters.test(text) ? text : undefined
}
