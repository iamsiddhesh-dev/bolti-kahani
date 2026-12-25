# Bolti Kahani

A 3D story game that helps children speak English. The story only moves when they do.

The child plays the boy in The Boy Who Cried Wolf. When the screen says "Wolf! Wolf!", they have to shout it. Each word lights up as it is heard, the boy takes a breath as soon as their voice starts, and the whole village comes running. Later, when a real wolf comes and nobody believes the boy, they will have to win the villagers over in their own words.

It is for children of about 5 to 10 in India, with help in Hindi.

**Status:** early build, started on 25 December 2026 for the Sarvam Year-End Hackathon. The first screen and scene 2, the first shout, work with real speech. It has not been tried by a child yet.

## Plan

- [x] Hear a spoken line live and move the story
- [x] Scene 2: shout "Wolf! Wolf!" and the village runs
- [ ] The whole story, seven scenes, with a narrator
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

- `src/speech/` opens the mic, streams the sound and lights up the words. `turn.ts` is one turn of the child speaking.
- `src/scenes/` has one folder for each scene: its clock, camera, actors, sounds and screen. In scene 2 every move follows one clock in `timeline.ts`, and the clock stops until the child speaks.
- `src/world/` and `src/cast/` build the village and the people.
- `server/` passes the sound to Sarvam and the words back.

The API key stays on the server. Sound is only sent while the mic is open, and we don't save it. All visitors share 60 minutes of speech a day. `SPEECH_MINUTES_PER_DAY` changes that.

## Built with

- [Sarvam](https://docs.sarvam.ai) `saaras:v4` for live speech to text
- React, Three.js and React Three Fiber
- People and wolf adapted from [Quaternius](https://quaternius.com) models (CC0). The village, sheep and sounds are made in code.

Made by Siddhesh Kasat.
