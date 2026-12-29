(function () {
  'use strict';
  const DB = CATALOG.exercises;
  const INDEX = new Map(DB.map(e => [e.id, e]));
  const KEY = 'rutina.v1';
  const $ = id => document.getElementById(id);

  const OPTIONS = {
    goal: { muscle: 'Ganar músculo', strength: 'Ganar fuerza', fatloss: 'Perder grasa', health: 'Salud general' },
    level: { 1: 'Principiante', 2: 'Intermedio', 3: 'Avanzado' },
    days: { 2: '2', 3: '3', 4: '4', 5: '5', 6: '6' },
    minutes: { 30: '30 min', 45: '45 min', 60: '60 min', 90: '90 min' },
    gear: { db: 'Mancuernas', bench: 'Banco', bb: 'Barra, discos y rack', bar: 'Barra de dominadas', dip: 'Paralelas', band: 'Bandas', kb: 'Kettlebells', cable: 'Poleas', mach: 'Máquinas' },
    care: { knee: 'Rodilla', back: 'Espalda baja', shoulder: 'Hombro', wrist: 'Muñeca' },
    focus: { none: 'Equilibrado', chest: 'Pecho', back: 'Espalda', shoulders: 'Hombros', arms: 'Brazos', glutes: 'Glúteos', legs: 'Piernas', core: 'Abdomen' },
    unit: { kg: 'kg', lb: 'lb' }
  };
  const PRESETS = { 'Sin equipo': [], 'Casa': ['db', 'bench', 'band'], 'Gimnasio completo': Object.keys(OPTIONS.gear) };
  const DEFAULT = { goal: 'muscle', level: 1, days: 3, minutes: 45, gear: [], care: [], focus: 'none', unit: 'kg' };

  // ---------- state ----------
  const empty = () => ({ profile: null, plan: null, logs: [], session: null });
  const num = (v, max) => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? Math.min(n, max) : 0; };

  // Rebuilds state from untrusted JSON (storage or backup file); throws if it is not usable.
  function sanitize(raw) {
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.logs)) throw new Error('Formato no reconocido');
    const known = id => { if (!INDEX.has(id)) throw new Error('Ejercicio desconocido'); return id; };
    const s = empty();
    if (raw.profile) {
      const p = raw.profile, one = k => { if (!Object.hasOwn(OPTIONS[k], p[k])) throw new Error('Perfil no válido'); return p[k]; };
      const many = k => p[k].filter(x => Object.hasOwn(OPTIONS[k], x));
      s.profile = { goal: one('goal'), level: +one('level'), days: +one('days'), minutes: +one('minutes'), focus: one('focus'), unit: one('unit'), gear: many('gear'), care: many('care') };
    }
    const sets = list => list.map(x => ({ w: num(x.w, 2000), r: num(x.r, 3600), done: !!x.done }));
    const item = i => i.work
      ? { id: known(i.id), sets: num(i.sets, 10), work: num(i.work, 3600), rest: num(i.rest, 600) }
      : { id: known(i.id), sets: num(i.sets, 10), lo: num(i.lo, 100), hi: num(i.hi, 100), rest: num(i.rest, 600) };
    if (raw.plan && s.profile) {
      s.plan = {
        id: String(raw.plan.id), seed: num(raw.plan.seed, 2 ** 32),
        days: raw.plan.days.map(d => ({ name: String(d.name), region: String(d.region), items: d.items.map(item), warmup: d.warmup.map(known), cooldown: d.cooldown.map(known) }))
      };
      if (!s.plan.days.length) throw new Error('Rutina vacía');
    }
    s.logs = raw.logs.map(l => {
      if (Number.isNaN(Date.parse(l.at))) throw new Error('Fecha no válida');
      return { at: l.at, plan: String(l.plan), name: String(l.name), week: num(l.week, 4), unit: l.unit === 'lb' ? 'lb' : 'kg', items: l.items.map(i => ({ id: known(i.id), sets: sets(i.sets) })) };
    });
    if (raw.session && s.plan && s.plan.days[raw.session.day]) {
      const x = raw.session;
      s.session = { day: num(x.day, 6), week: Math.max(1, num(x.week, 4)), name: String(x.name), items: x.items.map(i => ({ ...item(i), log: sets(i.log) })) };
    }
    return s;
  }

  let state = empty();
  let loadError = false;
  try {
    const saved = localStorage.getItem(KEY);
    if (saved) state = sanitize(JSON.parse(saved));
  } catch (e) { loadError = true; }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { toast('No se pudo guardar en este navegador. Descarga un respaldo.'); }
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
  function toast(msg) {
    $('toast').textContent = msg;
    clearTimeout(toastId);
    toastId = setTimeout(() => { $('toast').textContent = ''; }, 4000);
  }
  const fmt = n => n.toLocaleString('es-MX', { maximumFractionDigits: 1 });
  const fmtDate = at => new Date(at).toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  const clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  // Optional media, © Gym visual: loaded from its source, never stored by the app.
  const MEDIA = window.MEDIA || null;
  function media(id, cls, alt) {
    if (!MEDIA || !MEDIA.files[id]) return null;
    return h('img', { class: cls, src: MEDIA.base + MEDIA.files[id][cls === 'gif' ? 1 : 0], alt, loading: 'lazy', onerror: e =>
      e.target.replaceWith(h('div', { class: cls + ' missing' }, cls === 'gif' ? 'La animación necesita internet. Sigue los pasos de abajo.' : '')) });
  }
  const planLogs = () => state.logs.filter(l => l.plan === state.plan.id);
  const blockDone = () => planLogs().length >= E_WEEKS * state.plan.days.length;
  const E_WEEKS = Engine.BLOCK_WEEKS;
  const currentWeek = () => Math.min(E_WEEKS, Math.floor(planLogs().length / state.plan.days.length) + 1);
  const nextDay = () => planLogs().length % state.plan.days.length;

  function lastLog(id) {
    for (let i = state.logs.length - 1; i >= 0; i--) {
      const it = state.logs[i].items.find(x => x.id === id);
      if (it) return { unit: state.logs[i].unit, sets: it.sets };
    }
    return null;
  }
  function dose(item, week) {
    const ex = INDEX.get(item.id), sets = Engine.setsFor(item, week);
    if (item.work) return item.work >= 120 ? `${Math.round(item.work / 60)} min a ritmo cómodo` : `${sets} × ${item.work} s, descanso ${item.rest} s`;
    return `${sets} × ${item.lo}–${item.hi} reps${ex.perSide ? ' por lado' : ''}, descanso ${item.rest} s`;
  }

  // ---------- views ----------
  let view = state.session ? 'session' : state.plan ? 'plan' : 'setup';
  const VIEWS = { plan: 'Plan', session: 'Entrenar', history: 'Historial', setup: 'Perfil' };

  function go(v) { view = v; render(); $('main').focus({ preventScroll: true }); scrollTo(0, 0); }
  function render() {
    const enabled = { plan: state.plan, session: state.session, history: state.logs.length, setup: true };
    $('nav').replaceChildren(...Object.entries(VIEWS).filter(([k]) => enabled[k]).map(([k, label]) =>
      h('button', { type: 'button', 'aria-current': k === view ? 'page' : null, onclick: () => go(k) }, label)));
    $('main').replaceChildren(...{ setup: viewSetup, plan: viewPlan, session: viewSession, history: viewHistory }[view]().filter(Boolean));
    keepAwake();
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
      form, installHelp(), backupTools()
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
    state.profile = profile;
    state.plan = { id: `${Date.now()}`, ...Engine.generate(DB, profile, seed) };
    state.session = null;
    stopTimer(); save(); go('plan');
  }

  function backupTools() {
    const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => {
      if (!file.files[0]) return;
      try {
        const next = sanitize(JSON.parse(await file.files[0].text()));
        if ((state.plan || state.logs.length) && !confirm('El respaldo reemplazará la rutina y el historial actuales. ¿Continuar?')) return;
        state = next; stopTimer(); save(); go(state.plan ? 'plan' : 'setup'); toast('Respaldo importado');
      } catch (e) { toast('Ese archivo no es un respaldo válido de Rutina.'); }
      finally { file.value = ''; }
    } });
    return h('div', null, h('h2', null, 'Respaldo'),
      h('p', { class: 'soft small' }, 'Todo se guarda solo en este navegador. Para pasar tu rutina de la computadora al celular, guarda un respaldo aquí e impórtalo allá.'),
      h('div', { class: 'actions' },
        h('button', { type: 'button', onclick: async () => {
          const copy = new File([JSON.stringify(state, null, 2)], 'rutina-respaldo.json', { type: 'application/json' });
          // On phones the share sheet lets the user choose where to keep the file.
          if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [copy] })) {
            try { await navigator.share({ files: [copy] }); return; }
            catch (e) { if (e.name === 'AbortError') return; }
          }
          const url = URL.createObjectURL(copy);
          h('a', { href: url, download: 'rutina-respaldo.json' }).click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        } }, 'Guardar respaldo'),
        h('button', { type: 'button', onclick: () => file.click() }, 'Importar respaldo'), file));
  }

  function viewPlan() {
    const p = state.profile, plan = state.plan, week = currentWeek(), info = Engine.weekInfo(week, p.level), next = nextDay(), done = blockDone();
    const mob = (title, ids) => ids.length > 0 && h('div', { class: 'mob small' }, h('span', { class: 'soft' }, title + ' '),
      ids.map(id => h('button', { type: 'button', class: 'link small', onclick: () => showExercise(id) }, INDEX.get(id).name)));

    const days = plan.days.map((d, n) => h('details', { class: 'day', open: n === next },
      h('summary', null, `Día ${n + 1}: ${d.name}`, h('span', { class: 'soft small' }, `${Engine.dayMinutes(d, INDEX)} min${n === next && !done ? ', sigue este' : ''}`)),
      h('div', { class: 'day-body' },
        mob(`Calentamiento (${Engine.WARMUP_MIN} min):`, d.warmup),
        d.items.map((it, i) => {
          const ex = INDEX.get(it.id);
          return h('div', { class: 'ex' }, media(ex.id, 'thumb', ''),
            h('div', null, h('button', { type: 'button', class: 'link name', style: 'padding:0;text-align:left;min-height:28px', onclick: () => showExercise(ex.id) }, ex.name), h('div', { class: 'dose soft small' }, dose(it, week))),
            h('button', { type: 'button', 'aria-label': 'Cambiar ' + ex.name, onclick: () => showSwap(n, i) }, 'Cambiar'));
        }),
        mob(`Estiramiento (${Engine.COOLDOWN_MIN} min):`, d.cooldown),
        h('div', { class: 'actions' }, h('button', { type: 'button', class: n === next ? 'primary' : '', onclick: () => startSession(n) }, 'Entrenar este día')))));

    const v = Engine.weeklyVolume(plan, INDEX);
    const target = p.level === 1 ? 6 : 10;
    return [
      h('h1', null, `Semana ${week} de ${E_WEEKS}`),
      h('p', { class: 'soft' }, [OPTIONS.goal[p.goal], OPTIONS.level[p.level], `${p.days} días`, `hasta ${p.minutes} min`].join(', ')),
      done
        ? h('div', { class: 'notice' }, h('p', null, h('strong', null, 'Bloque completado. '), 'Crea el siguiente para variar los ejercicios; tus pesos anteriores se conservan.'))
        : h('div', { class: 'notice' }, h('p', null, h('strong', null, info.deload ? 'Semana de descarga. ' : `Esfuerzo: deja ${info.rir} repeticiones en reserva. `),
          info.deload ? 'Una serie menos y cerca de 10 % menos peso para recuperarte.' : `Termina cada serie cuando sientas que podrías hacer solo ${info.rir} más con buena técnica.`)),
      p.level === 1 && p.days >= 5 && h('p', { class: 'small', style: 'color:var(--warn)' }, 'Para empezar, 3 días suelen bastar y dejan más tiempo de recuperación.'),
      plan.days.some(d => Engine.isSparse(d, p, INDEX)) && h('p', { class: 'small', style: 'color:var(--warn)' }, 'Con tu equipo, nivel y zonas a cuidar hay pocos ejercicios disponibles. Unas bandas o mancuernas ampliarían mucho las opciones.'),
      ...days,
      h('div', { class: 'actions' },
        h('button', { type: 'button', onclick: () => {
          const pending = planLogs().length || state.session;
          if (!pending || confirm('Se creará una rutina con otros ejercicios y volverás a la semana 1. El historial se conserva. ¿Continuar?')) createPlan(p);
        } }, done ? 'Crear siguiente bloque' : 'Generar otra variante'),
        h('button', { type: 'button', onclick: printPlan }, 'Imprimir o guardar PDF')),
      h('h2', null, 'Series por músculo a la semana'),
      h('p', { class: 'soft small' }, `Los ejercicios que trabajan el músculo de forma secundaria cuentan media serie. Referencia para tu nivel: unas ${target} o más si quieres desarrollarlo; con menos también se mantiene.`),
      h('div', { class: 'scroll' }, h('table', null, h('thead', null, h('tr', null, h('th', null, 'Músculo'), h('th', { class: 'num' }, 'Series'), h('th', null, ''))),
        h('tbody', null, Engine.MUSCLE_LIST.map(m => h('tr', null, h('td', null, m), h('td', { class: 'num' }, fmt(v[m])), h('td', { class: 'soft small' }, v[m] === 0 ? 'Sin trabajo directo' : v[m] < target ? 'Por debajo de la referencia' : 'En la referencia')))))) 
    ];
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
    title.tabIndex = -1; title.focus(); $('dialog').scrollTop = 0;
  }
  function showExercise(id) {
    const ex = INDEX.get(id);
    openDialog(h('h2', null, ex.name), h('p', { class: 'soft small' }, ex.en), media(ex.id, 'gif', 'Animación: ' + ex.name),
      MEDIA && h('p', { class: 'credit' }, '© Gym visual, https://gymvisual.com/'), h('ol', null, ex.steps.map(s => h('li', null, s))));
  }
  function showSwap(dayN, itemN) {
    const day = state.plan.days[dayN], cur = day.items[itemN];
    const alts = Engine.alternatives(DB, cur.id, state.profile, day.items.map(i => i.id));
    openDialog(h('h2', null, 'Cambiar ' + INDEX.get(cur.id).name),
      h('p', { class: 'soft small' }, alts.length ? 'Opciones para un trabajo parecido, con tu equipo y nivel.' : 'No hay otra opción con tu equipo, nivel y zonas a cuidar. Puedes ampliarlos en Perfil.'),
      ...alts.map(ex => h('div', { class: 'ex' }, media(ex.id, 'thumb', ''), h('div', { class: 'name' }, ex.name),
        h('button', { type: 'button', 'aria-label': 'Elegir ' + ex.name, onclick: () => {
          // Timed work keeps its own dose; the rest is prescribed again for the new exercise.
          const cardio = ex.gear.includes('mach') ? { sets: 1, work: 480, rest: 0 } : { sets: 6, work: 30, rest: 30 };
          day.items[itemN] = ex.timed ? { id: ex.id, ...cardio } : { ...Engine.prescribe(ex, state.profile), sets: cur.sets };
          save(); $('dialog').close(); render();
          document.querySelectorAll('details.day')[dayN].open = true;
          toast('Ejercicio cambiado');
        } }, 'Elegir'))));
  }

  // ---------- training ----------
  function startSession(n) {
    if (state.session) {
      if (state.session.day === n) return go('session');
      if (!confirm('Hay otro entrenamiento sin terminar y se descartará. ¿Continuar?')) return;
    }
    const week = currentWeek(), day = state.plan.days[n], { deload } = Engine.weekInfo(week, state.profile.level);
    state.session = {
      day: n, week, name: day.name,
      items: day.items.map(it => {
        const s = Engine.suggest(it, INDEX.get(it.id), lastLog(it.id), state.profile.unit, deload);
        return { ...it, log: Array.from({ length: Engine.setsFor(it, week) }, () => ({ w: s && s.weight || 0, r: it.work || s.reps, done: false })) };
      })
    };
    stopTimer(); save(); go('session');
    // Ask the browser not to evict the training log when storage is low.
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  }

  function tipFor(it) {
    const ex = INDEX.get(it.id), unit = state.profile.unit;
    const s = Engine.suggest(it, ex, lastLog(it.id), unit, state.session.week === E_WEEKS);
    if (!s) return null;
    const w = s.weight ? `${fmt(s.weight)} ${unit}` : '';
    return {
      first: Engine.isLoaded(ex) ? 'Primera vez: elige un peso que controles en todo el rango.' : 'Primera vez: busca buena técnica.',
      up: `Sube a ${w}: completaste el rango la última vez.`,
      reps: `${w ? w + ', b' : 'B'}usca ${s.reps} repeticiones.`,
      down: `Baja a ${w} para volver al rango.`,
      harder: 'Ya completas el rango: baja más lento o cambia a una variante más difícil.',
      deload: w ? `Descarga: ${w}.` : 'Descarga: quédate en la parte baja del rango.'
    }[s.kind];
  }

  function viewSession() {
    const s = state.session, unit = state.profile.unit, info = Engine.weekInfo(s.week, state.profile.level);
    const progress = h('p', { class: 'soft', 'aria-live': 'polite' });
    const count = () => {
      const all = s.items.flatMap(i => i.log);
      progress.textContent = `${all.filter(x => x.done).length} de ${all.length} series, deja ${info.rir} repeticiones en reserva`;
    };
    count();
    const cards = s.items.map(it => {
      const ex = INDEX.get(it.id);
      const rows = it.log.map((set, i) => {
        const field = (key, label, max, step) => h('label', null, h('input', {
          type: 'number', min: 0, max, step, inputmode: 'decimal', value: set[key] || '', 'aria-label': `${label}, serie ${i + 1}, ${ex.name}`,
          oninput: e => {
            const old = set[key];
            set[key] = num(e.target.value, max);
            // Carry a new weight to the following pending sets that still had the old one.
            if (key === 'w') it.log.slice(i + 1).forEach((x, k) => {
              if (!x.done && x.w === old) { x.w = set.w; const inp = rows[i + 1 + k].querySelector('input'); if (inp) inp.value = set.w || ''; }
            });
            save();
          } }), label);
        const btn = h('button', { type: 'button', onclick: () => {
          if (!set.done && !it.work && !set.r) return toast('Escribe cuántas repeticiones hiciste.');
          set.done = !set.done; paint(); count(); save();
          if (set.done && it.rest) startTimer(it.rest); else stopTimer();
        } });
        const row = h('div', { class: 'set' }, h('b', null, h('span', null, 'Serie '), String(i + 1)),
          it.work ? h('span', null, clock(it.work)) : [Engine.isLoaded(ex) || ex.pattern === 'vpull' ? field('w', unit, 2000, 'any') : null, field('r', ex.perSide ? 'por lado' : 'reps', 999, 1)], btn);
        const paint = () => { row.classList.toggle('done', set.done); btn.textContent = set.done ? 'Hecha' : 'Listo'; btn.setAttribute('aria-label', `Serie ${i + 1} hecha, ${ex.name}`); btn.setAttribute('aria-pressed', set.done); };
        paint();
        return row;
      });
      const tip = tipFor(it);
      return h('section', { class: 'set-ex' },
        h('div', { class: 'set-head' }, media(ex.id, 'thumb', ''), h('div', null, h('h3', null, ex.name), h('div', { class: 'soft small' }, dose(it, s.week)), tip && h('div', { class: 'tip small' }, tip),
          h('button', { type: 'button', class: 'link small', style: 'padding:0;min-height:28px', onclick: () => showExercise(ex.id) }, 'Ver técnica'))), rows);
    });
    return [h('h1', null, s.name), progress, ...cards, h('div', { class: 'actions' },
      h('button', { type: 'button', class: 'primary', onclick: finishSession }, 'Terminar y guardar'),
      h('button', { type: 'button', onclick: () => {
        if (!confirm('Se perderán las series anotadas en este entrenamiento. ¿Descartarlo?')) return;
        state.session = null; stopTimer(); save(); go('plan');
      } }, 'Descartar'))];
  }

  function finishSession() {
    const s = state.session;
    const items = s.items.map(i => ({ id: i.id, sets: i.log.filter(x => x.done) })).filter(i => i.sets.length);
    if (!items.length) return toast('Marca al menos una serie como hecha.');
    const missing = s.items.reduce((n, i) => n + i.log.filter(x => !x.done).length, 0);
    if (missing && !confirm(`Quedan ${missing} series sin marcar y no se guardarán. ¿Terminar?`)) return;
    state.logs.push({ at: new Date().toISOString(), plan: state.plan.id, name: s.name, week: s.week, unit: state.profile.unit, items });
    state.session = null; stopTimer(); save(); go('plan'); toast('Entrenamiento guardado');
  }

  function viewHistory() {
    const text = (it, unit) => INDEX.get(it.id).timed ? `${it.sets.length} × ${clock(it.sets[0].r)}` : it.sets.map(x => (x.w ? `${fmt(x.w)} ${unit} × ` : '') + x.r).join(', ');
    const ids = [...new Set(state.logs.flatMap(l => l.items.map(i => i.id)))].filter(id => !INDEX.get(id).timed);
    const best = it => it.sets.reduce((a, b) => b.w > a.w || (b.w === a.w && b.r > a.r) ? b : a);
    const progress = ids.map(id => {
      const hits = state.logs.flatMap(l => l.items.filter(i => i.id === id).map(i => ({ unit: l.unit, b: best(i) })));
      const f = x => (x.b.w ? `${fmt(x.b.w)} ${x.unit} × ` : '') + `${x.b.r} reps`;
      return { id, n: hits.length, first: f(hits[0]), last: f(hits[hits.length - 1]) };
    }).filter(x => x.n > 1);
    return [
      h('h1', null, 'Historial'),
      h('p', { class: 'soft' }, state.logs.length === 1 ? '1 entrenamiento guardado' : `${state.logs.length} entrenamientos guardados`),
      h('h2', null, 'Progreso por ejercicio'),
      progress.length
        ? h('div', { class: 'scroll' }, h('table', null, h('thead', null, h('tr', null, ['Ejercicio', 'Primera vez', 'Última vez', 'Sesiones'].map(t => h('th', null, t)))),
          h('tbody', null, progress.map(x => h('tr', null, h('td', null, INDEX.get(x.id).name), h('td', null, x.first), h('td', null, x.last), h('td', null, x.n))))))
        : h('p', { class: 'soft' }, 'Aparecerá cuando repitas un ejercicio.'),
      h('h2', null, 'Entrenamientos'),
      ...state.logs.map((l, i) => h('details', { class: 'day' }, h('summary', null, l.name, h('span', { class: 'soft small' }, `${fmtDate(l.at)}, semana ${l.week}`)),
        h('div', { class: 'day-body' }, h('table', null, h('tbody', null, l.items.map(it => h('tr', null, h('td', null, INDEX.get(it.id).name), h('td', null, text(it, l.unit)))))),
          h('div', { class: 'actions' }, h('button', { type: 'button', onclick: () => {
            if (!confirm('¿Borrar este entrenamiento? No se puede deshacer.')) return;
            state.logs.splice(i, 1); save(); go(state.logs.length ? 'history' : state.plan ? 'plan' : 'setup');
          } }, 'Borrar entrenamiento'))))).reverse()
    ];
  }

  // ---------- rest timer ----------
  let timerId, endAt, audio;
  function stopTimer() { clearInterval(timerId); $('timer').hidden = true; document.body.classList.remove('resting'); }
  function startTimer(sec) {
    stopTimer();
    endAt = Date.now() + sec * 1000;
    // Created on a click so that browsers let it play later.
    try { audio = audio || new AudioContext(); audio.resume(); } catch (e) { audio = null; }
    const left = h('strong', null, clock(sec));
    $('timer').replaceChildren('Descanso', left,
      h('button', { type: 'button', onclick: () => { endAt += 30000; tick(); } }, '+30 s'), h('button', { type: 'button', onclick: stopTimer }, 'Saltar'));
    $('timer').hidden = false;
    document.body.classList.add('resting');
    const tick = () => {
      const s = Math.ceil((endAt - Date.now()) / 1000);
      if (s <= 0) { stopTimer(); beep(); if (navigator.vibrate) navigator.vibrate([200, 100, 200]); toast('Descanso terminado'); } else left.textContent = clock(s);
    };
    timerId = setInterval(tick, 250);
  }
  function beep() {
    if (!audio) return;
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = 880; g.gain.value = 0.15;
    o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + 0.35);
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
  document.addEventListener('visibilitychange', keepAwake);

  document.body.classList.toggle('no-media', !MEDIA);
  $('media-credit').hidden = !MEDIA;

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});

  render();
})();
