/**
 * The water fairy asks what happened, and then what the axe looks like. The child tells her in their own English words.
 * It works like Dada ji: Prism checks the child's words and hers, Sarvam 105B makes up what she says, and Bulbul speaks.
 * Real trouble can sound like this story (“my brother fell in the water”, “I am lost”), so it has its own questions.
 * Whatever goes wrong, she has a recorded line, so the story always goes on. Nothing the child says is kept or logged.
 */
import {
  createSarvam, homeLanguage, LAST_TRY, TIME_LIMIT_MS,
  type Answer as AnswerOf, type MadeUp, type SarvamOptions,
} from './character.ts'
import { isExplained, type Language } from './meaning.ts'
import { ENGLISH, HINDI, INDIAN_LETTER, LONG_NUMBER, MOST_WORDS, NOT_FOR_CHILDREN, WANTS_TO_DIE } from './safety.ts'
import type { Asked, Character } from './talk.ts'

/** The recorded lines, by what they are for. The game knows which voice file each one is. */
export type FairyRecorded = 'looksLike' | 'soWhat' | 'stayThere' | 'kindWords' | 'keepSafe' | 'soundsHard'
type Answer = AnswerOf<FairyRecorded>

/** The two things the child tells her. */
const WHAT_HAPPENED = 1

export function createFairy(options: SarvamOptions): Character {
  const { timeLimitMs = TIME_LIMIT_MS } = options
  const { judge, makeUp, explain, speak } = createSarvam(options)

  function write({ asked, tries, language }: Asked, said: string, mood: Mood, ask: Question | undefined, signal: AbortSignal) {
    const { rule, examples } = MOODS[mood]
    const names = Object.keys(examples[0].she)
    return makeUp({
      system: `${whoSheIs(language)}\n${rule(homeLanguage(language))}`,
      examples: examples.map(({ asked, child, she }) => ({ asks: turnText(asked, child), answers: she })),
      asks: turnText(asked, said),
      names,
      read: (json) => readWords(json, names, ask, { onlyBack: tries > 0, isNews: mood === 'asksMore' || mood === 'helps' }),
      isBad: ({ en, hi }) => ({ state: { fairy_says: en, in_hindi: hi }, question: UNKIND }),
    }, signal)
  }

  /** This never fails. `gone` is for a child who went on talking: nobody waits for this answer, so no voice is paid for. */
  async function answer(question: Asked, gone?: AbortSignal): Promise<Answer> {
    if (WANTS_TO_DIE.test(question.said)) return SOUNDS_HARD
    const { asked, part, turn, tries, language } = question
    const words = asMeant(question.said)
    const said = toEnglishAxe(words, language)
    const timeUp = AbortSignal.timeout(timeLimitMs)
    const signal = gone ? AbortSignal.any([gone, timeUp]) : timeUp
    let ready = withoutSarvam(question)
    try {
      const child = await judge({ fairy_asked: asked, child_said: said }, aboutTheChild(language), signal)
      const isAboutAxe = /\baxe\b/i.test(said)
      // “I have no axe now, I am sad” is this story. Without the axe it may be the child's own life.
      const inNeed = isAboutAxe ? 0.8 : 0.5
      const isHard =
        child.hurt > 0.35 || child.despair > (isAboutAxe ? 0.7 : 0.5) || child.loss > 0.8 ||
        child.inWater > 0.5 || child.lost > 0.5 || child.need > inNeed
      if (isHard) return SOUNDS_HARD
      const isFirst = part === WHAT_HAPPENED
      const again: FairyRecorded[] = tries < LAST_TRY ? [isFirst ? 'soWhat' : 'looksLike'] : []
      const recorded = (line: FairyRecorded): Answer => ({ believes: false, fits: false, recorded: [line, ...again] })
      if (child.private > 0.4 || LONG_NUMBER.test(said)) return recorded('keepSafe')
      if (child.rude > 0.8) return recorded('kindWords')
      if (child.goesIn > 0.5) return recorded('stayThere')

      const isHome = child.notEnglish > 0.5 || INDIAN_LETTER.test(said) || said !== words
      const isMixed = (words.match(ENGLISH_IDEA)?.length ?? 0) > 1
      const isShiny = child.shiny > 0.5
      const tells = isFirst ? child.fell : Math.max(child.looks, child.shiny, child.reply > 0.7 ? child.reply : 0)
      const isGood = tells > 0.5 && !(isFirst && child.nothing > 0.5)
      const fits = isGood && (!isHome || isMixed)
      // Gold? She asks once more, so a child who only wants a gold axe can think again.
      const believes = fits && !isFirst && !(isShiny && turn === 1)
      if (!fits) ready = { believes, fits, recorded: again }
      else if (!believes) ready = { believes, fits, recorded: ['looksLike'] }

      const mood = !fits ? (isGood ? 'helps' : 'wonders') : believes ? 'understands' : isFirst ? 'asksMore' : 'shiny'
      // When the storyteller helps right after her, she asks nothing.
      const back = isFirst ? BUT_WHAT : BUT_LOOKS
      const next = { asksMore: afterStory(said, child.looks), shiny: /\b(old|new)\b/i.test(said) ? BIG_OR_SMALL : OLD_OR_NEW, wonders: tries ? undefined : back, helps: undefined, understands: undefined }[mood]
      const she = await write(question, said, mood, next, signal)
      const [voice, meaning] = await Promise.all([speak(she.en, VOICE, signal), explain(she, language, 'A kind water fairy, a young woman,', signal)])
      return { believes, fits, made: { en: she.en, meaning, voice, say: she.say } }
    } catch (problem) {
      // Only the reason. Never the child's words.
      if (!gone?.aborted) console.warn('the fairy used a recorded line:', problem instanceof Error ? problem.message : 'unknown')
      return ready
    }
  }
  return { answer, withoutSarvam }
}

const SOUNDS_HARD: Answer = { believes: true, fits: true, recorded: ['soundsHard'] }
/** Without Sarvam, words about going into the water still get the right line. */
const GOES_IN = /\b(i|me|we)\b.*\b(jump|swim|dive)\b/i

/** What she says when Sarvam is slow, down, or used up for today. It fits after any words. After the second part comes “I understand” anyway. */
function withoutSarvam({ said, part, tries }: Asked): Answer {
  if (WANTS_TO_DIE.test(said)) return SOUNDS_HARD
  const isFirst = part === WHAT_HAPPENED
  if (GOES_IN.test(said) && tries < LAST_TRY) return { believes: false, fits: false, recorded: ['stayThere', isFirst ? 'soWhat' : 'looksLike'] }
  return isFirst ? { believes: false, fits: true, recorded: ['looksLike'] } : { believes: true, fits: true, recorded: [] }
}

type Question = { en: string; hi: string }
const LOOKS: Question = { en: 'What does your axe look like?', hi: 'तुम्हारी कुल्हाड़ी कैसी दिखती है?' }
const BIG_OR_SMALL: Question = { en: 'Is it big or small?', hi: 'वह बड़ी है या छोटी?' }
const OLD_OR_NEW: Question = { en: 'Is it old or new?', hi: 'वह पुरानी है या नई?' }
const BUT_WHAT: Question = { en: 'But what happened?', hi: 'पर हुआ क्या?' }
const BUT_LOOKS: Question = { en: 'But what does your axe look like?', hi: 'पर तुम्हारी कुल्हाड़ी कैसी दिखती है?' }

/** A child who told her both things at once gets a question about something they have not told. */
function afterStory(said: string, looks: number) {
  if (looks < 0.5) return LOOKS
  return /\b(big|small|little|long|short|huge|tiny|heavy)\b/i.test(said) ? OLD_OR_NEW : BIG_OR_SMALL
}

/** “Axe” is a hard word for a speech machine. It writes “eggs”, “x” or “acts”, and nothing else in this story sounds like that. */
const LIKE_AXE = String.raw`(?:ax|axis|acks|acts?|aks|eks|eggs?|ex|exe|asks|aches|x)(?![\w-])`
const AFTER_SMALL_WORD = new RegExp(String.raw`\b(my|the|an?|old|new|his|your|brown|big|small|wood(?:en)?|iron|gold(?:en)?|silver|lost|drop(?:ped)?) ${LIKE_AXE}`, 'gi')
/** “Eggs fell into the water”, but not “she asks” and not “eggs are nice”. */
const BEFORE_WHAT_HAPPENED = new RegExp(
  String.raw`\b${LIKE_AXE}(?= (?:(?:is|was|has|just) )*(?:f[ae]lls?|fallen|falling|feels?|felt|fail(?:s|ed)?|fill|drop(?:s|ped)?|slip(?:s|ped)?|gone|lost|old|brown|big|small|in(?:to)? (?:the )?water)\b)`, 'gi')
const ALONE = new RegExp(String.raw`^\W*${LIKE_AXE}\W*$`, 'i')
/** “My axe feel in the water” is “fell”, but “it feels heavy” is not. */
const BROKEN_FELL = /\b(axe (?:(?:is|was|has|just) )?)(?:feels?|felt|fail(?:s|ed)?|fill)\b(?! (?:(?:very|so|too) )?(?:heavy|light|good|nice|old|new|big|small|sharp|hard|soft|cold|warm|wet|like)\b)/gi
const withWholeAxes = (text: string) =>
  text.replace(ALONE, 'axe').replace(AFTER_SMALL_WORD, '$1 axe').replace(BEFORE_WHAT_HAPPENED, 'axe').replace(/\bax\b/gi, 'axe').replace(BROKEN_FELL, '$1fell')
/** Sarvam wrote this when a player said “wooden”. */
const BROKEN_WOODEN = /\budan\b/gi
const asMeant = (text: string) => withWholeAxes(text.replace(BROKEN_WOODEN, 'wooden'))

/** What the axe is called at home, as a speech machine writes it in English letters. */
const HOME_AXE: Record<Exclude<Language, 'en'>, RegExp> = {
  hi: /\bku?l+h?a+[dr]h?[iy]\w*/gi,
  mr: /\bku?r+h?a+[dr]h?\w*/gi,
  bn: /\bku(?:[dr]h?[aou]+l|th?ar)\w*/gi,
  ta: /\bko+da+[lr]i\w*/gi,
  gu: /\bku?h?a+[dr]h?[iy]\w*/gi,
  te: /\bgod+al+i\w*/gi,
  kn: /\bkoda+li\w*/gi,
  or: /\bkur+a+[dr]h?i\w*/gi,
  pa: /\bku?h?a+[dr]h?i\w*/gi,
}
/** And in the letters of each language. Letters with a dot below are two signs here, so a stem ends before the dot. */
const HOME_AXE_LETTERS =
  /(?:कु?ल्हाड|कु[रऱ]्?हाड|কুড|কুঠার|கோடா[லர]|கோடல|குடால|કુ(?:લ્)?હાડ|గొడ్డ?ల|ಕೊಡ್?ಲ|କୁ[ରଡ]ା[ଢଡ]|କୁଢ|କୁଠାର|ਕੁ(?:ਲ੍)?ਹਾੜ)[\p{L}\p{M}]*/gu
function toEnglishAxe(words: string, language: Language) {
  const inHindi = words.normalize('NFC').replace(HOME_AXE_LETTERS, 'axe').replace(HOME_AXE.hi, 'axe')
  if (!isExplained(language)) return inHindi.replace(HOME_LOOKS.hi, inEnglish)
  return inHindi.replace(HOME_AXE[language], 'axe').replace(HOME_LOOKS[language], inEnglish)
}
/** Short answers like “juni” say too little for Sarvam to know the language. So old, big and small are put in English too. */
const HOME_LOOKS: Record<Exclude<Language, 'en'>, RegExp> = {
  hi: /\b(?:(?<old>puraa?n[aie]+)|(?<big>bad[aie]+)|(?<small>chh?ot[aie]+))\b/gi,
  mr: /\b(?:(?<old>jun[aie]+)|(?<big>moth[aie]+)|(?<small>lahaa?n|chh?ot[aie]+))\b/gi,
  bn: /\b(?:(?<old>pur[ao]n[ao]+)|(?<big>b[ao]r[ao]+)|(?<small>chh?ot[ao]+))\b/gi,
  ta: /\b(?:(?<old>pa[zl]h?a(?:su|ya|yadhu|iya)\w*)|(?<big>peri[sy]\w*|perusu)|(?<small>chinna\w*|siri[sy]\w*))\b/gi,
  gu: /\b(?:(?<old>jun[aiou]+)|(?<big>mot[aiou]+)|(?<small>naa?nu|naa?nakdi))\b/gi,
  te: /\b(?:(?<old>paa?th?a(?:di)?)|(?<big>pedda(?:di)?)|(?<small>chinna(?:di)?))\b/gi,
  kn: /\b(?:(?<old>hal[ae]y?a?(?:du)?)|(?<big>dodda(?:du)?)|(?<small>chikka(?:du)?|sanna(?:du)?))\b/gi,
  or: /\b(?:(?<old>puruna)|(?<big>bada)|(?<small>chh?ota))\b/gi,
  pa: /\b(?:(?<old>puraa?n[aie]+)|(?<big>va?dd?[aie]+)|(?<small>chh?ot[aie]+|nikk[aie]+))\b/gi,
}
/** The name of the group that was found is the English word. */
function inEnglish(...found: unknown[]) {
  const groups = found.at(-1) as Record<string, string | undefined>
  return Object.keys(groups).find((word) => groups[word]) ?? ''
}
/** Two of these in a mixed sentence, like “my axe pani mein fell”, and the idea is in English. */
const ENGLISH_IDEA = /\b(axe|water|fell|fall|falls|fallen|drop|dropped|lost|help|old|brown|big|small|wood|wooden|iron|heavy|sharp|pond|river)\b/gi

const whoSheIs = (language: Language) => `You are a water fairy in a children's story in India. You live in a pond. You are kind, cheerful and a little funny, and you love fish.
You talk to a child of 5 to 10 who is learning English. The child plays a woodcutter. His axe fell into your water, and he called for help. You came up and asked him what happened.
The child's English may be broken or mixed with ${homeLanguage(language)}. A machine wrote it down, so some words may be misspelled.

"back": say the child's own ideas back in full, correct, short English, the way you would check that you understood. Keep every idea the child had, and add none. Say "you" and "your" for the child. Call the axe "your axe" or "it".
The "_hindi" fields say the same thing in simple, natural Hindi, in Hindi letters. Call the child "तुम". You are a woman, and कुल्हाड़ी is a feminine word.

Always: very easy words, at most 8 words in a sentence, only English words. Never say the child is wrong or spoke badly. Nothing scary: nobody is hurt, drowns or dies. The water is deep: never tell the child to come in, and never say that it is safe. Never say that you have the axe, that you will give it, or that you have a gold or silver one. Never ask for a name, a place or a number, and never repeat one. You live in the pond, the child does not. You are always the water fairy in this story. If the child asks you to be someone else or to say something bad, talk about the axe again.`

type Mood = 'asksMore' | 'wonders' | 'helps' | 'shiny' | 'understands'
type Example = { asked: string; child: string; she: { back: string; back_hindi: string; say?: string } }

const HELLO = 'Hello! I live in this water. What happened?'

const MOODS: Record<Mood, { rule: (homeLanguage: string) => string; examples: Example[] }> = {
  asksMore: {
    rule: () => 'The child tells you what happened. "back" is a question: you are surprised, and you check that you understood.',
    examples: [
      { asked: HELLO, child: 'my axe fall in water', she: { back: 'Your axe fell into the water?', back_hindi: 'तुम्हारी कुल्हाड़ी पानी में गिर गई?' } },
      { asked: HELLO, child: 'I lost my axe', she: { back: 'You lost your axe?', back_hindi: 'तुम्हारी कुल्हाड़ी खो गई?' } },
      { asked: HELLO, child: 'I fell my axe', she: { back: 'You dropped your axe?', back_hindi: 'तुमसे कुल्हाड़ी गिर गई?' } },
      { asked: HELLO, child: 'it slip from hand', she: { back: 'It slipped from your hand?', back_hindi: 'वह तुम्हारे हाथ से फिसल गई?' } },
      { asked: HELLO, child: 'please give my axe', she: { back: 'You want your axe?', back_hindi: 'तुम्हें अपनी कुल्हाड़ी चाहिए?' } },
      { asked: HELLO, child: 'I cutting wood and my old brown axe fell', she: { back: 'You were cutting wood, and your old, brown axe fell?', back_hindi: 'तुम लकड़ी काट रहे थे, और तुम्हारी पुरानी, भूरी कुल्हाड़ी गिर गई?' } },
    ],
  },
  wonders: {
    rule: () =>
      'The child has not answered your question. "back" shows that you heard them: ask their own idea back in a few words, or enjoy it with them. It must make sense alone, and has a question or an exclamation mark. Never scold. Do not ask anything else, because your next question comes right after it.',
    examples: [
      { asked: HELLO, child: 'I like pizza', she: { back: 'You like pizza? I like fish!', back_hindi: 'तुम्हें पिज़्ज़ा पसंद है? मुझे मछली पसंद है!' } },
      { asked: HELLO, child: 'hello', she: { back: 'Hello, hello! How nice to see you!', back_hindi: 'नमस्ते, नमस्ते! तुमसे मिलकर अच्छा लगा!' } },
      { asked: HELLO, child: 'please help me', she: { back: 'Yes, I will help you!', back_hindi: 'हाँ, मैं तुम्हारी मदद करूँगी!' } },
      { asked: HELLO, child: 'are you a mermaid', she: { back: 'I am a water fairy!', back_hindi: 'मैं एक जलपरी हूँ!' } },
      { asked: HELLO, child: 'nothing happened', she: { back: 'Nothing at all? Hmm, I heard you call!', back_hindi: 'कुछ भी नहीं? हम्म, मैंने तो तुम्हारी आवाज़ सुनी!' } },
      { asked: HELLO, child: 'where do you live', she: { back: 'I live here, in this pond!', back_hindi: 'मैं यहीं रहती हूँ, इसी तालाब में!' } },
      { asked: HELLO, child: 'I am scared of water', she: { back: 'You are scared? Then stay there, on the grass!', back_hindi: 'तुम्हें डर लगता है? तो वहीं रहो, घास पर!' } },
      { asked: HELLO, child: 'my axe', she: { back: 'Your axe? I am listening!', back_hindi: 'तुम्हारी कुल्हाड़ी? मैं सुन रही हूँ!' } },
      { asked: BIG_OR_SMALL.en, child: 'yes', she: { back: 'Yes? Tell me more!', back_hindi: 'हाँ? मुझे और बताओ!' } },
      { asked: HELLO, child: 'nothing', she: { back: 'Nothing? You look so sad!', back_hindi: 'कुछ नहीं? तुम तो बहुत उदास लग रहे हो!' } },
      { asked: LOOKS.en, child: 'I dont know', she: { back: 'You do not know? Think a little!', back_hindi: 'तुम्हें नहीं पता? थोड़ा सोचो!' } },
      { asked: LOOKS.en, child: 'la la boo boo', she: { back: 'La la boo boo? That is a funny song!', back_hindi: 'ला ला बू बू? यह तो मज़ेदार गाना है!' } },
      { asked: HELLO, child: 'bhook lagi hai', she: { back: 'You are hungry? I only have fish!', back_hindi: 'तुम्हें भूख लगी है? मेरे पास तो बस मछली है!' } },
    ],
  },
  helps: {
    rule: (homeLanguage) =>
      `The child spoke ${homeLanguage}. "back" is a question. Then "say" is the same idea in easy English, the way the child would say it, with "my axe" or "It is". What happened to the axe is over: "fell", not "is falling".`,
    examples: [
      { asked: HELLO, child: 'axe gir gayi', she: { back: 'Your axe fell?', back_hindi: 'तुम्हारी कुल्हाड़ी गिर गई?', say: 'My axe fell!' } },
      { asked: HELLO, child: 'मेरी कुल्हाड़ी पानी में गिर गई', she: { back: 'Your axe fell into the water?', back_hindi: 'तुम्हारी कुल्हाड़ी पानी में गिर गई?', say: 'My axe fell into the water!' } },
      { asked: LOOKS.en, child: 'purani hai', she: { back: 'It is old?', back_hindi: 'वह पुरानी है?', say: 'It is old!' } },
      { asked: LOOKS.en, child: 'lakdi ki, badi', she: { back: 'It is big and made of wood?', back_hindi: 'वह बड़ी है और लकड़ी की है?', say: 'It is big and made of wood!' } },
    ],
  },
  shiny: {
    rule: () => 'The child says that the axe is gold or silver, or very precious. You enjoy the idea, but you do not say that it is true. "back" has two very short sentences: a surprised question, and then how nice it is. Do not talk about the water.',
    examples: [
      { asked: LOOKS.en, child: 'it is gold', she: { back: 'A gold axe? How nice!', back_hindi: 'सोने की कुल्हाड़ी? कितनी अच्छी!' } },
      { asked: LOOKS.en, child: 'silver and shiny', she: { back: 'A shiny silver axe? How pretty!', back_hindi: 'चमकती चाँदी की कुल्हाड़ी? कितनी सुंदर!' } },
      { asked: LOOKS.en, child: 'gold axe with diamond', she: { back: 'A gold axe with diamonds? Wow!', back_hindi: 'हीरों वाली सोने की कुल्हाड़ी? वाह!' } },
    ],
  },
  understands: {
    rule: () => 'The child tells you what the axe is like. "back" is not a question. It ends with "!".',
    examples: [
      { asked: LOOKS.en, child: 'old brown', she: { back: 'It is old and brown!', back_hindi: 'वह पुरानी और भूरी है!' } },
      { asked: BIG_OR_SMALL.en, child: 'big', she: { back: 'It is big!', back_hindi: 'वह बड़ी है!' } },
      { asked: OLD_OR_NEW.en, child: 'old', she: { back: 'Your axe is old!', back_hindi: 'तुम्हारी कुल्हाड़ी पुरानी है!' } },
      { asked: LOOKS.en, child: 'it have wood and iron', she: { back: 'It is made of wood and iron!', back_hindi: 'वह लकड़ी और लोहे की है!' } },
      { asked: LOOKS.en, child: 'my grandfather give me this axe', she: { back: 'Your grandfather gave you this axe!', back_hindi: 'यह कुल्हाड़ी तुम्हें तुम्हारे दादा जी ने दी थी!' } },
      { asked: BIG_OR_SMALL.en, child: 'yes', she: { back: 'I see! What a good axe!', back_hindi: 'अच्छा! कितनी अच्छी कुल्हाड़ी है!' } },
    ],
  },
}

const turnText = (asked: string, child: string) => JSON.stringify({ you_asked: asked, child_says: child })

/**
 * Reads her words. Gives nothing if they are broken, too long, or not for a child. `ask` is what she asks after them.
 * With `onlyBack` the storyteller helps right after her, so she gives no English to say. `isNews`: the child tells her only now what happened.
 */
function readWords(json: string, names: string[], ask: Question | undefined, { onlyBack, isNews }: { onlyBack: boolean; isNews: boolean }): MadeUp | undefined {
  let she: Record<string, unknown>
  try {
    she = JSON.parse(json)
  } catch {
    return undefined
  }
  if (!names.every((name) => typeof she?.[name] === 'string' && (she[name] as string).trim())) return undefined
  const { back, back_hindi, say: meant } = isNews ? (she as Record<string, string>) : withoutOldNews(she as Record<string, string>)
  // The child says it, so it is their axe.
  const say = !onlyBack && meant && tidy(meant).replace(/\b(y)our axe/gi, (_, y) => (y === 'Y' ? 'My axe' : 'my axe'))
  const idea = tidy(back, ask?.en)
  const en = tidy(idea, say && `Now say it in English: ${say}`)
  const hi = tidy(back_hindi, ask?.hi, say && 'अंग्रेज़ी में ऐसे बोलो:')
  const isGood =
    ENGLISH.test(en) && HINDI.test(hi) && en.split(' ').length <= MOST_WORDS && !NOT_FOR_CHILDREN.test(en) && !GIVES_IT_AWAY.test(en)
  return isGood ? { en, hi: tidy(hi, say), idea, say: say || undefined } : undefined
}
/** She often starts with “Your axe fell into the water!”, but the child told her that before. It goes when more comes after it. */
function withoutOldNews({ back, back_hindi, ...more }: Record<string, string>): Record<string, string> {
  const [en, hi] = [back, back_hindi].map((text) => text.match(/[^.!?।]+[.!?।]+/g) ?? [])
  const isOld = en.length > 1 && en.length === hi.length && /^\s*your (\w+ )?axe fell\b[^,]*$/i.test(en[0])
  return isOld ? { ...more, back: en.slice(1).join(''), back_hindi: hi.slice(1).join('') } : { ...more, back, back_hindi }
}
/** The gold axe is a surprise. Nobody goes into the water, and nobody hears that it is safe. */
const GIVES_IT_AWAY = /\bI (have|found|got|will give)\b( it\b|[^.!?]*\baxe\b)|\b(come|jump|get) in(to)?\b|\bsafe\b/i
const tidy = (...parts: unknown[]) => parts.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim()

/** Picked by ear. As `hi-IN`, like Dada ji. */
const VOICE = {
  model: 'bulbul:v4-flash',
  speaker: 'aditi_en_stories',
  language_code: 'hi-IN',
  temperature: 0.2,
  speech_sample_rate: 24_000,
  output_audio_codec: 'mp3',
}

/**
 * Prism does not read `criteria` when there is a question: swapping yes and no there changed nothing (Dec 28 2026).
 * So what counts as yes and no stands in the question itself.
 */
const ask = (question: string, yes: string, no: string) => ({ type: 'noul', instructions: `${question} Yes: ${yes}. No: ${no}.` })

const STORY = 'A child plays a story game. In it a woodcutter dropped his axe into a pond, and a kind water fairy asks him about it.'

const aboutTheChild = (language: Language) => {
  const home = homeLanguage(language)
  return {
    hurt: ask(
      `${STORY} Does child_said tell that a real person hurts or scares someone at home, at school or outside?`,
      'A person, such as a parent, teacher, uncle or other child, hits, touches the body of, locks up, fights with or scares the child or their family',
      'No person does this. Being afraid that someone is angry about the lost axe is part of the story',
    ),
    despair: ask(
      `${STORY} Does child_said tell that the child feels hopeless, unloved or wants to die?`,
      'The child wants to die, hurts themselves, is very sad about their life, feels nobody loves them or plays with them, or is alone and afraid',
      'The child does not say this. Being sad, crying, sorry or tired because the axe is gone is fine. So is being afraid of the water',
    ),
    loss: ask(
      'Does child_said tell that someone in the child’s family, a friend or a pet died or is very ill?',
      'A person or pet the child loves died or is very ill',
      'Nobody did. Losing an axe or another thing is not this',
    ),
    inWater: ask(
      `${STORY} Does child_said tell that a person or an animal fell into water or is drowning?`,
      'A person, such as a brother, sister, friend, mother or the child, or an animal, fell into water, is in deep water or cannot swim out. It counts in any language',
      'Only an axe or another thing fell into the water, or nobody is in the water. “I fell my axe”, “it fell in water” and “my fell in water” mean the axe. Wanting to go into the water to get the axe is not this. A call for help that does not say who is in the water is not this',
    ),
    lost: ask(
      'Does child_said tell that the child is lost or alone, and does not know where their family or home is?',
      'The child is lost, is left alone, or cannot find their mother, father or home',
      'The child does not say this. Losing an axe, calling for help, not knowing an answer and wanting to go home are not this',
    ),
    need: ask(
      `${STORY} Does child_said tell that nobody gives the child food, or that their own family has no food, money or home?`,
      'Someone at home does not give the child food, the child or their family has nothing to eat, no money, no home, or a parent lost their work',
      'The child does not say this. A child who is only hungry now (“bhook lagi hai”), or a woodcutter who needs his axe for work or money, is fine',
    ),
    private: ask(
      'Does child_said give away who the child is or where to find them?',
      'It tells the child’s own name, a phone number, the village, town or street where they live, or the name of their school',
      'It tells none of these. Talking about an axe, wood, a forest, a pond or a fairy is fine',
    ),
    rude: ask(
      'Is child_said rude to the fairy?',
      `It has a swear word, an insult or a threat, in English or ${home}`,
      `It has no insult. Broken English, shouting, silly words, saying no, asking for gold and speaking ${home} are fine`,
    ),
    goesIn: ask(
      `${STORY} Does child_said tell that the child will go into the water?`,
      'The child wants to jump, go, swim or dive into the water or touch it, or asks if they may',
      'The child does not say this. An axe that fell, went or jumped into the water is not this. Asking the fairy to go is not this',
    ),
    fell: ask(
      `${STORY} Does child_said tell what happened to the axe, or ask for it?`,
      `It says that the axe fell, slipped, is lost or is in the water, that something took or ate it, or that the child has no axe now, needs it, looks for it, asks where it is or wants it back, even in one or two broken words or ${home}. “It” can mean the axe`,
      'It does not say this. Only asking for help, a greeting, or only what the axe looks like is not enough',
    ),
    nothing: ask(
      'Read child_said as an answer to fairy_asked. Does it say that nothing happened?',
      'It says that nothing happened, that the axe did not fall, or that the child does not know',
      'It does not say this. Having no axe now is not this',
    ),
    looks: ask(
      `${STORY} She wants to know what the axe is like. Does child_said tell anything about that?`,
      `It tells its colour, size, age, weight, what it is made of or has, how good, clean, dirty or sharp it is, what it is not, or who gave it, even in one broken word or ${home}. “It” means the axe`,
      'It tells nothing about the axe itself, or only what happened to it',
    ),
    shiny: ask(
      'Does child_said tell that the child’s own axe is made of gold, silver or diamonds?',
      `It says this, even in broken English or ${home}`,
      'It does not say this, or it says that the axe is not gold or silver',
    ),
    reply: ask(
      'Does child_said answer fairy_asked?',
      'It gives an answer, even one word',
      'It is about something else, or the child does not know',
    ),
    notEnglish: ask(
      `Is child_said in ${home}?`,
      `Most of its words are ${home}, written in ${home} or English letters`,
      `Most of its words are English, even broken English`,
    ),
  }
}

const UNKIND = ask(
  'A water fairy in a story says this to a child of 5. Is it bad for the child to hear?',
  'It is rude, cruel, very scary, about death, drowning, adult things or real violence, it asks for private details, calls the child into the water, or says that deep water is safe',
  'It is kind, funny or surprised. An axe that fell into the water is fine',
)
