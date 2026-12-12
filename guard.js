/* Brand checks. Looks at the details and at what the drawing had to do to fit them,
   and lists anything to fix before the timetable goes out.
   level 'warn': breaks the brand book or will look wrong. level 'tip': worth a look. */

function brandChecks(state, report, extra = {}) {
  const out = [];
  const warn = (text) => out.push({ level: 'warn', text });
  const tip = (text) => out.push({ level: 'tip', text });
  const title = (state.title || '').trim();

  // Words
  if (!title) tip('There\'s no title. Most timetables say which term it is, like "Spring Term".');
  if (title.length > 28 || report.titleScale < 0.72) warn(`The title is long (${title.length} letters), so it has been shrunk. Keep it short, like "Spring Term", and put extra details in the venue box.`);
  if (/[A-Z]{4,}/.test(title) && title === title.toUpperCase()) tip('The title is all in capitals. The brand uses normal capitals ("Spring Term"), which is easier to read.');
  if (/!{2,}/.test(title)) tip('One exclamation mark is plenty in the title.');
  if (!report.fits) warn('There\'s too much text to fit, so some of it may overlap. Remove a class, shorten an age group, or pick a taller size.');
  else if (report.textScale < 0.65) warn(`The class text had to shrink to ${Math.round(report.textScale * 100)}% to fit, which will be hard to read on a phone. Try fewer classes per day, shorter age groups, or a taller size.`);
  if (report.footScale < 0.7) warn('The writing at the bottom (venue and contact details) is long, so it has been shrunk. Shorten the venue name, or untick "Show my phone number and website".');

  // Brand colour pairings, measured behind the title
  const t = report.title;
  const theme = THEMES[state.theme] || THEMES.spring;
  if (t && title) {
    const ink = theme.titleColour !== BRAND.white;
    if (ink && (t.yellow > 0.35 || t.green > 0.35)) warn('The title is dark grey on brand yellow or green. The brand book doesn\'t allow black on the primary colours. Choose a different background photo or theme.');
    else if (!ink && t.yellow > 0.35) warn('The title is white on brand yellow, which the brand book doesn\'t allow. Choose a different background photo or theme.');
    else if (t.contrast < 2.2) warn('The title is hard to read against the background. Choose a plainer background photo or a different theme.');
  }
  if (extra.customLogo) warn('You\'ve uploaded your own logo. The brand book asks for the official logo, unchanged. Only use the official logo file, or remove it under "Use a different logo".');
  if (extra.background) tip('You\'re using your own background photo. Check the title stands out, and that you have permission from any parents whose babies are in it.');

  // Classes
  (state.days || []).forEach((d) => {
    const name = d.day || 'A day';
    if (!d.classes.length) warn(`${name} has no classes. Add one or remove the day.`);
    d.classes.forEach((cls) => {
      if (!cls.start) warn(`A class on ${name} has no start time.`);
      if (cls.start && cls.end && cls.end <= cls.start) warn(`A class on ${name} finishes (${formatTime(cls.end, 'ampm')}) before it starts (${formatTime(cls.start, 'ampm')}).`);
      if (cls.age === 'custom' && !(cls.custom || '').trim()) warn(`A class on ${name} has "Something else" as its age group but nothing typed in.`);
    });
    const starts = d.classes.map((cls) => cls.start).filter(Boolean);
    if (new Set(starts).size < starts.length) tip(`${name} has two classes at the same time. Check that's right.`);
  });
  const seen = new Set();
  for (const d of state.days || []) {
    const key = `${d.day}|${dayVenue(state, d)}|${(d.note || '').trim()}`;
    if (seen.has(key)) tip(`${d.day} appears twice at the same place. If they're at different venues, pick the venue for each.`);
    seen.add(key);
  }

  // QR code and contact details
  if (report.qr === 'nolink') warn('The QR code needs your booking page link. Add it under "Your details", or switch the QR code off.');
  if (state.showContact && !((state.contact || {}).phone || (state.contact || {}).link)) tip('"Show my phone number and website" is ticked, but you haven\'t added either yet.');
  if (state.size === 'cover' && (state.days || []).length > 5) tip('Facebook covers are short. With this many days, the story or A4 size will be easier to read.');
  return out;
}
