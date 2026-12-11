/* Form handling for the timetable maker. Details are kept in this browser only. */

const STORE_KEY = 'bs-timetable-v1';
const COPIES_KEY = 'bs-timetable-copies-v1';
const MSG_KEY = 'bs-messages-v1'; // shared with the Messages page: name, area, phone, booking link
const MAX_DAYS = 8;
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const AGES = [
  '0 - 13 months',
  '0 - 6 months',
  '7 - 13 months',
  '6 - 13 months',
  '4 - 13 months',
  HELLO_BABY,
  '13m - 2yrs 6m',
  '13m - 4yrs 11m',
  '2yrs - 4yrs 11m',
];

const EXAMPLE = {
  theme: 'spring',
  title: 'Spring Term',
  titleEdited: false,
  venue: '',
  venues: [{ name: '' }],
  size: 'post',
  timeFmt: 'ampm',
  brackets: true,
  decorations: true,
  contact: { name: '', phone: '', link: '' },
  showContact: false,
  qr: false,
  term: { start: '', weeks: 10, skip: '', skipAuto: true },
  showTerm: false,
  days: [
    { day: 'Monday', note: '', classes: [{ start: '10:00', age: '0 - 13 months' }, { start: '11:30', age: '6 - 13 months' }, { start: '13:00', age: '0 - 6 months' }] },
    { day: 'Tuesday', note: '', classes: [{ start: '10:00', age: '0 - 13 months' }, { start: '11:30', age: '6 - 13 months' }, { start: '13:00', age: '0 - 6 months' }] },
    { day: 'Wednesday', note: '', classes: [{ start: '10:00', age: '6 - 13 months' }, { start: '11:30', age: '0 - 6 months' }, { start: '13:00', age: '0 - 13 months' }] },
    { day: 'Thursday', note: '', classes: [{ start: '09:45', age: '7 - 13 months' }, { start: '11:15', age: '0 - 6 months' }, { start: '13:00', age: HELLO_BABY }] },
  ],
};

const clone = (o) => JSON.parse(JSON.stringify(o));
const LOGO_SRC = (typeof ASSET_DATA !== 'undefined' && ASSET_DATA.logo) || 'assets/logo.png';
const readJSON = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const savedState = readJSON(STORE_KEY);
let state = upgrade(savedState || clone(EXAMPLE));
const images = { logo: null, background: null, elements: {}, customLogo: false };
let lastReport = null;

/* Older saves had one venue and no contact details: bring them up to date. */
function upgrade(st) {
  const base = clone(EXAMPLE);
  for (const k of ['contact', 'term']) st[k] = Object.assign({}, base[k], st[k]);
  if (!Array.isArray(st.venues)) st.venues = [{ name: st.venue || '' }];
  if (!st.venues.length) st.venues = [{ name: '' }];
  // Fill contact details from the Messages page if this page hasn't got them yet
  const msg = readJSON(MSG_KEY) || {};
  if (!st.contact.name && msg.name) st.contact.name = msg.name;
  if (!st.contact.phone && msg.phone) st.contact.phone = msg.phone;
  if (!st.contact.link && msg.link) st.contact.link = msg.link;
  (st.days || []).forEach((d) => { if (!Number.isInteger(d.venue) || d.venue >= st.venues.length) d.venue = 0; });
  return st;
}

function save() {
  // Kept up to date for the Messages and Emails pages, which read the timetable
  state.venue = usesSeveralVenues(state) ? '' : (venueList(state).find(Boolean) || '');
  state.days.forEach((d) => { d.venueName = dayVenue(state, d); });
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch { /* storage unavailable */ }
  try {
    const msg = readJSON(MSG_KEY) || {};
    let changed = false;
    for (const k of ['name', 'phone', 'link']) {
      if ((msg[k] || '') !== (state.contact[k] || '')) { msg[k] = state.contact[k] || ''; changed = true; }
    }
    if (changed) localStorage.setItem(MSG_KEY, JSON.stringify(msg));
  } catch { /* ignore */ }
}
function saveImage(key, dataUrl) {
  try {
    if (dataUrl) localStorage.setItem(`${STORE_KEY}-${key}`, dataUrl);
    else localStorage.removeItem(`${STORE_KEY}-${key}`);
  } catch { /* too big or blocked: still works for this visit */ }
}
function loadImage(src) {
  return new Promise((res) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => res(null);
    img.src = src;
  });
}

const $ = (id) => document.getElementById(id);
const canvas = $('canvas');
const out = $('out');
const statusEl = $('status');

/* ---------- Drawing ---------- */
let drawTimer = 0;
let checksOk = false; // set once they've seen the warnings and chosen to download anyway
function scheduleDraw() {
  clearTimeout(drawTimer);
  checksOk = false;
  drawTimer = setTimeout(draw, 120);
}
function draw() {
  lastReport = drawTimetable(canvas, state, images);
  out.src = canvas.toDataURL('image/png');
  save();
  renderChecks();
  renderSeason();
  renderTerm();
}

/* ---------- Brand checks ---------- */
function currentChecks() {
  return brandChecks(state, lastReport || {}, { customLogo: images.customLogo, background: Boolean(images.background) });
}
function renderChecks() {
  const list = currentChecks();
  const box = $('checks');
  box.innerHTML = '';
  box.hidden = !list.length;
  if (!list.length) return;
  const warns = list.filter((x) => x.level === 'warn').length;
  const head = document.createElement('p');
  head.className = 'checks-head';
  head.textContent = warns ? `${warns} thing${warns > 1 ? 's' : ''} to fix before you share it` : 'Worth a look';
  const ul = document.createElement('ul');
  for (const item of list) {
    const li = document.createElement('li');
    li.className = item.level;
    li.textContent = item.text;
    ul.appendChild(li);
  }
  box.append(head, ul);
  $('gate').hidden = true;
}
// Runs an export, but stops once to point at any warnings first
function gate(action) {
  const warns = currentChecks().filter((x) => x.level === 'warn');
  if (!warns.length || checksOk) { action(); return; }
  const g = $('gate');
  g.hidden = false;
  g.innerHTML = '';
  const msg = document.createElement('span');
  msg.textContent = `Check the ${warns.length === 1 ? 'warning' : `${warns.length} warnings`} above first.`;
  const go = document.createElement('button');
  go.type = 'button';
  go.className = 'link';
  go.textContent = 'Download anyway';
  go.addEventListener('click', () => { checksOk = true; g.hidden = true; action(); });
  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'link quiet';
  back.textContent = 'Go back and fix';
  back.addEventListener('click', () => { g.hidden = true; $('checks').scrollIntoView({ behavior: 'smooth', block: 'center' }); });
  g.append(msg, go, back);
}

/* ---------- Themes and the seasonal suggestion ---------- */
function applyTheme(id) {
  const t = THEMES[id];
  if (!t) return;
  state.theme = id;
  if (!state.titleEdited) {
    state.title = t.title;
    $('title').value = t.title;
  }
  state.cornerPics = null;
  state.footPics = null;
  renderThemes();
  renderPics();
  scheduleDraw();
}
function renderThemes() {
  const box = $('themes');
  box.innerHTML = '';
  for (const [id, t] of Object.entries(THEMES)) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'theme';
    b.setAttribute('aria-pressed', String(state.theme === id));
    b.innerHTML = `<span class="sw" style="background:linear-gradient(135deg, ${t.swatch[0]} 50%, ${t.swatch[1]} 50%)"></span><span></span>`;
    b.lastChild.textContent = t.name;
    b.addEventListener('click', () => applyTheme(id));
    box.appendChild(b);
  }
}
function seasonDate() {
  return parseIso(state.term.start) || new Date();
}
function renderSeason() {
  const box = $('season');
  const sug = suggestTheme(seasonDate());
  const show = sug.theme !== state.theme && state.seasonDismissed !== `${sug.theme}|${state.term.start}`;
  box.hidden = !show;
  if (!show) return;
  const when = state.term.start ? `Your term starts on ${longDate(seasonDate())}` : 'At this time of year';
  $('seasonText').textContent = `${when}, the ${THEMES[sug.theme].name} theme fits (${sug.why}).`;
  $('seasonUse').textContent = `Use ${THEMES[sug.theme].name}`;
  $('seasonUse').onclick = () => applyTheme(sug.theme);
  $('seasonNo').onclick = () => { state.seasonDismissed = `${sug.theme}|${state.term.start}`; box.hidden = true; save(); };
}

/* ---------- Brand pictures ---------- */
function currentPics(kind) {
  const theme = THEMES[state.theme];
  return state[kind] || theme[kind] || [];
}

function renderPics() {
  $('picBox').hidden = state.decorations === false;
  for (const kind of ['cornerPics', 'footPics']) {
    const box = $(kind);
    box.innerHTML = '';
    const chosen = currentPics(kind);
    for (const el of ELEMENTS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pic';
      const pos = chosen.indexOf(el.id);
      b.setAttribute('aria-pressed', String(pos >= 0));
      b.title = el.label;
      b.setAttribute('aria-label', el.label);
      b.innerHTML = `<img alt="" src="${el.src}" loading="lazy"><span class="n">${pos >= 0 && kind === 'footPics' ? pos + 1 : ''}</span>`;
      b.addEventListener('click', () => {
        let list = [...currentPics(kind)];
        if (pos >= 0) list.splice(pos, 1);
        else {
          list.push(el.id);
          if (kind === 'cornerPics' && list.length > 2) list = list.slice(-2);
        }
        state[kind] = list;
        renderPics();
        scheduleDraw();
      });
      box.appendChild(b);
    }
  }
}

function option(value, text, selected) {
  const o = document.createElement('option');
  o.value = value;
  o.textContent = text;
  if (selected) o.selected = true;
  return o;
}

/* ---------- Venues (add a row for each place you run classes) ---------- */
function renderVenues() {
  const box = $('venues');
  box.innerHTML = '';
  state.venues.forEach((v, vi) => {
    const row = document.createElement('div');
    row.className = 'venue-row';
    const label = document.createElement('label');
    label.textContent = state.venues.length > 1 ? `Venue ${vi + 1}` : 'Venue (optional, shown at the bottom)';
    const input = document.createElement('input');
    input.type = 'text';
    input.id = vi === 0 ? 'venue' : `venue-${vi}`;
    input.maxLength = 60;
    input.placeholder = vi === 0 ? 'e.g. St Mary\'s Parish Hall, Norton' : 'e.g. Community Centre, Stockton';
    input.value = v.name || '';
    input.addEventListener('input', () => { v.name = input.value; refreshVenueSelects(); scheduleDraw(); });
    label.appendChild(input);
    row.appendChild(label);
    if (state.venues.length > 1) {
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'x';
      del.title = 'Remove this venue';
      del.setAttribute('aria-label', `Remove venue ${vi + 1}`);
      del.textContent = '×';
      del.addEventListener('click', () => {
        state.venues.splice(vi, 1);
        state.days.forEach((d) => {
          if (d.venue === vi) d.venue = 0;
          else if (d.venue > vi) d.venue -= 1;
        });
        renderVenues();
        renderDays();
        scheduleDraw();
      });
      row.appendChild(del);
    }
    box.appendChild(row);
  });
  $('venueNote').hidden = state.venues.length < 2;
  $('addVenue').disabled = state.venues.length >= 6;
}
function venueOptionText(v, i) { return (v.name || '').trim() || `Venue ${i + 1}`; }
function refreshVenueSelects() {
  document.querySelectorAll('select[data-venue-for]').forEach((sel) => {
    [...sel.options].forEach((o, i) => { o.textContent = venueOptionText(state.venues[i], i); });
  });
}

/* ---------- Days and classes ---------- */
function renderDays() {
  const box = $('days');
  box.innerHTML = '';
  const several = state.venues.length > 1;
  state.days.forEach((d, di) => {
    const card = document.createElement('div');
    card.className = 'day';

    const head = document.createElement('div');
    head.className = several ? 'day-head three' : 'day-head';
    const dayLabel = document.createElement('label');
    dayLabel.textContent = `Day ${di + 1}`;
    const daySel = document.createElement('select');
    daySel.id = `day-${di}`;
    DAYS.forEach((name) => daySel.appendChild(option(name, name, d.day === name)));
    daySel.addEventListener('change', () => { d.day = daySel.value; scheduleDraw(); });
    dayLabel.appendChild(daySel);
    head.appendChild(dayLabel);
    if (several) {
      const vl = document.createElement('label');
      vl.textContent = 'Venue';
      const vs = document.createElement('select');
      vs.id = `dayvenue-${di}`;
      vs.dataset.venueFor = String(di);
      state.venues.forEach((v, vi) => vs.appendChild(option(String(vi), venueOptionText(v, vi), d.venue === vi)));
      vs.addEventListener('change', () => { d.venue = Number(vs.value); scheduleDraw(); });
      vl.appendChild(vs);
      head.appendChild(vl);
    }
    const noteLabel = document.createElement('label');
    noteLabel.textContent = 'Date or note (optional)';
    const note = document.createElement('input');
    note.type = 'text';
    note.id = `note-${di}`;
    note.maxLength = 40;
    note.placeholder = 'e.g. 20th October';
    note.value = d.note || '';
    note.addEventListener('input', () => { d.note = note.value; scheduleDraw(); });
    noteLabel.appendChild(note);
    head.appendChild(noteLabel);
    card.appendChild(head);

    d.classes.forEach((cls, ci) => {
      const row = document.createElement('div');
      row.className = 'cls';
      const startL = document.createElement('label');
      startL.textContent = 'Start';
      const start = document.createElement('input');
      start.type = 'time';
      start.id = `start-${di}-${ci}`;
      start.value = cls.start || '';
      start.addEventListener('input', () => { cls.start = start.value; scheduleDraw(); });
      startL.appendChild(start);

      const endL = document.createElement('label');
      endL.textContent = 'Finish';
      const end = document.createElement('input');
      end.type = 'time';
      end.id = `end-${di}-${ci}`;
      end.value = cls.end || '';
      end.addEventListener('input', () => { cls.end = end.value; scheduleDraw(); });
      endL.appendChild(end);

      const ageL = document.createElement('label');
      ageL.className = 'age';
      ageL.textContent = 'Age group';
      const age = document.createElement('select');
      age.id = `age-${di}-${ci}`;
      AGES.forEach((a) => age.appendChild(option(a, a, cls.age === a)));
      age.appendChild(option('custom', 'Something else…', cls.age === 'custom'));
      ageL.appendChild(age);

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'x';
      del.title = 'Remove this class';
      del.setAttribute('aria-label', `Remove ${formatTime(cls.start, 'ampm') || 'this'} class`);
      del.textContent = '×';
      del.addEventListener('click', () => { d.classes.splice(ci, 1); renderDays(); scheduleDraw(); });

      const stL = document.createElement('label');
      stL.className = 'sticker';
      stL.textContent = 'Sticker';
      const st = document.createElement('select');
      st.id = `sticker-${di}-${ci}`;
      st.append(option('', 'None', !cls.sticker), option('last', 'LAST SPACE', cls.sticker === 'last'),
        option('few', 'LAST FEW SPACES', cls.sticker === 'few'), option('sold', 'SOLD OUT', cls.sticker === 'sold'));
      st.addEventListener('change', () => { cls.sticker = st.value; scheduleDraw(); });
      stL.appendChild(st);

      row.append(startL, endL, ageL, del);

      if (cls.age === 'custom') {
        const cl = document.createElement('label');
        cl.className = 'custom';
        cl.textContent = 'Type the age group or class name';
        const ci2 = document.createElement('input');
        ci2.type = 'text';
        ci2.id = `custom-${di}-${ci}`;
        ci2.maxLength = 40;
        ci2.placeholder = 'e.g. 3 - 9 months';
        ci2.value = cls.custom || '';
        ci2.addEventListener('input', () => { cls.custom = ci2.value; scheduleDraw(); });
        cl.appendChild(ci2);
        row.appendChild(cl);
      }
      row.appendChild(stL);
      age.addEventListener('change', () => {
        const wasCustom = cls.age === 'custom';
        cls.age = age.value;
        if (wasCustom !== (cls.age === 'custom')) renderDays();
        scheduleDraw();
      });
      card.appendChild(row);
    });

    const btns = document.createElement('div');
    btns.className = 'btns';
    const add = document.createElement('button');
    add.type = 'button';
    add.className = 'link';
    add.textContent = '+ Add a class';
    add.addEventListener('click', () => {
      const last = d.classes[d.classes.length - 1];
      d.classes.push({ start: last ? addMinutes(last.start, 90) : '10:00', age: '0 - 13 months' });
      renderDays();
      scheduleDraw();
    });
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'link quiet';
    copy.textContent = 'Copy to next day';
    copy.disabled = state.days.length >= MAX_DAYS;
    copy.addEventListener('click', () => {
      const next = clone(d);
      next.classes.forEach((c) => delete c.sticker);
      next.day = DAYS[(DAYS.indexOf(d.day) + 1) % 7];
      state.days.splice(di + 1, 0, next);
      renderDays();
      scheduleDraw();
    });
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'link quiet';
    remove.textContent = 'Remove day';
    remove.addEventListener('click', () => { state.days.splice(di, 1); renderDays(); scheduleDraw(); });
    btns.append(add, copy, remove);
    card.appendChild(btns);
    box.appendChild(card);
  });
  $('addDay').disabled = state.days.length >= MAX_DAYS;
  $('addVenueDay').hidden = state.venues.length < 2;
  $('addVenueDay').disabled = state.days.length >= MAX_DAYS;
}

function addMinutes(t, mins) {
  if (!t) return '10:00';
  const [h, m] = t.split(':').map(Number);
  const total = Math.min(h * 60 + m + mins, 23 * 60 + 59);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

/* ---------- Term dates ---------- */
function usedDayNames() { return [...new Set(state.days.map((d) => d.day))]; }
function currentTerm() {
  const t = state.term;
  return termDates(t.start, t.weeks, t.skip ? [t.skip] : [], usedDayNames());
}
// Guess half term again when the start or length changes, unless they've set it themselves
function autoSkip() {
  const t = state.term;
  if (!t.skipAuto) return;
  const start = parseIso(t.start);
  if (!start) { t.skip = ''; return; }
  const end = addDays(start, ((parseInt(t.weeks, 10) || 10) + 1) * 7);
  const g = halfTermGuess(start, end);
  t.skip = g ? isoDate(g) : '';
  $('termSkip').value = t.skip;
}
function termDatesText() {
  const t = currentTerm();
  if (!t) return '';
  const lines = [];
  if (t.first) lines.push(`Term: ${longDate(t.first)} to ${longDate(t.last)}${t.skipped.length ? ` (no classes w/c ${t.skipped.map(longDate).join(', ')})` : ''}`);
  for (const d of t.days) lines.push(`${d.day}s: ${d.dates.map(shortDate).join(', ')}`);
  return lines.join('\n');
}
function renderTerm() {
  const t = currentTerm();
  const box = $('termOut');
  box.innerHTML = '';
  $('termActions').hidden = !t;
  if (!t) {
    box.textContent = 'Pick the first day of term to see every session date.';
    return;
  }
  const sum = document.createElement('p');
  sum.className = 'term-sum';
  sum.textContent = t.first
    ? `${parseInt(state.term.weeks, 10) || 0} weeks of classes, ${longDate(t.first)} to ${longDate(t.last)}.${t.skipped.length ? ` Half term (no classes): week of ${t.skipped.map(longDate).join(', ')}.` : ''}`
    : 'Add a day to see its dates.';
  box.appendChild(sum);
  const dl = document.createElement('dl');
  for (const d of t.days) {
    const dt = document.createElement('dt');
    dt.textContent = `${d.day}s`;
    const dd = document.createElement('dd');
    dd.textContent = d.dates.map(shortDate).join(', ');
    dl.append(dt, dd);
  }
  box.appendChild(dl);
}

/* ---------- Saved copies and next term ---------- */
function readCopies() { return readJSON(COPIES_KEY) || []; }
function writeCopies(list) {
  try { localStorage.setItem(COPIES_KEY, JSON.stringify(list)); return true; } catch { return false; }
}
function saveCopy(name) {
  const list = readCopies();
  list.unshift({ name, when: new Date().toISOString(), state: clone(state) });
  writeCopies(list.slice(0, 20));
  renderCopies();
}
function openState(st) {
  state = upgrade(clone(st));
  startForm();
  draw();
}
function renderCopies() {
  const list = readCopies();
  const box = $('copies');
  box.innerHTML = '';
  if (!list.length) {
    box.innerHTML = '<p class="note">No saved copies yet.</p>';
    return;
  }
  list.forEach((item, i) => {
    const row = document.createElement('div');
    row.className = 'copy-row';
    const name = document.createElement('span');
    name.textContent = `${item.name} · ${new Date(item.when).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`;
    const open = document.createElement('button');
    open.type = 'button';
    open.className = 'link';
    open.textContent = 'Open';
    open.addEventListener('click', () => { openState(item.state); statusEl.textContent = `Opened "${item.name}".`; });
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'link quiet';
    del.textContent = 'Delete';
    del.addEventListener('click', () => { const l = readCopies(); l.splice(i, 1); writeCopies(l); renderCopies(); });
    row.append(name, open, del);
    box.appendChild(row);
  });
}
// Keeps venues, classes and details; clears last term's stickers and dates; picks the season's theme
function startNextTerm(startIso) {
  saveCopy(`${state.title || 'Timetable'} (before next term)`);
  state.days.forEach((d) => { d.classes.forEach((c) => delete c.sticker); });
  state.term = Object.assign({}, state.term, { start: startIso, skipAuto: true });
  state.titleEdited = false;
  const sug = suggestTheme(parseIso(startIso) || new Date());
  state.theme = sug.theme;
  state.title = THEMES[sug.theme].title;
  state.cornerPics = null;
  state.footPics = null;
  startForm();
  autoSkip();
  draw();
  statusEl.textContent = `Ready for next term: ${THEMES[sug.theme].name} theme, stickers cleared, and your venues, classes and details kept. Last term is saved under "Saved copies".`;
}

/* ---------- Filling the form ---------- */
function fillFields() {
  $('title').value = state.title || '';
  $('size').value = state.size;
  $('timeFmt').value = state.timeFmt;
  $('brackets').checked = state.brackets !== false;
  $('decorations').checked = state.decorations !== false;
  for (const k of ['name', 'phone', 'link']) $(`c-${k}`).value = state.contact[k] || '';
  $('showContact').checked = Boolean(state.showContact);
  $('qr').checked = Boolean(state.qr);
  $('termStart').value = state.term.start || '';
  $('termWeeks').value = state.term.weeks || 10;
  $('termSkip').value = state.term.skip || '';
  $('showTerm').checked = Boolean(state.showTerm);
}
function startForm() {
  renderThemes();
  fillFields();
  renderPics();
  renderVenues();
  renderDays();
  renderCopies();
}

function bindFields() {
  const title = $('title');
  title.addEventListener('input', () => { state.title = title.value; state.titleEdited = true; scheduleDraw(); });
  const size = $('size');
  for (const [id, sz] of Object.entries(SIZES)) size.appendChild(option(id, sz.label, state.size === id));
  size.addEventListener('change', () => { state.size = size.value; scheduleDraw(); });
  $('timeFmt').addEventListener('change', () => { state.timeFmt = $('timeFmt').value; scheduleDraw(); });
  $('brackets').addEventListener('change', () => { state.brackets = $('brackets').checked; scheduleDraw(); });
  $('decorations').addEventListener('change', () => { state.decorations = $('decorations').checked; renderPics(); scheduleDraw(); });
  $('themePics').addEventListener('click', () => {
    state.cornerPics = null;
    state.footPics = null;
    renderPics();
    scheduleDraw();
  });

  for (const k of ['name', 'phone', 'link']) {
    $(`c-${k}`).addEventListener('input', () => { state.contact[k] = $(`c-${k}`).value; scheduleDraw(); });
  }
  $('showContact').addEventListener('change', () => { state.showContact = $('showContact').checked; scheduleDraw(); });
  $('qr').addEventListener('change', () => { state.qr = $('qr').checked; scheduleDraw(); });

  $('addVenue').addEventListener('click', () => {
    state.venues.push({ name: '' });
    renderVenues();
    renderDays();
    $(`venue-${state.venues.length - 1}`).focus();
    scheduleDraw();
  });

  $('addDay').addEventListener('click', () => {
    const last = state.days[state.days.length - 1];
    const day = last ? DAYS[(DAYS.indexOf(last.day) + 1) % 7] : 'Monday';
    state.days.push({ day, note: '', venue: last ? last.venue : 0, classes: [{ start: '10:00', age: '0 - 13 months' }] });
    renderDays();
    scheduleDraw();
  });
  // Same day again, at the next venue: for franchisees who run two venues on one day
  $('addVenueDay').addEventListener('click', () => {
    const last = state.days[state.days.length - 1];
    const next = last ? clone(last) : { day: 'Monday', note: '', classes: [{ start: '10:00', age: '0 - 13 months' }] };
    next.classes.forEach((c) => delete c.sticker);
    next.venue = last ? (last.venue + 1) % state.venues.length : 0;
    state.days.push(next);
    renderDays();
    scheduleDraw();
  });

  // Term dates
  $('termStart').addEventListener('input', () => { state.term.start = $('termStart').value; autoSkip(); scheduleDraw(); });
  $('termWeeks').addEventListener('input', () => { state.term.weeks = $('termWeeks').value; autoSkip(); scheduleDraw(); });
  $('termSkip').addEventListener('input', () => { state.term.skip = $('termSkip').value; state.term.skipAuto = false; scheduleDraw(); });
  $('termGuess').addEventListener('click', () => { state.term.skipAuto = true; autoSkip(); scheduleDraw(); });
  $('termNoSkip').addEventListener('click', () => { state.term.skip = ''; state.term.skipAuto = false; $('termSkip').value = ''; scheduleDraw(); });
  $('showTerm').addEventListener('change', () => { state.showTerm = $('showTerm').checked; scheduleDraw(); });
  $('copyTerm').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(termDatesText());
      statusEl.textContent = 'Term dates copied. Paste them into a message or your booking system.';
    } catch { statusEl.textContent = 'Your browser would not copy. Select the dates and copy them yourself.'; }
  });

  // Saved copies and next term
  $('saveCopy').addEventListener('click', () => {
    const name = $('copyName').value.trim() || state.title || 'Timetable';
    saveCopy(name);
    $('copyName').value = '';
    statusEl.textContent = `Saved a copy called "${name}". Find it under "Saved copies".`;
  });
  $('nextTerm').addEventListener('click', () => {
    $('nextTermBox').hidden = false;
    const d = $('nextTermDate');
    if (!d.value) d.value = isoDate(mondayOf(addDays(new Date(), 7)));
    d.focus();
  });
  $('nextTermGo').addEventListener('click', () => {
    if (!$('nextTermDate').value) { $('nextTermDate').focus(); return; }
    $('nextTermBox').hidden = true;
    startNextTerm($('nextTermDate').value);
  });

  for (const [inputId, key] of [['logoFile', 'logo'], ['bgFile', 'background']]) {
    $(inputId).addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        images[key] = await loadImage(reader.result);
        if (key === 'logo') images.customLogo = true;
        saveImage(key, reader.result);
        draw();
      };
      reader.readAsDataURL(file);
    });
  }
  $('clearImages').addEventListener('click', async () => {
    images.logo = await loadImage(LOGO_SRC);
    images.customLogo = false;
    images.background = null;
    saveImage('logo', null);
    saveImage('background', null);
    $('logoFile').value = '';
    $('bgFile').value = '';
    draw();
  });

  // Start again, with a confirm step inside the page
  $('reset').addEventListener('click', () => {
    const row = $('resetRow');
    row.innerHTML = '';
    const box = document.createElement('div');
    box.className = 'confirm';
    box.innerHTML = '<span>Clear all your days, times and details?</span>';
    const yes = document.createElement('button');
    yes.type = 'button';
    yes.className = 'link';
    yes.textContent = 'Yes, start again';
    yes.addEventListener('click', () => {
      try { localStorage.removeItem(STORE_KEY); } catch { /* ignore */ }
      location.href = location.href.split('#')[0].split('?')[0];
    });
    const no = document.createElement('button');
    no.type = 'button';
    no.className = 'link quiet';
    no.textContent = 'Keep my details';
    no.addEventListener('click', () => location.reload());
    box.append(yes, no);
    row.appendChild(box);
  });
}

/* ---------- Downloads, sharing ---------- */
function slug(text, fallback) {
  return (text || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || fallback;
}
function fileName(sizeId = state.size) {
  return `${slug(state.title, 'timetable')}-${(SIZES[sizeId] || {}).file || sizeId}.png`;
}

$('download').addEventListener('click', () => gate(() => {
  draw();
  canvas.toBlob((blob) => {
    downloadBlob(blob, fileName());
    statusEl.textContent = `Saved ${fileName()} to your downloads.`;
  }, 'image/png');
}));

$('copy').addEventListener('click', async () => {
  draw();
  try {
    const blob = await new Promise((r) => canvas.toBlob(r, 'image/png'));
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    statusEl.textContent = 'Copied. Paste it into Facebook, WhatsApp or Canva.';
  } catch {
    statusEl.textContent = 'Your browser would not copy the image. Use Download instead.';
  }
});

$('allSizes').addEventListener('click', () => gate(async () => {
  statusEl.textContent = 'Making every size…';
  const files = await timetableFiles(state, images, '');
  downloadBlob(await makeZip(files), `${slug(state.title, 'timetable')}-all-sizes.zip`);
  statusEl.textContent = `Saved ${files.length} sizes in one zip file: ${files.map((f) => f.label).join(', ')}.`;
}));

$('pack').addEventListener('click', () => gate(async () => {
  $('pack').disabled = true;
  try {
    const result = await campaignPack(state, images, (msg) => { statusEl.textContent = msg; });
    statusEl.textContent = result;
  } finally { $('pack').disabled = false; }
}));

$('share').addEventListener('click', async () => {
  const link = await shareLink(state);
  $('shareOut').hidden = false;
  $('shareLink').value = link;
  $('shareLink').select();
  try {
    await navigator.clipboard.writeText(link);
    statusEl.textContent = 'Link copied. Anyone who opens it sees this timetable filled in, ready to check or copy. Your own logo or photo isn\'t included.';
  } catch {
    statusEl.textContent = 'Copy the link below and send it.';
  }
});

// Someone opened a shared link
async function checkSharedLink() {
  const m = /[#&]t=([A-Za-z0-9_-]+)/.exec(location.hash);
  if (!m) return;
  const shared = await decodeShare(m[1]);
  const clean = () => history.replaceState(null, '', location.href.split('#')[0]);
  if (!shared) {
    statusEl.textContent = 'That link didn\'t work. It may have been cut short when it was sent.';
    clean();
    return;
  }
  const useIt = () => {
    if (savedState) saveCopy(`My timetable before opening a link (${new Date().toLocaleDateString('en-GB')})`);
    // keep the person's own name; phone and link come from the timetable they were sent
    const mine = state.contact || {};
    openState(Object.assign(clone(EXAMPLE), shared, { contact: Object.assign({ name: mine.name || '' }, shared.contact) }));
    $('sharedBox').hidden = true;
    statusEl.textContent = 'Opened the timetable from the link. Change anything you like; it\'s now saved on this device.';
    clean();
  };
  if (!savedState) { useIt(); return; }
  $('sharedBox').hidden = false;
  $('sharedOpen').onclick = useIt;
  $('sharedKeep').onclick = () => { $('sharedBox').hidden = true; clean(); };
}

$('form').addEventListener('submit', (e) => e.preventDefault());

(async function start() {
  try {
    for (const key of ['logo', 'background']) {
      const src = localStorage.getItem(`${STORE_KEY}-${key}`);
      if (src) {
        images[key] = await loadImage(src);
        if (key === 'logo' && images.logo) images.customLogo = true;
      }
    }
  } catch { /* ignore */ }
  // The official logo artwork and brand pictures
  if (!images.logo) images.logo = await loadImage(LOGO_SRC);
  await Promise.all(ELEMENTS.map(async (el) => { images.elements[el.id] = await loadImage(el.src); }));

  const params = new URLSearchParams(location.search);
  if (!savedState) {
    // First visit: start with the theme for the time of year
    const sug = suggestTheme(new Date());
    state.theme = sug.theme;
    state.title = THEMES[sug.theme].title;
  } else {
    $('welcome').hidden = false;
  }
  bindFields();
  startForm();
  if (params.get('theme') && THEMES[params.get('theme')]) {
    applyTheme(params.get('theme'));
    history.replaceState(null, '', location.pathname + location.hash);
  }
  try { await Promise.all(['800 30px Nunito', '700 30px Nunito', '900 30px Nunito', '400 30px Delius', '400 30px Andika'].map((f) => document.fonts.load(f))); } catch { /* fallback font */ }
  draw();
  checkSharedLink();
})();
