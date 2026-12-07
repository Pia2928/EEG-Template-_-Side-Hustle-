import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import Anthropic from '@anthropic-ai/sdk';
import { BOXES, PLAN_STEPS, ALL_STEPS, SURVEY_ITEMS, SYSTEM_PROMPT, MOCK_TEXT, aiUserPrompt } from './prompts.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.resolve(process.env.DATA_DIR || './data');
const MODEL = process.env.CLAUDE_MODEL || 'claude-sonnet-5-5';
const MOCK = process.env.MOCK_AI === '1';
const N_BOXES = BOXES.length;            // 10 canvas boxes (first half, within-person)
const N_ALL = ALL_STEPS.length;          // + 4 plan steps (second half, between-person)
const N_AI = N_BOXES / 2;                // 5 with AI, 5 without
const MAX_RUN = 3;                       // no more than 3 identical conditions in a row

fs.mkdirSync(DATA_DIR, { recursive: true });
const SESSIONS_FILE = path.join(DATA_DIR, 'sessions.json');
const EVENTS_FILE = path.join(DATA_DIR, 'events.jsonl');
const sessions = fs.existsSync(SESSIONS_FILE) ? JSON.parse(fs.readFileSync(SESSIONS_FILE, 'utf8')) : {};
const save = () => fs.writeFileSync(SESSIONS_FILE, JSON.stringify(sessions, null, 1));
const logEvent = (o) => fs.appendFile(EVENTS_FILE, JSON.stringify(o) + '\n', () => {});

if (!MOCK && !process.env.ANTHROPIC_API_KEY) {
  console.error('ANTHROPIC_API_KEY is missing. Put it in .env (see .env.example) or run with MOCK_AI=1.');
  process.exit(1);
}
const client = MOCK ? null : new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// ---------- randomisation ----------
// Each person gets exactly 5 AI and 5 no-AI boxes in random order (max 3 in a row).
// Among many random candidates we pick the one that keeps the share of AI per box
// balanced across participants, so box content is not confounded with condition.
function maxRun(a) { let m = 1, r = 1; for (let i = 1; i < a.length; i++) { r = a[i] === a[i - 1] ? r + 1 : 1; m = Math.max(m, r); } return m; }
function shuffled() {
  const a = [...Array(N_AI).fill('ai'), ...Array(N_BOXES - N_AI).fill('no_ai')];
  for (let i = a.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function makePlan() {
  const done = Object.values(sessions);
  const counts = Array(N_BOXES).fill(0);
  done.forEach(s => s.plan.slice(0, N_BOXES).forEach((p, i) => { if (p.condition === 'ai') counts[i]++; }));
  const target = (done.length + 1) / 2;
  let best = [], bestScore = Infinity;
  for (let k = 0; k < 300; k++) {
    const c = shuffled();
    if (maxRun(c) > MAX_RUN) continue;
    const score = c.reduce((s, x, i) => s + Math.abs(counts[i] + (x === 'ai' ? 1 : 0) - target), 0);
    if (score < bestScore) { bestScore = score; best = [c]; } else if (score === bestScore) best.push(c);
  }
  const pick = best[crypto.randomInt(best.length)];
  const first = pick.map((condition, i) => ({ box: i, key: BOXES[i].key, phase: 1, condition }));
  // Second half: ONE condition for the whole person (between-subject). Stratified by the condition of the
  // first box of the first half; within each stratum the group with fewer people so far is chosen (ties random).
  const stratum = pick[0], n = { ai: 0, no_ai: 0 };
  done.filter(s => s.plan[0]?.condition === stratum && s.phase2).forEach(s => n[s.phase2]++);
  const phase2 = n.ai === n.no_ai ? (crypto.randomInt(2) ? 'ai' : 'no_ai') : (n.ai < n.no_ai ? 'ai' : 'no_ai');
  const second = PLAN_STEPS.map((b, k) => ({ box: N_BOXES + k, key: b.key, phase: 2, condition: phase2 }));
  return { plan: [...first, ...second], phase2 };
}

// ---------- app ----------
const app = express();
app.use(express.json({ limit: '200kb' }));
app.use(express.static(path.join(__dirname, 'public')));
const get = (id) => sessions[id];
const need = (req, res) => { const s = get(req.body?.sessionId); if (!s) { res.status(400).json({ error: 'unknown session' }); return null; } return s; };
const bx = (s, i) => (s.boxes[i] ??= { t: {} });

app.post('/api/start', (req, res) => {
  const { participantId, consent } = req.body || {};
  if (!participantId || !consent) return res.status(400).json({ error: 'participant ID and consent required' });
  const id = crypto.randomUUID();
  const { plan, phase2 } = makePlan();
  sessions[id] = { id, participantId: String(participantId).slice(0, 60), createdAt: new Date().toISOString(), project: null, plan, phase2, boxes: {}, finished: false };
  save(); logEvent({ sid: id, name: 'session_start', wall: Date.now(), plan: plan.map(p => p.condition), phase2 });
  res.json({
    sessionId: id,
    restSeconds: Number(process.env.REST_SECONDS || 30),
    thinkSeconds: Number(process.env.THINK_SECONDS || 60),
    workSeconds: Number(process.env.WORK_SECONDS || 150),
    breakSeconds: Number(process.env.BREAK_SECONDS || 300),
    boxes: ALL_STEPS.map((b, i) => ({ i, key: b.key, title: b.title, q: b.q, desc: b.desc, colour: b.colour, phase: plan[i].phase, condition: plan[i].condition })),
    surveyItems: SURVEY_ITEMS.map(({ key, text }) => ({ key, text })),
  });
});

app.post('/api/project', (req, res) => {
  const s = need(req, res); if (!s) return;
  s.project = String(req.body.project || '').slice(0, 1000); save(); res.json({ ok: true });
});

// AI text for one step (only if this step is assigned to the AI condition).
// The client asks for it in advance (while the participant is doing the previous step), so it can be shown at once.
// Generated once per step and cached; concurrent requests share the same generation.
const pending = new Map();
async function generateAI(s, i) {
  const b = bx(s, i);
  if (b.ai_text) return b.ai_text;
  const key = s.id + ':' + i;
  if (pending.has(key)) return pending.get(key);
  const job = (async () => {
    b.ai_attempts = (b.ai_attempts || 0) + 1;
    const t0 = Date.now();
    let text;
    if (MOCK) { await new Promise(r => setTimeout(r, Number(process.env.MOCK_DELAY_MS || 300))); text = MOCK_TEXT; }
    else {
      const msg = await client.messages.create({ model: MODEL, max_tokens: 400, system: SYSTEM_PROMPT, messages: [{ role: 'user', content: aiUserPrompt(s, i) }] });
      text = msg.content.filter(c => c.type === 'text').map(c => c.text).join('').trim();
      b.ai_usage = msg.usage;
    }
    if (!text) throw new Error('empty AI response');
    b.ai_text = text; b.ai_latency_ms = Date.now() - t0; b.ai_model = MOCK ? 'mock' : MODEL; save();
    return text;
  })();
  pending.set(key, job);
  try { return await job; } finally { pending.delete(key); }
}
app.post('/api/ai', async (req, res) => {
  const s = need(req, res); if (!s) return;
  const i = Number(req.body.box);
  if (!(i >= 0 && i < N_ALL) || s.plan[i].condition !== 'ai') return res.status(400).json({ error: 'not an AI box' });
  try { res.json({ text: await generateAI(s, i) }); }
  catch (e) {
    console.error('AI error', e?.message || e);
    logEvent({ sid: s.id, name: 'ai_error', box: i, wall: Date.now(), msg: String(e?.message || e) });
    res.status(500).json({ error: 'ai_failed' });
  }
});

app.post('/api/answer', (req, res) => {
  const s = need(req, res); if (!s) return; const i = Number(req.body.box);
  Object.assign(bx(s, i), { answer: String(req.body.text || '').slice(0, 5000), typing_ms: req.body.typingMs, paste_count: req.body.pasteCount, work_ms: req.body.workMs, time_up: req.body.timeUp });
  save(); res.json({ ok: true });
});
app.post('/api/rating', (req, res) => {
  const s = need(req, res); if (!s) return; const i = Number(req.body.box);
  Object.assign(bx(s, i), { happy: req.body.happy, motivated: req.body.motivated }); save(); res.json({ ok: true });
});
app.post('/api/event', (req, res) => {
  const s = need(req, res); if (!s) return;
  const { name, box, t_client, wall, data } = req.body;
  const e = { sid: s.id, pid: s.participantId, name, box: box ?? null, condition: box != null ? s.plan[box]?.condition : null, t_client, wall, server_wall: Date.now(), data };
  logEvent(e);
  if (box != null) { bx(s, box).t[name] = wall; save(); }
  res.json({ ok: true });
});
app.post('/api/survey', (req, res) => {
  const s = need(req, res); if (!s) return;
  const a = req.body.answers || {}; const out = {};
  for (const it of SURVEY_ITEMS) { const v = Number(a[it.key]); out[it.key] = v >= 1 && v <= 5 ? v : null; }
  s.survey = { answers: out, order: req.body.order, rt_ms: req.body.rtMs, wall: Date.now() }; save(); res.json({ ok: true });
});
app.post('/api/finish', (req, res) => { const s = need(req, res); if (!s) return; s.finished = true; save(); res.json({ ok: true }); });

// ---------- export (one row per box) ----------
const csvCell = (v) => { v = v == null ? '' : String(v); return /[",\n;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
app.get('/admin/export.csv', (req, res) => {
  if (!process.env.ADMIN_TOKEN || req.query.token !== process.env.ADMIN_TOKEN) return res.status(403).send('forbidden');
  const ev = ['prompt_complete', 'typing_start', 'answer_submit', 'rest_start', 'rest_end', 'rating_shown', 'rating_submit'];
  const head = ['session', 'participant', 'project', 'phase', 'phase2_group', 'box', 'box_key', 'condition', 'answer', 'ai_text', 'ai_attempts', 'ai_latency_ms', 'happy', 'motivated', 'typing_ms', 'work_ms', 'time_up', 'paste_count', ...ev.map(e => 't_' + e)];
  const rows = [head.join(',')];
  for (const s of Object.values(sessions)) for (let i = 0; i < N_ALL; i++) {
    const b = s.boxes[i] || { t: {} };
    rows.push([s.id, s.participantId, s.project, s.plan[i].phase, s.phase2, i + 1, ALL_STEPS[i].key, s.plan[i].condition, b.answer, b.ai_text, b.ai_attempts, b.ai_latency_ms, b.happy, b.motivated, b.typing_ms, b.work_ms, b.time_up, b.paste_count, ...ev.map(e => b.t?.[e])].map(csvCell).join(','));
  }
  res.setHeader('Content-Type', 'text/csv; charset=utf-8'); res.send(rows.join('\n'));
});
app.get('/admin/survey.csv', (req, res) => {
  if (!process.env.ADMIN_TOKEN || req.query.token !== process.env.ADMIN_TOKEN) return res.status(403).send('forbidden');
  const head = ['session', 'participant', 'phase2_group', ...SURVEY_ITEMS.map(i => i.key), 'emotional_mean', 'cognitive_mean', 'item_order', 'rt_ms'];
  const mean = (arr) => { const v = arr.filter(x => x != null); return v.length ? (v.reduce((a, b) => a + b, 0) / v.length).toFixed(3) : ''; };
  const rows = [head.join(',')];
  for (const s of Object.values(sessions)) {
    const a = s.survey?.answers || {};
    rows.push([s.id, s.participantId, s.phase2, ...SURVEY_ITEMS.map(i => a[i.key]),
      mean(SURVEY_ITEMS.filter(i => i.scale === 'emotional').map(i => a[i.key])), mean(SURVEY_ITEMS.filter(i => i.scale === 'cognitive').map(i => a[i.key])),
      (s.survey?.order || []).join(' '), s.survey?.rt_ms].map(csvCell).join(','));
  }
  res.setHeader('Content-Type', 'text/csv; charset=utf-8'); res.send(rows.join('\n'));
});
app.get('/admin/events.jsonl', (req, res) => {
  if (!process.env.ADMIN_TOKEN || req.query.token !== process.env.ADMIN_TOKEN) return res.status(403).send('forbidden');
  res.sendFile(EVENTS_FILE);
});

app.listen(PORT, () => console.log(`Study running on http://localhost:${PORT}  (${MOCK ? 'MOCK AI' : 'model ' + MODEL})`));
