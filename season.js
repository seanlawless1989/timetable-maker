/* Dates: which theme suits a time of year, and the session dates for a term. */

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MON = MONTHS.map((m) => m.slice(0, 3));
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// Dates are handled as local calendar days written yyyy-mm-dd, so time zones never shift them
function isoDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function parseIso(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
}
function addDays(d, n) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  return x;
}
function mondayOf(d) {
  return addDays(d, -((d.getDay() + 6) % 7));
}
function shortDate(d) { return `${d.getDate()} ${MON[d.getMonth()]}`; }
function longDate(d) { return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`; }

// Easter Sunday (Gregorian calendar, the "anonymous" algorithm)
function easterSunday(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(y, month - 1, day);
}

/* The theme that suits a date, with a few words on why.
   Christmas in December, New Year in January, Easter around Easter, and so on. */
function suggestTheme(date) {
  const d = date || new Date();
  const y = d.getFullYear(), m = d.getMonth(), day = d.getDate();
  const easter = easterSunday(y);
  const fromEaster = Math.round((d - easter) / 86400000);
  if (m === 11) return { theme: 'christmas', why: 'it\'s December' };
  if (m === 0 && day <= 20) return { theme: 'newYear', why: 'it\'s the new year' };
  if (fromEaster >= -21 && fromEaster <= 7) return { theme: 'easter', why: `Easter is on ${shortDate(easter)}` };
  if (m === 0 || m === 1 || m === 2) return { theme: 'spring', why: 'spring term is starting' };
  if (m === 6 && day >= 15) return { theme: 'summerHoliday', why: 'it\'s the summer holidays' };
  if (m === 7) return { theme: 'summerHoliday', why: 'it\'s the summer holidays' };
  if (m >= 3 && m <= 6) return { theme: 'summer', why: 'summer term is starting' };
  if (m === 9 && day >= 15) return { theme: 'pumpkin', why: 'it\'s nearly Halloween' };
  return { theme: 'autumn', why: 'autumn term is starting' };
}

/* A best guess at the half-term week (its Monday) that falls inside a term.
   English councils mostly use: mid February, the week of the late May bank holiday,
   and the last week of October. Franchisees can change it, because areas differ. */
function halfTermGuess(start, end) {
  const out = [];
  for (let y = start.getFullYear(); y <= end.getFullYear(); y++) {
    // Monday between 12 and 18 February
    for (let dd = 12; dd <= 18; dd++) { const x = new Date(y, 1, dd); if (x.getDay() === 1) out.push(x); }
    // last Monday in May, and last Monday in October
    for (const mo of [4, 9]) {
      let x = new Date(y, mo + 1, 0);
      while (x.getDay() !== 1) x = addDays(x, -1);
      out.push(x);
    }
  }
  return out.find((x) => x >= mondayOf(start) && x <= end) || null;
}

/* Session dates for each day of the week.
   start: first date of term, weeks: classes per day, skip: list of week-beginning Mondays to miss out. */
function termDates(startIso, weeks, skipIsos, dayNames) {
  const start = parseIso(startIso);
  const n = Math.max(1, Math.min(52, parseInt(weeks, 10) || 0));
  if (!start) return null;
  const skips = (skipIsos || []).map(parseIso).filter(Boolean).map((d) => isoDate(mondayOf(d)));
  const result = [];
  const skipped = new Set();
  for (const name of dayNames) {
    const wd = WEEKDAYS.indexOf(name);
    if (wd < 0) continue;
    let d = addDays(start, (wd - start.getDay() + 7) % 7);
    const dates = [];
    while (dates.length < n) {
      if (skips.includes(isoDate(mondayOf(d)))) skipped.add(isoDate(mondayOf(d)));
      else dates.push(d);
      d = addDays(d, 7);
    }
    result.push({ day: name, dates });
  }
  const all = result.flatMap((r) => r.dates);
  if (!all.length) return { days: result, first: null, last: null, skipped: [] };
  const first = new Date(Math.min(...all)), last = new Date(Math.max(...all));
  return { days: result, first, last, skipped: [...skipped].sort().map(parseIso) };
}

// "5 Jan – 19 Mar 2027 · no classes 15 – 19 Feb", for under the title
function termLine(t) {
  if (!t || !t.first) return '';
  const sameYear = t.first.getFullYear() === t.last.getFullYear();
  let s = `${sameYear ? shortDate(t.first) : longDate(t.first)} – ${longDate(t.last)}`;
  if (t.skipped.length) {
    s += ` · No classes ${t.skipped.map((m) => `w/c ${shortDate(m)}`).join(', ')}`;
  }
  return s;
}
