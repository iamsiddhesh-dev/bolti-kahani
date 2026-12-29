# Talking Tales

**A 3D story game where children in India hear a story in the language they speak at home, and speak English to move it forward.**

Hear the story in your mother tongue. Speak English to move it.

**[Play it](https://talking-tales.onrender.com)** in Chrome or Safari, on a phone or a computer, with the sound on. Allow the mic when the browser asks.

![A kite for each story, the boy speaking, Dada ji answering, and the water fairy with a gold axe](docs/game.jpg)

## Why

English at school is often something to read and copy, with few chances to speak. And even reading is hard: only 1 in 4 rural Class 5 children in India can read a simple English sentence ([ASER 2022](https://asercentre.org/wp-content/uploads/2022/12/All-India-ASER-2022-17_01_2023-final.pdf)). Speaking needs someone who listens, answers and never laughs at a mistake.

Talking Tales gives them that in about five minutes a day. It is for children of about 5 to 12.

## How it plays

There are two stories, both well known in India, and the child is the hero of each. Each story is a kite. The child picks one, taps it or pulls it, and flies on it into the story.

| | The Boy Who Cried Wolf | The Honest Woodcutter |
|---|---|---|
| The child is | the boy with the sheep | the woodcutter who lost his axe |
| They call out | "Come here!", "Wolf! Wolf!", "Go away, wolf!" | "Please help me!" |
| They talk freely with | old Dada ji, who doesn't believe the boy any more | the water fairy, who asks what happened and what the axe looks like |
| They practise | calling, warning, convincing someone | asking for help, describing, saying yes and no in full sentences |

1. **They speak, and things happen.** "Come here!" brings the sheep back. "No, it is not mine." sends the gold axe away. Each word lights up as it is heard.
2. **They get help when they are stuck.** The storyteller says the line first. After one miss she helps. After two they say it together, and then anything the child says moves the story on. If they stay quiet, it waits. Nobody is told they are wrong.
3. **They talk in their own words.** With Dada ji and the fairy there is no line to read, and the child says anything they can. The answer says their idea back in full, correct English and asks one small question. If the child speaks their home language, they are understood and get an English sentence to try.
4. **They come back.** Both stories are open at any time. In today's practice they say a few lines from the stories again, from memory. A finished story or a practice opens the marigold of the day on the tail of the kite. A child who has to stop in the middle can go on from the same scene later that day.

The storyteller and the screen are in **ten languages**: Hindi, Marathi, Bengali, Tamil, Gujarati, Telugu, Kannada, Odia, Punjabi and English, with a calm or a playful voice. What the child says is always English. Three taps lead into the story, with no login and no form.

A child has played the wolf story from start to finish on a phone, and the game runs on an iPhone 15 and a Poco X3 Pro.

## How Sarvam is used

Speech is the only way to move the story, so Sarvam is in every step of it.

| Model | What it does here |
|---|---|
| `saaras:v4` | Hears the child live, word by word, over a websocket |
| `sarvam-prism` | Decides if the words are safe, if they are English, and if they fit what Dada ji or the fairy asked. Checks their answers too |
| `sarvam-105b-conversations` | Writes what Dada ji and the fairy answer, and what it means in the child's language |
| `bulbul:v4-flash` | Speaks for Dada ji and the fairy live. Also made the voices of the two storytellers in every language |

```mermaid
flowchart LR
  Child([Child speaks]) --> Saaras[Saaras v4<br>live words]
  Saaras -->|a line of the story| Story[The story moves]
  Saaras -->|their own words| Safe[Prism<br>safe? English? does it fit?]
  Safe -->|safe| Answer[Sarvam 105B<br>writes the answer]
  Safe -->|not safe| Kind[A kind, ready-made line]
  Answer --> Check[Our rules and Prism<br>check the answer]
  Check -->|fine| Voice[Bulbul v4<br>says it]
  Check -->|not fine, or over 4 s| Kind
  Voice --> Story
  Kind --> Story
```

The answer starts about 2 to 3 seconds after the child stops.

## Safe for children

- **Nothing about the child is kept.** No login, no name, no age. We don't save or log their voice or their words. The flowers and the lines they said stay in the browser.
- **The mic is only open when it is the child's turn.** The sound goes to Sarvam to be understood, and in the free talks the words go there as text.
- **Every live answer is checked twice**, by our own rules and by Prism: short, kind, no names, no numbers. If a check fails or takes too long, they say a line we wrote.
- **If a child says something that sounds like real trouble**, like being hurt, lost or having no food at home, they are told to talk to a grown-up they trust. The story waits, and a page opens with India's help numbers, 112 and 1098, one tap away from a call. The numbers are in the settings too.
- **The API key stays on the server**, other websites can't use it, and there is a daily limit.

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

Open http://localhost:5173, tap the kite, pick a language and start a story. Allow the mic when Chrome asks.

| Command | What it does |
|---|---|
| `npm test` | Runs the tests. No key needed |
| `npm run typecheck` | Checks the types |
| `npm run build`, then `npm start` | Runs it like the public link, on http://localhost:8787 |

Phones only allow the mic on https, so a phone needs a public link. `SPEECH_MINUTES_PER_DAY` (60) and `ANSWERS_PER_DAY` (300) set the daily limits for all visitors together.

## Code

| Folder | What is in it |
|---|---|
| `server/` | Passes the sound to Sarvam and the words back. `villager.ts` is Dada ji and `fairy.ts` is the water fairy: the checks, the answer and the voice |
| `src/speech/` | The mic, one turn of speaking, the storyteller's help, and the free talk |
| `src/scenes/` | One folder for each scene. All of them follow one clock, which stops until the child speaks |
| `src/pages/`, `src/ui/` | The pages around the story, and the parts they share. `src/ui/air/` flies the kites |
| `src/languages/` | Every text in every language. A missing text stops the build |
| `src/world/`, `src/cast/` | The village, the sheep and the people |

Built with TypeScript, React, Three.js and React Three Fiber. The people and the wolf are adapted from [Quaternius](https://quaternius.com) (CC0). The village, the sheep and the sounds are made in code.

Made by Siddhesh Kasat for the Sarvam Year-End Hackathon.
