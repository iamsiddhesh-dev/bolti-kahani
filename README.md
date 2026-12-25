# Bolti Kahani

A storybook that helps children speak English. The story only moves when they do.

A child hears a line, says it, and watches it happen. Say "she flies" and the crow flies. By the end, they tell the whole story in their own words.

**Status:** early build, started on 25 December 2026 for the Sarvam Year-End Hackathon. So far there is one line: say "She flies.", the words light up as they are heard, and a plain shape flies.

## Plan

- [ ] Hear a spoken line live and move the character
- [ ] The Thirsty Crow, 12 lines, with Hindi help
- [ ] Tell the story in your own words
- [ ] Play it from a public link

## Run it

You need Node 22 or newer, Chrome, a mic, and a [Sarvam](https://dashboard.sarvam.ai) API key.

1. `npm install`
2. Copy `.env.example` to `.env` and put your key after `SARVAM_API_KEY=`
3. `npm run dev`, then open http://localhost:5173

The key stays on the server. Audio is only sent while the mic is on, and it is not saved.

`npm test` runs the checks. They don't need a key.

## Built with

[Sarvam](https://docs.sarvam.ai) speech and language models.

Made by Siddhesh Kasat.
