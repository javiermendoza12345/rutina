(function () {
  'use strict';
  const { OPTIONS, num } = Store;
  const KEY = 'rutina.v1';
  const $ = id => document.getElementById(id);

  const PRESETS = { 'Sin equipo': [], 'Casa': ['db', 'bench', 'band'], 'Gimnasio completo': Object.keys(OPTIONS.gear) };
  const DEFAULT = { goal: 'muscle', level: 1, days: 3, minutes: 45, gear: [], care: [], focus: 'none', unit: 'kg' };

  // ---------- state ----------
  // INDEX: catalog plus own exercises. DB: what can be offered, without deleted ones nor
  // catalog entries whose doubtful steps left them without a drawing.
  let INDEX, DB;
  const doubtful = ex => !Figures.has(ex.id) && !state.custom.some(c => c.id === ex.id);
  function reindex() {
    INDEX = Store.indexOf(state.custom);
    const gone = new Set(state.custom.filter(c => c.archived).map(c => c.id));
    DB = [...INDEX.values()].filter(e => !gone.has(e.id) && !doubtful(e));
  }
  let state = Store.empty();
  let loadError = false;
  try {
    const saved = localStorage.getItem(KEY);
    if (saved) state = Store.sanitize(JSON.parse(saved));
  } catch (e) { loadError = true; }
  reindex();

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { toast('No se pudo guardar en este navegador. Guarda un respaldo.'); }
  }

  // ---------- helpers ----------
  // Text always goes through text nodes, never through innerHTML.
  function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'class') el.className = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    el.append(...kids.flat().filter(k => k != null && k !== false));
    return el;
  }
  let toastId;
  const toastBox = $('toast');
  function toast(msg) {
    // A modal dialog covers the rest of the page, so the message goes inside it.
    ($('dialog').open ? $('dialog') : document.body).append(toastBox);
    toastBox.textContent = msg;
    clearTimeout(toastId);
    toastId = setTimeout(() => { toastBox.textContent = ''; }, 4000);
  }
  const fmt = n => n.toLocaleString('es-MX', { maximumFractionDigits: 2 });
  const fmtDate = at => new Date(at).toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  const fmtShort = t => new Date(t).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
  const clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  // Optional animations, © Gym visual. They are not part of this app: only when the person turns them
  // on, their device reads the file list and shows each one from the dataset's own repository.
  const SOURCE = 'hasaneyldrm/exercises-dataset', COMMIT = '7455efae41b330c265e7cd4b78dfa848e7ce5ebd', CLIP_KEY = 'rutina.clips';
  let clips = {};
  try { clips = JSON.parse(localStorage.getItem(CLIP_KEY)) || {}; } catch (e) { /* fetched again below */ }
  const clipUrl = (id, still) => state.examples !== 'own' && /^\d{4}-\w+$/.test(clips[id]) ? `https://raw.githubusercontent.com/${SOURCE}/${COMMIT}/${still ? 'images' : 'videos'}/${clips[id]}.${still ? 'jpg' : 'gif'}` : null;
  const moves = () => state.motion == null ? !matchMedia('(prefers-reduced-motion: reduce)').matches : state.motion;
  // One clock for the whole page, so lists and the open exercise always show the same kind of example.
  const HOLD = 700, MOVE = 1100, TURN = 4 * (HOLD + MOVE);
  const syncTurn = () => document.body.classList.toggle('clips', moves() && (state.examples === 'set' || (state.examples === 'mix' && Math.floor(performance.now() / TURN) % 2 === 1)));
  setInterval(syncTurn, 200);
  // Drawing and dataset picture in the same place. Until the picture loads, or without a connection, the drawing stays.
  function stage(own, ex, still) {
    const src = clipUrl(ex.id, still);
    if (!src) return own;
    const box = h('div', { class: 'stage' }, own), clip = h('div', { class: 'clip' },
      h('img', { src, width: 180, height: 180, alt: still ? '' : 'Animación: ' + ex.name, loading: still ? 'lazy' : null, onload: () => box.classList.add('ready'), onerror: () => clip.remove() }),
      !still && h('span', { class: 'credit' }, CREDIT));
    box.append(clip);
    return box;
  }
  const CREDIT = '© Gym visual — https://gymvisual.com/';
  const listCredit = () => state.examples !== 'own' && h('p', { class: 'soft small' }, 'Imágenes: ' + CREDIT);
  async function loadClips() {
    const r = await fetch(`https://api.github.com/repos/${SOURCE}/git/trees/${COMMIT}:videos`);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const found = {};
    for (const f of (await r.json()).tree) { const m = /^((\d{4})-\w+)\.gif$/.exec(f.path); if (m && INDEX.has(m[2])) found[m[2]] = m[1]; }
    if (!Object.keys(found).length) throw new Error('Lista vacía');
    clips = found;
    try { localStorage.setItem(CLIP_KEY, JSON.stringify(clips)); } catch (e) { /* only costs another download */ }
  }
  function examplesForm() {
    const status = h('p', { class: 'soft small', 'aria-live': 'polite' });
    const pick = async v => {
      state.examples = v; save(); showCredit(); syncTurn(); status.textContent = '';
      if (v === 'own' || Object.keys(clips).length) return;
      status.textContent = 'Buscando las animaciones…';
      try { await loadClips(); status.textContent = 'Listo. Las verás en las listas, al abrir un ejercicio y al entrenar.'; }
      catch (e) { status.textContent = 'No se pudo conectar. Mientras tanto verás los dibujos; vuelve a elegir la opción cuando tengas internet.'; }
    };
    return h('section', null, h('h2', null, 'Ejemplos de los ejercicios'),
      h('div', { class: 'chips' }, Object.entries(Store.EXAMPLES).map(([v, label]) => h('label', { class: 'chip' },
        h('input', { type: 'radio', name: 'examples', value: v, checked: v === state.examples, onclick: () => pick(v) }), h('span', null, label)))), status,
      h('p', { class: 'soft small' }, 'Los dibujos funcionan sin conexión. Las animaciones son del dataset, © Gym visual: necesitan internet (unos 0.1 MB cada una) y la app no las guarda. En las listas verás su imagen fija. Sin conexión, o si pausas el movimiento, verás los dibujos.'));
  }
  const showCredit = () => { $('media-credit').hidden = state.examples === 'own'; };
  // The drawings are static markup made by figures.js from its own constants.
  function drawing(ex, small) {
    const muscles = Engine.musclesOf(ex), stretch = Figures.stretched(ex.id), main = muscles[0] || stretch;
    const pics = Figures.panels(ex, main);
    if (!pics) return null;
    const pic = i => { const p = h('div', { class: 'pic' }); p.innerHTML = pics[i]; return p; };
    if (small) return h('div', { class: 'small-fig', 'aria-hidden': 'true' }, pic(0), pic(1));
    const cues = Cues[Figures.nameOf(ex.id)].split('|'), marked = pics.join('').includes('muscle');
    const [, , w, tall] = pics[0].match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
    const list = (muscles.length ? muscles : [stretch]).map((m, i) => m.toLowerCase() + (!i && marked ? (clipUrl(ex.id) ? ' (en amarillo en el dibujo)' : ' (en amarillo)') : '')).join(', ');
    const box = h('div', { class: w / tall > 1.1 ? 'example wide' : 'example' });
    const paint = () => {
      const on = moves(), title = i => h('strong', null, i ? '2. Después' : '1. Empieza así');
      const steps = on && cues.map((cue, i) => h('li', null, title(i), h('span', null, cue)));
      const film = on && h('div', { class: 'pic film' });
      box.replaceChildren(
        on ? h('div', { class: 'motion' }, stage(film, ex), h('ol', { class: 'cues' }, steps))
          : h('div', { class: 'positions' }, cues.map((cue, i) => h('figure', null, pic(i), h('figcaption', null, title(i), h('span', null, cue))))),
        h('button', { type: 'button', class: 'link small', onclick: () => { state.motion = !on; save(); syncTurn(); paint(); box.querySelector('button').focus(); } }, on ? 'Pausar y ver los 2 pasos' : 'Ver en movimiento'),
        h('p', { class: 'soft small' }, `${main ? `${muscles.length ? 'Trabaja' : 'Estira'}: ${list}. ` : ''}Visto ${Figures.view(ex.id)}.`));
      if (on) play(film, steps, Figures.frames(ex, main, 24));
    };
    paint();
    return box;
  }
  // There and back, with a stop at each end. Stops by itself when the drawing leaves the page.
  function play(film, steps, pics) {
    let from = null, shown = -1;
    const tick = now => {
      if (from == null) from = now; else if (!film.isConnected) return;
      if (document.body.classList.contains('clips') && film.parentElement.classList.contains('ready')) { from = now; if (shown !== -1) { shown = -1; steps.forEach(s => s.classList.remove('now')); } requestAnimationFrame(tick); return; }
      const t = (now - from) % (2 * (HOLD + MOVE)), back = t >= HOLD + MOVE, u = Math.max(0, (back ? t - HOLD - MOVE : t) - HOLD) / MOVE;
      const ease = (1 - Math.cos(Math.PI * u)) / 2, k = back ? 1 - ease : ease, i = Math.round(k * (pics.length - 1));
      if (i !== shown) { shown = i; film.innerHTML = pics[i]; steps.forEach((s, n) => s.classList.toggle('now', n === (k < 0.5 ? 0 : 1))); }
      requestAnimationFrame(tick);
    };
    tick(performance.now()); // first drawing at once; the element joins the page before the next frame
  }
  // Example shown in lists. Own exercises have none; the empty cell keeps the columns aligned.
  // The name next to it opens the same dialog, so the picture stays out of the tab order.
  const thumb = (ex, open) => {
    const own = drawing(ex, true), fig = own && stage(own, ex, true);
    return fig && open ? h('button', { type: 'button', class: 'fig-open', tabindex: -1, 'aria-hidden': 'true', onclick: open }, fig) : fig || h('span');
  };
  const kit = () => state.kit && state.kit.unit === state.profile.unit ? state.kit : Engine.defaultKit(state.profile.unit);
  const kg = w => `${fmt(w)} ${state.profile.unit}`;
  const logTimes = () => state.logs.map(l => Date.parse(l.at));
  const daysOff = () => state.logs.length ? Math.floor((Date.now() - Math.max(...logTimes())) / 86400000) : 0;
  const planLogs = () => state.logs.filter(l => l.plan === state.plan.id);
  const blockDone = () => planLogs().length >= E_WEEKS * state.plan.days.length;
  const E_WEEKS = Engine.BLOCK_WEEKS;
  const currentWeek = () => Math.min(E_WEEKS, Math.floor(planLogs().length / state.plan.days.length) + 1);
  const nextDay = () => planLogs().length % state.plan.days.length;

  function lastLog(id) {
    for (let i = state.logs.length - 1; i >= 0; i--) {
      const it = state.logs[i].items.find(x => x.id === id);
      if (it) return { at: state.logs[i].at, unit: state.logs[i].unit, sets: it.sets };
    }
    return null;
  }
  function suggestFor(it, week) {
    const last = lastLog(it.id);
    return Engine.suggest(it, INDEX.get(it.id), last, {
      unit: state.profile.unit, kit: kit(), deload: week === E_WEEKS, gap: last ? Engine.longestGap(Date.parse(last.at), logTimes(), Date.now()) : 0
    });
  }
  const buildLog = (it, count, week) => {
    const s = suggestFor(it, week);
    return Array.from({ length: count }, () => ({ w: s && s.weight || 0, r: it.work || s.reps, e: 0, done: false }));
  };
  function dose(item, week) {
    const ex = INDEX.get(item.id), sets = Engine.setsFor(item, week);
    if (item.work) return item.work >= 120 ? `${Math.round(item.work / 60)} min a ritmo cómodo` : `${sets} × ${item.work} s, descanso ${item.rest} s`;
    return `${sets} × ${item.lo}–${item.hi} reps${ex.perSide ? ' por lado' : ''}, descanso ${item.rest} s`;
  }

  // ---------- views ----------
  let view = state.session ? 'session' : state.plan ? 'plan' : 'setup';
  const VIEWS = { plan: 'Plan', session: 'Entrenar', history: 'Progreso', setup: 'Perfil' };

  function go(v) { view = v; render(); $('main').focus({ preventScroll: true }); scrollTo(0, 0); }
  function render() {
    const enabled = { plan: state.plan, session: state.session, history: state.plan || state.logs.length, setup: true };
    $('nav').replaceChildren(...Object.entries(VIEWS).filter(([k]) => enabled[k]).map(([k, label]) =>
      h('button', { type: 'button', 'aria-current': k === view ? 'page' : null, onclick: () => go(k) }, label)));
    $('main').replaceChildren(...{ setup: viewSetup, plan: viewPlan, session: viewSession, history: viewHistory }[view]().filter(Boolean));
    keepAwake(); showUpdate();
  }

  function chips(name, multi, selected) {
    return h('div', { class: 'chips' }, Object.entries(OPTIONS[name]).map(([v, label]) =>
      h('label', { class: 'chip' },
        h('input', { type: multi ? 'checkbox' : 'radio', name, value: v, checked: multi ? selected.includes(v) : String(selected) === v }),
        h('span', null, label))));
  }

  function viewSetup() {
    const p = state.profile || DEFAULT;
    const field = (title, name, multi, extra) => h('fieldset', null, h('legend', null, title), extra, chips(name, multi, p[name]));
    const presets = h('div', { class: 'actions', style: 'margin:0 0 10px' }, Object.entries(PRESETS).map(([label, list]) =>
      h('button', { type: 'button', onclick: () => form.querySelectorAll('[name=gear]').forEach(i => { i.checked = list.includes(i.value); }) }, label)));
    const form = h('form', { onsubmit: submit },
      field('Objetivo', 'goal'), field('Experiencia', 'level'), field('Días por semana', 'days'), field('Tiempo por sesión', 'minutes'),
      field('Equipo disponible (sin marcar = solo peso corporal)', 'gear', true, presets),
      field('Dar prioridad a', 'focus'), field('Zonas a cuidar (se evitan ejercicios que las cargan)', 'care', true), field('Unidad de peso', 'unit'),
      h('div', { class: 'actions' }, h('button', { class: 'primary' }, state.plan ? 'Crear nueva rutina' : 'Crear rutina')));

    function submit(ev) {
      ev.preventDefault();
      const f = new FormData(form);
      const profile = { goal: f.get('goal'), level: +f.get('level'), days: +f.get('days'), minutes: +f.get('minutes'), gear: f.getAll('gear'), focus: f.get('focus'), care: f.getAll('care'), unit: f.get('unit') };
      if (state.session && !confirm('Hay un entrenamiento sin terminar y se descartará. ¿Continuar?')) return;
      createPlan(profile);
    }
    return [
      h('h1', null, state.plan ? 'Tu perfil' : 'Crea tu rutina'),
      h('p', { class: 'soft' }, state.plan ? 'Al crear otra rutina empieza un bloque nuevo. Tu historial se conserva.' : 'Responde esto y obtén un bloque de 4 semanas con ejercicios, series y descansos.'),
      loadError && h('div', { class: 'notice' }, h('p', null, 'No se pudieron leer los datos guardados. Si tienes un respaldo, impórtalo abajo.')),
      form, state.profile && kitForm(), state.profile && customList(), examplesForm(), phoneSection(), installHelp(), backupTools()
    ];
  }

  // ---------- install ----------
  let installPrompt = null;
  const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; if (view === 'setup') refreshInstall(); });
  addEventListener('appinstalled', () => { installPrompt = null; refreshInstall(); toast('Rutina instalada'); });
  function refreshInstall() { const el = $('install'); if (el) el.replaceWith(installHelp()); }
  function installHelp() {
    const box = h('div', { id: 'install' });
    if (installed() || !isSecureContext || !location.protocol.startsWith('http')) return box;
    const ios = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    box.append(h('h2', null, 'Instalar en este dispositivo'));
    if (installPrompt) box.append(
      h('p', { class: 'soft small' }, 'Se abre como una app y funciona sin conexión.'),
      h('button', { type: 'button', onclick: async () => { const p = installPrompt; installPrompt = null; await p.prompt(); refreshInstall(); } }, 'Instalar Rutina'));
    else box.append(h('p', { class: 'soft small' }, ios
      ? 'En Safari, toca Compartir y luego «Agregar a inicio». Hazlo antes de crear tu rutina: la app instalada guarda sus datos aparte.'
      : 'Abre el menú del navegador y elige «Instalar app» o «Agregar a la pantalla principal».'));
    return box;
  }

  function createPlan(profile) {
    const seed = crypto.getRandomValues(new Uint32Array(1))[0];
    if (state.kit && state.kit.unit !== profile.unit) { state.kit = null; toast('Cambió la unidad: revisa tus pesos en Perfil.'); }
    state.profile = profile;
    state.plan = { id: `${Date.now()}`, ...Engine.generate(DB, profile, seed) };
    state.session = null; editing = null;
    stopTimer(); save(); go('plan');
  }

  async function saveBackup() {
    const done = () => { state.backup = { at: new Date().toISOString(), snooze: null }; save(); render(); };
    if (await giveFile(new File([JSON.stringify(state, null, 2)], 'rutina-respaldo.json', { type: 'application/json' }))) done();
  }
  // Returns false when the person cancels.
  async function giveFile(file) {
    // On phones the share sheet lets the user choose where to keep the file.
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return true; }
      catch (e) { if (e.name === 'AbortError') return false; }
    }
    const url = URL.createObjectURL(file);
    h('a', { href: url, download: file.name }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  }
  function backupTools() {
    const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => {
      if (!file.files[0]) return;
      try {
        const next = Store.sanitize(JSON.parse(await file.files[0].text()));
        if ((state.plan || state.logs.length) && !confirm('El respaldo reemplazará la rutina y el historial actuales. ¿Continuar?')) return;
        state = next; state.backup = { at: new Date().toISOString(), snooze: null };
        reindex(); stopTimer(); save(); showCredit(); soundMode(); go(state.plan ? 'plan' : 'setup'); toast('Respaldo importado');
      } catch (e) { toast('Ese archivo no es un respaldo válido de Rutina.'); }
      finally { file.value = ''; }
    } });
    return h('div', null, h('h2', null, 'Respaldo'),
      h('p', { class: 'soft small' }, 'Todo se guarda solo en este navegador. Para pasar tu rutina de la computadora al celular, guarda un respaldo aquí e impórtalo allá.'),
      state.backup.at && h('p', { class: 'soft small' }, `Último respaldo: ${fmtDate(state.backup.at)}.`),
      h('div', { class: 'actions' },
        h('button', { type: 'button', onclick: saveBackup }, 'Guardar respaldo'),
        h('button', { type: 'button', onclick: () => file.click() }, 'Importar respaldo'), file));
  }

  // ---------- real weights ----------
  function kitForm() {
    const k = kit(), g = state.profile.gear, unit = state.profile.unit;
    if (!['db', 'bb', 'kb', 'cable', 'mach'].some(x => g.includes(x))) return null;
    const input = (name, label, value, hint, number) => h('label', { class: 'field' }, label,
      h('input', { name, value, type: number ? 'number' : 'text', step: number ? 'any' : null, min: number ? 0 : null, inputmode: number ? 'decimal' : null, autocomplete: 'off' }), hint && h('span', { class: 'soft small' }, hint));
    const form = h('form', { onsubmit: ev => {
      ev.preventDefault();
      const f = new FormData(form), next = JSON.parse(JSON.stringify(k));
      if (f.has('plates')) {
        const p = Store.parsePlates(f.get('plates'));
        if (!p) return toast('Revisa los discos: solo números, por ejemplo 20, 10x2.');
        next.plates = p; next.bar = num(f.get('bar'), 100);
      }
      for (const [key, label] of [['db', 'las mancuernas'], ['kb', 'las kettlebells']]) if (f.has(key)) {
        const l = Store.parseWeights(f.get(key));
        if (!l) return toast(`Revisa ${label}: solo números separados por comas.`);
        next[key] = l;
      }
      if (f.has('step')) next.step = num(f.get('step'), 50) || k.step;
      state.kit = Store.cleanKit(next); save(); render(); toast('Pesos guardados');
    } },
      g.includes('bb') && input('bar', `Peso de la barra (${unit})`, k.bar, null, true),
      g.includes('bb') && input('plates', `Discos (${unit})`, k.plates.map(p => p.w + (p.n ? 'x' + p.n : '')).join(', '), 'Si son limitados, escribe los pares: 10x2 son dos pares de 10.'),
      g.includes('db') && input('db', `Mancuernas (${unit} cada una)`, k.db.join(', ')),
      g.includes('kb') && input('kb', `Kettlebells (${unit})`, k.kb.join(', ')),
      (g.includes('cable') || g.includes('mach')) && input('step', `Salto de poleas y máquinas (${unit})`, k.step, null, true),
      h('div', { class: 'actions' }, h('button', null, 'Guardar pesos'),
        state.kit && h('button', { type: 'button', onclick: () => { state.kit = null; save(); render(); toast('Se usan los pesos comunes'); } }, 'Usar pesos comunes')));
    return h('section', null, h('h2', null, 'Pesos que tienes'), h('p', { class: 'soft small' }, 'La app solo te sugerirá pesos que puedas armar.'), form);
  }

  // ---------- own exercises ----------
  function customList() {
    const list = state.custom.filter(c => !c.archived);
    return h('section', null, h('h2', null, 'Ejercicios propios'),
      h('p', { class: 'soft small' }, 'Agrega los que falten. Entran en las rutinas nuevas y en las opciones para cambiar, si coinciden con tu equipo.'),
      list.map(c => h('div', { class: 'ex plain' }, h('div', null, h('div', { class: 'name' }, c.name), h('div', { class: 'soft small' }, OPTIONS.pattern[c.pattern])),
        h('button', { type: 'button', 'aria-label': 'Editar ' + c.name, onclick: () => customForm(c) }, 'Editar'))),
      h('div', { class: 'actions' }, h('button', { type: 'button', onclick: () => customForm() }, 'Agregar ejercicio propio')));
  }
  function customForm(cur, after) {
    const c = cur || { name: '', pattern: 'hpush', kind: 'none', perSide: false, care: [], steps: '' };
    const select = (name, value) => h('select', { name }, Object.entries(OPTIONS[name]).map(([v, label]) => h('option', { value: v, selected: v === value }, label)));
    const form = h('form', { onsubmit: ev => {
      ev.preventDefault();
      const f = new FormData(form);
      if (!f.get('name').trim()) return toast('Escribe el nombre del ejercicio.');
      const next = Store.cleanCustom({ id: cur ? cur.id : 'c' + Date.now().toString(36), name: f.get('name'), pattern: cur ? cur.pattern : f.get('pattern'), kind: f.get('kind'), perSide: f.has('perSide'), care: f.getAll('care'), steps: f.get('steps') });
      if (cur) state.custom[state.custom.indexOf(cur)] = next; else state.custom.push(next);
      reindex(); save(); $('dialog').close(); render(); toast('Ejercicio guardado');
      if (after) after(next.id);
    } },
      h('label', { class: 'field' }, 'Nombre', h('input', { name: 'name', maxlength: 60, value: c.name, autocomplete: 'off' })),
      cur ? h('p', { class: 'soft small' }, `Tipo: ${OPTIONS.pattern[c.pattern]}`) : h('label', { class: 'field' }, 'Tipo de movimiento', select('pattern', c.pattern)),
      h('label', { class: 'field' }, 'Equipo', select('kind', c.kind)),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', name: 'perSide', checked: c.perSide }), 'Se hace un lado a la vez'),
      h('fieldset', null, h('legend', null, 'Zonas que carga'), chips('care', true, c.care)),
      h('label', { class: 'field' }, 'Pasos (uno por línea, opcional)', h('textarea', { name: 'steps', rows: 4, maxlength: 2000 }, c.steps)),
      h('div', { class: 'actions' }, h('button', { class: 'primary' }, 'Guardar ejercicio'),
        cur && h('button', { type: 'button', onclick: () => {
          const inPlan = state.plan && state.plan.days.some(d => d.items.some(i => i.id === cur.id));
          if (inPlan) return toast('Está en tu plan. Quítalo de ahí antes de borrarlo.');
          if (!confirm(`¿Borrar «${cur.name}»? Lo que ya entrenaste se conserva.`)) return;
          cur.archived = true; reindex(); save(); $('dialog').close(); render();
        } }, 'Borrar')));
    openDialog(h('h2', null, cur ? 'Editar ejercicio' : 'Nuevo ejercicio'), form);
  }

  let editing = null; // index of the plan day being edited
  function viewPlan() {
    const p = state.profile, plan = state.plan, week = currentWeek(), info = Engine.weekInfo(week, p.level), next = nextDay(), done = blockDone();
    const mob = (title, ids) => ids.length > 0 && h('div', { class: 'mob small' }, h('span', { class: 'soft' }, title + ' '),
      ids.map(id => h('button', { type: 'button', class: 'link small', onclick: () => showExercise(id) }, INDEX.get(id).name)));

    const paired = plan.days.map(d => state.supersets ? Engine.pairUp(d.items, INDEX, p.goal) : d.items);
    const mateName = (n, id) => { const it = paired[n].find(x => x.id === id), m = Engine.mateOf(paired[n], it); return m && INDEX.get(m.id).name; };
    const minutes = (d, n) => Math.round(Engine.dayMinutes({ ...d, items: [] }, INDEX) + Engine.itemsMinutes(paired[n], INDEX) - 1e-6);
    const days = plan.days.map((d, n) => h('details', { class: 'day', open: editing == null ? n === next : n === editing },
      h('summary', null, `Día ${n + 1}: ${d.name}`, h('span', { class: 'soft small' }, `${minutes(d, n)} min${n === next && !done ? ', sigue este' : ''}`)),
      h('div', { class: 'day-body' },
        mob(`Calentamiento (${Engine.WARMUP_MIN} min):`, d.warmup),
        d.items.map((it, i) => {
          const ex = INDEX.get(it.id);
          if (editing === n) return editRow(d, it, i);
          return h('div', { class: 'ex' }, thumb(ex, () => showExercise(ex.id)),
            h('div', null, h('button', { type: 'button', class: 'link name', style: 'padding:0;text-align:left;min-height:28px', onclick: () => showExercise(ex.id) }, ex.name), h('div', { class: 'dose soft small' }, dose(it, week)), mateName(n, it.id) && h('div', { class: 'soft small' }, `Superserie con ${mateName(n, it.id)}`)),
            h('button', { type: 'button', 'aria-label': 'Cambiar ' + ex.name, onclick: () => showSwap(n, i) }, 'Cambiar'));
        }),
        mob(`Estiramiento (${Engine.COOLDOWN_MIN} min):`, d.cooldown),
        h('div', { class: 'actions' }, h('button', { type: 'button', class: n === next ? 'primary' : '', onclick: () => startSession(n) }, state.session && state.session.day === n ? 'Continuar entrenamiento' : 'Entrenar este día'),
          editing !== n && !(state.session && state.session.day === n) && h('button', { type: 'button', onclick: () => showAdjust(n) }, 'Ajustar por hoy'),
          editing === n && h('button', { type: 'button', onclick: () => showAdd(d) }, 'Agregar ejercicio'),
          h('button', { type: 'button', onclick: () => { editing = editing === n ? null : n; render(); if (editing == null) openDay(n); } }, editing === n ? 'Terminar edición' : 'Editar día')))));
    const off = daysOff();

    const v = Engine.weeklyVolume(plan, INDEX);
    const target = p.level === 1 ? 6 : 10;
    return [
      h('h1', null, `Semana ${week} de ${E_WEEKS}`),
      h('p', { class: 'soft' }, [OPTIONS.goal[p.goal], OPTIONS.level[p.level], `${p.days} días`, `hasta ${p.minutes} min`].join(', ')),
      done
        ? h('div', { class: 'notice' }, h('p', null, h('strong', null, 'Bloque completado. '), 'La app puede preparar el siguiente según cómo te fue. Tus pesos anteriores se conservan.'),
          h('button', { type: 'button', class: 'primary', onclick: showNextBlock }, 'Ver mi siguiente bloque'))
        : h('div', { class: 'notice' }, h('p', null, h('strong', null, info.deload ? 'Semana de descarga. ' : `Esfuerzo: deja ${info.rir} repeticiones en reserva. `),
          info.deload ? 'Una serie menos y cerca de 10 % menos peso para recuperarte.' : `Termina cada serie cuando sientas que podrías hacer solo ${info.rir} más con buena técnica.`)),
      !done && todayNote(), !done && missedNote(),
      off >= 14 && h('div', { class: 'notice' }, h('p', null, h('strong', null, `Llevas ${off} días sin entrenar. `), 'La app bajará los pesos sugeridos para que retomes poco a poco.'),
        week > 1 && !done && h('button', { type: 'button', onclick: () => {
          if (!confirm('El plan vuelve a la semana 1 con los mismos ejercicios. El historial se conserva. ¿Continuar?')) return;
          // Workouts are counted by plan id, so a new id restarts the block.
          state.plan.id = `${Date.now()}`; state.session = null; stopTimer(); save(); go('plan');
        } }, 'Volver a la semana 1')),
      Store.backupDue(state, Date.now()) && h('div', { class: 'notice' }, h('p', null, h('strong', null, 'Guarda un respaldo. '), 'Tienes entrenamientos que solo existen en este dispositivo.'),
        h('div', { class: 'actions', style: 'margin:0' }, h('button', { type: 'button', onclick: saveBackup }, 'Guardar respaldo'),
          h('button', { type: 'button', onclick: () => { state.backup.snooze = new Date(Date.now() + 7 * 86400000).toISOString(); save(); render(); } }, 'Recordar en una semana'))),
      p.level === 1 && p.days >= 5 && h('p', { class: 'small', style: 'color:var(--warn)' }, 'Para empezar, 3 días suelen bastar y dejan más tiempo de recuperación.'),
      plan.days.some(d => Engine.isSparse(d, p, INDEX)) && h('p', { class: 'small', style: 'color:var(--warn)' }, 'Con tu equipo, nivel y zonas a cuidar hay pocos ejercicios disponibles. Unas bandas o mancuernas ampliarían mucho las opciones.'),
      listCredit(), ...days,
      h('div', { class: 'actions' },
        h('button', { type: 'button', onclick: () => {
          const pending = planLogs().length || state.session;
          if (!pending || confirm('Se creará una rutina con otros ejercicios y volverás a la semana 1. El historial se conserva. ¿Continuar?')) createPlan(p);
        } }, 'Generar otra variante'),
        h('button', { type: 'button', onclick: printPlan }, 'Imprimir o guardar PDF')),
      supersetToggle(), weekdayPicker(),
      h('h2', null, 'Series por músculo a la semana'),
      h('p', { class: 'soft small' }, `Los ejercicios que trabajan el músculo de forma secundaria cuentan media serie. Referencia para tu nivel: unas ${target} o más si quieres desarrollarlo; con menos también se mantiene.`),
      h('div', { class: 'scroll' }, h('table', null, h('thead', null, h('tr', null, h('th', null, 'Músculo'), h('th', { class: 'num' }, 'Series'), h('th', null, ''))),
        h('tbody', null, Engine.MUSCLE_LIST.map(m => h('tr', null, h('td', null, m), h('td', { class: 'num' }, fmt(v[m])), h('td', { class: 'soft small' }, v[m] === 0 ? 'Sin trabajo directo' : v[m] < target ? 'Por debajo de la referencia' : 'En la referencia')))))) 
    ];
  }

  // ---------- training days ----------
  function todayNote() {
    if (!state.weekdays.length || state.session) return null;
    const now = new Date(), did = trainedOn().has(dayKey(now)), name = state.plan.days[nextDay()].name;
    let ahead = did ? 1 : 0;
    while (ahead < 15 && !plannedOn(new Date(now.getFullYear(), now.getMonth(), now.getDate() + ahead))) ahead++;
    const when = ahead === 0 ? 'Hoy te toca' : `Próximo entrenamiento, ${ahead === 1 ? 'mañana' : ahead >= 7 ? `el ${DAY_NAME[(now.getDay() + ahead) % 7]} de la próxima semana` : 'el ' + DAY_NAME[(now.getDay() + ahead) % 7]}`;
    return h('p', null, h('strong', null, `${when}: `), `${name}.`);
  }
  // Moving or skipping a missed day changes the current week only.
  const daysOfWeek = t => state.shift && state.shift.week === Engine.weekStart(t) ? state.shift.days : state.weekdays;
  const plannedOn = d => daysOfWeek(d.getTime()).includes(d.getDay());
  const listDays = ds => ds.map(d => 'el ' + DAY_NAME[d]).join(' y ').replace(/ y (?=.* y )/g, ', ');
  function missedNote() {
    if (!state.weekdays.length || state.session) return null;
    const now = Date.now(), week = Engine.weekStart(now), planned = daysOfWeek(now), today = new Date(now).getDay();
    // Days before the plan or the choice of days existed were not missed.
    const since = Math.max(state.weekdaysAt ? Date.parse(state.weekdaysAt) : 0, Number(state.plan.id) || 0);
    const trained = [...new Set(state.logs.filter(l => Date.parse(l.at) >= week).map(l => new Date(l.at).getDay()))];
    const c = Engine.catchUp({ planned, trained, today, from: since > week ? new Date(since).getDay() : 1 });
    if (!c.missed.length || !c.extra.length) return null;
    const keep = planned.filter(d => !c.missed.includes(d)), set = (days, msg) => () => { state.shift = { week, days }; save(); render(); toast(msg); };
    const to = c.extra.map(d => d === today ? 'hoy' : 'el ' + DAY_NAME[d]).join(' y ');
    return h('div', { class: 'notice' }, h('p', null, h('strong', null, `${c.missed.length > 1 ? 'Te faltaron' : 'Te faltó'} ${listDays(c.missed)}. `), `Puedes recuperarlo ${to}${c.extra.length < c.missed.length ? '; lo demás ya no cabe esta semana' : ''}.`,
      c.tight ? ' Quedaría pegado a otro entrenamiento: si llegas cansado, déjalo pasar.' : ' Así te queda al menos un día de descanso en medio.'),
      h('div', { class: 'actions', style: 'margin:0' }, h('button', { type: 'button', onclick: set([...keep, ...c.extra], 'Semana acomodada') }, 'Mover'),
        h('button', { type: 'button', onclick: set(keep, 'De acuerdo, sigues en tu próximo día') }, 'Dejarlo pasar')));
  }

  function supersetToggle() {
    const p = state.profile, saved = state.plan.days.map(d => Engine.itemsMinutes(d.items, INDEX) - Engine.itemsMinutes(Engine.pairUp(d.items, INDEX, p.goal), INDEX)), best = Math.round(Math.max(...saved));
    return h('section', null, h('h2', null, 'Superseries'),
      best < 1 && !state.supersets ? h('p', { class: 'soft small' }, 'En esta rutina no hay ejercicios que convenga juntar.')
        : h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: state.supersets, onchange: e => { state.supersets = e.target.checked; save(); const y = scrollY; render(); scrollTo(0, y); } }),
          h('span', null, 'Alternar dos ejercicios de músculos distintos', h('span', { class: 'soft small', style: 'display:block' }, `Haces una serie de cada uno y descansas después. Ahorra hasta ${best} min por día. La sentadilla y el peso muerto van siempre solos.`))));
  }

  // One workout only: less time, a sore zone or supersets. The plan stays as it is.
  function showAdjust(n) {
    const day = state.plan.days[n], p = state.profile, opts = { minutes: 0, zones: [], pair: state.supersets };
    const usual = Engine.dayMinutes(day, INDEX), name = id => INDEX.get(id).name;
    const out = h('div', { 'aria-live': 'polite' }), start = h('button', { type: 'button', class: 'primary', onclick: () => { $('dialog').close(); startSession(n, Engine.adjustDay(day, opts, p, DB, INDEX)); } }, 'Empezar');
    const draw = () => {
      const a = Engine.adjustDay(day, opts, p, DB, INDEX);
      start.disabled = !a.items.length;
      out.replaceChildren(...[h('h3', { style: 'margin-top:16px' }, a.items.length ? `Así queda: ${a.minutes} min` : 'Hoy es mejor descansar'),
        !a.items.length && h('p', null, 'No queda ningún ejercicio de este día que no cargue esas zonas.'),
        h('ul', null, a.items.map(i => { const m = Engine.mateOf(a.items, i); return h('li', null, `${name(i.id)}, ${i.sets === 1 ? '1 serie' : i.sets + ' series'}`, m && h('span', { class: 'soft small' }, ` (superserie con ${name(m.id)})`)); })),
        a.changes.length > 0 && h('p', { class: 'small' }, a.changes.map(c => c.to ? `${name(c.id)} cambia por ${name(c.to)}.` : `${name(c.id)} se quita.`).join(' ')),
        a.dropped.length > 0 && h('p', { class: 'soft small' }, `Hoy no entran: ${a.dropped.map(name).join(', ')}.`),
        opts.minutes > 0 && a.items.length > 0 && h('p', { class: 'soft small' }, 'Con calentamiento corto y sin estiramiento guiado.'),
        opts.zones.length > 0 && h('p', { class: 'small', style: 'color:var(--warn)' }, 'Si el dolor es fuerte, apareció de golpe o empeora al moverte, no entrenes esa zona y consulta a un profesional.')].filter(Boolean));
    };
    const chip = (type, label, checked, onchange) => h('label', { class: 'chip' }, h('input', { type, name: 'adjust-' + type, checked, onchange }), h('span', null, label));
    draw();
    openDialog(h('h2', null, 'Ajustar por hoy'), h('p', { class: 'soft small' }, `${day.name}. Tu plan no cambia.`),
      h('fieldset', null, h('legend', null, '¿Cuánto tiempo tienes?'), h('div', { class: 'chips' }, [0, 30, 20].filter(m => !m || m < usual).map(m => chip('radio', m ? `${m} min` : 'El de siempre', !m, () => { opts.minutes = m; draw(); })))),
      h('fieldset', null, h('legend', null, '¿Te molesta algo?'), h('div', { class: 'chips' }, Object.entries(OPTIONS.care).filter(([z]) => !p.care.includes(z)).map(([z, label]) => chip('checkbox', label, false, e => { opts.zones = e.target.checked ? [...opts.zones, z] : opts.zones.filter(x => x !== z); draw(); })))),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: opts.pair, onchange: e => { opts.pair = e.target.checked; draw(); } }), 'Con superseries, para terminar antes'),
      out, start);
  }

  function weekdayPicker() {
    const want = state.plan.days.length, note = h('p', { class: 'soft small', 'aria-live': 'polite' });
    const paint = () => { const n = state.weekdays.length; note.textContent = !n ? `Tu rutina tiene ${want} días. Elige cuáles y los verás en el calendario de Progreso.` : n === want ? 'Los verás en el calendario de Progreso.' : `Elegiste ${n} y tu rutina tiene ${want} días.`; };
    paint();
    return h('section', null, h('h2', null, 'Tus días de entrenamiento'), h('div', { class: 'chips' }, WEEK.map(d => h('label', { class: 'chip' },
      h('input', { type: 'checkbox', checked: state.weekdays.includes(d), 'aria-label': DAY_NAME[d], onchange: e => {
        state.weekdays = e.target.checked ? [...state.weekdays, d] : state.weekdays.filter(x => x !== d);
        state.weekdaysAt = new Date().toISOString(); state.shift = null; save(); paint();
      } }), h('span', null, DAY_NAME[d].slice(0, 3))))), note, reminder());
  }

  // The app cannot send notices by itself, but the phone's calendar can.
  function reminder() {
    const r = state.remind, choices = { 0: 'A la hora', 15: '15 min antes', 30: '30 min antes', 60: '1 hora antes', 120: '2 horas antes' };
    return h('details', { class: 'small' }, h('summary', null, 'Recordatorios en mi calendario'),
      h('p', { class: 'soft', style: 'margin-top:8px' }, 'Crea un archivo con tus días que se repite cada semana; tu calendario te avisa. En el iPhone guárdalo en Archivos, tócalo y elige «Agregar todos».'),
      h('div', { class: 'edit-fields' }, h('label', null, 'Hora', h('input', { type: 'time', value: r.time, onchange: e => { if (e.target.value) { r.time = e.target.value; save(); } } })),
        h('label', null, 'Avisarme', h('select', { onchange: e => { r.before = +e.target.value; save(); } }, Object.entries(choices).map(([v, label]) => h('option', { value: v, selected: +v === r.before }, label))))),
      h('div', { class: 'actions' }, h('button', { type: 'button', onclick: async () => {
        if (!state.weekdays.length) return toast('Elige primero tus días.');
        const minutes = Math.max(...state.plan.days.map(d => Engine.dayMinutes(d, INDEX)));
        const text = Engine.calendarFile({ weekdays: state.weekdays, ...r, minutes, now: new Date(), url: location.protocol === 'https:' ? location.origin + location.pathname : '' });
        if (await giveFile(new File([text], 'rutina-dias.ics', { type: 'text/calendar' }))) toast('Archivo creado: ábrelo para agregarlo a tu calendario.');
      } }, 'Crear archivo de calendario')),
      h('p', { class: 'soft' }, 'Si después cambias tus días, borra el evento «Entrenar» y crea otro archivo.'));
  }

  // ---------- next block ----------
  function showNextBlock() {
    const plan = state.plan, b = Engine.nextBlock(plan, state.logs, state.profile, DB, INDEX), own = planLogs();
    const name = id => INDEX.get(id).name, uniq = kinds => [...new Map(b.changes.filter(c => kinds.includes(c.kind) && !c.to).map(c => [c.id, c])).values()];
    const swaps = b.changes.filter(c => c.to), up = uniq(['up']), keep = uniq(['keep', 'stuck', 'skipped']);
    const times = own.map(l => Date.parse(l.at)), weeks = Math.max(1, Math.round((Math.max(...times) - Math.min(...times)) / (7 * 86400000)));
    const block = (title, list) => list.length > 0 && h('div', null, h('h3', { style: 'margin-top:14px' }, title), h('ul', null, list));
    openDialog(h('h2', null, 'Tu siguiente bloque'),
      h('p', { class: 'soft small' }, `Según tus ${own.length} entrenamientos de este bloque.`),
      block('Cambian', swaps.map(c => h('li', null, `${name(c.id)} pasa a ${name(c.to)}, ${c.kind === 'stuck' ? 'porque dejó de avanzar' : 'porque no lo hiciste'}`))),
      block('Siguen, porque mejoraste', up.map(c => h('li', null, `${name(c.id)}: ${c.gain >= 1 ? c.gain : 1} % más que al empezar`))),
      block('Siguen igual', keep.map(c => h('li', null, name(c.id)))),
      h('p', { style: 'margin-top:14px' }, b.hard ? 'Llegaste al límite en más de la mitad de las series, así que no agrego más.' : b.added ? `Agrego ${b.added === 1 ? '1 serie' : `${b.added} series`} a la semana en los ejercicios principales.` : 'Las series se quedan como están: ya llenan tu tiempo o son suficientes para tu nivel.'),
      weeks > 6 && h('p', { class: 'soft' }, `Este bloque te tomó ${weeks} semanas. Si te cuesta cumplir los días, puedes elegir menos en Perfil.`),
      h('button', { type: 'button', class: 'primary', onclick: () => {
        if (state.session && !confirm('Hay un entrenamiento sin terminar y se descartará. ¿Continuar?')) return;
        state.plan = { ...plan, id: `${Date.now()}`, days: b.days }; state.session = null; editing = null;
        stopTimer(); save(); $('dialog').close(); go('plan'); toast('Nuevo bloque listo');
      } }, 'Empezar este bloque'));
  }

  const openDay = n => { const d = document.querySelectorAll('details.day')[n]; if (d) d.open = true; };

  function editRow(day, it, i) {
    const ex = INDEX.get(it.id);
    const redraw = msg => { save(); render(); if (msg) toast(msg); };
    const move = d => { day.items.splice(i, 1); day.items.splice(i + d, 0, it); redraw(); };
    const field = (key, label, min, max) => h('label', null, label, h('input', { type: 'number', min, max, inputmode: 'numeric', value: it[key], 'aria-label': `${label}, ${ex.name}`, onchange: e => {
      it[key] = Math.max(min, Math.round(num(e.target.value, max)));
      if (!it.work && it.lo > it.hi) { if (key === 'lo') it.hi = it.lo; else it.lo = it.hi; }
      redraw();
    } }));
    return h('div', { class: 'edit' }, h('div', { class: 'name' }, ex.name),
      h('div', { class: 'edit-fields' }, field('sets', 'Series', 1, 10),
        it.work ? field('work', 'Segundos', 10, 3600) : [field('lo', 'Reps mín.', 1, 50), field('hi', 'Reps máx.', 1, 50)], field('rest', 'Descanso (s)', 0, 600)),
      h('div', { class: 'edit-fields' },
        h('button', { type: 'button', disabled: i === 0, 'aria-label': 'Subir ' + ex.name, onclick: () => move(-1) }, 'Subir'),
        h('button', { type: 'button', disabled: i === day.items.length - 1, 'aria-label': 'Bajar ' + ex.name, onclick: () => move(1) }, 'Bajar'),
        h('button', { type: 'button', 'aria-label': 'Quitar ' + ex.name, onclick: () => {
          if (day.items.length === 1) return toast('El día necesita al menos un ejercicio.');
          day.items.splice(i, 1); redraw('Ejercicio quitado');
        } }, 'Quitar')));
  }

  const plainText = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  function showAdd(day) {
    const add = id => { day.items.push(Engine.itemFor(INDEX.get(id), state.profile)); save(); $('dialog').close(); render(); toast('Ejercicio agregado al final'); };
    const pool = DB.filter(e => OPTIONS.pattern[e.pattern] && Engine.allowed(e, state.profile) && !day.items.some(i => i.id === e.id));
    const list = h('div');
    const draw = q => {
      const hits = pool.filter(e => plainText(e.name + ' ' + OPTIONS.pattern[e.pattern]).includes(plainText(q)));
      list.replaceChildren(...hits.map(e => h('div', { class: 'ex' }, thumb(e), h('div', null, h('div', { class: 'name' }, e.name), h('div', { class: 'soft small' }, OPTIONS.pattern[e.pattern])),
        h('button', { type: 'button', 'aria-label': 'Agregar ' + e.name, onclick: () => add(e.id) }, 'Agregar'))));
      if (!hits.length) list.append(h('p', { class: 'soft' }, 'Nada coincide con tu búsqueda, equipo y nivel.'));
    };
    draw('');
    openDialog(h('h2', null, 'Agregar ejercicio'), h('label', { class: 'field' }, 'Buscar por nombre o tipo', h('input', { type: 'search', oninput: e => draw(e.target.value) })),
      h('button', { type: 'button', onclick: () => customForm(null, add) }, 'Crear uno propio'), listCredit(), list);
  }

  function printPlan() {
    document.querySelectorAll('details.day').forEach(d => { d.open = true; });
    print();
  }

  // ---------- dialogs ----------
  function openDialog(...kids) {
    $('dialog').replaceChildren(...kids.filter(Boolean), h('div', { class: 'actions', style: 'margin-bottom:0' }, h('button', { type: 'button', onclick: () => $('dialog').close() }, 'Cerrar')));
    if (!$('dialog').open) $('dialog').showModal();
    // Focus the title: focusing the last button would scroll past the animation.
    const title = $('dialog').querySelector('h2');
    if (!title) return;
    title.tabIndex = -1; title.focus(); $('dialog').scrollTop = 0;
  }
  function showExercise(id) {
    const ex = INDEX.get(id);
    openDialog(h('h2', null, ex.name), ex.en && h('p', { class: 'soft small' }, ex.en), drawing(ex),
      ex.steps.length ? h('ol', null, ex.steps.map(s => h('li', null, s))) : h('p', { class: 'soft' }, 'Este ejercicio no tiene pasos escritos.'),
      doubtful(ex) && h('p', { class: 'notice' }, 'Las instrucciones de este ejercicio no son claras y no tiene dibujo. Es mejor cambiarlo por otro.'),
      state.notes[id] && h('p', null, h('strong', null, 'Tu nota: '), state.notes[id]));
  }
  function chooser(curId, takenIds, extra, onPick) {
    // The current one may no longer be offered (doubtful steps), but it still has to be replaceable.
    const alts = Engine.alternatives([...DB.filter(e => e.id !== curId), INDEX.get(curId)], curId, state.profile, takenIds);
    openDialog(h('h2', null, 'Cambiar ' + INDEX.get(curId).name), alts.length > 0 && extra,
      h('p', { class: 'soft small' }, alts.length ? 'Opciones para un trabajo parecido, con tu equipo y nivel.' : 'No hay otra opción con tu equipo, nivel y zonas a cuidar. Puedes ampliarlos en Perfil.'), alts.length > 0 && listCredit(),
      ...alts.map(ex => h('div', { class: 'ex' }, thumb(ex), h('div', { class: 'name' }, ex.name),
        h('button', { type: 'button', 'aria-label': 'Elegir ' + ex.name, onclick: () => { onPick(ex); $('dialog').close(); render(); toast('Ejercicio cambiado'); } }, 'Elegir'))));
  }
  function showSwap(dayN, itemN) {
    const day = state.plan.days[dayN], cur = day.items[itemN];
    chooser(cur.id, day.items.map(i => i.id), null, ex => {
      day.items[itemN] = Engine.itemFor(ex, state.profile, cur.sets); save();
      setTimeout(() => openDay(dayN));
    });
  }
  // Swap during a workout: finished sets stay with the old exercise, pending ones move to the new.
  function showSessionSwap(n) {
    const s = state.session, cur = s.items[n], pending = cur.log.filter(x => !x.done).length;
    if (!pending) return toast('Ya terminaste las series de este ejercicio.');
    const both = h('input', { type: 'checkbox' });
    chooser(cur.id, s.items.map(i => i.id), h('label', { class: 'check' }, both, 'Cambiarlo también en el plan'), ex => {
      const it = Engine.itemFor(ex, state.profile, cur.work ? 0 : cur.sets);
      const fresh = { ...it, log: buildLog(it, it.work ? it.sets : pending, s.week) };
      const done = cur.log.filter(x => x.done);
      s.items.splice(n, 1, ...(done.length ? [{ ...cur, pair: 0, log: done }] : []), { ...fresh, pair: cur.pair || 0 });
      if (done.length) s.at++;
      stopTimer();
      if (both.checked) {
        const items = state.plan.days[s.day].items, at = items.findIndex(i => i.id === cur.id);
        if (at >= 0 && !items.some(i => i.id === ex.id)) items[at] = it;
      }
      save();
    });
  }

  // ---------- training ----------
  function startSession(n, adjusted) {
    if (state.session) {
      if (state.session.day === n && !adjusted) return go('session');
      if (!confirm('Hay otro entrenamiento sin terminar y se descartará. ¿Continuar?')) return;
    }
    const week = currentWeek(), base = state.plan.days[n], { rir } = Engine.weekInfo(week, state.profile.level);
    const day = { ...base, ...(adjusted || { items: state.supersets ? Engine.pairUp(base.items, INDEX, state.profile.goal) : base.items }) };
    state.session = {
      day: n, week, name: day.name, note: '', at: 0, warm: [...day.warmup], cool: [...day.cooldown],
      // After a long break the first workout stays well away from failure.
      rir: daysOff() >= 14 ? Math.max(3, rir) : rir,
      items: day.items.map(it => ({ ...it, log: buildLog(it, Engine.setsFor(it, week), week) }))
    };
    calMonth = 0; stopTimer(); save(); go('session');
    // Ask the browser not to evict the training log when storage is low.
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  }

  function tipFor(it, week) {
    const ex = INDEX.get(it.id), s = suggestFor(it, week);
    if (!s) return null;
    const w = s.weight ? kg(s.weight) : '';
    return {
      first: Engine.isLoaded(ex) ? 'Primera vez: elige un peso que controles en todo el rango.' : 'Primera vez: busca buena técnica.',
      up: `Sube a ${w}: completaste el rango la última vez.`,
      easy: `Sube a ${w}: la última vez te resultó fácil.`,
      reps: `${w ? w + ', b' : 'B'}usca ${s.reps} repeticiones.`,
      hold: `${w ? 'Repite ' + w : 'Repite lo de la última vez'}: llegaste al límite. Busca hacerlo con más soltura.`,
      bridge: `${w}, busca ${s.reps} repeticiones: el siguiente peso que tienes es ${kg(s.next || 0)} y el salto es grande.`,
      max: `${w} es tu peso más alto: busca ${s.reps} repeticiones o baja más lento.`,
      down: `Baja a ${w} para volver al rango.`,
      back: w ? `Retoma con ${w}, menos que antes de la pausa.` : 'Retoma con pocas repeticiones después de la pausa.',
      harder: 'Ya completas el rango: baja más lento o cambia a una variante más difícil.',
      deload: w ? `Descarga: ${w}.` : 'Descarga: quédate en la parte baja del rango.'
    }[s.kind];
  }

  // What to put on the bar, or the closest weight when the typed one cannot be built.
  function loadHint(ex, w) {
    const kind = Engine.loadKind(ex), k = kit();
    if (!w || kind === 'stack' || !Engine.isLoaded(ex)) return '';
    const loads = Engine.loadsFor(ex, k);
    if (!loads.some(x => Math.abs(x - w) < 0.01)) {
      const under = loads.filter(x => x < w).pop(), over = loads.find(x => x > w);
      return `Con tus pesos no se arma ${kg(w)}. Lo más cercano: ${[under, over].filter(Boolean).map(kg).join(' o ')}.`;
    }
    if (kind !== 'bb') return '';
    const plates = Engine.platesFor(w, k);
    return plates.length ? `Por lado: ${plates.map(fmt).join(' + ')} ${k.unit}` : 'Solo la barra, sin discos.';
  }

  const EFFORT = { 1: 'Fácil', 2: 'Bien', 3: 'Al límite' };
  const hasWeight = ex => Engine.isLoaded(ex) || ex.pattern === 'vpull';

  // One step at a time: warm-up, exercises, stretches and the final summary.
  const WARM_SEC = 60, COOL_SEC = 45;
  const stepsOf = s => [...s.warm.map(id => ({ kind: 'warm', id })), ...s.items.map((it, n) => ({ kind: 'item', id: it.id, it, n })), ...s.cool.map(id => ({ kind: 'cool', id })), { kind: 'end' }];
  const KIND = { warm: 'Calentamiento', item: 'Ejercicio', cool: 'Estiramiento' };
  function goStep(i) {
    const s = state.session, steps = stepsOf(s), from = steps[s.at];
    // Leaving a guided countdown stops it; the rest between sets keeps running.
    if (timerKind !== 'rest' || (from && from.it && from.it.work)) stopTimer();
    s.at = Math.max(0, Math.min(steps.length - 1, i)); save(); go('session');
  }

  function viewSession() {
    const s = state.session, steps = stepsOf(s), at = s.at = Math.min(s.at, steps.length - 1), cur = steps[at], next = steps[at + 1];
    const same = steps.filter(x => x.kind === cur.kind), finished = x => x.it && x.it.log.every(y => y.done);
    const back = at > 0 && h('button', { type: 'button', onclick: () => goStep(at - 1) }, 'Anterior');
    const nextName = next && (next.kind === 'end' ? 'Terminar' : next.kind !== cur.kind ? { warm: 'Ir a calentar', item: 'Empezar ejercicios', cool: 'Ir a estirar' }[next.kind] : 'Siguiente');
    const head = [
      h('div', { class: 'step-head' }, h('h1', null, s.name), h('button', { type: 'button', class: 'link small', onclick: showSteps }, 'Ver todo')),
      h('div', { class: 'steps', 'aria-hidden': 'true' }, steps.slice(0, -1).map((x, i) => h('i', { class: i === at ? 'here' : (x.it ? finished(x) : i < at) ? 'done' : null }))),
      cur.kind !== 'end' && h('p', { class: 'soft small' }, `${KIND[cur.kind]} ${same.indexOf(cur) + 1} de ${same.length}${cur.kind === 'item' ? `, deja ${s.rir} repeticiones en reserva` : ''}`)
    ];
    const body = cur.kind === 'end' ? endStep(s, back) : cur.kind === 'item' ? itemStep(s, cur, back, nextName) : mobStep(cur, back, nextName);
    return [...head, ...body];
  }

  function showSteps() {
    const s = state.session, steps = stepsOf(s);
    openDialog(h('h2', null, s.name), h('div', { class: 'jump' }, steps.map((x, i) => {
      const sub = x.kind === 'item' ? `${x.it.log.filter(y => y.done).length} de ${x.it.log.length} series` : x.kind === 'end' ? '' : KIND[x.kind];
      return h('button', { type: 'button', 'aria-current': i === s.at ? 'step' : null, onclick: () => { $('dialog').close(); goStep(i); } }, h('span', null, x.kind === 'end' ? 'Terminar y guardar' : INDEX.get(x.id).name), h('span', { class: 'soft small' }, sub));
    })));
  }

  function mobStep(cur, back, nextName) {
    const ex = INDEX.get(cur.id), sec = cur.kind === 'warm' ? WARM_SEC : COOL_SEC, s = state.session, at = s.at;
    const start = h('button', { type: 'button', class: 'primary', onclick: () => {
      countdown(KIND[cur.kind], sec, () => { if (state.session === s && s.at === at && view === 'session') { start.replaceWith(ahead); ahead.focus(); } }, { stop: true });
    } }, `Empezar ${clock(sec)}`);
    const ahead = h('button', { type: 'button', class: 'primary', onclick: () => goStep(at + 1) }, nextName);
    const after = stepsOf(s).findIndex((x, i) => i > at && x.kind !== cur.kind);
    return [
      h('section', { class: 'set-ex' }, h('h3', null, ex.name),
        h('p', { class: 'soft small' }, `${cur.kind === 'warm' ? 'Muévete despacio y sin rebotes' : 'Mantén la posición sin que duela y respira'}, ${sec} segundos${ex.perSide ? ', la mitad por cada lado' : ''}.`),
        drawing(ex), !Figures.has(ex.id) && ex.steps.length > 0 && h('ol', null, ex.steps.map(x => h('li', null, x))),
        h('div', { class: 'links' }, h('button', { type: 'button', class: 'link small', onclick: () => showExercise(ex.id) }, 'Ver técnica'),
          h('button', { type: 'button', class: 'link small', onclick: () => goStep(after) }, cur.kind === 'warm' ? 'Saltar calentamiento' : 'Saltar estiramiento'))),
      h('div', { class: 'bar' }, back, start, h('button', { type: 'button', 'aria-label': `Saltar ${ex.name}`, onclick: () => goStep(at + 1) }, 'Saltar'))
    ];
  }

  // Work and rest in turns for timed exercises, until the last set.
  function runWork(it) {
    const s = state.session, pending = () => state.session === s && s.items.includes(it) && it.log.find(x => !x.done);
    const refresh = () => { if (view === 'session') render(); };
    const work = () => {
      const set = pending();
      if (!set) return;
      countdown('Trabaja', it.work, () => {
        set.done = true; save(); refresh();
        if (pending()) { if (it.rest) countdown('Descanso', it.rest, work, { stop: true }); else work(); } else toast('Ejercicio completado');
      }, { stop: true, skip: false });
    };
    countdown('Prepárate', 5, work, { stop: true });
  }

  // Buttons to rate one finished set.
  function effortRow(set, i, label) {
    const row = h('div', { class: 'effort', role: 'group', 'aria-label': label || `Esfuerzo de la serie ${i + 1}` },
      Object.entries(EFFORT).map(([v, text]) => h('button', { type: 'button', 'aria-pressed': String(set.e === +v), onclick: e => {
        set.e = set.e === +v ? 0 : +v; save();
        row.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget && set.e === +v)));
      } }, text)));
    return row;
  }

  function itemStep(s, cur, back, nextName) {
    const it = cur.it, n = cur.n, unit = state.profile.unit, ex = INDEX.get(it.id), at = s.at;
    const hint = h('div', { class: 'soft small', 'aria-live': 'polite' }), ramp = h('div');
    // Approach sets go only before the first heavy exercise of the day.
    const heavy = s.items.findIndex(x => { const e = INDEX.get(x.id); return Engine.isLoaded(e) && Engine.isCompound(e); }) === n;
    const pending = () => it.log.find(x => !x.done);
    const paintHint = () => {
      const set = pending() || it.log[it.log.length - 1];
      hint.textContent = loadHint(ex, set.w);
      ramp.replaceChildren();
      if (!heavy || it.log.some(x => x.done)) return;
      const list = Engine.rampUp(ex, set.w, kit());
      if (list.length) ramp.append(h('div', { class: 'ramp small' }, h('strong', null, `Antes de tus ${kg(set.w)}, sube poco a poco:`),
        h('ul', null, list.map(x => h('li', null, `${kg(x.w)} × ${x.reps}`))), h('span', { class: 'soft' }, 'Descansa cerca de 1 minuto entre ellas. No cuentan como series.')));
      else if (!set.w) ramp.append(h('p', { class: 'ramp small' }, 'Escribe tu peso y te digo con cuáles ir subiendo antes de la primera serie.'));
    };
    const rows = it.log.map((set, i) => {
      const field = (key, label, max, step) => h('label', null, h('input', {
        type: 'number', min: 0, max, step, inputmode: 'decimal', value: set[key] || '', 'aria-label': `${label}, serie ${i + 1}`,
        oninput: e => {
          const old = set[key];
          set[key] = num(e.target.value, max);
          // Carry a new weight to the following pending sets that still had the old one.
          if (key === 'w') it.log.slice(i + 1).forEach((x, k) => {
            if (!x.done && x.w === old) { x.w = set.w; const inp = rows[i + 1 + k].querySelector('input'); if (inp) inp.value = set.w || ''; }
          });
          paintHint(); save();
        } }), label);
      const undo = h('button', { type: 'button', 'aria-label': `Deshacer la serie ${i + 1}`, onclick: () => { set.done = false; set.e = 0; stopTimer(); save(); render(); } }, 'Deshacer');
      // Effort is asked for the last finished set only, to keep the screen short.
      const last = set.done && !it.work && it.log.filter(x => x.done).pop() === set;
      const effort = last && effortRow(set, i);
      return h('div', null, h('div', { class: set.done ? 'set done' : 'set' }, h('b', null, h('span', null, 'Serie '), String(i + 1)),
        it.work ? h('span', null, clock(it.work)) : [hasWeight(ex) ? field('w', unit, 2000, 'any') : null, field('r', ex.perSide ? 'por lado' : 'reps', 999, 1)],
        set.done ? undo : h('span', { class: 'soft small pend' }, 'Pendiente')), effort);
    });
    paintHint();
    const mate = Engine.mateOf(s.items, it), count = x => x.log.filter(y => y.done).length;
    const mark = () => {
      const set = pending();
      if (!it.work && !set.r) {
        const inp = [...rows[it.log.indexOf(set)].querySelectorAll('input')].pop();
        inp.focus({ preventScroll: true }); inp.scrollIntoView({ block: 'center' });
        return toast('Escribe cuántas repeticiones hiciste.');
      }
      set.done = true;
      // Superset: the partner goes next without rest until both have the same sets; then one rest.
      const owed = mate && count(mate) < mate.log.length, now = owed && count(mate) < count(it), turn = now || (owed && (!pending() || count(mate) === count(it)));
      if (turn) s.at = s.warm.length + s.items.indexOf(mate);
      save(); render();
      if (turn) scrollTo(0, 0);
      const main = document.querySelector('.bar .primary');
      if (main) main.focus({ preventScroll: true });
      const rest = mate ? Math.max(it.rest, mate.rest) : it.rest;
      if (now) { stopTimer(); toast(`Ahora ${INDEX.get(mate.id).name}, sin descansar`); }
      else if (rest && s.items.some(x => count(x) < x.log.length)) startRest(rest); else stopTimer();
    };
    const tip = tipFor(it, s.week);
    const summary = h('summary', null), setSummary = () => { summary.textContent = state.notes[it.id] ? 'Nota: ' + state.notes[it.id] : 'Agregar nota'; };
    setSummary();
    const note = h('details', { class: 'note small' }, summary, h('textarea', { rows: 2, maxlength: 300, 'aria-label': 'Nota para ' + ex.name, placeholder: 'Por ejemplo: asiento en 4', oninput: e => {
      const v = e.target.value.trim();
      if (v) state.notes[it.id] = v; else delete state.notes[it.id];
      setSummary(); save();
    } }, state.notes[it.id] || ''));
    const set = pending(), number = it.log.indexOf(set) + 1, goal = state.goals.find(g => g.id === it.id);
    // The partner's last set was left behind when the screen changed, so its effort is asked here.
    const before = mate && mate.log.filter(x => x.done).pop();
    return [
      h('section', { class: 'set-ex' },
        h('div', { class: 'set-head' }, h('div', { class: 'grow' }, h('h3', null, ex.name), h('div', { class: 'soft small' }, dose(it, s.week)), tip && h('div', { class: 'tip small' }, tip), goal && h('div', { class: 'soft small' }, `Tu meta: ${goalText(goal)}`), hint)),
        mate && h('p', { class: 'ramp small' }, h('strong', null, `Superserie con ${INDEX.get(mate.id).name}. `), 'Una serie de cada uno y descansas después de las dos.'),
        before && !before.e && h('div', null, h('p', { class: 'soft small', style: 'margin:0 0 6px' }, `¿Cómo sentiste la última serie de ${INDEX.get(mate.id).name}?`), effortRow(before, 0, `Esfuerzo de ${INDEX.get(mate.id).name}`)),
        drawing(ex), ramp, rows,
        it.log.some(x => x.done) && !it.work && h('p', { class: 'soft small' }, 'Esfuerzo. Fácil: podías hacer 5 o más. Bien: de 1 a 4 más. Al límite: ninguna más.'),
        h('div', { class: 'links' }, h('button', { type: 'button', class: 'link small', onclick: () => showExercise(ex.id) }, 'Ver técnica'),
          h('button', { type: 'button', class: 'link small', onclick: () => showSessionSwap(n) }, 'Cambiar ejercicio'),
          it.work && set && h('button', { type: 'button', class: 'link small', onclick: mark }, 'Marcar sin cronómetro')),
        note),
      h('div', { class: 'bar' }, back,
        !set ? h('button', { type: 'button', class: 'primary', onclick: () => goStep(at + 1) }, nextName)
          : it.work ? h('button', { type: 'button', class: 'primary', onclick: () => runWork(it) }, `Empezar ${clock(it.work)}`)
            : h('button', { type: 'button', class: 'primary', onclick: mark }, `Serie ${number} lista`),
        set && h('button', { type: 'button', 'aria-label': `Saltar ${ex.name}`, onclick: () => goStep(at + 1) }, 'Saltar'))
    ];
  }

  function endStep(s, back) {
    const all = s.items.flatMap(i => i.log), left = s.items.filter(i => i.log.some(x => !x.done));
    return [
      h('h2', { style: 'margin-top:8px' }, 'Terminar entrenamiento'),
      h('p', null, `Hiciste ${all.filter(x => x.done).length} de ${all.length} series.`),
      left.length > 0 && h('div', null, h('p', { class: 'soft small' }, 'Te falta algo en estos ejercicios; toca uno para volver:'),
        h('div', { class: 'jump' }, left.map(i => h('button', { type: 'button', onclick: () => goStep(s.warm.length + s.items.indexOf(i)) }, h('span', null, INDEX.get(i.id).name), h('span', { class: 'soft small' }, `${i.log.filter(x => x.done).length} de ${i.log.length}`))))),
      h('label', { class: 'field' }, 'Comentario del entrenamiento (opcional)', h('textarea', { rows: 2, maxlength: 500, oninput: e => { s.note = e.target.value; save(); } }, s.note)),
      h('button', { type: 'button', class: 'link small', style: 'color:var(--warn);padding-left:0', onclick: () => {
        if (!confirm('Se perderán las series anotadas en este entrenamiento. ¿Descartarlo?')) return;
        state.session = null; stopTimer(); save(); go('plan');
      } }, 'Descartar entrenamiento'),
      h('div', { class: 'bar' }, back, h('button', { type: 'button', class: 'primary', onclick: finishSession }, 'Terminar y guardar'))
    ];
  }

  function finishSession() {
    const s = state.session;
    const items = s.items.map(i => ({ id: i.id, sets: i.log.filter(x => x.done) })).filter(i => i.sets.length);
    if (!items.length) return toast('Marca al menos una serie como hecha.');
    const missing = s.items.reduce((n, i) => n + i.log.filter(x => !x.done).length, 0);
    if (missing && !confirm(`Quedan ${missing} series sin marcar y no se guardarán. ¿Terminar?`)) return;
    const unit = state.profile.unit, log = { at: new Date().toISOString(), plan: state.plan.id, name: s.name, week: s.week, unit, note: s.note.trim(), items };
    const marks = items.map(i => [INDEX.get(i.id), Store.records(state.logs, i.id, unit), Store.records([log], i.id, unit)])
      .filter(([ex, old, now]) => !ex.timed && old.n && (now.weight > old.weight + 0.01 || (!now.weight && !old.weight && now.reps > old.reps)));
    const open = state.goals.filter(g => !Store.goalMark(state.logs, g, unit).done);
    state.logs.push(log);
    const met = open.filter(g => Store.goalMark(state.logs, g, unit).done);
    state.session = null; stopTimer(); save(); go('plan'); toast('Entrenamiento guardado');
    if (marks.length || met.length) openDialog(h('h2', null, met.length ? 'Meta cumplida' : marks.length === 1 ? 'Nuevo récord' : `${marks.length} récords nuevos`),
      met.length > 0 && h('ul', null, met.map(g => h('li', null, `${INDEX.get(g.id).name}: ${goalText(g)}`))),
      met.length > 0 && marks.length > 0 && h('h3', null, marks.length === 1 ? 'Nuevo récord' : 'Récords nuevos'),
      marks.length > 0 && h('ul', null, marks.map(([ex, old, now]) => h('li', null, `${ex.name}: ${now.weight ? `${kg(now.weight)} (antes ${kg(old.weight)})` : `${now.reps} repeticiones (antes ${old.reps})`}`))));
  }

  // ---------- progress ----------
  const setText = (x, unit) => (x.w ? `${fmt(x.w)} ${unit} × ` : '') + x.r + (x.e === 1 ? ' fácil' : x.e === 3 ? ' al límite' : '');
  let chartId = null, chartMetric = 'one';
  const METRICS = { one: 'Fuerza estimada', weight: 'Peso máximo', reps: 'Repeticiones máximas' };

  function chartBlock(points, label) {
    if (points.length < 2) return h('p', { class: 'soft' }, 'La gráfica aparece a partir del segundo registro.');
    return h('div', null, Charts.line(points, { label, fmt, date: fmtShort }),
      h('details', { class: 'small' }, h('summary', null, 'Ver datos en tabla'), h('table', null, h('tbody', null, points.map(p => h('tr', null, h('td', null, fmtDate(p.t)), h('td', null, p.text))).reverse()))));
  }

  // Local calendar day as YYYY-MM-DD, the format of date inputs.
  const dayKey = d => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };

  function bodySection() {
    const unit = state.profile ? state.profile.unit : 'kg', today = dayKey(Date.now());
    const input = h('input', { type: 'number', min: 1, max: 1000, step: 'any', inputmode: 'decimal', 'aria-label': `Peso corporal en ${unit}` });
    const day = h('input', { type: 'date', value: today, max: today, 'aria-label': 'Fecha del peso' });
    const list = [...state.body].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
    const show = b => `${fmt(Engine.convert(b.w, b.unit, unit))} ${unit}`;
    const pts = list.map(b => ({ t: Date.parse(b.at), v: Engine.convert(b.w, b.unit, unit), text: show(b) }));
    const row = b => h('tr', null, h('td', null, fmtDate(b.at)), h('td', { class: 'num' }, show(b)),
      h('td', { class: 'num' }, h('button', { type: 'button', class: 'link small', 'aria-label': `Borrar el peso del ${fmtDate(b.at)}`, onclick: () => {
        if (!confirm(`¿Borrar el peso del ${fmtDate(b.at)}?`)) return;
        state.body.splice(state.body.indexOf(b), 1); save(); render();
      } }, 'Borrar')));
    const table = rows => h('table', null, h('tbody', null, rows.map(row)));
    const recent = [...list].reverse();
    return h('section', null, h('h2', null, 'Peso corporal'),
      h('form', { class: 'inline', novalidate: true, onsubmit: ev => {
        ev.preventDefault();
        const w = num(input.value, 1000), key = day.value;
        if (!w) return toast('Escribe tu peso.');
        if (!key) return toast('Elige la fecha.');
        if (key > dayKey(Date.now())) return toast('La fecha no puede ser futura.');
        // Noon keeps past entries on the chosen day. One entry per day: a second one corrects the first.
        const at = (key === dayKey(Date.now()) ? new Date() : new Date(key + 'T12:00:00')).toISOString();
        const fixed = state.body.some(b => dayKey(b.at) === key);
        state.body = state.body.filter(b => dayKey(b.at) !== key);
        state.body.push({ at, w, unit }); save(); render(); toast(`${fixed ? 'Peso corregido' : 'Peso guardado'}: ${fmtDate(at)}`);
      } }, h('label', { class: 'with-unit' }, input, unit), day, h('button', null, 'Guardar peso')),
      pts.length > 1 ? Charts.line(pts, { label: 'Peso corporal', fmt, date: fmtShort }) : h('p', { class: 'soft' }, 'La gráfica aparece cuando tengas pesos de dos días distintos.'),
      recent.length > 0 && table(recent.slice(0, 5)),
      recent.length > 5 && h('details', { class: 'small' }, h('summary', null, `Ver ${recent.length - 5} más`), table(recent.slice(5))));
  }

  // ---------- week and calendar ----------
  const WEEK = [1, 2, 3, 4, 5, 6, 0], DAY_NAME = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const trainedOn = () => new Set(state.logs.map(l => dayKey(l.at)));

  function weekSection() {
    if (!state.logs.length) return null;
    const now = Engine.weekStart(Date.now()), prev = Engine.weekStart(now - 1), end = Engine.weekStart(now + 8 * 86400000);
    const a = Engine.doneVolume(state.logs, INDEX, now, end), b = Engine.doneVolume(state.logs, INDEX, prev, now);
    const days = (from, to) => new Set(state.logs.filter(l => Date.parse(l.at) >= from && Date.parse(l.at) < to).map(l => dayKey(l.at))).size;
    const rows = Engine.MUSCLE_LIST.filter(m => a[m] || b[m]), d1 = days(now, end), d0 = days(prev, now);
    return h('section', null, h('h2', null, 'Esta semana'),
      h('p', null, h('strong', null, `${d1}${state.profile ? ` de ${state.profile.days}` : ''} días de entrenamiento. `), h('span', { class: 'soft' }, `La semana pasada: ${d0}.`)),
      rows.length ? h('div', { class: 'scroll' }, h('table', null, h('thead', null, h('tr', null, h('th', null, 'Series hechas'), h('th', { class: 'num' }, 'Esta semana'), h('th', { class: 'num' }, 'La pasada'))),
        h('tbody', null, rows.map(m => h('tr', null, h('td', null, m), h('td', { class: 'num' }, fmt(a[m])), h('td', { class: 'num' }, fmt(b[m]))))))) : h('p', { class: 'soft' }, 'Sin series en estas dos semanas.'),
      rows.length > 0 && h('p', { class: 'soft small' }, 'La semana va de lunes a domingo. El trabajo secundario cuenta media serie.'));
  }

  let calMonth = 0; // months from the current one
  function calendarSection() {
    const today = new Date(), first = new Date(today.getFullYear(), today.getMonth() + calMonth, 1), done = trainedOn(), key = dayKey(today);
    const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate(), cells = Array((first.getDay() + 6) % 7).fill(null);
    for (let d = 1; d <= count; d++) cells.push(new Date(first.getFullYear(), first.getMonth(), d));
    while (cells.length % 7) cells.push(null);
    const cell = d => {
      if (!d) return h('td');
      const k = dayKey(d), did = done.has(k), plan = !did && k >= key && plannedOn(d);
      return h('td', { class: [did && 'did', plan && 'plan', k === key && 'today'].filter(Boolean).join(' ') || null }, h('span', { 'aria-label': `${d.getDate()}${did ? ', entrenaste' : plan ? ', te toca' : ''}${k === key ? ', hoy' : ''}` }, String(d.getDate())));
    };
    const move = n => () => { calMonth += n; const y = scrollY; render(); scrollTo(0, y); };
    const month = [...done].filter(k => k.startsWith(dayKey(first).slice(0, 7))).length;
    return h('section', null, h('h2', null, 'Calendario'),
      h('div', { class: 'cal-nav' }, h('button', { type: 'button', 'aria-label': 'Mes anterior', onclick: move(-1) }, '‹'),
        h('strong', { 'aria-live': 'polite' }, first.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' })), h('button', { type: 'button', 'aria-label': 'Mes siguiente', disabled: calMonth >= 1, onclick: move(1) }, '›')),
      h('table', { class: 'cal' }, h('thead', null, h('tr', null, WEEK.map(d => h('th', { abbr: DAY_NAME[d], 'aria-label': DAY_NAME[d] }, 'DLMXJVS'[d])))),
        h('tbody', null, Array.from({ length: cells.length / 7 }, (_, w) => h('tr', null, cells.slice(w * 7, w * 7 + 7).map(cell))))),
      h('p', { class: 'soft small' }, `${month === 1 ? '1 día entrenado' : `${month} días entrenados`} este mes. Relleno: entrenaste.${state.weekdays.length ? ' Borde punteado: te toca.' : ' Elige tus días en Plan para verlos aquí.'}`));
  }

  // ---------- body measurements ----------
  let sizeKey = 'waist';
  const CM = 2.54;
  function sizeSection() {
    const unit = state.profile && state.profile.unit === 'lb' ? 'in' : 'cm', names = Object.entries(Store.SIZES), today = dayKey(Date.now());
    const conv = (v, from) => from === unit ? v : from === 'in' ? v * CM : v / CM, show = (v, from) => fmt(Math.round(conv(v, from) * 10) / 10);
    const inputs = Object.fromEntries(names.map(([k, label]) => [k, h('input', { type: 'number', min: 1, max: 500, step: 'any', inputmode: 'decimal', 'aria-label': `${label} en ${unit}` })]));
    const day = h('input', { type: 'date', value: today, max: today, 'aria-label': 'Fecha de las medidas' });
    const list = [...state.sizes].sort((a, b) => Date.parse(a.at) - Date.parse(b.at)), recent = [...list].reverse();
    const pts = list.filter(b => b[sizeKey]).map(b => ({ t: Date.parse(b.at), v: conv(b[sizeKey], b.unit), text: `${show(b[sizeKey], b.unit)} ${unit}` }));
    const table = rows => h('div', { class: 'scroll' }, h('table', null, h('thead', null, h('tr', null, h('th', null, 'Fecha'), names.map(([, l]) => h('th', { class: 'num' }, l)), h('th'))),
      h('tbody', null, rows.map(b => h('tr', null, h('td', null, fmtShort(b.at)), names.map(([k]) => h('td', { class: 'num' }, b[k] ? show(b[k], b.unit) : 'sin dato')),
        h('td', { class: 'num' }, h('button', { type: 'button', class: 'link small', 'aria-label': `Borrar las medidas del ${fmtDate(b.at)}`, onclick: () => {
          if (!confirm(`¿Borrar las medidas del ${fmtDate(b.at)}?`)) return;
          state.sizes.splice(state.sizes.indexOf(b), 1); save(); render();
        } }, 'Borrar')))))));
    return h('section', null, h('h2', null, 'Medidas corporales'),
      h('p', { class: 'soft small' }, `En ${unit === 'cm' ? 'centímetros' : 'pulgadas'}. Llena solo las que quieras y mide siempre en el mismo punto.`),
      h('form', { novalidate: true, onsubmit: ev => {
        ev.preventDefault();
        const got = names.map(([k]) => [k, num(inputs[k].value, 500)]).filter(x => x[1]), key = day.value;
        if (!got.length) return toast('Escribe al menos una medida.');
        if (!key) return toast('Elige la fecha.');
        if (key > dayKey(Date.now())) return toast('La fecha no puede ser futura.');
        // One entry per day: a second one completes or corrects the first.
        const old = state.sizes.find(b => dayKey(b.at) === key), base = { waist: 0, arm: 0, thigh: 0 };
        if (old) for (const k in base) base[k] = conv(old[k], old.unit);
        state.sizes = state.sizes.filter(b => b !== old);
        state.sizes.push({ at: new Date(key + 'T12:00:00').toISOString(), unit, ...base, ...Object.fromEntries(got) });
        save(); render(); toast(`${old ? 'Medidas actualizadas' : 'Medidas guardadas'}: ${fmtDate(key + 'T12:00:00')}`);
      } }, h('div', { class: 'edit-fields' }, names.map(([k, label]) => h('label', null, label, inputs[k]))),
        h('div', { class: 'inline', style: 'margin-top:12px' }, day, h('button', null, 'Guardar medidas'))),
      list.length > 0 && h('div', { class: 'chips' }, names.map(([k, label]) => h('label', { class: 'chip' }, h('input', { type: 'radio', name: 'size', checked: k === sizeKey, onchange: () => { sizeKey = k; const y = scrollY; render(); scrollTo(0, y); } }), h('span', null, label)))),
      list.length > 0 && (pts.length > 1 ? Charts.line(pts, { label: Store.SIZES[sizeKey], fmt, date: fmtShort }) : h('p', { class: 'soft' }, 'La gráfica aparece cuando tengas esta medida en dos días distintos.')),
      recent.length > 0 && table(recent.slice(0, 5)),
      recent.length > 5 && h('details', { class: 'small' }, h('summary', null, `Ver ${recent.length - 5} más`), table(recent.slice(5))));
  }

  function exerciseSection() {
    const unit = state.profile ? state.profile.unit : 'kg';
    const ids = [...new Set(state.logs.flatMap(l => l.items.map(i => i.id)))].filter(id => !INDEX.get(id).timed)
      .sort((a, b) => INDEX.get(a).name.localeCompare(INDEX.get(b).name, 'es'));
    if (!ids.length) return h('section', null, h('h2', null, 'Progreso por ejercicio'), h('p', { class: 'soft' }, 'Aparecerá cuando guardes tu primer entrenamiento.'));
    if (!ids.includes(chartId)) chartId = ids.reduce((a, b) => Store.records(state.logs, b, unit).n > Store.records(state.logs, a, unit).n ? b : a);
    const all = Store.records(state.logs, chartId, unit);
    const options = all.weight ? (all.one ? ['one', 'weight'] : ['weight']) : ['reps'];
    const metric = options.includes(chartMetric) ? chartMetric : options[0];
    const pts = state.logs.filter(l => l.items.some(i => i.id === chartId)).map(l => { const v = Store.records([l], chartId, unit)[metric]; return { t: Date.parse(l.at), v, text: metric === 'reps' ? `${v} reps` : `${fmt(v)} ${unit}` }; })
      .filter(p => p.v > 0).sort((a, b) => a.t - b.t);
    return h('section', null, h('h2', null, 'Progreso por ejercicio'),
      h('label', { class: 'field' }, 'Ejercicio', h('select', { onchange: e => { chartId = e.target.value; render(); } }, ids.map(id => h('option', { value: id, selected: id === chartId }, INDEX.get(id).name)))),
      options.length > 1 && h('div', { class: 'chips' }, options.map(m => h('label', { class: 'chip' }, h('input', { type: 'radio', name: 'metric', checked: m === metric, onchange: () => { chartMetric = m; render(); } }), h('span', null, METRICS[m])))),
      chartBlock(pts, `${METRICS[metric]}, ${INDEX.get(chartId).name}`),
      metric === 'one' && h('p', { class: 'soft small' }, 'Fuerza estimada: el peso que quizá levantarías una sola vez, calculado con series de 12 repeticiones o menos. Es una aproximación, no hace falta probarlo.'),
      h('h3', { style: 'margin-top:20px' }, 'Récords'),
      h('div', { class: 'scroll' }, h('table', null, h('thead', null, h('tr', null, h('th', null, 'Ejercicio'), h('th', { class: 'num' }, 'Mejor marca'), h('th', { class: 'num' }, 'Sesiones'))),
        h('tbody', null, ids.map(id => { const r = Store.records(state.logs, id, unit); return h('tr', null, h('td', null, INDEX.get(id).name), h('td', { class: 'num' }, r.weight ? `${fmt(r.weight)} ${unit}` : `${r.reps} reps`), h('td', { class: 'num' }, r.n)); })))));
  }

  const goalText = g => { const u = state.profile ? state.profile.unit : g.unit; return g.w ? `${fmt(Math.round(Engine.convert(g.w, g.unit, u) * 10) / 10)} ${u}${g.r > 1 ? ` × ${g.r}` : ''}` : `${g.r} repeticiones`; };
  function goalSection() {
    if (!state.profile) return null;
    const unit = state.profile.unit, name = id => INDEX.get(id).name;
    const ids = [...new Set([...(state.plan ? state.plan.days.flatMap(d => d.items.map(i => i.id)) : []), ...state.logs.flatMap(l => l.items.map(i => i.id))])]
      .filter(id => !INDEX.get(id).timed).sort((a, b) => name(a).localeCompare(name(b), 'es'));
    const card = g => {
      const m = Store.goalMark(state.logs, g, unit), left = m.target - m.now, what = g.w ? unit : 'reps';
      return h('div', { class: 'goal' }, h('div', { class: 'step-head' }, h('strong', null, `${name(g.id)}: ${goalText(g)}`), h('button', { type: 'button', class: 'link small', 'aria-label': `Quitar la meta de ${name(g.id)}`, onclick: () => {
        if (!confirm(`¿Quitar la meta de ${name(g.id)}?`)) return;
        state.goals.splice(state.goals.indexOf(g), 1); save(); const y = scrollY; render(); scrollTo(0, y);
      } }, 'Quitar')),
        h('progress', { max: m.target, value: Math.min(m.now, m.target), 'aria-label': `Avance en ${name(g.id)}` }),
        h('p', { class: 'soft small' }, m.done ? 'Cumplida.' : m.now ? `Tu mejor marca: ${fmt(Math.round(m.now * 10) / 10)} ${what}. Te faltan ${fmt(Math.round(left * 10) / 10)}.` : `Todavía sin registros${g.w && g.r > 1 ? ` de ${g.r} repeticiones o más` : ''}.`));
    };
    const add = () => {
      const weight = h('input', { type: 'number', min: 1, max: 2000, step: 'any', inputmode: 'decimal' }), reps = h('input', { type: 'number', min: 1, max: 999, step: 1, inputmode: 'numeric' });
      const wBox = h('label', null, `Peso (${unit})`, weight), pick = h('select', { onchange: () => sync() }, ids.map(id => h('option', { value: id }, name(id)))), now = h('p', { class: 'soft small', 'aria-live': 'polite' });
      const sync = () => {
        const has = hasWeight(INDEX.get(pick.value)), r = Store.records(state.logs, pick.value, unit);
        wBox.hidden = !has; reps.placeholder = has ? '1' : '';
        now.textContent = r.n ? `Tu mejor marca: ${r.weight ? kg(r.weight) : `${r.reps} repeticiones`}.` : 'Aún no lo has registrado.';
      };
      sync();
      openDialog(h('h2', null, 'Nueva meta'), h('form', { novalidate: true, onsubmit: ev => {
        ev.preventDefault();
        const has = hasWeight(INDEX.get(pick.value)), w = has ? num(weight.value, 2000) : 0, r = Math.round(num(reps.value, 999));
        if (!w && !r) return toast(has ? 'Escribe el peso que quieres alcanzar.' : 'Escribe cuántas repeticiones quieres hacer.');
        const g = { id: pick.value, w, r: r || 1, unit, at: new Date().toISOString() };
        if (Store.goalMark(state.logs, g, unit).done) return toast('Eso ya lo lograste: ponte una meta más alta.');
        state.goals = [...state.goals.filter(x => x.id !== g.id), g]; save(); $('dialog').close(); const y = scrollY; render(); scrollTo(0, y); toast('Meta guardada');
      } }, h('label', { class: 'field' }, 'Ejercicio', pick), now, h('div', { class: 'edit-fields' }, wBox, h('label', null, 'Repeticiones', reps)), h('div', { class: 'actions' }, h('button', { class: 'primary' }, 'Guardar meta'))));
    };
    return h('section', null, h('h2', null, 'Metas'), !state.goals.length && h('p', { class: 'soft' }, 'Por ejemplo, 60 kg en press de banca. Tu avance se actualiza al entrenar.'),
      state.goals.map(card), ids.length > 0 && h('button', { type: 'button', onclick: add }, 'Agregar meta'));
  }

  function editLog(log) {
    const copy = JSON.parse(JSON.stringify(log));
    const draw = () => {
      openDialog(h('h2', null, 'Corregir entrenamiento'), h('p', { class: 'soft small' }, `${log.name}, ${fmtDate(log.at)}`),
        ...copy.items.map(it => {
          const ex = INDEX.get(it.id);
          const field = (x, i, key, label, max) => h('label', null, h('input', { type: 'number', min: 0, max, step: key === 'w' ? 'any' : 1, inputmode: 'decimal', value: x[key] || '', 'aria-label': `${label}, serie ${i + 1}, ${ex.name}`, oninput: e => { x[key] = num(e.target.value, max); } }), label);
          return h('div', { class: 'edit' }, h('div', { class: 'name' }, ex.name), it.sets.map((x, i) => h('div', { class: 'set' }, h('b', null, String(i + 1)),
            ex.timed ? field(x, i, 'r', 'segundos', 3600) : [hasWeight(ex) || x.w ? field(x, i, 'w', log.unit, 2000) : null, field(x, i, 'r', 'reps', 999)],
            h('button', { type: 'button', 'aria-label': `Quitar serie ${i + 1} de ${ex.name}`, onclick: () => { it.sets.splice(i, 1); copy.items = copy.items.filter(y => y.sets.length); draw(); } }, 'Quitar'))),
            h('button', { type: 'button', class: 'link small', 'aria-label': 'Agregar serie a ' + ex.name, onclick: () => { it.sets.push({ ...it.sets[it.sets.length - 1], e: 0 }); draw(); } }, 'Agregar serie'));
        }),
        h('label', { class: 'field' }, 'Comentario', h('textarea', { rows: 2, maxlength: 500, oninput: e => { copy.note = e.target.value; } }, copy.note)),
        h('button', { type: 'button', class: 'primary', onclick: () => {
          if (!copy.items.length) return toast('Quedó sin series. Si quieres, borra el entrenamiento.');
          if (copy.items.some(i => i.sets.some(x => !x.r))) return toast('Hay series sin repeticiones.');
          Object.assign(log, copy); save(); $('dialog').close(); render(); toast('Entrenamiento corregido');
        } }, 'Guardar cambios'));
    };
    draw();
  }

  function viewHistory() {
    const text = (it, unit) => INDEX.get(it.id).timed ? `${it.sets.length} × ${clock(it.sets[0].r)}` : it.sets.map(x => setText(x, unit)).join(', ');
    return [
      h('h1', null, 'Progreso'),
      h('p', { class: 'soft' }, state.logs.length === 1 ? '1 entrenamiento guardado' : `${state.logs.length} entrenamientos guardados`),
      weekSection(), calendarSection(), goalSection(), exerciseSection(), bodySection(), sizeSection(),
      state.logs.length > 0 && h('h2', null, 'Entrenamientos'),
      ...state.logs.map((l, i) => h('details', { class: 'day' }, h('summary', null, l.name, h('span', { class: 'soft small' }, `${fmtDate(l.at)}, semana ${l.week}`)),
        h('div', { class: 'day-body' }, h('table', null, h('tbody', null, l.items.map(it => h('tr', null, h('td', null, INDEX.get(it.id).name), h('td', null, text(it, l.unit)))))),
          l.note && h('p', { style: 'margin-top:12px' }, l.note),
          h('div', { class: 'actions' }, h('button', { type: 'button', onclick: () => editLog(l) }, 'Corregir'),
            h('button', { type: 'button', onclick: () => {
              if (!confirm('¿Borrar este entrenamiento? No se puede deshacer.')) return;
              state.logs.splice(i, 1); save(); go('history');
            } }, 'Borrar entrenamiento'))))).reverse()
    ];
  }

  // ---------- countdowns ----------
  let timerId, endAt, audio, timerKind = '';
  function stopTimer() { clearInterval(timerId); timerKind = ''; $('timer').hidden = true; document.body.classList.remove('resting'); }
  const startRest = sec => countdown('Descanso', sec, late => toast(late > 3 ? `Tu descanso terminó hace ${clock(late)}` : 'Descanso terminado'), { plus: true, kind: 'rest' });
  // Based on the clock, so it stays right if the phone slows the page down.
  function countdown(label, sec, onDone, { plus, stop, skip = true, kind = 'guided' } = {}) {
    stopTimer();
    timerKind = kind;
    endAt = Date.now() + sec * 1000;
    // Created on a click so that browsers let it play later.
    try { audio = audio || new AudioContext(); audio.resume(); } catch (e) { audio = null; }
    const left = h('strong', null, clock(sec)), end = () => { const late = Math.round((Date.now() - endAt) / 1000); stopTimer(); alarm(); onDone(late); };
    $('timer').replaceChildren(...[label, left,
      plus && h('button', { type: 'button', onclick: () => { endAt += 30000; tick(); } }, '+30 s'),
      stop && h('button', { type: 'button', onclick: stopTimer }, 'Parar'),
      skip && h('button', { type: 'button', onclick: () => { stopTimer(); if (kind !== 'rest') onDone(0); } }, 'Saltar')].filter(Boolean));
    $('timer').hidden = false;
    document.body.classList.add('resting');
    const tick = () => {
      const s = Math.ceil((endAt - Date.now()) / 1000);
      if (s <= 0) end(); else left.textContent = clock(s);
    };
    timerId = setInterval(tick, 250);
  }
  // Three signals at once, because any of them can be missing: sound, vibration and a frame on screen.
  async function alarm() {
    if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
    document.body.classList.add('ended');
    setTimeout(() => document.body.classList.remove('ended'), 1500);
    if (!audio) return;
    // iOS pauses the sound when the app leaves the screen.
    if (audio.state !== 'running') await Promise.race([audio.resume().catch(() => {}), new Promise(r => setTimeout(r, 500))]);
    for (const at of [0, 0.3, 0.6]) {
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at;
      o.frequency.value = 880; g.gain.value = 0.25;
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.18);
    }
  }
  // Safari only: 'playback' ignores the silent switch, but it can stop the music of other apps.
  const soundMode = () => { if (navigator.audioSession) try { navigator.audioSession.type = state.loud ? 'playback' : 'auto'; } catch (e) { /* keeps the default */ } };
  soundMode();

  // ---------- phone check ----------
  function phoneSection() {
    return h('section', null, h('h2', null, 'Probar este teléfono'), h('p', { class: 'soft small' }, 'Comprueba en un minuto el sonido, la pantalla y el cronómetro antes de entrenar.'),
      h('button', { type: 'button', onclick: showPhoneCheck }, 'Empezar prueba'),
      navigator.audioSession && h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: state.loud, onchange: e => { state.loud = e.target.checked; save(); soundMode(); } }),
        h('span', null, 'Sonar también en silencio', h('span', { class: 'soft small', style: 'display:block' }, 'Puede pausar la música de otras apps.'))));
  }
  async function showPhoneCheck() {
    if (state.session) return toast('Termina primero tu entrenamiento: la prueba usa el mismo cronómetro.');
    const screen = h('p', { class: 'small' }, 'Comprobando…'), sound = h('p', { class: 'small', 'aria-live': 'polite' }), clockOut = h('p', { class: 'small', 'aria-live': 'polite' });
    const run = (out, sec, wait, done) => () => { out.textContent = wait; countdown('Prueba', sec, late => { out.textContent = done(late); }, { stop: true, skip: false }); };
    openDialog(h('h2', null, 'Probar este teléfono'),
      h('h3', null, '1. Sonido'), h('button', { type: 'button', onclick: run(sound, 3, 'Espera 3 segundos…', () => 'Debiste oír tres pitidos y ver un marco de color. Si no sonó, sube el volumen y quita el modo silencio.') }, 'Probar sonido'), sound,
      h('h3', { style: 'margin-top:14px' }, '2. Pantalla encendida'), screen,
      h('h3', { style: 'margin-top:14px' }, '3. Cronómetro con el teléfono bloqueado'),
      h('p', { class: 'soft small' }, 'Toca el botón, bloquea el teléfono o cambia de app, y vuelve después de 15 segundos.'),
      h('button', { type: 'button', onclick: run(clockOut, 15, 'En marcha: bloquea el teléfono ahora.', late => late > 3 ? `El tiempo se contó bien, pero el aviso llegó ${late} s tarde, al volver. Este teléfono detiene la app mientras no está en pantalla: déjala abierta durante los descansos.` : 'El aviso llegó a tiempo. Si habías bloqueado el teléfono, puedes hacerlo también al entrenar.') }, 'Probar cronómetro'), clockOut);
    try {
      const lock = await navigator.wakeLock.request('screen');
      lock.release();
      screen.textContent = 'Funciona: la pantalla no se apagará mientras entrenas.';
    } catch (e) { screen.textContent = 'No disponible ahora. Puede ser por el modo de ahorro de batería o una versión antigua del sistema. Alarga el bloqueo automático en los ajustes del teléfono.'; }
  }

  // ---------- screen and offline ----------
  // The screen stays on while training; the lock is lost whenever the app is hidden.
  let wakeLock = null, wakePending = false;
  async function keepAwake() {
    if (!navigator.wakeLock) return;
    const want = () => view === 'session' && !document.hidden;
    if (!want()) { if (wakeLock) { wakeLock.release(); wakeLock = null; } return; }
    if (wakePending || (wakeLock && !wakeLock.released)) return;
    wakePending = true;
    try { wakeLock = await navigator.wakeLock.request('screen'); } catch (e) { wakeLock = null; }
    wakePending = false;
    if (!want() && wakeLock) { wakeLock.release(); wakeLock = null; }
  }
  document.addEventListener('visibilitychange', () => { keepAwake(); if (!document.hidden && audio && audio.state !== 'running') audio.resume().catch(() => {}); });

  // ---------- new version ----------
  let waiting = null, checkedAt = Date.now();
  function showUpdate() {
    const box = $('update');
    box.hidden = !waiting || view === 'session'; // never in the middle of a workout
    if (!box.hidden && !box.firstChild) box.append(h('span', null, 'Hay una versión nueva de Rutina. Tus datos se conservan.'),
      h('button', { type: 'button', class: 'primary', onclick: e => { e.currentTarget.disabled = true; waiting.postMessage('update'); } }, 'Actualizar'));
  }
  function watchUpdates() {
    const sw = navigator.serviceWorker, hadOne = !!sw.controller;
    let reloading = false;
    sw.addEventListener('controllerchange', () => { if (hadOne && !reloading) { reloading = true; location.reload(); } });
    sw.register('sw.js').then(reg => {
      const found = () => { if (reg.waiting && sw.controller) { waiting = reg.waiting; showUpdate(); } };
      found();
      reg.addEventListener('updatefound', () => { const w = reg.installing; if (w) w.addEventListener('statechange', found); });
      // An installed app can stay open for days: look again when it comes back.
      document.addEventListener('visibilitychange', () => {
        if (document.hidden || Date.now() - checkedAt < 3600000) return;
        checkedAt = Date.now(); reg.update().catch(() => {});
      });
    }).catch(() => {});
  }

  showCredit();
  // Settings restored from a backup on another device: the list is still missing here.
  if (state.examples !== 'own' && !Object.keys(clips).length) loadClips().then(() => { if (!$('dialog').open && view !== 'setup') render(); }).catch(() => {});

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) watchUpdates();

  render();
})();
