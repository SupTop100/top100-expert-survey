// Опрос экспертов TOP100 (Лиза 15.12.2026). Вопросы — questions.js, настройки — config.js.
// Анонимно, пока эксперт сам не заполнит необязательное поле «Имя» (Лиза 22.12). Наружу уходят только ответы и источник (?src=channel / team).
(function () {
  const S = window.SURVEY, CFG = window.SURVEY_CONFIG || {};
  const QS = new URLSearchParams(location.search);
  const PREVIEW = QS.has('preview');
  const SRC = ['channel', 'team'].includes(QS.get('src')) ? QS.get('src') : 'direct';
  const KEY = 'top100_survey_' + S.id;
  const N = S.blocks.length;
  const COLORS = { blue: '#7691E6', orange: '#F4794F', green: '#33A16E', beige: '#B09777' };
  const app = document.getElementById('app');
  const isClosed = () => CFG.closeAt && Date.now() > Date.parse(CFG.closeAt);

  const ls = {
    get(k) { try { return localStorage.getItem(KEY + k); } catch (e) { return null; } },
    set(k, v) { if (PREVIEW) return; try { localStorage.setItem(KEY + k, v); } catch (e) {} },
    del(k) { try { localStorage.removeItem(KEY + k); } catch (e) {} }
  };
  let st = { step: -1, a: {} };
  if (!PREVIEW) { try { st = JSON.parse(ls.get('_draft')) || st; } catch (e) {} }
  let view = 'start', err = '', sending = false, miss = [];
  // Обязательные вопросы блока без ответа (Лиза 22.12)
  const missing = i => S.blocks[i].q.filter(q => q.req && (st.a[q.id] === undefined || (typeof st.a[q.id] === 'string' && !st.a[q.id].trim()))).map(q => q.id);
  function showMissing(i) {
    miss = missing(i);
    if (!miss.length) return false;
    view = 'block'; st.step = i;
    err = 'Ответьте, пожалуйста, на отмеченные вопросы — и пойдём дальше.';
    render(); document.getElementById('q-' + miss[0]).scrollIntoView({ block: 'center' });
    return true;
  }
  const save = () => ls.set('_draft', JSON.stringify(st));

  // Счётчик открытий и отправок (тот же, что у игры): только событие и источник
  const sent = {};
  function track(ev) {
    if (PREVIEW || !CFG.trackUrl || sent[ev]) return;
    sent[ev] = 1;
    const body = JSON.stringify({ game: CFG.track, src: SRC, ev });
    try {
      if (navigator.sendBeacon && navigator.sendBeacon(CFG.trackUrl, body)) return;
      fetch(CFG.trackUrl, { method: 'POST', body, mode: 'no-cors', keepalive: true });
    } catch (e) {}
  }
  function firstTime(k) { if (PREVIEW || ls.get(k)) return false; ls.set(k, '1'); return true; }

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const garland = () => `<div class="gar">${NY.garland(460, 44, { spans: 3, sag: 9, top: 9, per: 5, hookSize: 18 })}</div>`;
  const header = pill => `${garland()}<div class="top"><img src="logo.svg" alt="TOP100"><div class="pill">${pill}</div></div>` +
    (PREVIEW ? '<div class="preview"><b>Предпросмотр.</b> Ответы не сохраняются и не уходят на сервер: можно спокойно прокликать.</div>' : '');
  const closeText = () => {
    if (!CFG.closeAt) return '';
    const d = new Date(CFG.closeAt);
    return 'до ' + d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', timeZone: 'Europe/Moscow' }) + ', ' +
      d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Moscow' });
  };

  // ── экраны ────────────────────────────────────────────────────────────────
  function start() {
    const cont = st.step >= 0;
    return `${header('Опрос · анонимно')}
    <div class="card start">
      <h1>${esc(S.title)}</h1>
      <p class="lead">${esc(S.lead)}</p>
      <div class="meta"><span>${N} коротких блоков</span><span>анонимно</span>${CFG.closeAt ? `<span>${closeText()}</span>` : ''}</div>
      <div class="blocks">${S.blocks.map(b => `<div><i style="background:${COLORS[b.color]}"></i>${esc(b.title)}</div>`).join('')}</div>
      <p class="small">Если после опроса захочется обсудить какие-то моменты или идеи — будем рады вашему сообщению в чате.</p>
      <div class="nav"><button class="next" data-go="${cont ? st.step : 0}">${cont ? 'Продолжить с блока ' + (st.step + 1) : 'Начать'}</button></div>
    </div>`;
  }

  function scale(q, v, from, to, cls) {
    let s = `<div class="${cls}">`;
    for (let i = from; i <= to; i++) s += `<button data-q="${q.id}" data-v="${i}" class="${v === i ? 'on' : ''}" aria-pressed="${v === i}">${i}</button>`;
    s += `</div><div class="ends"><span>${from} — ${esc(q.lo)}</span><span>${to} — ${esc(q.hi)}</span></div>`;
    if (q.na) s += `<button class="na ${v === 'na' ? 'on' : ''}" data-q="${q.id}" data-v="na">${esc(q.na)}</button>`;
    return s;
  }
  function opts(q, v, multi) {
    const list = q.options.concat(q.none || [], q.other ? [q.other] : []);
    const on = o => multi ? (v || []).includes(o) : v === o;
    let s = `<div class="opts">${list.map(o => `<button class="opt ${multi ? '' : 'r'} ${on(o) ? 'on' : ''}" data-q="${q.id}" data-o="${esc(o)}" aria-pressed="${on(o)}"><i></i><span>${esc(o)}</span></button>`).join('')}</div>`;
    if (q.other && on(q.other)) s += `<input class="other" data-t="${q.id}_other" maxlength="300" placeholder="Напишите свой вариант" value="${esc(st.a[q.id + '_other'] || '')}">`;
    return s;
  }
  function question(q) {
    const v = st.a[q.id];
    let body = '';
    if (q.type === 'scale') body = scale(q, v, 1, 5, 'scale');
    else if (q.type === 'nps') body = scale(q, v, 0, 10, 'nps');
    else if (q.type === 'single') body = opts(q, v, false);
    else if (q.type === 'multi') body = opts(q, v, true);
    else if (q.type === 'text') body = `<textarea data-t="${q.id}" maxlength="1500" placeholder="${esc(q.placeholder || '')}">${esc(v || '')}</textarea>`;
    else if (q.type === 'name') body = `<input class="other" type="text" autocomplete="name" data-t="${q.id}" maxlength="80" aria-label="${esc(q.text)}" placeholder="${esc(q.placeholder || '')}" value="${esc(v || '')}"><p class="small">${esc(q.note || '')}</p>`;
    return `<div class="q ${miss.includes(q.id) ? 'miss' : ''}" id="q-${q.id}"><div class="qt">${esc(q.text)}${q.req ? '' : '<span class="optl">необязательно</span>'}${q.hint ? `<span class="qh">${esc(q.hint)}</span>` : ''}</div>${body}</div>`;
  }
  function block(i) {
    const b = S.blocks[i], last = i === N - 1;
    return `${header('Опрос · анонимно')}
    <div class="prog">${S.blocks.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div>
    <div class="card c-${b.color}">
      <div class="bh"><h1><span class="dot"></span>${esc(b.title)}</h1><span>${i + 1} из ${N}</span></div>
      ${b.q.map(question).join('')}
      ${err ? `<div class="err">${err}</div>` : ''}
      <div class="nav"><button class="back" data-go="${i - 1}">Назад</button>
      <button class="next" ${last ? 'data-send="1"' : `data-go="${i + 1}"`} ${sending ? 'disabled' : ''}>${last ? (sending ? 'Отправляем…' : 'Отправить') : 'Далее'}</button></div>
    </div>`;
  }
  // До каникул команды 28.12; до выхода поста и в день выхода — 4 дня
  function daysLeft() {
    const msk = Math.floor((Date.now() + 3 * 36e5) / 864e5);
    const n = Math.min(4, Math.floor(Date.parse('2026-12-28T00:00:00Z') / 864e5) - msk);
    return n > 0 ? `До новогодних каникул ${n} ${n === 1 ? 'день' : 'дня'}!` : 'Новогодние каникулы начались!';
  }
  function done(again) {
    return `${header('Опрос · анонимно')}
    <div class="card done">
      <h1>Спасибо!</h1>
      <p class="lead">${again ? 'Вы уже ответили на этот опрос. Спасибо, что нашли время' : 'Спасибо, что нашли время заполнить форму'}, и за то, что выбираете нас.</p>
      ${CFG.newsUrl ? `<div class="cta"><b>${daysLeft()}</b><a class="next" href="${esc(CFG.newsUrl)}">Что успеть до праздников</a></div>` : ''}
    </div>
    <p class="note">Сохраняем только ответы и имя, если вы его указали. Контакты и IP не сохраняем.</p>`;
  }
  function closed() {
    return `${header('Опрос')}<div class="card done"><h1>Опрос завершён</h1>
      <p class="lead">Спасибо всем, кто ответил!</p></div>`;
  }

  // ── отрисовка и действия ──────────────────────────────────────────────────
  function render() {
    if (view === 'done') app.innerHTML = done(false);
    else if (!PREVIEW && ls.get('_done')) app.innerHTML = done(true);
    else if (isClosed() && !PREVIEW) app.innerHTML = closed();
    else if (view === 'start') app.innerHTML = start();
    else app.innerHTML = block(st.step);
  }
  function go(i) {
    if (view === 'block' && i > st.step && showMissing(st.step)) return;
    err = ''; miss = [];
    if (i < 0) { view = 'start'; } else { view = 'block'; st.step = i; save(); }
    render(); window.scrollTo(0, 0);
  }
  function pick(id, val) {
    const q = S.blocks.flatMap(b => b.q).find(x => x.id === id);
    if (!q) return;
    if (q.type === 'multi') {
      const none = [].concat(q.none || []);   // исключающие варианты: один или список
      let cur = (st.a[id] || []).slice();
      if (cur.includes(val)) cur = cur.filter(x => x !== val);
      else if (none.includes(val)) cur = [val];
      else { cur = cur.filter(x => !none.includes(x)); cur.push(val); }
      if (cur.length) st.a[id] = cur; else delete st.a[id];
      if (!cur.includes(q.other)) delete st.a[id + '_other'];
    } else {
      st.a[id] = st.a[id] === val ? undefined : val;
      if (st.a[id] === undefined) delete st.a[id];
    }
    miss = miss.filter(x => x !== id); if (!miss.length) err = '';
    save();
    const y = window.scrollY; render(); window.scrollTo(0, y);
  }
  function payload() {
    const a = {};
    const ids = S.blocks.flatMap(b => b.q).flatMap(q => [q.id, q.id + '_other']);
    for (const [k, v] of Object.entries(st.a)) {
      if (!ids.includes(k)) continue;
      if (typeof v === 'string' && !v.trim()) continue;
      if (Array.isArray(v) && !v.length) continue;
      a[k] = typeof v === 'string' ? v.trim() : v;
    }
    return a;
  }
  async function send() {
    const a = payload();
   for (let i = 0; i < N; i++) if (showMissing(i)) return;
    if (PREVIEW) { view = 'done'; render(); confetti(); window.scrollTo(0, 0); return; }
    if (!CFG.answerUrl) { err = 'Опрос пока не принимает ответы. Загляните чуть позже — ответы сохранены на этом устройстве.'; render(); return; }
    sending = true; err = ''; render();
    let ok = false;
    try {
      const r = await fetch(CFG.answerUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: JSON.stringify({ survey: S.id, src: SRC, a }) });
      const j = await r.json().catch(() => ({}));
      ok = r.ok && j.ok === true;
    } catch (e) {}
    sending = false;
    if (!ok) { err = 'Не получилось отправить. Проверьте интернет и нажмите «Отправить» ещё раз — ответы сохранены на этом устройстве.'; render(); return; }
    ls.set('_done', '1'); ls.del('_draft');
    track('finish'); if (firstTime('_finish_u')) track('finish_u');
    view = 'done'; render(); confetti(); window.scrollTo(0, 0);
  }
  function confetti() {
    const box = document.getElementById('confetti'), cols = Object.values(COLORS);
    for (let i = 0; i < 46; i++) {
      const e = document.createElement('i');
      e.style.left = Math.random() * 100 + 'vw';
      e.style.background = cols[i % cols.length];
      e.style.animationDuration = 1.6 + Math.random() * 1.6 + 's';
      e.style.animationDelay = Math.random() * .5 + 's';
      box.appendChild(e);
    }
    setTimeout(() => { box.innerHTML = ''; }, 4200);
  }

  app.addEventListener('click', e => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.dataset.go !== undefined) go(+t.dataset.go);
    else if (t.dataset.send) send();
    else if (t.dataset.q && t.dataset.v !== undefined) pick(t.dataset.q, t.dataset.v === 'na' ? 'na' : +t.dataset.v);
    else if (t.dataset.q && t.dataset.o !== undefined) pick(t.dataset.q, t.dataset.o);
  });
  app.addEventListener('input', e => {
    const k = e.target.dataset.t;
    if (!k) return;
    if (e.target.value.trim()) st.a[k] = e.target.value; else delete st.a[k];
    save();
  });

  track('open'); if (firstTime('_open_u')) track('open_u');
  render();
})();
