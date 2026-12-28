/** What the child listens in. Dada ji speaks English, and the meaning under his words is in this. */
export const LANGUAGES = ['en', 'hi', 'mr', 'bn', 'ta', 'gu', 'te', 'kn', 'or', 'pa'] as const
export type Language = (typeof LANGUAGES)[number]

/** Hindi is not here, because Dada ji writes that himself. */
type Explained = Exclude<Language, 'en' | 'hi'>

const EXAMPLES = [
  'The wolf wants to eat your sheep!',
  'It is not a joke? What did you see?',
  'I must come up the hill!',
  'You like mangoes? I like tea!',
  'You want my help?',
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
      'मला डोंगरावर यायला हवं!',
      'तुला आंबे आवडतात? मला चहा आवडतो!',
      'तुला माझी मदत हवी आहे?',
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
      'আমাকে পাহাড়ে আসতে হবে!',
      'তোমার আম ভালো লাগে? আমার চা ভালো লাগে!',
      'তুমি আমার সাহায্য চাও?',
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
      'நான் மலைக்கு வர வேண்டும்!',
      'உனக்கு மாம்பழம் பிடிக்குமா? எனக்கு டீ பிடிக்கும்!',
      'உனக்கு என் உதவி வேண்டுமா?',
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
      'મારે ટેકરી પર આવવું પડશે!',
      'તને કેરી ગમે છે? મને ચા ગમે છે!',
      'તને મારી મદદ જોઈએ છે?',
    ],
  },
  te: {
    name: 'Telugu',
    wolf: /\bth?o+[dr][ae]l\w*/gi,
    sheep: /\bgorr?el?u?\w*/gi,
    letters: /^[\u0C00-\u0C7F\u200C\s,.!?'’-]+$/,
    sayInEnglish: 'ఇంగ్లీషులో ఇలా చెప్పు:',
    examples: [
      'తోడేలు నీ గొర్రెలను తినాలనుకుంటోంది!',
      'ఇది తమాషా కాదా? నువ్వు ఏం చూశావు?',
      'నేను కొండ మీదికి రావాలి!',
      'నీకు మామిడిపండ్లు ఇష్టమా? నాకు టీ ఇష్టం!',
      'నీకు నా సహాయం కావాలా?',
    ],
  },
  kn: {
    name: 'Kannada',
    wolf: /\bth?ola\w*/gi,
    sheep: /\bkuri\w*/gi,
    letters: /^[\u0C80-\u0CFF\u200C\s,.!?'’-]+$/,
    sayInEnglish: 'ಇಂಗ್ಲಿಷಿನಲ್ಲಿ ಹೀಗೆ ಹೇಳು:',
    examples: [
      'ತೋಳ ನಿನ್ನ ಕುರಿಗಳನ್ನು ತಿನ್ನಲು ನೋಡುತ್ತಿದೆ!',
      'ಇದು ತಮಾಷೆ ಅಲ್ಲವಾ? ನೀನು ಏನು ನೋಡಿದೆ?',
      'ನಾನು ಬೆಟ್ಟಕ್ಕೆ ಬರಬೇಕು!',
      'ನಿನಗೆ ಮಾವಿನಹಣ್ಣು ಇಷ್ಟವಾ? ನನಗೆ ಟೀ ಇಷ್ಟ!',
      'ನಿನಗೆ ನನ್ನ ಸಹಾಯ ಬೇಕಾ?',
    ],
  },
  or: {
    name: 'Odia',
    wolf: /\bgadhi[ay]\w*/gi,
    sheep: /\bmendh?a\w*/gi,
    letters: /^[\u0B00-\u0B7F\u0964\s,.!?'’-]+$/,
    sayInEnglish: 'ଇଂରାଜୀରେ ଏମିତି କହ:',
    examples: [
      'ଗଧିଆ ତୋ ମେଣ୍ଢାଙ୍କୁ ଖାଇବାକୁ ଚାହୁଁଛି!',
      'ଏହା ମଜା ନୁହେଁ? ତୁ କ’ଣ ଦେଖିଲୁ?',
      'ମୋତେ ପାହାଡ଼କୁ ଆସିବାକୁ ହେବ!',
      'ତୋତେ ଆମ୍ବ ଭଲ ଲାଗେ? ମୋତେ ଚା ଭଲ ଲାଗେ!',
      'ତୁ ମୋ ସାହାଯ୍ୟ ଚାହୁଁଛୁ?',
    ],
  },
  pa: {
    name: 'Punjabi',
    wolf: /\bbh?agh?[iy]\w*/gi,
    sheep: /\bbhe[dr]a\w*/gi,
    letters: /^[\u0A00-\u0A7F\u0964\s,.!?'’-]+$/,
    sayInEnglish: 'ਅੰਗਰੇਜ਼ੀ ਵਿੱਚ ਇਉਂ ਬੋਲ:',
    examples: [
      'ਬਘਿਆੜ ਤੇਰੀਆਂ ਭੇਡਾਂ ਖਾਣਾ ਚਾਹੁੰਦਾ ਹੈ!',
      'ਇਹ ਮਜ਼ਾਕ ਨਹੀਂ? ਤੂੰ ਕੀ ਦੇਖਿਆ?',
      'ਮੈਨੂੰ ਪਹਾੜੀ ’ਤੇ ਆਉਣਾ ਚਾਹੀਦਾ ਹੈ!',
      'ਤੈਨੂੰ ਅੰਬ ਪਸੰਦ ਹਨ? ਮੈਨੂੰ ਚਾਹ ਪਸੰਦ ਹੈ!',
      'ਤੈਨੂੰ ਮੇਰੀ ਮਦਦ ਚਾਹੀਦੀ ਹੈ?',
    ],
  },
}

export const isExplained = (language: Language): language is Explained => language in HOMES

/** “You want me to save your sheep” was turned around in some languages: “I want you to save my sheep”. */
const simply = (en: string) => en.replace(/\b(do )?you want me to\b/gi, 'I must')

/** `who` says it, like “An old man”. */
export function askForMeaning(en: string, language: Explained, who: string) {
  const { name, examples } = HOMES[language]
  return {
    model: 'sarvam-105b-conversations',
    temperature: 0.1,
    max_tokens: 200,
    messages: [
      {
        role: 'system',
        content: `${who} in a story talks to a small child. Say the same in simple, everyday ${name}, only in ${name} letters. One sentence for each sentence. Add nothing.`,
      },
      ...EXAMPLES.flatMap((example, i) => [
        { role: 'user', content: example },
        { role: 'assistant', content: JSON.stringify({ meaning: examples[i] }) },
      ]),
      { role: 'user', content: simply(en) },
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
