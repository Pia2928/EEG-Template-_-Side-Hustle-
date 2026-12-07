const $ = (s) => document.querySelector(s);
const chat = $('#chat'), input = $('#input'), send = $('#send');
const WAIT_MS = 5000;        // identical wait before every prompt is completed (AI and no-AI)
const PRACTICE_REST = 5;     // seconds of rest in the practice trial
const TEXT = {
  welcome: 'Welcome. In this study you will develop a project of your own and then turn it into a plan. Reply to each prompt in your own words.\n\nAfter every reply a screen with a cross appears for a short time. Please look at the cross, relax and sit as still as you can. Then you answer two short questions: press a number key from 1 to 7 (or click a number).\n\nWe start with one practice round.',
  practiceQ: '<b>Practice.</b> Describe a place where you like to study or work, in one or two sentences.',
  baseline: 'First, a short quiet moment. A cross will appear. Please look at it, relax and sit as still as you can.',
  practiceDone: 'The practice round is finished. The real study starts now.',
  part2: 'The first part is finished. In the second part you turn your project into a concrete plan, in four short steps.\n\nYou have about two and a half minutes for each step. A thin bar under the question shows the time that is left; when it runs out, your text is submitted as it is. You can also submit earlier. After each step the cross appears again, followed by the same two questions.',
  askProject: 'Which project would you like to work on? Describe it in one or two sentences.',
  answerNow: 'Now write down your answer.',
  happy: 'How happy are you with your answer?',
  motivated: 'How much do you want to keep working on this project?',
  keyHint: 'Press a number key from 1 to 7',
  low: 'not at all', high: 'very much',
  thanks: 'Thank you. This part of the study is finished. Please stay seated and wait for the experimenter.',
};
let S = null; // {sessionId, boxes:[{i,key,title,q,condition}]}
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
const post = (url, body) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionId: S?.sessionId, ...body }) }).then(r => r.json());

function ev(name, box, data) {
  const e = { name, box, t_client: Math.round(performance.now()), wall: Date.now(), data };
  fetch('/api/event', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionId: S?.sessionId, ...e }), keepalive: true }).catch(() => {});
  try { window.EEG_MARKER?.(name, box, data); } catch {}
}
function el(cls, html) { const d = document.createElement('div'); d.className = cls; if (html != null) d.innerHTML = html; chat.appendChild(d); scroll(); return d; }
const esc = (t) => t.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
function scroll() { chat.scrollTop = chat.scrollHeight; }
function clearChat() { chat.innerHTML = ''; }
function render(text) { // turns "- " lines into a bullet list
  const lines = text.split('\n'); let html = '', list = false;
  for (const l of lines) {
    if (l.startsWith('- ')) { if (!list) { html += '<ul>'; list = true; } html += '<li>' + esc(l.slice(2)) + '</li>'; }
    else { if (list) { html += '</ul>'; list = false; } if (l.trim()) html += '<div>' + esc(l) + '</div>'; }
  }
  if (list) html += '</ul>';
  return html;
}
function button(label, cls = '') {
  return new Promise((res) => { const b = document.createElement('button'); b.className = cls; b.textContent = label; b.onclick = () => { b.remove(); res(); }; chat.appendChild(b); scroll(); });
}

// ---- canvas progress (identical for both conditions) ----
function buildCanvas(phase = 1) {
  const c = $('#canvas'); c.innerHTML = '';
  const list = S.boxes.filter(b => b.phase === phase);
  c.style.gridTemplateColumns = `repeat(${list.length}, 1fr)`;
  list.forEach((b) => { const d = document.createElement('div'); d.textContent = b.title; c.appendChild(d); });
}
function setCanvas(cur) {
  [...$('#canvas').children].forEach((d, k) => { d.className = cur == null ? '' : (k < cur ? 'done' : k === cur ? 'now' : ''); });
}

// ---- rest screen: fixation cross, static, cursor hidden ----
async function rest(seconds, evt, startName = 'rest_start', endName = 'rest_end') {
  document.body.classList.add('resting'); $('#rest').hidden = false;
  await frame();                                  // make sure the cross is painted before the marker
  evt(startName);                                 // EEG window start
  await sleep(seconds * 1000);
  evt(endName);                                   // EEG window end
  $('#rest').hidden = true; document.body.classList.remove('resting');
}

// ---- input helpers ----
function ask({ minLen = 5, onFirstKey = null, maxMs = 0 }) {
  return new Promise((resolve) => {
    let started = false, t0 = null, pastes = 0, over = false, timer = null; const tStart = performance.now();
    input.value = ''; input.disabled = false; send.disabled = true; input.focus();
    const onInput = () => {
      input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 160) + 'px';
      send.disabled = input.value.trim().length < minLen;
      if (!started && input.value.length) { started = true; t0 = performance.now(); onFirstKey?.(); }
    };
    const onPaste = () => { pastes++; };
    const onKey = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#composer').requestSubmit(); } };
    const finish = (force) => {
      if (over || (!force && send.disabled)) return; over = true; clearTimeout(timer);
      const text = input.value.trim();
      input.removeEventListener('input', onInput); input.removeEventListener('paste', onPaste); input.removeEventListener('keydown', onKey); $('#composer').removeEventListener('submit', onSubmit);
      input.value = ''; input.style.height = 'auto'; input.disabled = true; send.disabled = true;
      resolve({ text, typingMs: started ? Math.round(performance.now() - t0) : 0, pasteCount: pastes, workMs: Math.round(performance.now() - tStart), timeUp: !!force });
    };
    const onSubmit = (e) => { e.preventDefault(); finish(false); };
    input.addEventListener('input', onInput); input.addEventListener('paste', onPaste); input.addEventListener('keydown', onKey); $('#composer').addEventListener('submit', onSubmit);
    if (maxMs) timer = setTimeout(() => finish(true), maxMs);
  });
}
// rating 1-7: number keys or click; returns {v, rtMs, via}
function scale(container, label) {
  return new Promise((resolve) => {
    const wrap = document.createElement('div'); wrap.className = 'rate';
    wrap.innerHTML = `<div class="q">${label}</div><div class="scale"><span>${TEXT.low}</span></div><div class="hint">${TEXT.keyHint}</div>`;
    const sc = wrap.querySelector('.scale'); const t0 = performance.now();
    let done = false;
    const pick = (v, via) => {
      if (done) return; done = true; document.removeEventListener('keydown', onKey);
      sc.querySelectorAll('button').forEach(x => { x.classList.toggle('on', +x.textContent === v); x.disabled = true; });
      resolve({ v, rtMs: Math.round(performance.now() - t0), via });
    };
    const onKey = (e) => { if (e.repeat) return; const m = /^(?:Digit|Numpad)([1-7])$/.exec(e.code); if (m) { e.preventDefault(); pick(+m[1], 'key'); } };
    for (let v = 1; v <= 7; v++) { const b = document.createElement('button'); b.type = 'button'; b.textContent = v; b.onclick = () => pick(v, 'click'); sc.appendChild(b); }
    sc.insertAdjacentHTML('beforeend', `<span>${TEXT.high}</span>`);
    container.appendChild(wrap); document.addEventListener('keydown', onKey); scroll();
  });
}

// ---- AI text: fetched completely, shown at once (no streaming) ----
async function fetchAI(box) {
  try {
    const r = await fetch('/api/ai', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionId: S.sessionId, box }) });
    const reader = r.body.getReader(), dec = new TextDecoder(); let txt = '';
    for (;;) { const { value, done } = await reader.read(); if (done) break; txt += dec.decode(value, { stream: true }); }
    if (txt.includes('\u0000AI_ERROR') || !txt.trim()) return null;
    return txt;
  } catch { return null; }
}

// ---- one trial (real box or practice) ----
// Layout is identical for both conditions: question / reserved text area / instruction / answer.
async function trial({ idx = null, practice = false, html, cond = 'no_ai', restSeconds, workSeconds = 0, phase = 1 }) {
  const d = { condition: cond, phase };
  const evt = (name, extra) => ev(practice ? 'practice_' + name : name, idx, { ...d, ...extra });
  clearChat();
  el('st qline', html);
  const area = el('st aibox', '<span class="dots"><i></i><i></i><i></i></span>');
  const inst = el('st inst'); inst.style.visibility = 'hidden'; inst.textContent = TEXT.answerNow;
  const bar = workSeconds ? el('timebar', '<span></span>') : null;

  // identical minimum wait in both conditions; the AI request runs inside that wait
  const t0 = performance.now(); let aiText = null;
  if (cond === 'ai') {
    for (;;) {
      const [t] = await Promise.all([fetchAI(idx), sleep(WAIT_MS)]);
      if (t) { aiText = t; break; }
      area.innerHTML = '<span style="color:#8a4b3a">The text could not be loaded.</span>';
      await button('Try again', 'retry');
      area.innerHTML = '<span class="dots"><i></i><i></i><i></i></span>';
    }
  } else { await sleep(WAIT_MS); }
  const waitMs = Math.round(performance.now() - t0);
  area.innerHTML = aiText ? render(aiText) : '';
  inst.style.visibility = 'visible';
  await frame();
  evt('prompt_complete', { waitMs, aiChars: aiText ? aiText.length : 0 });   // EEG: prompt fully visible

  if (bar) { const sp = bar.firstChild; sp.style.transitionDuration = workSeconds + 's'; await frame(); sp.style.width = '0%'; }
  const ans = await ask({ onFirstKey: () => evt('typing_start'), maxMs: workSeconds * 1000 });
  if (bar) { const sp = bar.firstChild; sp.style.transitionDuration = '0s'; sp.style.width = getComputedStyle(sp).width; }
  el('me', esc(ans.text) || '(no answer)'); await sleep(200);
  evt('answer_submit', { workMs: ans.workMs, timeUp: ans.timeUp });
  if (!practice) post('/api/answer', { box: idx, text: ans.text, typingMs: ans.typingMs, pasteCount: ans.pasteCount, workMs: ans.workMs, timeUp: ans.timeUp });

  await rest(restSeconds, evt);

  const rate = el('st'); rate.style.fontFamily = 'inherit';
  evt('rating_shown');
  const happy = await scale(rate, TEXT.happy);
  evt('rating_item', { item: 'happy', value: happy.v, rtMs: happy.rtMs, via: happy.via });
  await sleep(400);
  const motivated = await scale(rate, TEXT.motivated);
  evt('rating_item', { item: 'motivated', value: motivated.v, rtMs: motivated.rtMs, via: motivated.via });
  evt('rating_submit');
  if (!practice) await post('/api/rating', { box: idx, happy: happy.v, motivated: motivated.v });
  await sleep(400);
}

async function runBox(i) {
  const b = S.boxes[i], list = S.boxes.filter(x => x.phase === b.phase), k = list.indexOf(b);
  $('#part').textContent = `Part ${k + 1} of ${list.length}`; setCanvas(k);
  const q = b.q.replaceAll('{project}', 'your project');
  await trial({ idx: i, html: `<b>${k + 1}. ${esc(b.title)}.</b> ${esc(q)}`, cond: b.condition, restSeconds: S.restSeconds, workSeconds: b.phase === 2 ? S.workSeconds : 0, phase: b.phase });
}

async function main() {
  const pid = $('#pid'), consent = $('#consent'), go = $('#go');
  const check = () => go.disabled = !(pid.value.trim() && consent.checked);
  pid.oninput = check; consent.onchange = check;
  go.onclick = async () => {
    try { document.documentElement.requestFullscreen?.().catch(() => {}); } catch {}   // needs the click as gesture
    const r = await fetch('/api/start', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ participantId: pid.value.trim(), consent: true }) }).then(r => r.json());
    S = r; $('#start').hidden = true; $('#app').hidden = false; buildCanvas(); setCanvas(null);
    ev('study_start', null, {});
    el('st', esc(TEXT.welcome).replace(/\n/g, '<br>')); await button('Continue');
    if (S.baselineSeconds > 0) {                                  // optional resting baseline (BASELINE_SECONDS in .env)
      clearChat(); el('st', TEXT.baseline); await button('Start');
      await rest(S.baselineSeconds, (n) => ev(n, null, { phase: 0 }), 'baseline_start', 'baseline_end');
    }
    clearChat(); el('st', 'We now start with one practice round.'); await button('Start the practice round');
    $('#part').textContent = 'Practice';
    await trial({ practice: true, html: TEXT.practiceQ, cond: 'no_ai', restSeconds: PRACTICE_REST });
    clearChat(); el('st', TEXT.practiceDone); await button('Continue');
    clearChat(); el('st', TEXT.askProject);
    const p = await ask({ minLen: 10 }); el('me', esc(p.text)); S.project = p.text; await post('/api/project', { project: p.text });
    ev('project_set', null, {});
    await sleep(800);
    const first = S.boxes.filter(b => b.phase === 1).length;
    for (let i = 0; i < first; i++) await runBox(i);
    ev('part2_intro', null, { phase2: S.boxes[first].condition });
    clearChat(); el('st', esc(TEXT.part2).replace(/\n/g, '<br>')); await button('Continue');
    buildCanvas(2); setCanvas(null);
    for (let i = first; i < S.boxes.length; i++) await runBox(i);
    $('#part').textContent = ''; clearChat(); el('st', TEXT.thanks); ev('study_end', null, {}); await post('/api/finish', {});
  };
}
main();
addEventListener('visibilitychange', () => { if (S) ev('visibility_' + document.visibilityState, null, {}); });
document.addEventListener('fullscreenchange', () => { if (S) ev(document.fullscreenElement ? 'fullscreen_enter' : 'fullscreen_exit', null, {}); });
