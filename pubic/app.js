const $ = (s) => document.querySelector(s);
const chat = $('#chat'), input = $('#input'), send = $('#send');
const TEXT = {
  welcome: 'Welcome. You will develop a project of your own in ten short steps. Reply to each prompt in your own words. After each reply there is a short quiet pause; please look at your answer and stay still.',
  askProject: 'Which project would you like to work on? Describe it in one or two sentences.',
  noAi: 'Think about it, then write down your answer.',
  ai: 'Now write down your answer.',
  rest: (s) => `${s} s rest: please look at your answer quietly`,
  happy: 'How happy are you with your answer?',
  motivated: 'How much do you want to keep working on this project?',
  low: 'not at all', high: 'very much',
  thanks: 'Thank you. This part of the study is finished. Please stay seated and wait for the experimenter.',
};
let S = null; // {sessionId, boxes:[{i,key,title,q,condition}]}
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const post = (url, body) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionId: S?.sessionId, ...body }) }).then(r => r.json());

function ev(name, box, data) {
  const e = { name, box, t_client: Math.round(performance.now()), wall: Date.now(), data };
  fetch('/api/event', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionId: S?.sessionId, ...e }), keepalive: true }).catch(() => {});
  try { window.EEG_MARKER?.(name, box, data); } catch {}
}
function el(cls, html) { const d = document.createElement('div'); d.className = cls; if (html != null) d.innerHTML = html; chat.appendChild(d); scroll(); return d; }
const esc = (t) => t.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
function scroll() { chat.scrollTop = chat.scrollHeight; }
function render(node, text) { // turns "- " lines into a bullet list
  const lines = text.split('\n'); let html = '', list = false;
  for (const l of lines) {
    if (l.startsWith('- ')) { if (!list) { html += '<ul>'; list = true; } html += '<li>' + esc(l.slice(2)) + '</li>'; }
    else { if (list) { html += '</ul>'; list = false; } if (l.trim()) html += '<div>' + esc(l) + '</div>'; }
  }
  if (list) html += '</ul>';
  return html;
}

// ---- input helpers ----
function ask({ minLen = 5, boxIdx = null }) {
  return new Promise((resolve) => {
    let started = false, t0 = null, pastes = 0;
    input.value = ''; input.disabled = false; send.disabled = true; input.focus();
    const onInput = () => {
      input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 160) + 'px';
      send.disabled = input.value.trim().length < minLen;
      if (!started && input.value.length) { started = true; t0 = performance.now(); if (boxIdx != null) ev('typing_start', boxIdx, { condition: S.boxes[boxIdx].condition }); }
    };
    const onPaste = () => { pastes++; };
    const onKey = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#composer').requestSubmit(); } };
    const onSubmit = (e) => {
      e.preventDefault(); if (send.disabled) return;
      const text = input.value.trim();
      input.removeEventListener('input', onInput); input.removeEventListener('paste', onPaste); input.removeEventListener('keydown', onKey); $('#composer').removeEventListener('submit', onSubmit);
      input.value = ''; input.style.height = 'auto'; input.disabled = true; send.disabled = true;
      resolve({ text, typingMs: started ? Math.round(performance.now() - t0) : 0, pasteCount: pastes });
    };
    input.addEventListener('input', onInput); input.addEventListener('paste', onPaste); input.addEventListener('keydown', onKey); $('#composer').addEventListener('submit', onSubmit);
  });
}
function scale(container, label, key) {
  return new Promise((resolve) => {
    const wrap = document.createElement('div'); wrap.className = 'rate';
    wrap.innerHTML = `<div class="q">${label}</div><div class="scale"><span>${TEXT.low}</span></div>`;
    const sc = wrap.querySelector('.scale');
    for (let v = 1; v <= 7; v++) { const b = document.createElement('button'); b.type = 'button'; b.textContent = v; b.onclick = () => { sc.querySelectorAll('button').forEach(x => x.classList.remove('on')); b.classList.add('on'); sc.querySelectorAll('button').forEach(x => x.disabled = true); resolve(v); }; sc.appendChild(b); }
    sc.insertAdjacentHTML('beforeend', `<span>${TEXT.high}</span>`);
    container.appendChild(wrap); scroll();
  });
}

// ---- AI text (streamed) ----
async function streamAI(box, node) {
  for (let attempt = 1; ; attempt++) {
    node.innerHTML = '<span class="cur"></span>';
    const r = await fetch('/api/ai', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionId: S.sessionId, box }) });
    const reader = r.body.getReader(), dec = new TextDecoder(); let txt = '', err = false;
    for (;;) {
      const { value, done } = await reader.read(); if (done) break;
      txt += dec.decode(value, { stream: true });
      if (txt.includes('\u0000AI_ERROR')) { err = true; break; }
      node.innerHTML = render(node, txt) + '<span class="cur"></span>'; scroll();
    }
    if (!err && txt.trim()) { node.innerHTML = render(node, txt); return txt; }
    node.innerHTML = '<span style="color:#8a4b3a">The text could not be loaded.</span>';
    await new Promise((res) => { const b = document.createElement('button'); b.className = 'retry'; b.textContent = 'Try again'; b.onclick = () => { b.remove(); res(); }; chat.appendChild(b); scroll(); });
  }
}

// ---- one box ----
async function runBox(i) {
  const b = S.boxes[i], cond = b.condition, d = { condition: cond };
  $('#part').textContent = `Part ${i + 1} of ${S.boxes.length}`;
  const q = b.q.replaceAll('{project}', 'your project');
  const msg = el('st', `<b>${i + 1}. ${b.title}.</b> ${esc(q)}`);
  if (cond === 'ai') {
    const body = document.createElement('div'); body.style.marginTop = '8px'; msg.appendChild(body);
    await streamAI(i, body);
    msg.insertAdjacentHTML('beforeend', `<div style="margin-top:8px">${TEXT.ai}</div>`);
  } else {
    msg.insertAdjacentHTML('beforeend', ' ' + TEXT.noAi);
  }
  scroll(); await sleep(150);
  ev('prompt_complete', i, d);                               // EEG: prompt fully visible
  const ans = await ask({ boxIdx: i });
  el('me', esc(ans.text)); await sleep(200);
  ev('answer_submit', i, d);
  post('/api/answer', { box: i, text: ans.text, typingMs: ans.typingMs, pasteCount: ans.pasteCount });
  const sep = el('sep', `<span>${TEXT.rest(S.restSeconds)}</span>`); scroll();   // static screen during the window (no countdown, no animation)
  ev('rest_start', i, d);                                    // EEG window start
  await sleep(S.restSeconds * 1000);
  ev('rest_end', i, d);                                      // EEG window end
  const rate = el('st'); rate.style.fontFamily = 'inherit';
  ev('rating_shown', i, d);
  const happy = await scale(rate, TEXT.happy, 'happy');
  const motivated = await scale(rate, TEXT.motivated, 'motivated');
  ev('rating_submit', i, d);
  await post('/api/rating', { box: i, happy, motivated });
  await sleep(400);
}

async function main() {
  const pid = $('#pid'), consent = $('#consent'), go = $('#go');
  const check = () => go.disabled = !(pid.value.trim() && consent.checked);
  pid.oninput = check; consent.onchange = check;
  go.onclick = async () => {
    const r = await fetch('/api/start', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ participantId: pid.value.trim(), consent: true }) }).then(r => r.json());
    S = r; $('#start').hidden = true; $('#app').hidden = false;
    ev('study_start', null, {});
    el('st', TEXT.welcome); await sleep(500); el('st', TEXT.askProject);
    const p = await ask({ minLen: 10 }); el('me', esc(p.text)); S.project = p.text; await post('/api/project', { project: p.text });
    ev('project_set', null, {});
    await sleep(800);
    for (let i = 0; i < S.boxes.length; i++) await runBox(i);
    $('#part').textContent = ''; el('st', TEXT.thanks); ev('study_end', null, {}); await post('/api/finish', {});
  };
}
main();
addEventListener('visibilitychange', () => { if (S) ev('visibility_' + document.visibilityState, null, {}); });
