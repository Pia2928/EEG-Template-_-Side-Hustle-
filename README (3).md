# Study 1 (EEG): project development in a chat

Runs locally in the browser (`http://localhost:3000`), full screen. Data are saved in `data/`.

## Start
1. Install Node.js (LTS). Copy `.env.example` to `.env` and put your API key in it (never upload `.env`).
2. `npm install` (once), then `npm start`. Open `http://localhost:3000`. Stop with Ctrl+C.
3. Test without a key: `MOCK_AI=1` in `.env`. Fast test: `REST_SECONDS=3 THINK_SECONDS=15 WORK_SECONDS=15 BREAK_SECONDS=5`.
4. Before real participants: delete the `data/` folder and use `REST_SECONDS=30 THINK_SECONDS=60 WORK_SECONDS=150 BREAK_SECONDS=300`.
Tip: start Chrome in kiosk mode for a true full screen: `chrome --kiosk http://localhost:3000`.

## What the participant sees
1. ID + consent, then the introduction and the project question ("a project you want to pursue on the side").
2. Instruction page with a Business Model Canvas overview (9 blocks plus a tenth step, colour-coded, numbered) and how each step works.
3. **Part 1 (within-person), one full chat:** 10 steps (customer segments, value propositions, channels, customer relationships, revenue streams, key resources, key activities, key partnerships, cost structure, first steps). 5 steps with an AI text, 5 without (random per person, max 3 in a row, balanced across people).
   Each step: prompt (+ AI text, shown at once), up to `THINK_SECONDS` (60 s) to answer with a thin time bar, a static quiet pause (`REST_SECONDS`, 30 s), two ratings 1-5 (number keys or click).
4. **Break:** neutral screen, `BREAK_SECONDS` (5 min), then a Continue button.
5. **Instructions for part 2**, then **Part 2 (between-person), split screen:** the project and all part-1 answers on the left, the chat on the right. 4 plan steps (first actions, resources & people, biggest obstacle, timeline), up to `WORK_SECONDS` (150 s) each, same quiet pause and ratings. One condition per person for all four steps (AI or none).
6. Debrief + thank you, then a Qualtrics-style questionnaire (emotional and cognitive engagement, 6 + 6 items on two pages, 1-5, wording copied from the online study), then an end screen.
The participant screen never mentions AI.

## Constant timing
- AI texts are requested in advance: the first one while the instructions are read, each next one while the participant is in the quiet pause and ratings of the previous step, the plan texts during the break. They appear at once; `aiWaitMs` in `prompt_complete` shows any delay (should be 0). The start buttons stay disabled until the first AI text is ready.
- No animations in the chat, no cursor in the quiet pause, same layout in both conditions.

## EEG markers
`public/markers.js` (template, fill `SEND()`): `prompt_complete`, `typing_start`, `answer_submit`, `rest_start`, `rest_end`, `rating_shown`, `rating_item`, `rating_submit`, `break_start`, `break_end`, `part2_intro`, `survey_submit`. Analyse asymmetry (F4 - F3) between `rest_start` and `rest_end`. Steps 1-10 = box 0-9 (phase 1), plan steps = box 10-13 (phase 2).

## Data (`ADMIN_TOKEN` in the address)
- `/admin/export.csv?token=...`: one row per step (14 per person): phase, `phase2_group`, condition, answer, AI text, ratings, typing time, work time, `time_up`.
- `/admin/survey.csv`, `/admin/demographics.csv?token=...`: engagement items, scale means, item order.
- `/admin/events.jsonl?token=...`: every event with timestamps.

## Wording
`public/app.js` (top, `TEXT`): introduction, instructions, questionnaire and demographics. `prompts.js`: step questions, box descriptions, colours, AI instructions, questionnaire items.
