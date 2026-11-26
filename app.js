/* Unwind together – partner massage routines for desk workers.
   Plain JavaScript, no build step. Screens are rendered from the hash route. */
(function () {
  'use strict';
  const D = window.DATA, B = window.BODY;
  const AREA = Object.fromEntries(D.areas.map((a) => [a.id, a]));
  const $app = document.getElementById('app');
  const $nav = document.getElementById('nav');

  // ---------- small helpers ----------
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const yt = (id) => 'https://www.youtube.com/watch?v=' + encodeURIComponent(id);
  const ytSearch = (q) => 'https://www.youtube.com/results?search_query=' + q;
  const ext = (href, label) => `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
  };
  const fmt = (s) => (s >= 60 ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : s + ' s');
  const mins = (s) => Math.max(1, Math.round(s / 60));

  // Parse "1 min / side", "1½ min", "60 s / side", "30 s" → seconds + sides flag
  function parseTime(t) {
    const sides = /side/.test(t);
    let s = 60;
    const m = t.match(/(\d+)(½)?\s*min/);
    const sec = t.match(/(\d+)\s*s\b/);
    if (m) s = (parseInt(m[1], 10) + (m[2] ? 0.5 : 0)) * 60;
    else if (sec) s = parseInt(sec[1], 10);
    return { total: sides ? s * 2 : s, sides, perSide: s };
  }

  // ---------- state ----------
  const S = {
    sel: store.get('sel', {}),       // spot id → true
    view: 'back',
    answers: {},                     // safety question → 'yes' | 'no'
    feedback: {},
    timer: null
  };
  const saveSel = () => store.set('sel', S.sel);

  function selectedAreas() {
    const ids = new Set();
    D.spots.back.concat(D.spots.front).forEach(([id, , , area]) => { if (S.sel[id]) ids.add(area); });
    return D.areas.filter((a) => ids.has(a.id)); // canonical order: back first, then front
  }
  function routineSteps() {
    const out = [];
    selectedAreas().forEach((a) => a.steps.forEach((st, i) => out.push({ area: a, st, i })));
    return out;
  }
  function warmupPoses() {
    const score = {};
    selectedAreas().forEach((a) => a.poses.forEach((p, i) => { score[p] = (score[p] || 0) + (a.poses.length - i) + 1; }));
    return Object.keys(score).map(Number).sort((x, y) => score[y] - score[x]).slice(0, 3);
  }
  const routineSeconds = () => routineSteps().reduce((t, s) => t + parseTime(s.st.time).total, 0);
  const warmSeconds = () => warmupPoses().reduce((t, p) => t + D.poses[p].seconds, 0);

  // ---------- illustrations ----------
  const HAND = '<rect x="11" y="8" width="9" height="34" rx="4.5"/><rect x="21" y="2" width="9" height="38" rx="4.5"/><rect x="31" y="4" width="9" height="36" rx="4.5"/><rect x="41" y="12" width="8" height="28" rx="4"/>';
  const VIEWS = {
    upperBack: '<g fill="#2E3347" stroke="#4A506A" stroke-width="1.5"><ellipse cx="210" cy="60" rx="34" ry="40"/><rect x="192" y="90" width="36" height="30" rx="8"/><path d="M190 112 C160 118 110 120 80 136 C60 146 52 170 50 240 L370 240 C368 170 360 146 340 136 C310 120 260 118 230 112 Z"/><path d="M210 128 L210 240" fill="none" stroke-dasharray="3 5"/></g>',
    shoulderClose: '<g fill="#2E3347" stroke="#4A506A" stroke-width="1.5"><ellipse cx="300" cy="-6" rx="66" ry="58"/><path d="M258 0 L258 96 C204 104 132 112 92 132 C64 146 56 176 54 240 L420 240 L420 0 Z"/></g><path d="M258 40 L258 96" stroke="#4A506A" stroke-width="1.5"/>',
    seatedFront: '<g fill="#2E3347" stroke="#4A506A" stroke-width="1.5"><path d="M190 112 C160 118 110 120 80 136 C60 146 52 170 50 240 L370 240 C368 170 360 146 340 136 C310 120 260 118 230 112 Z"/></g><g><animateTransform attributeName="transform" type="rotate" values="0 210 112;18 210 112;18 210 112;0 210 112;0 210 112" keyTimes="0;0.35;0.7;0.9;1" dur="6s" repeatCount="indefinite"/><g fill="#2E3347" stroke="#4A506A" stroke-width="1.5"><rect x="192" y="90" width="36" height="30" rx="8"/><ellipse cx="210" cy="60" rx="34" ry="40"/></g><path d="M194 62 C198 66 204 66 208 62 M214 62 C218 66 224 66 228 62" fill="none" stroke="#4A506A" stroke-width="2" stroke-linecap="round"/></g>'
  };
  function illustration(spec) {
    const anchors = { thumb: [65, 35], knead: [65, 35], flat: [30, 52], tips: [25, 2], heel: [30, 72] };
    let g = VIEWS[spec.view] || '';
    (spec.arrows || []).forEach((a) => {
      const r = a.angle * Math.PI / 180, ux = Math.cos(r), uy = Math.sin(r), bx = a.x - ux * 12, by = a.y - uy * 12;
      const p = (x, y) => x.toFixed(1) + ',' + y.toFixed(1);
      g += `<path d="${a.d}" fill="none" stroke="#F2B880" stroke-width="2" stroke-dasharray="5 6" stroke-linecap="round"/><polygon points="${p(a.x, a.y)} ${p(bx - uy * 6, by + ux * 6)} ${p(bx + uy * 6, by - ux * 6)}" fill="#F2B880"/>`;
    });
    (spec.rings || []).forEach(([x, y]) => {
      g += `<circle cx="${x}" cy="${y}" r="8" fill="none" stroke="#F2B880" stroke-width="2"><animate attributeName="r" values="8;20" dur="1.8s" repeatCount="indefinite"/><animate attributeName="opacity" values="0.9;0" dur="1.8s" repeatCount="indefinite"/></circle>`;
    });
    (spec.hands || []).forEach((h) => {
      const [ax, ay] = anchors[h.pose] || anchors.flat, s = h.scale || 1, sx = h.flip ? -s : s, m = h.move || {};
      let vals = '0 0;0 0', keys = '0;1', op = '1;1', opKeys = '0;1', dur = '4s';
      if (m.type === 'glide') { vals = '0 0;' + m.dx + ' ' + m.dy; op = '0;1;1;0'; opKeys = '0;0.12;0.8;1'; }
      if (m.type === 'sweep') { vals = '0 0;' + m.dx + ' ' + m.dy + ';' + m.dx2 + ' ' + m.dy2; keys = '0;0.45;1'; op = '0;1;1;0'; opKeys = '0;0.1;0.85;1'; dur = '5s'; }
      if (m.type === 'knead') { vals = '0 0;5 -5;0 -10;-5 -5;0 0'; keys = '0;0.25;0.5;0.75;1'; dur = '2.4s'; }
      if (m.type === 'press') { vals = '0 0;0 4;0 0'; keys = '0;0.5;1'; dur = '2s'; }
      const t = `translate(${h.x} ${h.y}) rotate(${h.rot || 0}) scale(${sx} ${s}) translate(${-ax} ${-ay})`;
      const thumb = `rotate(${h.pose === 'flat' || h.pose === 'heel' ? 12 : 35} 49 58)`;
      g += `<g><animateTransform attributeName="transform" type="translate" values="${vals}" keyTimes="${keys}" dur="${dur}" repeatCount="indefinite"/><animate attributeName="opacity" values="${op}" keyTimes="${opKeys}" dur="${dur}" repeatCount="indefinite"/><g transform="${t}" fill="#E9D2BB" stroke="#8A6A4E" stroke-width="${1.5 / s}">${HAND}<rect x="44" y="30" width="10" height="30" rx="5" transform="${thumb}"/><rect x="10" y="32" width="40" height="40" rx="14"/></g></g>`;
    });
    (spec.labels || []).forEach((l) => {
      g += `<text x="${l.x}" y="${l.y}" text-anchor="middle" fill="${l.muted ? '#A6A9BC' : '#F2B880'}" font-size="12" font-family="Inter, sans-serif">${esc(l.text)}</text>`;
    });
    return `<svg class="art" viewBox="0 0 420 240" role="img" aria-label="${esc(spec.alt || '')}">${g}</svg>`;
  }
  function poseArt(p) {
    if (!p.draw) return `<div class="art" style="aspect-ratio:420/240;display:flex;align-items:center;justify-content:center;padding:20px;text-align:center" role="img" aria-label="${esc(p.name)}"><span class="muted small">Drawing coming soon. Use the video below to see the pose.</span></div>`;
    return `<svg class="art" viewBox="0 0 420 240" role="img" aria-label="${esc(p.name)}"><path d="M20 214 L400 214" stroke="#2B2F44" stroke-width="3" stroke-linecap="round"/>${p.draw}</svg>`;
  }
  const stepArt = (s) => (s.st.spec ? illustration(s.st.spec) : D.techniques[s.st.t].svg);

  // ---------- timer ----------
  function stopTimer() { if (S.timer) { clearInterval(S.timer.id); S.timer = null; } }
  function timerHTML(total, color) {
    const C = 2 * Math.PI * 52;
    return `<div class="timer" aria-live="polite"><svg width="120" height="120" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" fill="none" stroke="#2B2F44" stroke-width="8"/><circle id="ring" cx="60" cy="60" r="52" fill="none" stroke="${color}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="0"/></svg><div><span id="tleft">${fmt(total)}</span><small id="tside"></small></div></div>
      <div class="row" style="justify-content:center"><button class="btn small ghost" style="width:auto" id="tbtn">Start timer</button></div>`;
  }
  function bindTimer(total, sides) {
    const C = 2 * Math.PI * 52;
    const btn = document.getElementById('tbtn');
    const side = () => (sides ? (total - left < total / 2 ? 'first side' : 'switch side') : '');
    let left = total;
    document.getElementById('tside').textContent = side();
    btn.onclick = () => {
      if (S.timer) { stopTimer(); btn.textContent = 'Resume'; return; }
      btn.textContent = 'Pause';
      S.timer = { id: setInterval(() => {
        left = Math.max(0, left - 1);
        const el = document.getElementById('tleft'); if (!el) return stopTimer();
        el.textContent = fmt(left);
        document.getElementById('ring').setAttribute('stroke-dashoffset', (C * (1 - left / total)).toFixed(1));
        document.getElementById('tside').textContent = left === 0 ? 'done' : side();
        if (sides && left === Math.floor(total / 2) && navigator.vibrate) navigator.vibrate(200);
        if (left === 0) { stopTimer(); btn.textContent = 'Restart'; left = total; if (navigator.vibrate) navigator.vibrate([200, 100, 200]); }
      }, 1000) };
    };
  }

  // ---------- screens ----------
  const top = (title, back) => `<div class="top"><button class="back" aria-label="Back" onclick="${back ? `location.hash='${back}'` : 'history.back()'}">‹</button><span class="muted small">${esc(title)}</span></div>`;

  function home() {
    const sel = selectedAreas();
    return `<div class="stack" style="gap:20px">
      <div class="stack" style="gap:6px"><span class="muted small">Tonight</span><h1>Time to unwind together</h1>
      <p class="muted">Pick the spots that ache after the desk day. We build a gentle routine you can do in bed before sleep.</p></div>
      <a class="btn primary" href="#/map">Where does it hurt tonight?</a>
      ${sel.length ? `<div class="card"><h3>Last time</h3><div class="chips">${sel.map((a) => `<span class="tag">${esc(a.short)}</span>`).join('')}</div><a class="btn small ghost" href="#/safety">Same spots again</a></div>` : ''}
      <div class="stack"><h3>Desk-day favourites</h3>
      ${[['Upper shoulders', ['trapL', 'trapR']], ['Between the shoulder blades', ['rhomb']], ['Forearms', ['extL', 'extR', 'flexL', 'flexR']]].map(([n, ids]) =>
        `<button class="btn ghost small" style="justify-content:space-between;min-height:52px" data-fav="${ids.join(',')}"><span>${n}</span><span class="amber">›</span></button>`).join('')}</div>
      <p class="disclaimer">For relaxation and wellbeing only. Not a medical treatment. If pain is severe, new, or comes with numbness, see a doctor or physio.</p>
    </div>`;
  }

  function map() {
    const isBack = S.view === 'back';
    const spots = D.spots[S.view].map(([id, x, y, area]) => {
      const label = (id.endsWith('L') ? 'Left ' : id.endsWith('R') ? 'Right ' : '') + AREA[area].short.toLowerCase();
      return `<button class="spot" data-spot="${id}" aria-pressed="${!!S.sel[id]}" aria-label="${esc(label)}" title="${esc(label)}" style="left:${x - 18}px;top:${y - 18}px"></button>`;
    }).join('');
    const sel = selectedAreas();
    return `${top('Body map', '#/')}
      <div class="stack"><h1 style="font-size:24px">Where does it hurt?</h1><p class="muted small">Tap the exact spot. Tap again to remove it.</p>
      <div class="seg" role="group" aria-label="Body side"><button data-view="back" aria-pressed="${isBack}">Back</button><button data-view="front" aria-pressed="${!isBack}">Front</button></div></div>
      <div class="map"><svg width="342" height="470" viewBox="0 0 342 470" aria-hidden="true">${B.base}${isBack ? B.back : B.front}</svg>${spots}</div>
      <p class="small muted row" style="justify-content:center;margin:8px 0"><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="6" fill="rgba(232,120,110,0.16)" stroke="#E8786E" stroke-width="1.2" stroke-dasharray="2 3"/></svg>${isBack ? 'No pressure: directly on the spine, back of the knee' : 'No pressure: front of neck, armpits. No face massage.'}</p>
      <div class="chips" style="min-height:32px">${sel.length ? sel.map((a) => `<span class="tag">${esc(a.short)}</span>`).join('') : '<span class="muted small">Nothing selected yet</span>'}</div>
      <div style="margin-top:16px"><button class="btn primary" id="go" ${sel.length ? '' : 'disabled'}>Build tonight's routine${sel.length ? ' · ≈ ' + mins(routineSeconds()) + ' min' : ''}</button></div>`;
  }

  const QUESTIONS = [
    'Pain spreading down an arm or leg, or numbness / tingling?',
    'A recent fall, accident or injury in this area?',
    'Fever or feeling generally unwell?',
    'A calf that is swollen, warm or very tender?',
    'Pregnant, or taking blood thinners?'
  ];
  function safety() {
    if (!selectedAreas().length) { location.hash = '#/map'; return ''; }
    const a = S.answers, flagged = Object.values(a).includes('yes'), done = QUESTIONS.every((_, i) => a[i]);
    return `${top('Quick safety check', '#/map')}
      <div class="stack"><h1 style="font-size:24px">Before we start</h1><p class="muted small">For the person receiving the massage tonight.</p>
      ${QUESTIONS.map((q, i) => `<div class="q"><span>${q}</span><div class="yn"><button data-q="${i}" data-a="no" class="${a[i] === 'no' ? 'on-no' : ''}" aria-pressed="${a[i] === 'no'}">No</button><button data-q="${i}" data-a="yes" class="${a[i] === 'yes' ? 'on-yes' : ''}" aria-pressed="${a[i] === 'yes'}">Yes</button></div></div>`).join('')}
      ${flagged ? `<div class="warn"><strong>Let's skip the massage tonight.</strong><br>These signs need a doctor or physio first. Pressure could make things worse. Gentle breathing is still fine.</div>
        <a class="btn green" href="#/wind">Breathing wind-down only</a>`
      : done ? `<a class="btn green" href="#/warmup">Warm up first · +${mins(warmSeconds())} min</a><a class="btn primary" href="#/step/0">Straight to the massage · ${mins(routineSeconds())} min</a>`
      : '<p class="muted small" style="text-align:center">Answer all five to continue.</p>'}</div>`;
  }

  function warmup() {
    const ps = warmupPoses();
    return `${top('Warm-up', '#/safety')}
      <div class="stack"><span class="tag" style="align-self:flex-start;color:var(--green)">Optional</span><h1 style="font-size:24px">Warm up together</h1>
      <p class="muted small">A few slow poses picked for tonight's spots. Slow and easy: it's a wind-down, not a workout.</p>
      ${ps.map((n) => { const p = D.poses[n]; return `<div class="card">${poseArt(p)}<div class="row" style="justify-content:space-between"><h3>${esc(p.name)}</h3><span class="small" style="color:var(--green)">${esc(p.time)}</span></div><p class="small muted">${esc(p.how)}</p></div>`; }).join('')}
      <p class="disclaimer">Same rules as the massage: a mild pull is fine, pain is not. Skip anything that hurts.</p>
      <a class="btn green" href="#/warm/0">Start warm-up · ≈ ${mins(warmSeconds())} min</a><a class="btn ghost" href="#/step/0">Skip, go to the massage</a></div>`;
  }

  function warmPose(i) {
    const ps = warmupPoses(), n = ps[i];
    if (n === undefined) { location.hash = '#/step/0'; return ''; }
    const p = D.poses[n], last = i === ps.length - 1;
    return `${top('Warm-up ' + (i + 1) + ' of ' + ps.length, i ? '#/warm/' + (i - 1) : '#/warmup')}
      <div class="stack"><div class="progress g">${ps.map((_, k) => `<i class="${k <= i ? 'done' : ''}"></i>`).join('')}</div>
      <h1 style="font-size:24px">${esc(p.name)}</h1>${poseArt(p)}
      <p>${esc(p.how)}</p><p class="small muted">Careful: ${esc(p.careful)}</p>
      ${timerHTML(p.seconds, '#9FD8C4')}
      <div class="links">${ext(yt(p.video), 'Watch it done ↗')}${ext(ytSearch(p.search), 'More videos ↗')}</div>
      <p class="disclaimer" style="text-align:center">Opens YouTube · external videos aren't checked by us</p>
      <a class="btn green" href="${last ? '#/step/0' : '#/warm/' + (i + 1)}">${last ? 'Start the massage' : 'Next pose'}</a>
      <a class="btn ghost small" href="#/step/0">Skip warm-up</a></div>`;
  }

  const FB = { Softer: 'Lighten up: use less body weight and slow down.', 'Just right': 'Keep this pressure.', Firmer: 'Lean in slowly. Stay under 7 / 10 and stop if it gets sharp.' };
  function step(i) {
    if (!selectedAreas().length) { location.hash = '#/map'; return ''; }
    const steps = routineSteps(), s = steps[i];
    if (!s) { location.hash = '#/wind'; return ''; }
    const t = D.techniques[s.st.t], time = parseTime(s.st.time), fb = S.feedback[i];
    const first = s.i === 0, pressure = /^\d/.test(s.st.pressure) ? s.st.pressure + ' / 10' : s.st.pressure + ' pull';
    const vid = s.st.search ? ytSearch(s.st.search) : ytSearch(s.area.search);
    return `${top('Step ' + (i + 1) + ' of ' + steps.length, i ? '#/step/' + (i - 1) : '#/safety')}
      <div class="stack"><div class="progress">${steps.map((_, k) => `<i class="${k <= i ? 'done' : ''}"></i>`).join('')}</div>
      ${first ? `<div class="card" style="background:#262A3A"><span class="small amber">${esc(s.area.name)} · ${esc(s.area.total)}</span><p class="small">Position: ${esc(s.area.position)}</p><p class="small muted">${esc(s.area.safety)}</p></div>` : `<span class="small amber">${esc(s.area.short)}</span>`}
      <h1 style="font-size:23px">${esc(s.st.title || s.st.text)}</h1>
      ${stepArt(s)}
      ${s.st.spec ? '' : `<p class="small muted" style="margin-top:-4px">General drawing of the technique. Use the same movement on the ${esc(s.area.short.toLowerCase())}.</p>`}
      <div class="row" style="flex-wrap:wrap"><span class="tag">${esc(t.name)}</span><span class="tag">${esc(s.st.time)}</span><span class="tag">${esc(pressure)}</span></div>
      <p style="color:#C9CBD8">${esc(s.st.detail || t.caption.replace(/<[^>]+>/g, ''))}</p>
      ${timerHTML(time.total, '#F2B880')}
      <div class="fb" role="group" aria-label="How does the pressure feel?">${['Softer', 'Just right', 'Firmer'].map((l) => `<button data-fb="${l}" aria-pressed="${fb === l}">${l}</button>`).join('')}</div>
      <p class="small amber" id="fbmsg" aria-live="polite">${FB[fb] || ''}</p>
      <div class="links">${ext(yt(t.video), 'Watch it done ↗')}${ext(vid, 'More videos ↗')}</div>
      <p class="disclaimer" style="text-align:center">Opens YouTube · external videos aren't checked by us</p>
      <a class="btn primary" href="#/step/${i + 1}">${i === steps.length - 1 ? 'Finish · wind down' : 'Next step'}</a></div>`;
  }

  function wind() {
    return `${top('Wind-down', '#/')}
      <div class="stack" style="text-align:center"><h1 style="font-size:24px">Breathe together</h1><p class="muted">In for 4 as the circle grows, out for 6 as it shrinks. Five rounds, then sleep.</p>
      <div class="breath" aria-hidden="true"></div>
      <h3>How do you feel?</h3><div class="fb">${['Better', 'Same', 'Worse'].map((m) => `<button data-mood="${m}">${m}</button>`).join('')}</div>
      <p class="small muted" id="moodmsg"></p>
      <a class="btn green" href="#/" id="done">Done · good night</a></div>`;
  }

  function log() {
    const L = store.get('log', []);
    return `<div class="stack"><h1>Log</h1><p class="muted small">Saved on this phone only. Nothing leaves your device.</p>
      ${L.length ? L.slice().reverse().map((e) => `<div class="card"><div class="row" style="justify-content:space-between"><strong>${esc(new Date(e.date).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }))}</strong><span class="tag">${esc(e.mood || '–')}</span></div><p class="small muted">${e.areas.map(esc).join(' · ')}</p></div>`).join('')
      : '<div class="card"><p class="muted">No sessions yet. Your evenings will show up here.</p></div>'}
      ${L.length ? '<button class="btn ghost small" id="clear">Clear log</button>' : ''}</div>`;
  }

  function library() {
    return `<div class="stack"><h1>Library</h1><p class="muted small">Every technique, area and warm-up pose. Video links open YouTube.</p>
      <h2>Techniques</h2>
      ${Object.entries(D.techniques).map(([n, t]) => `<details><summary>${n} · ${esc(t.name)} <span class="small amber">${esc(t.tag)}</span></summary><div class="stack" style="margin-top:10px">${t.svg}<p class="small" style="color:#C9CBD8">${t.caption}</p><div class="links">${ext(yt(t.video), 'Watch ↗')}${ext(ytSearch(t.search), 'More videos ↗')}</div></div></details>`).join('')}
      <h2>Areas</h2>
      ${D.areas.map((a) => `<details><summary>${esc(a.name)} <span class="small muted">${esc(a.view)} · ${esc(a.total)}</span></summary><div class="stack" style="margin-top:8px"><p class="small">Position: ${esc(a.position)}</p><ol class="steps small">${a.steps.map((s) => `<li>${esc(s.text)} <span class="muted">· ${esc(D.techniques[s.t].name)} · ${esc(s.time)} · ${esc(s.pressure)}</span></li>`).join('')}</ol><p class="small amber">${esc(a.safety)}</p>${a.solo ? '<p class="small muted">Alone tonight? The ball against the wall works here too.</p>' : ''}<div class="links">${ext(ytSearch(a.search), 'Videos for this area ↗')}</div></div></details>`).join('')}
      <h2>Warm-up poses</h2>
      ${Object.values(D.poses).map((p) => `<details><summary>${esc(p.name)} <span class="small" style="color:var(--green)">${esc(p.time)}</span></summary><div class="stack" style="margin-top:10px">${poseArt(p)}<p class="small">${esc(p.how)}</p><p class="small muted">Careful: ${esc(p.careful)}</p><div class="links">${ext(yt(p.video), 'Watch ↗')}${ext(ytSearch(p.search), 'More videos ↗')}</div></div></details>`).join('')}
      <p class="disclaimer">For relaxation and wellbeing only, not medical advice. Videos belong to their creators and open on YouTube.</p></div>`;
  }

  // ---------- router ----------
  function render() {
    stopTimer();
    const h = location.hash || '#/';
    const [, route, arg] = h.split('/');
    const n = parseInt(arg, 10) || 0;
    const screens = { '': home, map, safety, warmup, warm: () => warmPose(n), step: () => step(n), wind, log, library };
    const html = (screens[route] || home)();
    if ((location.hash || '#/') !== h) return; // a screen redirected; hashchange renders the new one
    $app.innerHTML = html;
    const tab = route === 'log' ? 'log' : route === 'library' ? 'library' : 'home';
    $nav.querySelectorAll('a').forEach((a) => { if (a.dataset.tab === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    window.scrollTo(0, 0);
    // bind
    if (route === 'step') { const s = routineSteps()[n]; if (s) { const t = parseTime(s.st.time); bindTimer(t.total, t.sides); } }
    if (route === 'warm') { const p = D.poses[warmupPoses()[n]]; if (p) bindTimer(p.seconds, p.sides); }
  }

  $app.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.spot) { S.sel[b.dataset.spot] = !S.sel[b.dataset.spot]; if (!S.sel[b.dataset.spot]) delete S.sel[b.dataset.spot]; saveSel(); render(); }
    else if (b.dataset.view) { S.view = b.dataset.view; render(); }
    else if (b.id === 'go') { S.answers = {}; location.hash = '#/safety'; }
    else if (b.dataset.q) { S.answers[b.dataset.q] = b.dataset.a; render(); }
    else if (b.dataset.fav) { S.sel = {}; b.dataset.fav.split(',').forEach((id) => { S.sel[id] = true; }); saveSel(); S.answers = {}; location.hash = '#/safety'; }
    else if (b.dataset.fb) {
      const i = parseInt(location.hash.split('/')[2], 10) || 0; S.feedback[i] = b.dataset.fb;
      b.parentNode.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b));
      document.getElementById('fbmsg').textContent = FB[b.dataset.fb];
    }
    else if (b.dataset.mood) {
      S.mood = b.dataset.mood;
      b.parentNode.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b));
      document.getElementById('moodmsg').textContent = S.mood === 'Worse' ? 'Sorry it didn\'t help. If it keeps hurting, check with a doctor or physio.' : 'Noted. Sleep well.';
    }
    else if (b.id === 'clear') { if (confirm('Clear all saved sessions?')) { store.set('log', []); render(); } }
  });
  $app.addEventListener('click', (e) => {
    if (e.target.id === 'done') {
      const L = store.get('log', []);
      L.push({ date: new Date().toISOString(), areas: selectedAreas().map((a) => a.short), mood: S.mood || null });
      store.set('log', L.slice(-200)); S.mood = null;
    }
  });
  window.addEventListener('hashchange', render);
  render();

  if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
})();
