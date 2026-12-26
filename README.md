# Bolti Kahani

A 3D story game that helps children speak English. The story only moves when they do.

The child plays the boy in The Boy Who Cried Wolf. A narrator says the line in Hindi and English, and then they have to shout it: "Wolf! Wolf!" Each word lights up as it is heard, the boy takes a breath as soon as their voice starts, and the whole village comes running. Then the boy has to admit "It was a joke." When a real wolf walks out and the child calls "Help! Help!", nobody believes them. So the boy brings the whole village back with him, and "Go away, wolf!" sends the wolf running until he trips over his own feet. If they get stuck, the narrator helps, and after a second miss they say it together and the story goes on. Later, they will have to win the villagers over in their own words.

It is for children of about 5 to 10 in India, with help in Hindi.

**Status:** early build, started on 25 December 2026 for the Sarvam Year-End Hackathon. The story plays from scene 2 to its end with real speech and a narrator. Scene 5, where the boy fetches the village, is only one line for now. Scene 1 is not built. It has not been tried by a child yet.

## Plan

- [x] Hear a spoken line live and move the story
- [x] Scene 2: shout "Wolf! Wolf!" and the village runs
- [x] Scene 3: "It was a joke.", and scene 4: "Help! Help!" and nobody comes
- [x] Scene 6: "Go away, wolf!", and the ending
- [x] A narrator who says the line, and helps when the child is stuck
- [ ] The whole story, start to end
- [ ] Convince a villager in your own words
- [ ] Play again with less help

## Run it

You need Node 22.18 or newer, Chrome, a mic, and a [Sarvam](https://dashboard.sarvam.ai) API key.

1. `npm install`
2. Copy `.env.example` to `.env` and put your key after `SARVAM_API_KEY=`
3. `npm run dev`, then open http://localhost:5173

`npm test` runs the checks. They don't need a key.

To run it the way the public link does: `npm run build`, then `npm start`, then open http://localhost:8787. Phones only allow the mic on https, so a phone needs a public link.

## How it works

- `src/speech/` opens the mic, streams the sound and lights up the words. `turn.ts` is one turn of the child speaking. `coach.ts` is the narrator around it, and it keeps the mic shut while a voice plays.
- `src/scenes/` has one folder for each scene: its words, times, camera, actors and sounds. `index.ts` lists them in the order of the story. Every move follows one clock in `clock.ts`, and the clock stops until the child speaks.
- `src/world/` and `src/cast/` build the village and the people.
- `server/` passes the sound to Sarvam and the words back.

The API key stays on the server. Sound is only sent while the mic is open, and we don't save it. All visitors share 60 minutes of speech a day. `SPEECH_MINUTES_PER_DAY` changes that.

## Built with

- [Sarvam](https://docs.sarvam.ai) `saaras:v4` for live speech to text, and `bulbul:v4-flash` for the voices. The voices are ready-made files in `public/voices/`, so playing never makes new ones.
- React, Three.js and React Three Fiber
- People and wolf adapted from [Quaternius](https://quaternius.com) models (CC0). The village, sheep and sounds are made in code.

Made by Siddhesh Kasat.
