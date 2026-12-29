<p align="center">
  <a href="https://talking-tales.onrender.com"><img src="docs/hero.webp" width="100%" alt="Talking Tales: a big kite for each story over a green hill, with the boy holding the string and his sheep around him."></a>
</p>

# Talking Tales

**Hear the story in your mother tongue. Speak English to move it.**

A 3D story game where kids become the hero, hear the story in the language they speak at home, and speak English out loud to move it forward. Two full stories, ten languages, and characters who listen and answer live.

### [Play it now](https://talking-tales.onrender.com) · [Watch the demo](https://youtu.be/Wv-CXaKzbZA)

Free, in the browser, on iPhone, Android and laptops. No login and nothing to install. Turn the sound on and allow the mic. The demo is 3 minutes, with subtitles.

<p align="center">
  <img src="docs/kite.webp" width="32%" alt="The child picks Hindi from ten kites, pulls the story kite, and flies into the village.">
  <img src="docs/come.webp" width="32%" alt="The child says Come here, each word lights up, and the sheep come running back.">
  <img src="docs/dada.webp" width="32%" alt="The child says Wolf come near my sheep. Dada ji answers: The wolf comes near your sheep! I believe you!">
</p>
<p align="center"><b>Pick a language and fly in.</b> · <b>Say it, and it happens.</b> · <b>Talk your way out, in your own words.</b></p>

In the last clip the player says *"Wolf come near my sheep"*. Dada ji doesn't point out the mistake. He says it back the right way, *"The wolf comes near your sheep!"*, and believes them. Nothing is staged: it is the live game, answering a real voice.

## Why it exists

Children in India study English for years, and mostly read it and copy it. Even reading is hard: only 1 in 4 rural Class 5 children can read a simple English sentence ([ASER 2022](https://asercentre.org/wp-content/uploads/2022/12/All-India-ASER-2022-17_01_2023-final.pdf)). Speaking is harder still, because it needs someone who listens, answers, and never laughs at a mistake. Many homes don't have that person.

Talking Tales is that person, for about five minutes a day. It is made for children of about 5 to 12.

## What makes it different

- **The voice is the controller.** Speaking is how the story moves. "Come here!" brings the sheep back, and "No, it is not mine." sends the gold axe away.
- **It starts from the mother tongue.** The story, the help and the screen are in the child's own language, so they always know what is going on. Only the speaking is in English.
- **Real conversations, not only repeating.** Each story has a free talk with no line to read. The child says anything they like, and a character answers them live.
- **Nobody is ever told they are wrong.** The answer carries the correct sentence inside it, the way a kind grandparent would do it.
- **It knows when to stop playing.** If a child says something that sounds like real trouble, the story waits and India's helplines open, one tap away.

## Two stories families in India already know

| | The Boy Who Cried Wolf | The Honest Woodcutter |
|---|---|---|
| **The child is** | the boy with the sheep | the woodcutter who lost his axe |
| **They call out** | "Come here!", "Wolf! Wolf!", "Go away, wolf!" | "Please help me!" |
| **They talk freely with** | old Dada ji, who doesn't believe the boy any more | the water fairy, who asks what happened and what the axe looks like |
| **They practise** | calling, warning, convincing someone | asking for help, describing, saying yes and no in full sentences |

![On a laptop: the water fairy holds up a gold axe and asks if it is yours. The child says No, it is not mine.](docs/gold.webp)

**Ten languages to listen in,** each with a calm and a playful storyteller: हिंदी · मराठी · বাংলা · தமிழ் · ગુજરાતી · తెలుగు · ಕನ್ನಡ · ଓଡ଼ିଆ · ਪੰਜਾਬੀ · English

## Built around a real child

**A shy child is never stuck.** The storyteller says the line first. If the child stays quiet, she waits, helps, and then they say it together. After that, any try moves the story on.

**The mother tongue is welcome.** If a child answers Dada ji in Hindi or Tamil, he understands, and gives them the English sentence to try.

**A reason to come back.** A finished story or a short practice opens one marigold a day on the tail of the kite. The practice brings the same lines back from memory. "My flowers" keeps every day and every line they can say, with a card to share.

**A child who has to stop can go on** from the same scene later that day.

<p align="center">
  <img src="docs/flowers.webp" width="49%" alt="My flowers: the days played, the longest garland, a calendar, and the lines the child can say.">
  <img src="docs/lost.webp" width="49%" alt="The page for a wrong link: the kite is stuck in a big banyan tree.">
</p>

Even a wrong link has a story: the kite is stuck in the banyan tree.

## Safe for children

<img src="docs/help.webp" width="230" align="right" alt="The help page in Hindi: You are not alone. Tell a grown-up you trust. Buttons to call 112 and 1098.">

- **A way to real help.** If a child sounds hurt, lost, hungry or hopeless, they hear kind words and are told to talk to a grown-up they trust. Then a page opens with **112** (emergency) and **1098** (the children's helpline), one tap from a call. The numbers are always in the settings too.
- **Nothing about the child is kept.** No name, no age, no account. We don't save or log their voice or their words. Flowers and finished lines stay in the browser.
- **The mic opens only on the child's turn.** The sound goes to Sarvam to be understood, and nowhere else.
- **Every live answer is checked twice** before a child hears it, by our own rules and by Sarvam Prism: short, kind, no names, no numbers. If a check fails or takes too long, a line we wrote is used.
- **The API key never reaches the browser.** Other websites can't use the server, and there are daily limits.

<br clear="right">

## Sarvam is in every turn

Take Sarvam out and the story can't move. Saaras, Prism, Sarvam 105B and Bulbul work together each time a child talks to Dada ji or the fairy:

| Model | Its job |
|---|---|
| **Saaras** `saaras:v4` | Hears the child live, word by word, so each word lights up while they are still speaking |
| **Prism** `sarvam-prism` | Decides if the words are safe, if they are English, and if they fit the question. Checks the answer too |
| **Sarvam 105B** `sarvam-105b-conversations` | Writes what the character answers, and what it means in the child's language |
| **Bulbul v4 Flash** `bulbul:v4-flash` | Speaks for Dada ji and the fairy live, and recorded most of the storytellers' lines in all ten languages |
| **Bulbul v4 Pro** `bulbul:v4-pro` | Recorded 57 of the voices in the game, in eight languages, where it sounded better than Flash |

```mermaid
flowchart LR
  Child([Child speaks]) --> Saaras[Saaras v4<br>live words]
  Saaras -->|a line of the story| Story[The story moves]
  Saaras -->|their own words| Safe[Prism<br>safe? English? does it fit?]
  Safe -->|safe| Answer[Sarvam 105B<br>writes the answer]
  Safe -->|not safe| Kind[A kind, ready-made line]
  Safe -->|real trouble| Help[Kind words, then<br>the help page]
  Answer --> Check[Our rules and Prism<br>check the answer]
  Check -->|fine| Voice[Bulbul v4<br>says it]
  Check -->|not fine, or over 4 s| Kind
  Voice --> Story
  Kind --> Story
```

If Sarvam is slow or out of reach, a ready-made line steps in, so the talk goes on and the child isn't left waiting.

## The hard parts

Calling the models is the easy bit. These took the work, each with a measured result.

| Problem | What I built | Before | After |
|---|---|---|---|
| A child goes quiet if the answer takes too long | Dada ji starts thinking the moment the last words arrive, with a shorter pause and an open connection | about 5 s | **about 2 s** |
| A voice sometimes stretches a word, and one line took 4 s or 10 s | Two takes at once, timed against the text. The first good one is played | 10.7 s for one line | **20 of 20 answers with no stretched word** |
| A child in real trouble must not be missed | Rules rewritten for Prism, one clear question for each kind of trouble | 80 of 96 lines caught | **96 of 96** |
| "Give me gold" was taken as rude | The rule moved inside the question Prism is asked | 0.89 rude | **0.14** |
| 1,301 recorded lines in ten languages are too many to check by ear | A script timed every line. Weak ones were recorded again with Bulbul v4 Pro and Flash, and the better take was picked by ear | not checked | **97 voices replaced, 57 of them by Pro** |

The trouble lines are typed examples that the rules were tuned on. Of 24 new ones, 23 were caught the first time.

## Run it

You need [Node](https://nodejs.org) 22.18 or newer, Chrome, a mic, and a key from [Sarvam](https://dashboard.sarvam.ai).

```bash
git clone https://github.com/iamsiddhesh-dev/talking-tales.git
cd talking-tales
npm install
cp .env.example .env
```

Put your key in `.env`, after `SARVAM_API_KEY=`. Then:

```bash
npm run dev
```

Open http://localhost:5173, tap the kite, pick a language and start a story.

| Command | What it does |
|---|---|
| `npm test` | Runs the 613 tests. No key needed |
| `npm run typecheck` | Checks the types |
| `npm run build`, then `npm start` | Runs it like the live game, on http://localhost:8787 |

Phones only allow the mic on https, so a phone needs a public link. `SPEECH_MINUTES_PER_DAY` (60) and `ANSWERS_PER_DAY` (300) set the daily limits for all visitors together.

## Inside the code

| Folder | What is in it |
|---|---|
| `server/` | Passes the sound to Sarvam and the words back. `villager.ts` is Dada ji and `fairy.ts` is the water fairy: the checks, the answer and the voice |
| `src/speech/` | The mic, one turn of speaking, the storyteller's help, and the free talk |
| `src/scenes/` | One folder for each scene. All of them follow one clock, which stops until the child speaks |
| `src/pages/`, `src/ui/` | The pages around the story, and the parts they share. `src/ui/air/` flies the kites |
| `src/languages/` | Every text in every language. A missing text stops the build |
| `src/world/`, `src/cast/`, `src/pond/` | The village, the sheep, the people and the fairy's pond |

**Built with:** TypeScript, React, Three.js, React Three Fiber, Node and Sarvam AI. The people and the wolf are adapted from [Quaternius](https://quaternius.com) (CC0). The village, the sheep and the sounds are made in code.

Made alone by [Siddhesh Kasat](https://github.com/iamsiddhesh-dev) in five days, for the Sarvam Year-End Hackathon, in the track *Learn a New Skill*.
