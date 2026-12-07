const $ = (s) => document.querySelector(s);
const chat = $('#chat'), input = $('#input'), send = $('#send'), root = $('#page');

const TEXT = {
  introTitle: 'Your side project starts here',
  introBody: [
    'Many people have an idea for a project they would like to pursue on the side, next to their studies or their job, but are not sure where to start. In this study you will work on a project of your own.',
    'First, think of a project you would like to pursue on the side. It can be any kind of project. There are no right or wrong answers.',
  ],
  projectQ: 'Which project would you like to pursue on the side? Describe it in one or two sentences.',
  howTitle: 'How you will develop your project',
  howLead: 'Please read these instructions carefully before you continue.',
  howCanvas: 'You will work on your project in ten steps. The steps follow a lean canvas, a one-page plan that founders use to develop a project. Each box of the canvas is one step. The numbers show the order in which you will work through them.',
  howSteps: [
    'Each step starts with a short prompt in a chat window.',
    'You write your answer. You have <b>one minute</b> for each step. A thin bar above the text field shows how much time is left. You can also send your answer earlier.',
    'Then there is a <b>quiet pause</b>. Please look at your answer, keep your head and hands still, and do not click or type.',
    'After the pause you rate two statements on a scale from <b>1 to 5</b>. You can click a number or press the key 1 to 5.',
    'Then the next step follows. You cannot go back to earlier steps.',
  ],
  howEnd: 'Please stay in full screen during the whole study.',
  part2Title: 'Part 2: Turn your project into a plan',
  part2Lead: 'Please read these instructions carefully before you continue.',
  part2Body: [
    'You have worked out your project in ten steps. Now you turn it into a concrete plan for the next weeks, in four steps.',
    'On the <b>left side</b> of the screen you see your project and everything you wrote in part 1. You can use it as a reference. The <b>right side</b> is where you work.',
    'You have <b>two and a half minutes</b> for each step, ten minutes in total. A thin bar above the text field shows how much time is left. When it runs out, your text is sent as it is. You can also send it earlier.',
    'As before, after each answer there is a quiet pause: look at your answer, keep your head and hands still, and do not click or type. Then you rate the same two statements from 1 to 5.',
    'You cannot go back to earlier steps. Please stay in full screen.',
  ],
  breakTitle: 'Break',
  breakBody: 'Please stay seated. You can rest or take a short bio break. The study continues in a few minutes.',
  quiet: 'Quiet pause: please look at your answer and stay still',
  answerNow: 'Now write down your answer.',
  happy: 'How happy are you with your answer?',
  motivated: 'How much do you want to keep working on this project?',
  keyHint: 'Click a number or press a key from 1 to 5',
  low: 'not at all', high: 'very much',
  debriefTitle: 'Thank you for taking part',
  debrief: [
    'This study looks at how suggestions from an AI system change the way people think and feel about a project they are developing. In some of the steps you saw suggestions written by an AI system, in others you worked on your own. Which steps had suggestions was decided by chance. In the second part, it depended on the group you were assigned to.',
    'To find out whether the suggestions change how motivated people feel, we looked at your answers, your ratings and your brain activity. Your data are stored under your participant ID, without your name, and are used for research only.',
    'If you have questions about the study, please ask the experimenter or write to [contact e-mail].',
    'Please continue with a short questionnaire.',
  ],
  surveyTitle: 'Questionnaire',
  surveyIntro: 'Thinking about the task you have just completed, please indicate how much you agree or disagree with each statement.',
  anchors: ['Strongly disagree', 'Disagree', 'Neither agree nor disagree', 'Agree', 'Strongly agree'],
  thanks: 'Thank you. This is the end of the study. Please stay seated and wait for the experimenter.',
};
let S = null; // {sessionId, boxes:[{i,key,title,q,desc,colour,phase,condition}], ...}
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
const post = (url, body) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionId: S?.sessionId, ...body }) }).then(r => r.json());
const esc = (t) => String(t).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const nl = (t) => esc(t).replace(/\n/g, '<br>');

function ev(name, box, data) {
  const e = { name, box, t_client: Math.round(performance.now()), wall: Date.now(), data };
  fetch('/api/event', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionId: S?.sessionId, ...e }), keepalive: true }).catch(() => {});
  try { window.EEG_MARKER?.(name, box, data); } catch {}
}

// ---------- full screen ----------
const isFull = () => !!document.fullscreenElement || (innerWidth >= screen.width - 2 && innerHeight >= screen.height - 2);
function enterFull() { try { document.documentElement.requestFullscreen?.().catch(() => {}); } catch {} }
function checkFull() { $('#fsguard').hidden = !S || isFull(); }
$('#fsbtn').onclick = () => { enterFull(); setTimeout(checkFull, 300); };
addEventListener('resize', checkFull);
document.addEventListener('fullscreenchange', () => { if (S) ev(document.fullscreenElement ? 'fullscreen_enter' : 'fullscreen_exit', null, {}); checkFull(); });
addEventListener('visibilitychange', () => { if (S) ev('visibility_' + document.visibilityState, null, {}); });

// ---------- pages (instructions, break, debrief, questionnaire) ----------
function showPage(html, cls = '') {
  $('#app').hidden = true; root.hidden = false; root.className = 'page ' + cls; root.innerHTML = html; document.body.classList.toggle('qx', cls.includes('qx'));
  scrollTo(0, 0); return root;
}
function pageButton(label) {
  return new Promise((res) => { const b = root.querySelector('#go'); b.textContent = label; b.onclick = () => res(); });
}
function canvasOverview() {
  // Lean-canvas layout: [row, column, row span, column span] on a 10-column grid
  const pos = {
    problem: [1, 1, 1, 2], alternatives: [2, 1, 1, 2], solution: [1, 3, 1, 2], metrics: [2, 3, 1, 2], uvp: [1, 5, 2, 2],
    advantage: [1, 7, 1, 2], channels: [2, 7, 1, 2], segments: [1, 9, 2, 2], costs: [3, 1, 1, 5], revenue: [3, 6, 1, 5],
  };
  return '<div class="lc">' + S.boxes.filter(b => b.phase === 1).map((b, k) => {
    const [r, c, rs, cs] = pos[b.key];
    return `<div style="--c:${b.colour};grid-row:${r}/span ${rs};grid-column:${c}/span ${cs}"><i>${k + 1}</i><b>${esc(b.title)}</b><span>${esc(b.desc)}</span></div>`;
  }).join('') + '</div>';
}

// ---------- chat helpers ----------
function el(cls, html, colour) { const d = document.createElement('div'); d.className = cls; if (html != null) d.innerHTML = html; if (colour) d.style.setProperty('--c', colour); chat.appendChild(d); scroll(); return d; }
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
function chatButton(label, cls = '') {
  return new Promise((res) => { const b = document.createElement('button'); b.className = cls; b.textContent = label; b.onclick = () => { b.remove(); res(); }; chat.appendChild(b); scroll(); });
}
function buildCanvas(phase) {
  const c = $('#canvas'); c.innerHTML = '';
  const list = S.boxes.filter(b => b.phase === phase);
  c.style.gridTemplateColumns = `repeat(${list.length}, 1fr)`;
  list.forEach((b) => { const d = document.createElement('div'); d.textContent = b.title; d.style.setProperty('--c', b.colour); c.appendChild(d); });
}
function setCanvas(cur) { [...$('#canvas').children].forEach((d, k) => { d.className = k < cur ? 'done' : k === cur ? 'now' : ''; }); }
function buildSide() {
  const a = S.answers || {};
  $('#side').innerHTML = '<h3>Your project</h3><div class="proj">' + nl(S.project || '') + '</div>' +
    S.boxes.filter(b => b.phase === 1).map(b => `<div class="ca" style="--c:${b.colour}"><b>${esc(b.title)}</b><div>${nl(a[b.i] || '')}</div></div>`).join('');
  $('#side').hidden = false;
}

// ---------- input helpers ----------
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
// rating 1-5: number keys or click; returns {v, rtMs, via}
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
    const onKey = (e) => { if (e.repeat) return; const m = /^(?:Digit|Numpad)([1-5])$/.exec(e.code); if (m) { e.preventDefault(); pick(+m[1], 'key'); } };
    for (let v = 1; v <= 5; v++) { const b = document.createElement('button'); b.type = 'button'; b.textContent = v; b.onclick = () => pick(v, 'click'); sc.appendChild(b); }
    sc.insertAdjacentHTML('beforeend', `<span>${TEXT.high}</span>`);
    container.appendChild(wrap); document.addEventListener('keydown', onKey); scroll();
  });
}

// ---------- AI text: requested in advance, shown at once ----------
async function fetchAI(box) {
  try {
    const r = await fetch('/api/ai', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionId: S.sessionId, box }) });
    if (!r.ok) return null;
    const j = await r.json(); return j.text && j.text.trim() ? j.text : null;
  } catch { return null; }
}
function prefetch(i) {
  if (i == null || !S.boxes[i] || S.boxes[i].condition !== 'ai' || S.ai[i]) return;
  S.ai[i] = fetchAI(i).then((t) => { if (!t) delete S.ai[i]; return t; });
}

// disable a page button until the AI text of a step is ready (or has failed / 20 s passed)
function whenReady(i, btn) {
  if (!S.boxes[i] || S.boxes[i].condition !== 'ai') return;
  btn.disabled = true; prefetch(i);
  Promise.race([S.ai[i] ?? Promise.resolve(), sleep(20000)]).finally(() => { btn.disabled = false; });
}

// ---------- one step ----------
async function runStep(i) {
  const b = S.boxes[i], cond = b.condition, phase = b.phase;
  const list = S.boxes.filter(x => x.phase === phase), k = list.indexOf(b);
  const seconds = phase === 1 ? S.thinkSeconds : S.workSeconds;
  const d = { condition: cond, phase };
  const evt = (name, extra) => ev(name, i, { ...d, ...extra });
  $('#part').textContent = `Step ${k + 1} of ${list.length}`; setCanvas(k);

  let aiText = null, aiWaitMs = 0;
  if (cond === 'ai') {
    const t0 = performance.now();
    for (;;) {
      prefetch(i); aiText = await S.ai[i];
      if (aiText) break;
      await chatButton('The text could not be loaded. Try again', 'retry');
    }
    aiWaitMs = Math.round(performance.now() - t0);
  }
  const q = b.q.replaceAll('{project}', 'your project');
  el('st', `<b>${k + 1}. ${esc(b.title)}.</b> ${esc(q)}` + (aiText ? `<div style="margin-top:8px">${render(aiText)}</div>` : '') + `<span class="inst">${TEXT.answerNow}</span>`, b.colour);
  await frame();
  evt('prompt_complete', { aiWaitMs, aiChars: aiText ? aiText.length : 0 });          // EEG: prompt fully visible

  const tb = $('#timebar'), sp = tb.firstElementChild;
  sp.style.transitionDuration = '0s'; sp.style.width = '100%'; tb.classList.add('on'); await frame();
  sp.style.transitionDuration = seconds + 's'; sp.style.width = '0%';
  const ans = await ask({ onFirstKey: () => evt('typing_start'), maxMs: seconds * 1000 });
  tb.classList.remove('on');
  el('me', nl(ans.text) || '(no answer)'); S.answers[i] = ans.text; await sleep(200);
  evt('answer_submit', { workMs: ans.workMs, timeUp: ans.timeUp });
  await post('/api/answer', { box: i, text: ans.text, typingMs: ans.typingMs, pasteCount: ans.pasteCount, workMs: ans.workMs, timeUp: ans.timeUp });
  if (i + 1 < S.boxes.length && S.boxes[i + 1].phase === phase) prefetch(i + 1);        // ready long before it is needed

  el('sep', `<span>${TEXT.quiet}</span>`);                                              // static screen during the window
  document.body.classList.add('resting'); await frame();
  evt('rest_start');                                                                    // EEG window start
  await sleep(S.restSeconds * 1000);
  evt('rest_end');                                                                      // EEG window end
  document.body.classList.remove('resting');

  const rate = el('st'); rate.style.fontFamily = 'inherit'; rate.style.borderLeft = '0'; rate.style.paddingLeft = '0';
  evt('rating_shown');
  const happy = await scale(rate, TEXT.happy);
  evt('rating_item', { item: 'happy', value: happy.v, rtMs: happy.rtMs, via: happy.via });
  await sleep(400);
  const motivated = await scale(rate, TEXT.motivated);
  evt('rating_item', { item: 'motivated', value: motivated.v, rtMs: motivated.rtMs, via: motivated.via });
  evt('rating_submit');
  await post('/api/rating', { box: i, happy: happy.v, motivated: motivated.v });
  await sleep(400);
}

// ---------- questionnaire (Qualtrics look) ----------
async function questionnaire() {
  const items = [...S.surveyItems]; for (let i = items.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [items[i], items[j]] = [items[j], items[i]]; }
  const t0 = performance.now();
  showPage(`<div class="bar"><span style="width:50%"></span></div><div class="wrap"><h1>${TEXT.surveyTitle}</h1><p>${TEXT.surveyIntro}</p>
    <table><tr><th></th>${TEXT.anchors.map(a => `<th>${a}</th>`).join('')}</tr>
    ${items.map(it => `<tr class="r"><td>${esc(it.text)}</td>${[1, 2, 3, 4, 5].map(v => `<td><input type="radio" name="${it.key}" value="${v}" aria-label="${v}"></td>`).join('')}</tr>`).join('')}</table>
    <div class="actions"><button id="go" disabled>Next &rarr;</button></div></div>`, 'qx');
  const go = root.querySelector('#go'), check = () => { go.disabled = items.some(it => !root.querySelector(`input[name="${it.key}"]:checked`)); };
  root.addEventListener('change', check);
  await new Promise(res => { go.onclick = res; });
  const answers = {}; items.forEach(it => { answers[it.key] = +root.querySelector(`input[name="${it.key}"]:checked`).value; });
  await post('/api/survey', { answers, order: items.map(i => i.key), rtMs: Math.round(performance.now() - t0) });
  ev('survey_submit', null, {});
  showPage(`<div class="bar"><span style="width:100%"></span></div><div class="wrap"><h1>Thank you</h1><p>${TEXT.thanks}</p></div>`, 'qx');
}

// ---------- the whole session ----------
async function runStudy() {
  ev('study_start', null, {});
  S.answers = {}; S.ai = {};
  // 1. introduction + project
  showPage(`<div class="wrap"><h1>${TEXT.introTitle}</h1>${TEXT.introBody.map(p => `<p>${p}</p>`).join('')}
    <label class="f" for="proj">${TEXT.projectQ}</label><textarea id="proj"></textarea>
    <div class="actions"><button id="go" disabled>Next</button></div></div>`);
  const proj = root.querySelector('#proj'), go = root.querySelector('#go');
  proj.oninput = () => { go.disabled = proj.value.trim().length < 10; };
  await pageButton('Next');
  S.project = proj.value.trim(); await post('/api/project', { project: S.project }); ev('project_set', null, {});
  prefetch(0);                                                      // first AI text is prepared while they read the instructions
  // 2. canvas instructions
  showPage(`<div class="wrap"><h1>${TEXT.howTitle}</h1><p class="note">${TEXT.howLead}</p><p>${TEXT.howCanvas}</p>${canvasOverview()}
    <h2>How each step works</h2><ol class="steps">${TEXT.howSteps.map(t => `<li>${t}</li>`).join('')}</ol><p style="margin-top:14px">${TEXT.howEnd}</p>
    <div class="actions"><button id="go">Start</button></div></div>`);
  whenReady(0, root.querySelector('#go'));
  await pageButton('Start');
  // 3. part 1: the full chat
  root.hidden = true; $('#app').hidden = false; buildCanvas(1); setCanvas(0); clearChat();
  const first = S.boxes.filter(b => b.phase === 1).length;
  for (let i = 0; i < first; i++) await runStep(i);
  // 4. break (neutral screen); the first plan texts are prepared meanwhile
  prefetch(first);
  showPage(`<div class="wrap"><h1>${TEXT.breakTitle}</h1><p>${TEXT.breakBody}</p><div class="actions"><button id="go" hidden>Continue</button></div></div>`, 'neutral');
  ev('break_start', null, {});
  await sleep(S.breakSeconds * 1000);
  ev('break_end', null, {});
  root.querySelector('#go').hidden = false; await pageButton('Continue');
  // 5. part 2 instructions
  ev('part2_intro', null, { phase2: S.boxes[first].condition });
  showPage(`<div class="wrap"><h1>${TEXT.part2Title}</h1><p class="note">${TEXT.part2Lead}</p>${TEXT.part2Body.map(p => `<p>${p}</p>`).join('')}
    <div class="pl">${S.boxes.filter(b => b.phase === 2).map((b, k) => `<div style="--c:${b.colour}"><b>${k + 1}. ${esc(b.title)}</b><span>${esc(b.desc)}</span></div>`).join('')}</div>
    <div class="actions"><button id="go">Start part 2</button></div></div>`);
  whenReady(first, root.querySelector('#go'));
  await pageButton('Start part 2');
  // 6. part 2: split screen
  root.hidden = true; $('#app').hidden = false; clearChat(); buildCanvas(2); setCanvas(0); buildSide();
  for (let i = first; i < S.boxes.length; i++) await runStep(i);
  $('#part').textContent = ''; ev('study_end', null, {}); await post('/api/finish', {});
  // 7. debrief + thank you, then the questionnaire
  showPage(`<div class="wrap"><h1>${TEXT.debriefTitle}</h1>${TEXT.debrief.map(p => `<p>${p}</p>`).join('')}<div class="actions"><button id="go">Continue to the questionnaire</button></div></div>`);
  await pageButton('Continue to the questionnaire');
  await questionnaire();
}

function main() {
  showPage(`<div class="wrap"><h1>Project development study</h1>
    <label class="f" for="pid">Participant ID</label><input type="text" id="pid" autocomplete="off" style="max-width:420px">
    <label class="chk"><input type="checkbox" id="consent"> I have read the information sheet and agree to take part.</label>
    <div class="actions"><button id="go" disabled>Start</button></div></div>`);
  const pid = root.querySelector('#pid'), consent = root.querySelector('#consent'), go = root.querySelector('#go');
  const check = () => go.disabled = !(pid.value.trim() && consent.checked);
  pid.oninput = check; consent.onchange = check;
  go.onclick = async () => {
    enterFull();                                                    // needs the click as gesture
    S = await fetch('/api/start', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ participantId: pid.value.trim(), consent: true }) }).then(r => r.json());
    setTimeout(checkFull, 500);
    runStudy();
  };
}
main();
