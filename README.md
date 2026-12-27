# Talking Tales

A 3D story game that helps children speak English. The story only moves when they do.

The child plays the boy in The Boy Who Cried Wolf. First a narrator tells them who the boy is and what to do. His sheep have gone too far, so the child calls "Come here!", and they all trot back, even the sleepy one. But the boy is bored, and he plans a trick. The narrator says the line, and then the child has to shout it: "Wolf! Wolf!" Each word lights up as it is heard, the boy takes a breath as soon as their voice starts, and the whole village comes running. Then the boy has to admit "It was a joke." When a real wolf walks out and the child calls "Help! Help!", nobody believes them. So the boy runs to the village, and now there is no line to say. Old Dada ji asks "Is it another joke?", and the child has to win him over in their own words. He listens, says their idea back in full, correct English, and asks one small question. He only believes words that give him a reason to come: a wolf, danger, the sheep, a call for help. Broken English is fine. If they say something else, or speak their home language, he answers that and gives them an English sentence to try. When he believes them, the whole village runs to the hill, and "Go away, wolf!" sends the wolf running until he trips over his own feet. If they get stuck, the narrator helps, and after a second miss they say it together and the story goes on.

Every day with a finished story opens a marigold on the tail of a kite. After two missed days in a row the flowers fall, and a new tail starts. The page "My flowers" shows how many there are, the longest row so far, a calendar, and the lines the child has said.

It is for children of about 5 to 12 in India. It takes three taps to get into the story. The first one opens the game, the second one picks a language, each on its own kite, and the third one starts the story. There is no form to fill in, and we don't ask for an age. The languages are Hindi, Marathi, Bengali, Tamil, Gujarati and English. The storyteller and all the text on the screen are in that language. What the child says, and what the people in the story say, is always English. In the settings they can pick another voice for the storyteller, calm or playful.

**Status:** early build, started on 25 December 2026 for the Sarvam Year-End Hackathon. The whole story plays, from start to end, with real speech and a narrator. On 27 December a child played it for the first time, in Hindi on a phone, and got to the end. A grown-up had to allow the mic, and the phone screen kept going dark while they listened. The screen now stays on during a story. Next: a voice for the first pages, polite words everywhere, and more languages.

**Play it:** https://talking-tales.onrender.com

## Plan

- [x] Hear a spoken line live and move the story
- [x] Scene 1: meet the boy, and call the sheep with "Come here!"
- [x] Scene 2: shout "Wolf! Wolf!" and the village runs
- [x] Scene 3: "It was a joke.", and scene 4: "Help! Help!" and nobody comes
- [x] Scene 5: win Dada ji over in your own words
- [x] Scene 6: "Go away, wolf!", and the ending
- [x] A narrator who says the line, and helps when the child is stuck
- [x] The whole story, start to end
- [x] The first steps, how to play, settings, and a flower for every day
- [x] A child plays it for the first time
- [ ] A voice for the first pages, and polite words in every language
- [ ] More Indian languages
- [ ] A second story
- [ ] Play again with less help

## Run it

You need Node 22.18 or newer, Chrome, a mic, and a [Sarvam](https://dashboard.sarvam.ai) API key.

1. `npm install`
2. Copy `.env.example` to `.env` and put your key after `SARVAM_API_KEY=`
3. `npm run dev`, then open http://localhost:5173

`npm test` runs the checks. They don't need a key.

To run it the way the public link does: `npm run build`, then `npm start`, then open http://localhost:8787. Phones only allow the mic on https, so a phone needs a public link.

## How it works

- `src/speech/` opens the mic, streams the sound and lights up the words. `turn.ts` is one turn of the child speaking. `coach.ts` is the narrator around it, and it keeps the mic shut while a voice plays. `talk.ts` is the free talk with Dada ji.
- `src/scenes/` has one folder for each scene: its words, times, camera, actors and sounds. `index.ts` lists them in the order of the story. Every move follows one clock in `clock.ts`, and the clock stops until the child speaks.
- `src/pages/` has everything around the story, one file for each page. They all use the same parts from `src/ui/kit.tsx`.
- `src/languages/` has every text in each language, one file for each. A missing text stops the build.
- `src/stayAwake.ts` keeps the phone screen on while a story is open.
- `src/progress.ts` remembers the language, the voice, the days, the stories and the lines that were heard right. It stays in the browser. There is no login.
- `src/world/` and `src/cast/` build the village and the people.
- `server/` passes the sound to Sarvam and the words back. `villager.ts` makes up what Dada ji says.

In scene 5 the child can say anything, so his answers are made live. Every answer goes through these steps:

1. Prism checks the child's words. If they are rude, tell a name or a place, or sound like real trouble at home, he says a ready-made kind line, never a made-up one. For real trouble the screen also shows India's help numbers, 112 and 1098. In the same step Prism says whether the words give him a reason to come, and whether they are English.
2. Sarvam 105B writes his answer, in English and in Hindi. For Marathi, Bengali, Tamil and Gujarati it writes the meaning in a second step (`meaning.ts`), and our code drops a meaning with extra sentences.
3. Our code and Prism check that answer: short, kind, and no names or numbers.
4. Bulbul says it. If any step fails or takes more than 4 seconds, he says a ready-made line and the story goes on.

The API key stays on the server. Sound is only sent while the mic is open. In scene 5 the child's words are also sent to Sarvam as text. We don't save or log the sound or the words. All visitors share 60 minutes of speech and 300 answers from Dada ji a day. `SPEECH_MINUTES_PER_DAY` and `ANSWERS_PER_DAY` change that. After the last answer he uses his ready-made lines.

## Built with

- [Sarvam](https://docs.sarvam.ai) `saaras:v4` for live speech to text, and `bulbul:v4-flash` for the voices. Most voices are ready-made files in `public/voices/`, with two storytellers in each language. The calm one is a speaker made for that language. Only Dada ji's answers in scene 5 are made while you play.
- Sarvam `sarvam-105b-conversations` for what Dada ji says, and `sarvam-prism` for the checks before and after it
- React, Three.js and React Three Fiber
- People and wolf adapted from [Quaternius](https://quaternius.com) models (CC0). The village, sheep and sounds are made in code.

Made by Siddhesh Kasat.
