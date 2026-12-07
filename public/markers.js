// ===== EEG marker hook (template) =====
// The app calls window.EEG_MARKER(name, box, data) at every key moment.
// Every event is ALSO logged with timestamps on the server (data/events.jsonl), so nothing is lost
// if this hook does nothing. Fill in SEND() for your recording set-up.
//
// name:  'prompt_complete' | 'typing_start' | 'answer_submit' | 'rest_start' | 'rest_end'
//        | 'rating_shown' | 'rating_item' | 'rating_submit' | 'study_start' | 'project_set' | 'study_end'
//        | 'fullscreen_enter' | 'fullscreen_exit' | 'visibility_hidden' | 'visibility_visible'
//        | 'baseline_start' | 'baseline_end' | 'part2_intro'
//        Practice round: same names with the prefix 'practice_' (exclude from analysis).
//        Second half (plan, between-subject): same event names with box 10..13 and data.phase === 2.
// box:   0..9 (null for study-level events)
// data:  { condition: 'ai' | 'no_ai', ... }   (prompt_complete also has waitMs, aiChars;
//        rating_item has item, value, rtMs, via)
//
// Analysis window for the main outcome: rest_start -> rest_end (30 s).

// Numeric trigger codes (for systems that need a number). Condition is added to the code:
// code = BASE[name] + (condition === 'ai' ? 100 : 0). Practice and study-level events use plain codes.
const BASE = {
  prompt_complete: 1, typing_start: 2, answer_submit: 3,
  rest_start: 4, rest_end: 5, rating_shown: 6, rating_submit: 7,
  baseline_start: 8, baseline_end: 9,                    // optional resting baseline (no condition)
};
const STUDY = { study_start: 250, project_set: 251, study_end: 252 };

function codeFor(name, data) {
  if (name in STUDY) return STUDY[name];
  if (name.startsWith('practice_')) return 200 + (BASE[name.slice(9)] || 0);
  if (!(name in BASE)) return null;                      // e.g. rating_item, visibility: not sent as trigger
  if (name.startsWith('baseline_')) return BASE[name];
  return BASE[name] + (data && data.condition === 'ai' ? 100 : 0);
}

// >>> PUT YOUR SET-UP HERE <<<
// Examples (uncomment ONE and adapt; none of them is active now):
//
//  a) a local bridge that forwards to your recording software:
//     fetch('http://localhost:8123/marker', { method: 'POST', body: JSON.stringify(m) });
//  b) an API of your recording platform (check its documentation for the exact call):
//     fetch('<your-api-url>', { method: 'POST', body: JSON.stringify(m) });
//  c) a Lab Streaming Layer bridge (browser -> local WebSocket -> LSL outlet):
//     ws.send(JSON.stringify(m));
function SEND(m) {
  // m = { name, code, box, condition, t_client, wall }
}

window.EEG_MARKER = function (name, box, data) {
  const code = codeFor(name, data);
  if (code === null) return;
  try {
    SEND({ name, code, box, condition: data && data.condition, t_client: Math.round(performance.now()), wall: Date.now() });
  } catch (e) { /* never break the task because of a marker error */ }
};
