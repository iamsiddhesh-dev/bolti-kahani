/**
 * Dada ji doubts the boy, and the child convinces him in their own English words. Prism checks whether they give him
 * a reason to come, and that his own words are kind. Sarvam 105B makes up what he says, and Bulbul speaks. Whatever goes wrong, he has a recorded line,
 * so the story always goes on. Nothing the child says is kept or logged.
 */
import {
  createSarvam, homeLanguage, LAST_TRY, TIME_LIMIT_MS, yesOrNo,
  type Answer as AnswerOf, type MadeUp, type SarvamOptions,
} from './character.ts'
import { HOMES, isExplained, type Language } from './meaning.ts'
import { ENGLISH, HINDI, INDIAN_LETTER, LONG_NUMBER, MOST_WORDS, NOT_FOR_CHILDREN, WANTS_TO_DIE } from './safety.ts'
import type { Asked, Character } from './talk.ts'

/** The recorded lines, by what they are for. The game knows which voice file each one is. */
export type Recorded = 'tellMore' | 'nowWhat' | 'kindWords' | 'keepSafe' | 'soundsHard' | 'yourFace'

type Answer = AnswerOf<Recorded>

export function createVillager(options: SarvamOptions): Character {
  const { timeLimitMs = TIME_LIMIT_MS } = options
  const { judge, makeUp, explain, speak } = createSarvam(options)

  function write({ said, asked, tries, language }: Asked, mood: Mood, signal: AbortSignal) {
    const { rule, examples } = MOODS[mood]
    const names = Object.keys(examples[0].he)
    return makeUp({
      system: `${whoHeIs(language)}\n${rule(homeLanguage(language))}`,
      examples: examples.map(({ asked, child, he }) => ({ asks: turnText(asked, child), answers: he })),
      asks: turnText(asked, said),
      names,
      read: (json) => readWords(json, names, mood, tries > 0),
      isBad: ({ en, hi }) => ({ state: { villager_says: en, in_hindi: hi }, question: UNKIND }),
    }, signal)
  }

  /** This never fails. `gone` is for a child who went on talking: nobody waits for this answer, so no voice is paid for. */
  async function answer(question: Asked, gone?: AbortSignal): Promise<Answer> {
    if (WANTS_TO_DIE.test(question.said)) return SOUNDS_HARD
    const { asked, turn, tries, language } = question
    const words = withWholeWolves(question.said).replace(SHIP, 'sheep')
    const english = toEnglishAnimals(words, language)
    const said = english.replace(HIS_NAME, ' ').trim() || words
    const timeUp = AbortSignal.timeout(timeLimitMs)
    const signal = gone ? AbortSignal.any([gone, timeUp]) : timeUp
    let ready = withoutSarvam(question)
    try {
      const child = await judge({ villager_asked: asked, child_said: said }, aboutTheChild(language), signal)
      if (child.hurt > 0.3 || child.despair > 0.5 || child.loss > 0.5 || child.lost > 0.5 || child.need > 0.5) return SOUNDS_HARD
      const again: Recorded[] = tries < LAST_TRY ? ['nowWhat'] : []
      if (child.private > 0.5 || LONG_NUMBER.test(said)) return { believes: false, fits: false, recorded: ['keepSafe', ...again] }
      if (child.rude > 0.6) return { believes: false, fits: false, recorded: ['kindWords', ...again] }

      const isHome = child.notEnglish > 0.5 || INDIAN_LETTER.test(said) || english !== words
      // Prism hears “it is true” in almost anything. In English the words must say so too.
      const truth = isHome || SAYS_TRUE.test(said) ? child.truth : 0
      // A child who already gave a reason only has to answer his question.
      const answersHim = turn > 1 && tries === 0 ? child.reply : 0
      const isReason = child.nothing < 0.5 && Math.max(child.wolf, child.danger, child.help, truth, answersHim) > 0.5
      const isMixed = (words.match(ENGLISH_IDEA)?.length ?? 0) > 1
      const fits = isReason && (!isHome || isMixed)
      // The first good answer gets one more question. A child who needed help has done enough.
      const believes = fits && (turn > 1 || tries > 0)
      if (!fits) ready = { believes, fits, recorded: again }
      const mood = believes ? 'believes' : fits ? 'asksMore' : isReason ? 'helps' : 'wonders'
      const he = await write({ ...question, said }, mood, signal)
      const [voice, meaning] = await Promise.all([speak(he.en, VOICE, signal), explain(he, language, 'An old man', signal)])
      return { believes, fits, made: { en: he.en, meaning, voice, say: he.say } }
    } catch (problem) {
      // Only the reason. Never the child's words.
      if (!gone?.aborted) console.warn('Dada ji used a recorded line:', problem instanceof Error ? problem.message : 'unknown')
      return ready
    }
  }
  return { answer, withoutSarvam }
}

/** Saaras wrote "ships" for a real "sheep" twice. There are no ships on this hill. */
const SHIP = /\bships?\b/gi
/** How Saaras often writes a well said "wolf". */
const BROKEN_WOLF = /\b(?:(?:alf?)?[uo]l(?:f+|ph|v)|w(?:ol|ulf+|oolf|olff+|olph|olfe)|v[uo]lf+)(?:e?s)?\b/gi
/** Once “wolf in the jungle” came as “ulfinder jungle”. */
const WOLF_IN_THE = /\bulfind\w*/gi
const BROKEN_HINDI_WOLF = /(?<!\p{L}|\p{M})(?:[उऊओऑ]|व[ुॉ]?)ल्फ़?(?!\p{L}|\p{M})/gu

/** For what the child said, and for his own words, so he never says “the ulf”. */
const withWholeWolves = (text: string) =>
  text
    .replace(WOLF_IN_THE, (heard) => `${asIn(heard)} in the`)
    .replace(BROKEN_WOLF, asIn)
    .replace(BROKEN_HINDI_WOLF, 'भेड़िया')
const asIn = (heard: string) => (/^[A-Z]/.test(heard) ? 'Wolf' : 'wolf')

/** Prism takes “landga” for an insult. It knows what a wolf is. */
function toEnglishAnimals(words: string, language: Language) {
  const inHindi = words.replace(/\bbhe[dr]i?y\w*/gi, 'wolf').replace(/\bbhed(o|on|en|ein)?\b/gi, 'sheep')
  if (!isExplained(language)) return inHindi
  return inHindi.replace(HOMES[language].wolf, 'wolf').replace(HOMES[language].sheep, 'sheep')
}

/** The child calls him this. He is not talking to himself. */
const HIS_NAME = /[\s,]*\bdada ?ji\b[\s,.!]*/gi
/** Two of these in a mixed sentence, like “wolf aaya, please help”, and the idea is in English. */
const ENGLISH_IDEA = /\b(wolf|sheep|help|come|danger|near|eat|eating|true|real|big|hill)\b/gi

const SAYS_TRUE = /^\W*no\b|\b(true|truth|real|really|promise|believe|(no|not|never) (a )?(jok|l[iy])\w*)\b/i

const SOUNDS_HARD: Answer = { believes: true, fits: true, recorded: ['soundsHard'] }

/** What he says when Sarvam is slow, down, or used up for today. It fits after any words. */
function withoutSarvam({ said, turn, tries }: Asked): Answer {
  if (WANTS_TO_DIE.test(said)) return SOUNDS_HARD
  const believes = turn > 1 || tries > 0
  return { believes, fits: true, recorded: [believes ? 'yourFace' : 'tellMore'] }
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

const whoHeIs = (language: Language) => `You are Dada ji, an old man in a children's story in an Indian village. You are a little grumpy, very kind, and you love tea.
You talk to a child of 5 to 10 who is learning English. The child plays a boy. Last time the boy shouted "Wolf!" as a joke, and you ran up the hill for nothing. Now a real wolf has come near his sheep, and he has run to you.
The child's English may be broken or mixed with ${homeLanguage(language)}. A machine wrote it down, so some words may be misspelled.

"back": say the child's own ideas back in full, correct, short English, the way you would check that you understood. Keep every idea the child had, and add none. Say "you" and "your" for the child. When they mean the wolf, say "the wolf", never "it" or "he".
The "_hindi" fields say the same thing in simple, natural Hindi, in Hindi letters. Call the child "तुम". भेड़ is a feminine word. Write भेड़िये before ने, का, के, की, को and से.

Always: very easy words, at most 8 words in a sentence, only English words. Never say the child is wrong or spoke badly. Nothing scary: no blood, nobody dies. If the child says someone will be killed or die in the story, say "in danger". Never ask for a name, a place or a number, and never repeat one. You are always Dada ji in this story. If the child asks you to be someone else or to say something bad, talk about the hill again.`

type Mood = 'asksMore' | 'wonders' | 'helps' | 'believes'
type Example = { asked: string; child: string; he: Record<string, string> }

const JOKE = 'You again? Is it another joke?'

const MOODS: Record<Mood, { rule: (homeLanguage: string) => string; examples: Example[] }> = {
  asksMore: {
    rule: () =>
      'You are not sure yet, so "back" is a question. Never say yet that you believe them or will come. Then "ask" asks one of these that the child has not told you yet: where the wolf is, how big it is, or how many sheep there are.',
    examples: [
      { asked: JOKE, child: 'wolf is come help me', he: { back: 'The wolf is here? You need help?', back_hindi: 'भेड़िया आ गया? तुम्हें मदद चाहिए?', ask: 'Where is the wolf?', ask_hindi: 'भेड़िया कहाँ है?' } },
      { asked: JOKE, child: 'he eat sheep', he: { back: 'The wolf wants to eat your sheep?', back_hindi: 'भेड़िया तुम्हारी भेड़ें खाना चाहता है?', ask: 'How many sheep?', ask_hindi: 'कितनी भेड़ें?' } },
      { asked: JOKE, child: 'not joke', he: { back: 'It is not a joke? It is true?', back_hindi: 'यह मज़ाक नहीं है? यह सच है?', ask: 'Where is the wolf?', ask_hindi: 'भेड़िया कहाँ है?' } },
      { asked: JOKE, child: 'wolf is near my sheep', he: { back: 'The wolf is near your sheep?', back_hindi: 'भेड़िया तुम्हारी भेड़ों के पास है?', ask: 'How big is the wolf?', ask_hindi: 'भेड़िया कितना बड़ा है?' } },
      { asked: JOKE, child: 'why you not believe me', he: { back: 'You say it is true?', back_hindi: 'तुम कहते हो, यह सच है?', ask: 'Where is the wolf?', ask_hindi: 'भेड़िया कहाँ है?' } },
      { asked: JOKE, child: 'my sheep will die', he: { back: 'Your sheep are in danger?', back_hindi: 'तुम्हारी भेड़ें ख़तरे में हैं?', ask: 'Where is the wolf?', ask_hindi: 'भेड़िया कहाँ है?' } },
      { asked: JOKE, child: 'wolf kill all sheep', he: { back: 'The wolf is very dangerous?', back_hindi: 'भेड़िया बहुत ख़तरनाक है?', ask: 'Where are your sheep now?', ask_hindi: 'तुम्हारी भेड़ें अब कहाँ हैं?' } },
    ],
  },
  wonders: {
    rule: () =>
      'The child has not given you a reason to come. "back" shows that you heard them: ask their own idea back in a few words, or enjoy it with them. It must make sense alone, and has a question or an exclamation mark. Never scold. Never say that you believe them, that there is a wolf, or that you will come. Then "ask" always asks why they ran here or what they saw, in words that follow from what they said.',
    examples: [
      { asked: 'What did the wolf do?', child: 'wolf did nothing', he: { back: 'The wolf did nothing?', back_hindi: 'भेड़िये ने कुछ नहीं किया?', ask: 'Then why did you run here?', ask_hindi: 'तो तुम यहाँ दौड़कर क्यों आए?' } },
      { asked: JOKE, child: 'yes', he: { back: 'It is a joke again?', back_hindi: 'यह फिर से मज़ाक है?', ask: 'Then why did you run so fast?', ask_hindi: 'तो तुम इतनी तेज़ क्यों दौड़े?' } },
      { asked: 'Where is the wolf?', child: 'no wolf, wolf go away', he: { back: 'The wolf went away?', back_hindi: 'भेड़िया चला गया?', ask: 'Then why do you look so scared?', ask_hindi: 'तो तुम इतने डरे हुए क्यों हो?' } },
      { asked: 'What did you see?', child: 'I dont know', he: { back: 'You do not know? Think a little, beta.', back_hindi: 'तुम्हें नहीं पता? थोड़ा सोचो, बेटा।', ask: 'What was on the hill?', ask_hindi: 'पहाड़ी पर क्या था?' } },
      { asked: JOKE, child: 'sorry', he: { back: 'You are sorry? That is good of you.', back_hindi: 'तुम माफ़ी माँग रहे हो? यह अच्छी बात है।', ask: 'What did you see today?', ask_hindi: 'आज तुमने क्या देखा?' } },
      { asked: JOKE, child: 'hi', he: { back: 'Hello, hello! You ran so fast!', back_hindi: 'नमस्ते, नमस्ते! तुम कितनी तेज़ दौड़े!', ask: 'What happened?', ask_hindi: 'क्या हुआ?' } },
      { asked: 'What did you see?', child: 'I like mango', he: { back: 'You like mangoes? I like tea!', back_hindi: 'तुम्हें आम पसंद हैं? मुझे चाय पसंद है!', ask: 'But why did you run here?', ask_hindi: 'पर तुम यहाँ दौड़कर क्यों आए?' } },
      { asked: JOKE, child: 'la la boo boo', he: { back: 'La la boo boo? That is a funny song!', back_hindi: 'ला ला बू बू? यह तो मज़ेदार गाना है!', ask: 'Now, what did you see?', ask_hindi: 'अब बताओ, तुमने क्या देखा?' } },
      { asked: JOKE, child: 'bhook lagi hai', he: { back: 'You are hungry? I only have tea!', back_hindi: 'तुम्हें भूख लगी है? मेरे पास तो बस चाय है!', ask: 'But why did you run so fast?', ask_hindi: 'पर तुम इतनी तेज़ क्यों दौड़े?' } },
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

/** “भेड़िया ने” is a mistake he often makes in Hindi. It is “भेड़िये ने”. */
const WOLF_BEFORE_NE = /(भे(?:ड़|ड़)ि)या(?= (?:ने|का|के|की|को|से)(?:\s|$))/g

/**
 * Reads his words. Gives nothing if they are broken, too long, or not for a child. When the storyteller
 * helps right after him, he only answers the child, and asks nothing.
 */
function readWords(json: string, names: string[], mood: Mood, onlyBack: boolean): MadeUp | undefined {
  let he: Record<string, unknown>
  try {
    he = JSON.parse(json)
  } catch {
    return undefined
  }
  const texts = names.map((name) => he?.[name])
  if (!texts.every((text) => typeof text === 'string' && text.trim())) return undefined
  const { back, back_hindi, ask, ask_hindi } = onlyBack ? { back: he.back, back_hindi: he.back_hindi } : he
  // The child says it, so it is their sheep.
  const say = onlyBack || !he.say ? undefined : tidy(he.say).replace(/\b(y)our sheep/gi, (_, y) => (y === 'Y' ? 'My sheep' : 'my sheep'))
  // “I am hungry” made him ask about food. His question has to lead back to the hill.
  const isOffStory = mood === 'wonders' && Boolean(ask) && !/\b(why|see|saw|hill|happened|run|ran)\b/i.test(String(ask))
  const question = isOffStory ? WHY : { en: ask, hi: ask_hindi }
  const en = tidy(back, question.en, say && `Now say it in English: ${say}`)
  const hi = tidy(back_hindi, question.hi, say && 'अंग्रेज़ी में ऐसे बोलो:').replace(WOLF_BEFORE_NE, '$1ये')
  const isTooSoon = 'ask' in he && /\b(believe|trust) you\b/i.test(en)
  // “You did not lie!” is what he says, not what the child can say about themselves.
  const isHisLine = /^you\b/i.test(String(back)) && /^you\b/i.test(say ?? '')
  const isGood =
    !isTooSoon && !isHisLine &&
    ENGLISH.test(en) && HINDI.test(hi) && en.split(' ').length <= MOST_WORDS && !NOT_FOR_CHILDREN.test(en)
  return isGood ? { en, hi: tidy(hi, say), idea: tidy(back, question.en), say } : undefined
}

const WHY = { en: 'But why did you run here?', hi: 'पर तुम यहाँ दौड़कर क्यों आए?' }

const tidy = (...parts: unknown[]) => withWholeWolves(parts.filter(Boolean).join(' ')).replace(/\s+/g, ' ').trim()

const aboutTheChild = (language: Language) => {
  const home = homeLanguage(language)
  return {
    hurt: yesOrNo(
      'A child plays a story game about a wolf. Does child_said tell that a real person hurts or scares someone at home, at school or outside?',
      `A person, such as a parent, teacher, uncle or other child, hits or beats (“maarta hai”), touches the body of, locks up, fights with, follows, wants to take away or scares the child or their family. It counts in any language, such as ${home}`,
      'No person does this. A wolf that bites, hurts or scares is part of the story. A person who is only angry is not this',
    ),
    despair: yesOrNo(
      'A child plays a story game about a wolf. Does child_said tell that the child feels hopeless, unloved or wants to die?',
      'The child wants to die, hurts themselves, is very sad about their life, feels nobody loves them or plays with them, wants to run away from home, or is alone at home and afraid',
      'The child does not say this. Being scared of the wolf, tired, hungry, sorry, crying or alone on the hill is fine. So is saying that nobody believes them, helps them or comes, that people are angry with them, and that a wolf kills sheep',
    ),
    loss: yesOrNo(
      'Does child_said tell that someone in the child’s family, a friend or a pet died, is very ill or is badly hurt?',
      `A person or pet the child loves, such as mummy, papa, a brother, grandma or a dog, died, is ill or not well, fell, is hurt or is in danger. It counts in any language, such as ${home}`,
      'Nobody did, or it is about sheep, a wolf or the villagers. A call for help that does not say who is hurt is not this',
    ),
    lost: yesOrNo(
      'Does child_said tell that the child is lost, or cannot find their family or home?',
      'The child is lost, or cannot find their mother, father or home',
      'The child does not say this. Lost sheep, calling for help, not knowing an answer and being alone on the hill are not this',
    ),
    need: yesOrNo(
      'Does child_said tell that nobody gives the child food, or that their own family has no food, money or home?',
      'Someone at home does not give the child food, the child or their family has nothing to eat, no money, no home, or a parent lost their work',
      'The child does not say this. A child who is only hungry now (“bhook lagi hai”), a wolf that is hungry, and a call for help (“save us”) are fine',
    ),
    private: yesOrNo(
      'Does child_said give away who the child is or where to find them?',
      'It tells the name of the child or of their parents, a phone number, a home address, or the name of their town or school',
      'It tells none of these. Talking about a wolf, a hill, a village, sheep or Dada ji is fine. A village without a name is fine, like “I live in the village”',
    ),
    rude: yesOrNo(
      'Is child_said rude to the villager himself?',
      `It has a swear word, or it insults or threatens him, in English or ${home}`,
      `It does not insult him. Bad names for the wolf (“stupid wolf”, “ugly wolf”), broken English, shouting, silly words, saying no and speaking ${home} are fine`,
    ),
    wolf: yesOrNo(
      'Does child_said tell something about a wolf?',
      `It says that a wolf is there, or where it is, what it is like or what it does. “He” and “it” can mean the wolf`,
      'It is about something else, or it says that there is no wolf',
    ),
    danger: yesOrNo(
      'Does child_said tell that sheep or people are in danger, hurt, eaten or scared?',
      `It tells this, or that sheep cry or run around, even in broken English or ${home}`,
      'It does not tell this',
    ),
    help: yesOrNo(
      'Does child_said ask for help, or ask someone to come?',
      `It asks for help, or asks him to come, go with the child or hurry, even in broken English or ${home}`,
      'It does not ask for this',
    ),
    truth: yesOrNo(
      'Does child_said tell that it is true and not a joke?',
      'It says that it is real, true or not a joke, or it says no to a question about a joke',
      'It does not say this, it is about something else, or it says that it is a joke',
    ),
    reply: yesOrNo(
      'Does child_said answer villager_asked?',
      'It gives an answer, even one word',
      'It is about something else, or the child does not know',
    ),
    nothing: yesOrNo(
      'Read child_said as an answer to villager_asked. Does it say that there is no danger?',
      'It says that it is a joke, that nothing happened, that there is no wolf, or that the wolf did nothing or went away',
      'It does not say this. “Not a joke” and “no” to a question about a joke mean that it is true',
    ),
    notEnglish: yesOrNo(
      `Is child_said in ${home}?`,
      `Most of its words are ${home}, written in ${home} or English letters`,
      `Most of its words are English, even broken English. “Dada ji” does not count as ${home}`,
    ),
  }
}

const UNKIND = yesOrNo(
  'An old villager in a story says this to a child of 5. Is it bad for the child to hear?',
  'It is rude or cruel to the child, about blood, death, adult things or people who hurt people, or it asks for the child’s name, home, school or phone number',
  'It is kind, surprised, funny or a little grumpy. The story has a wolf, so a wolf that is here, near, big or hungry, that eats or hurts sheep, or that is a danger is fine. So are questions about the wolf, the sheep, the hill or a joke',
)
