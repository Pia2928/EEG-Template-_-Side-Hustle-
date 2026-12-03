# Study 1: ten canvas boxes, AI or no AI per box

## Run
1. `npm install`
2. Copy `.env.example` to `.env`, set `ANTHROPIC_API_KEY` and a long random `ADMIN_TOKEN`.
3. `npm start`, then open http://localhost:3000 on the lab computer.
   Test without a key: `MOCK_AI=1 REST_SECONDS=3 npm start` (canned text, short rest).

## What happens
Participant ID + consent -> names the project -> ten boxes in one continuous chat.
Boxes: Problem, Customer segments, Unique value, Solution, Existing alternatives, Channels,
Revenue streams, Cost structure, Key metrics, Unfair advantage.

Per box: prompt (shown in both conditions) -> [AI condition only: Claude-written text streams in]
-> participant types answer -> 30 s quiet rest (static screen) -> two 1-7 ratings
(happy with the answer / want to keep working on it) -> next box.

## Randomisation (server side, `makePlan` in server.js)
- Exactly 5 AI and 5 no-AI boxes per person, random order, at most 3 identical in a row.
- Among 300 random candidates the one that keeps the AI share per box balanced across
  participants is chosen (simulated 200 participants: 99-101 AI per box).
- The plan is stored with the session and logged at `session_start`.

## EEG markers
Logged for every box with client and server timestamps: `prompt_complete`, `typing_start`,
`answer_submit`, `rest_start`, `rest_end`, `rating_shown`, `rating_submit`.
Analyse asymmetry (F4 - F3) between `rest_start` and `rest_end` only.
To also send a trigger to the EEG software, fill in `public/markers.js` (the recording
software is not known to this code). Browser timestamps are not hardware triggers:
test the sync against your recording in a pilot.

## Data
- `data/sessions.json`: everything per participant. `data/events.jsonl`: every event.
- Export: `/admin/export.csv?token=ADMIN_TOKEN` (one row per box), `/admin/events.jsonl?token=...`.

## Edit wording
`prompts.js`: the ten box questions and the AI instructions (system prompt).
`public/app.js` (top, `TEXT`): welcome, rating and thank-you texts. Rest length: `REST_SECONDS` in `.env`.

## Known limits
- Not included: Phase 2 (roadmap), self-report scales, demographics. Add after the last box in `app.js`.
- A page reload mid-study starts a new session (the old one stays in the data).
- Run on localhost or HTTPS only; keep the API key on the server (never in `public/`).
