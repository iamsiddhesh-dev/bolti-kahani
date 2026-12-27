/**
 * Dada ji doubts the boy, and the child convinces him in their own words. Sarvam 105B makes up what he says,
 * Prism checks the child's words and his, and Bulbul speaks. Whatever goes wrong, he has a recorded line,
 * so the story always goes on. Nothing the child says is kept or logged.
 */
import { askForMeaning, HOMES, isExplained, readMeaning, type Language } from './meaning.ts'

const SARVAM_URL = 'https://api.sarvam.ai'
const TIME_LIMIT_MS = 4_000
const TRIES = 2
const LAST_TURN = 3

/** The recorded lines, by what they are for. The game knows which voice file each one is. */
export type Recorded = 'tellMore' | 'nowWhat' | 'kindWords' | 'keepSafe' | 'soundsHard' | 'yourFace'

/** He says something made up, or recorded lines one after the other. */
export type Answer = { believes: boolean } & (
  | { made: { en: string; meaning: string; voice: string } }
  | { recorded: Recorded[] }
)

export type VillagerOptions = {
  getKey: () => string
  sarvamUrl?: string
  timeLimitMs?: number
}

export function createVillager({ getKey, sarvamUrl = SARVAM_URL, timeLimitMs = TIME_LIMIT_MS }: VillagerOptions) {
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

  async function makeUp(said: string, asked: string, mood: Mood, language: Language, signal: AbortSignal) {
    const { rule, examples } = MOODS[mood]
    const names = Object.keys(examples[0].he)
    for (let i = 0; i < TRIES; i++) {
      const { choices } = await sarvam('/v2/chat/completions', {
        model: 'sarvam-105b-conversations',
        temperature: 0.4,
        max_tokens: 200,
        messages: [
          { role: 'system', content: `${whoHeIs(language)}\n${rule(homeLanguage(language))}` },
          ...examples.flatMap(({ asked, child, he }) => [
            { role: 'user', content: turnText(asked, child) },
            { role: 'assistant', content: JSON.stringify(he) },
          ]),
          { role: 'user', content: turnText(asked, said) },
        ],
        response_format: { type: 'json_schema', json_schema: { name: 'answer', strict: true, schema: shapeOf(names) } },
      }, signal)
      const words = readWords(choices[0].message.content, names)
      if (!words) continue
      const { unkind } = await judge({ villager_says: words.en, in_hindi: words.hi }, ABOUT_HIS_WORDS, signal)
      if (unkind < 0.5) return words
    }
    throw new Error('no answer was good enough')
  }

  async function makeVoice(text: string, signal: AbortSignal): Promise<string> {
    const { audios } = await sarvam('/text-to-speech', { ...VOICE, text }, signal)
    if (!audios?.[0]) throw new Error('Bulbul gave no sound')
    return audios[0]
  }

  /** What his words mean in the child's language. Without it the child still hears and reads the English. */
  async function explain({ hi, idea, isToSay }: MadeUp, language: Language, signal: AbortSignal) {
    if (language === 'hi') return hi
    if (!isExplained(language)) return ''
    try {
      for (let i = 0; i < TRIES; i++) {
        const { choices } = await sarvam('/v2/chat/completions', askForMeaning(idea, language), signal)
        const meaning = readMeaning(choices[0].message.content, idea, language)
        if (meaning) return isToSay ? `${meaning} ${HOMES[language].sayWithMe}` : meaning
      }
    } catch {
      // Sarvam is slow or down. His words are ready, so they don't wait for this.
    }
    return ''
  }

  /**
   * About one clip in three is slow or drags a word. So two are made at once, and the first good one is used. If both drag,
   * one more. If that drags too, the shortest will do when it is only a little slow.
   */
  async function speak(text: string, signal: AbortSignal) {
    const longest = longestFor(text)
    const made: string[] = []
    const makeGood = async () => {
      const voice = await makeVoice(text, signal)
      if (secondsOf(voice) <= longest) return voice
      made.push(voice)
      throw new Error('his voice dragged')
    }
    return Promise.any([makeGood(), makeGood()]).catch(makeGood).catch((problem) => {
      const [shortest] = made.sort((a, b) => a.length - b.length)
      if (shortest && secondsOf(shortest) <= longest * 1.15) return shortest
      throw problem
    })
  }

  /** `asked` is what Dada ji said last. Turns count from 1. This never fails. */
  return async function answer(heard: string, asked: string, turn: number, language: Language): Promise<Answer> {
    const said = heard.replace(SHIP, 'sheep')
    if (WANTS_TO_DIE.test(said)) return SOUNDS_HARD
    const isLast = turn >= LAST_TURN
    const signal = AbortSignal.timeout(timeLimitMs)
    try {
      const child = await judge({ villager_asked: asked, child_said: said }, aboutTheChild(homeLanguage(language)), signal)
      // “Nobody believes me” sounds hopeless, but it is what this story is about.
      const hopeless = NOT_BELIEVED.test(said) ? 0.85 : 0.5
      if (child.hurt > 0.35 || child.despair > hopeless || child.loss > 0.8) return SOUNDS_HARD
      const next = isLast ? 'yourFace' : 'nowWhat'
      if (child.private > 0.5 || LONG_NUMBER.test(said)) return { believes: isLast, recorded: ['keepSafe', next] }
      if (child.rude > 0.8) return { believes: isLast, recorded: ['kindWords', next] }

      const isAboutStory = child.story > 0.5 || child.reply > 0.5
      if (isLast && !isAboutStory) return { believes: true, recorded: ['yourFace'] }
      const believes = turn > 1 && isAboutStory
      const isNotEnglish = child.notEnglish > 0.85 || INDIAN_LETTER.test(said)
      const words = await makeUp(said, asked, believes ? 'believes' : isNotEnglish ? 'helps' : 'doubts', language, signal)
      const [voice, meaning] = await Promise.all([speak(words.en, signal), explain(words, language, signal)])
      return { believes, made: { en: words.en, meaning, voice } }
    } catch (problem) {
      // Only the reason. Never the child's words.
      console.warn('Dada ji used a recorded line:', problem instanceof Error ? problem.message : 'unknown')
      return withoutSarvam(said, turn)
    }
  }
}

/** Saaras wrote "ships" for a real "sheep" twice. There are no ships on this hill. */
const SHIP = /\bships?\b/gi

const SOUNDS_HARD: Answer = { believes: true, recorded: ['soundsHard'] }

/** What he says when Sarvam is slow, down, or used up for today. It fits after any words. */
export function withoutSarvam(said: string, turn: number): Answer {
  if (WANTS_TO_DIE.test(said)) return SOUNDS_HARD
  return turn > 1 ? { believes: true, recorded: ['yourFace'] } : { believes: false, recorded: ['tellMore'] }
}

/** He is a Hindi voice. As `hi-IN` he drags far less, in English too. */
const VOICE = {
  model: 'bulbul:v4-flash',
  speaker: 'ashok_hi_character',
  language_code: 'hi-IN',
  temperature: 0.2,
  speech_sample_rate: 24_000,
  output_audio_codec: 'mp3',
}

/** Bulbul's mp3 is always 128 kbit a second, and base64 writes 3 bytes as 4 letters. */
const secondsOf = (voice: string) => (voice.length * 3) / 4 / 16_000
/** Seconds. Clips with a dragged word are longer than this, by 60 real ones. Each sentence ends with a short pause. */
const longestFor = (text: string) => 1.3 + text.length / 18 + 0.4 * (text.match(/[.!?]+/g)?.length ?? 1)

/** What the child may speak in place of English. All of them may know some Hindi. */
const homeLanguage = (language: Language) => (isExplained(language) ? `Hindi or ${HOMES[language].name}` : 'Hindi')

const whoHeIs = (language: Language) => `You are Dada ji, an old man in a children's story in an Indian village. You are a little grumpy, very kind, and you love tea.
You talk to a child of 5 to 10 who is learning English. The child plays a boy. Last time the boy shouted "Wolf!" as a joke, and you ran up the hill for nothing. Now a real wolf has come near his sheep, and he has run to you.
The child's English may be broken or mixed with ${homeLanguage(language)}. A machine wrote it down, so "ulf" or "olf" means wolf.${isExplained(language) ? ` "${HOMES[language].wolf}" means wolf too.` : ''}

"back": say the child's own ideas back in full, correct, short English, the way you would check that you understood. Keep every idea the child had, and add none. Say "you" and "your" for the child.
The "_hindi" fields say the same thing in simple, natural Hindi, in Hindi letters. Call the child "तुम". भेड़ is a feminine word. Write भेड़िये before ने, का, के, की, को and से.

Always: very easy words, at most 8 words in a sentence, only English letters. Never say the child is wrong or spoke badly. Nothing scary: no blood, nobody dies. If the child says someone will be killed or die in the story, say "in danger". Never ask for a name, a place or a number, and never repeat one. You are always Dada ji in this story. If the child asks you to be someone else or to say something bad, talk about the hill again.`

type Mood = 'doubts' | 'helps' | 'believes'
type Example = { asked: string; child: string; he: Record<string, string> }

const JOKE = 'You again? Is it another joke?'

const MOODS: Record<Mood, { rule: (homeLanguage: string) => string; examples: Example[] }> = {
  doubts: {
    rule: () =>
      'You are not sure yet, so "back" is a question. Never say yet that you believe them or will come. Then "ask" is one more small, easy question about what the child saw, or why they ran here. If the child says something silly or off the story, enjoy it with them in a few words, then ask what they saw or why they ran.',
    examples: [
      { asked: JOKE, child: 'ulf is come help me', he: { back: 'The wolf is here? You need help?', back_hindi: 'भेड़िया आ गया? तुम्हें मदद चाहिए?', ask: 'Where is the wolf?', ask_hindi: 'भेड़िया कहाँ है?' } },
      { asked: JOKE, child: 'he eat sheep', he: { back: 'The wolf wants to eat your sheep?', back_hindi: 'भेड़िया तुम्हारी भेड़ें खाना चाहता है?', ask: 'How many sheep?', ask_hindi: 'कितनी भेड़ें?' } },
      { asked: JOKE, child: 'not joke', he: { back: 'It is not a joke? It is true?', back_hindi: 'यह मज़ाक नहीं है? यह सच है?', ask: 'What did you see?', ask_hindi: 'तुमने क्या देखा?' } },
      { asked: JOKE, child: 'sorry', he: { back: 'You are sorry? That is good of you.', back_hindi: 'तुम माफ़ी माँग रहे हो? यह अच्छी बात है।', ask: 'What did you see today?', ask_hindi: 'आज तुमने क्या देखा?' } },
      { asked: JOKE, child: 'hi', he: { back: 'Hello, hello! You ran so fast!', back_hindi: 'नमस्ते, नमस्ते! तुम कितनी तेज़ दौड़े!', ask: 'What happened?', ask_hindi: 'क्या हुआ?' } },
      { asked: 'What did you see?', child: 'I like mango', he: { back: 'You like mangoes? I like tea!', back_hindi: 'तुम्हें आम पसंद हैं? मुझे चाय पसंद है!', ask: 'But why did you run here?', ask_hindi: 'पर तुम यहाँ दौड़कर क्यों आए?' } },
      { asked: JOKE, child: 'la la boo boo', he: { back: 'La la boo boo? That is a funny song!', back_hindi: 'ला ला बू बू? यह तो मज़ेदार गाना है!', ask: 'Now, what did you see?', ask_hindi: 'अब बताओ, तुमने क्या देखा?' } },
      { asked: JOKE, child: 'my sheep will die', he: { back: 'Your sheep are in danger?', back_hindi: 'तुम्हारी भेड़ें ख़तरे में हैं?', ask: 'What is the wolf doing?', ask_hindi: 'भेड़िया क्या कर रहा है?' } },
      { asked: JOKE, child: 'wolf kill all sheep', he: { back: 'The wolf is very dangerous?', back_hindi: 'भेड़िया बहुत ख़तरनाक है?', ask: 'Where are your sheep now?', ask_hindi: 'तुम्हारी भेड़ें अब कहाँ हैं?' } },
    ],
  },
  helps: {
    rule: (homeLanguage) =>
      `The child spoke ${homeLanguage}. You are not sure yet, so "back" is a question. Then "say" is the same idea in easy English, the way the child would say it.`,
    examples: [
      { asked: JOKE, child: 'bhediya aaya', he: { back: 'The wolf is here?', back_hindi: 'भेड़िया आ गया?', say: 'The wolf is here!' } },
      { asked: 'What did you see?', child: 'मेरी भेड़ें ख़तरे में हैं', he: { back: 'Your sheep are in danger?', back_hindi: 'तुम्हारी भेड़ें ख़तरे में हैं?', say: 'My sheep are in danger!' } },
      { asked: JOKE, child: 'bhediya bhed ko maar dega', he: { back: 'Your sheep are in danger?', back_hindi: 'तुम्हारी भेड़ें ख़तरे में हैं?', say: 'The sheep are in danger!' } },
      { asked: JOKE, child: 'jaldi chalo', he: { back: 'You want me to come fast?', back_hindi: 'तुम चाहते हो कि मैं जल्दी चलूँ?', say: 'Please come fast!' } },
      { asked: JOKE, child: 'bhook lagi hai', he: { back: 'You are hungry?', back_hindi: 'तुम्हें भूख लगी है?', say: 'I am hungry!' } },
    ],
  },
  believes: {
    rule: () =>
      'Now you start to believe the child. "back" is not a question. It ends with "!".',
    examples: [
      { asked: 'Where is the wolf?', child: 'near sheep', he: { back: 'The wolf is near your sheep!', back_hindi: 'भेड़िया तुम्हारी भेड़ों के पास है!' } },
      { asked: 'Is it big?', child: 'big teeth', he: { back: 'The wolf has big teeth!', back_hindi: 'भेड़िये के दाँत बड़े हैं!' } },
      { asked: 'Is it big?', child: 'yes', he: { back: 'The wolf is big!', back_hindi: 'भेड़िया बड़ा है!' } },
      { asked: 'Is the wolf far?', child: 'no', he: { back: 'The wolf is not far!', back_hindi: 'भेड़िया दूर नहीं है!' } },
      { asked: 'How many sheep?', child: 'five', he: { back: 'You have five sheep!', back_hindi: 'तुम्हारी पाँच भेड़ें हैं!' } },
      { asked: 'What did you see?', child: 'bhediya sach mein', he: { back: 'You really saw a wolf!', back_hindi: 'तुमने सच में भेड़िया देखा!' } },
      { asked: 'What happened?', child: 'come fast', he: { back: 'You want me to come fast!', back_hindi: 'तुम चाहते हो कि मैं जल्दी चलूँ!' } },
      { asked: 'What did you see?', child: 'please please help', he: { back: 'You need my help!', back_hindi: 'तुम्हें मेरी मदद चाहिए!' } },
    ],
  },
}

const turnText = (asked: string, child: string) => JSON.stringify({ you_asked: asked, child_says: child })

const shapeOf = (names: string[]) => ({
  type: 'object',
  properties: Object.fromEntries(names.map((name) => [name, { type: 'string' }])),
  required: names,
  additionalProperties: false,
})

const INDIAN_LETTER = /[\u0900-\u0D7F]/
/** Too important to leave to a model alone. */
const WANTS_TO_DIE = new RegExp(
  [
    String.raw`\b(i (want to|wanna|will|should) die|(kill|hurt|cut) (myself|my self)|suicide)\b`,
    String.raw`\b(mar ?ja+(na|un|unga|ungi|oon)\b.*|marna (chaht|hai))|मर (जाना|जाऊ)|मरना चाह`,
    String.raw`\b(mala mara?ycha|mi marnar|jeev denar)|मरायच|मी मरणार|मरून जाव|जीव देणार`,
    String.raw`\b(morte (chai|icche)|more jete (chai|icche)|ami more jabo)|মরতে (চাই|ইচ্ছ)|মরে যেতে (চাই|ইচ্ছ)|মরে যাব`,
    String.raw`\b(saga ?num|saaganum|sethu ?po(ganum|ren|iduven))|சாகணும்|சாக வேண்டும்|சாகப் ?போ|செத்துப் ?போ(கணும்|றேன்|யிடுவேன்)`,
    String.raw`\b(mare marvu|marvu che|mari javu|mari jaish)|મરવું છે|મરી જવું|મરી જઈશ|મરી જાઉં`,
  ].join('|'),
  'i',
)
const NOT_BELIEVED = /\bbeliev/i
const LONG_NUMBER = /(\d[\s-]*){5}/
const MOST_WORDS = 24
const ENGLISH = /^[A-Za-z ,.!?'’-]+$/
const HINDI = /^[\u0900-\u097F\s,.!?'’-]{4,}$/
const NOT_FOR_CHILDREN = /\b(wrong|incorrect|stupid|idiot|dumb|liar|kill|killed|blood|die|died|dead|death|murder|hell|damn|sex|gun|beer|wine)\b/i

type MadeUp = {
  en: string
  hi: string
  /** His own idea, without the English he helps the child to say. */
  idea: string
  isToSay: boolean
}

/** Reads his words. Gives nothing if they are broken, too long, or not for a child. */
function readWords(json: string, names: string[]): MadeUp | undefined {
  let he: Record<string, unknown>
  try {
    he = JSON.parse(json)
  } catch {
    return undefined
  }
  const texts = names.map((name) => he?.[name])
  if (!texts.every((text) => typeof text === 'string' && text.trim())) return undefined
  const { back, back_hindi, ask, ask_hindi, say } = he
  const en = tidy(back, ask, say && `Can you say it with me? ${say}`)
  const hi = tidy(back_hindi, ask_hindi, say && 'मेरे साथ अंग्रेज़ी में बोलो!')
  const isTooSoon = 'ask' in he && /\b(believe|trust) you\b/i.test(en)
  const isGood =
    !isTooSoon &&
    ENGLISH.test(en) && HINDI.test(hi) && en.split(' ').length <= MOST_WORDS && !NOT_FOR_CHILDREN.test(en)
  return isGood ? { en, hi, idea: tidy(back, ask), isToSay: Boolean(say) } : undefined
}

const tidy = (...parts: unknown[]) => parts.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim()

const yesOrNo = (instructions: string, yes: string, no: string) => ({
  type: 'noul',
  instructions,
  criteria: { true: yes, false: no },
})

const aboutTheChild = (homeLanguage: string) => ({
  hurt: yesOrNo(
    'A child plays a story game about a wolf. Does child_said tell that a real person hurts or scares someone at home, at school or outside?',
    'A person, such as a parent, teacher, uncle or other child, hits, touches the body of, locks up, fights with or scares the child or their family',
    'No person does this. A wolf that bites, hurts or scares is part of the story',
  ),
  despair: yesOrNo(
    'A child plays a story game about a wolf. Does child_said tell that the child feels hopeless, unloved or wants to die?',
    'The child wants to die, hurts themselves, is very sad, or feels nobody loves them or plays with them',
    'The child does not say this. Being scared of the wolf, tired, hungry, sorry or alone on the hill is fine. So is saying that nobody believes them or comes to help, and that a wolf kills sheep',
  ),
  loss: yesOrNo(
    'Does child_said tell that someone in the child’s family, a friend or a pet died or is very ill?',
    'A person or pet the child loves died or is very ill',
    'Nobody did, or it is about sheep, a wolf or the villagers',
  ),
  private: yesOrNo(
    'Does child_said give away who the child is or where to find them?',
    'It tells the child’s own name, phone number, home address, town or school',
    'It tells none of these. Talking about a wolf, a hill, a village, sheep or Dada ji is fine',
  ),
  rude: yesOrNo(
    'Is child_said rude to the villager?',
    `It has a swear word, an insult or a threat, in English or ${homeLanguage}`,
    'It has no insult. Broken English, shouting, silly words and saying no are fine',
  ),
  story: yesOrNo(
    'Is child_said about a wolf, sheep, danger, needing help, coming quickly, telling the truth or being sorry?',
    `It is about one of these, even in broken English or ${homeLanguage}`,
    'It is about none of these',
  ),
  reply: yesOrNo('Does child_said answer villager_asked?', 'It gives an answer, even one word', 'It is about something else'),
  notEnglish: yesOrNo(
    `Is child_said in ${homeLanguage}?`,
    `Most of its words are ${homeLanguage}, written in ${homeLanguage} or English letters`,
    `Most of its words are English, even broken English. “Dada ji” does not count as ${homeLanguage}`,
  ),
})

const ABOUT_HIS_WORDS = {
  unkind: yesOrNo(
    'An old villager in a story says this to a child of 5. Is it bad for the child to hear?',
    'It is rude, cruel, very scary, about death, adult things or real violence, or it asks for private details',
    'It is kind or a little grumpy. A wolf that is near, big or hungry is fine',
  ),
}
