/* Email builder for franchisees. Builds a branded HTML email from fixed wording,
   the classes on the timetable page and the franchisee's own details, then copies it
   so they can paste it into Outlook or Gmail. Nothing is sent anywhere by this page.

   Email clients are fussy, so the email is built the old-fashioned way: tables for layout,
   every style inline, web-safe fonts after the brand fonts, and pictures linked from
   this website by their full address (email clients block pictures stored inside the email). */

const TT_KEY = 'bs-timetable-v1';
const MSG_KEY = 'bs-messages-v1';
const EMAIL_KEY = 'bs-email-v1';

// Where the logo and brand pictures are hosted. When the page runs from the live site
// it uses its own address, so a copy of the site on another address still works.
const LIVE = 'https://seanlawless1989.github.io/timetable-maker/';
const BASE = /^https?:$/.test(location.protocol) && !/^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(location.hostname)
  ? new URL('.', location.href).href
  : LIVE;

const BRAND = { green: '#75C044', greenDark: '#3E7F1E', yellow: '#FFEB00', yellowTint: '#FFFCD5', greenTint: '#E8F1D9', ink: '#58595B', white: '#FFFFFF' };
const FONT = "'Museo Sans Rounded', Nunito, Arial, Helvetica, sans-serif";
const SUB = "Delius, 'Trebuchet MS', Arial, Helvetica, sans-serif";

// Colour sets. Text pairings follow the brand book: white or yellow on green,
// green on yellow or white, black tint on the tints and white.
const LOOKS = [
  { id: 'green', name: 'Green', sw: [BRAND.green, BRAND.yellow], page: BRAND.yellowTint, band: BRAND.green, head: BRAND.white, accent: BRAND.yellow, foot: BRAND.greenTint },
  { id: 'yellow', name: 'Yellow', sw: [BRAND.yellow, BRAND.green], page: BRAND.greenTint, band: BRAND.yellow, head: BRAND.greenDark, accent: BRAND.green, foot: BRAND.yellowTint },
  { id: 'soft', name: 'Soft', sw: [BRAND.greenTint, BRAND.yellowTint], page: BRAND.yellowTint, band: BRAND.greenTint, head: BRAND.ink, accent: BRAND.green, foot: BRAND.greenTint },
];

// Brand pictures and their sizes in pixels, so the email can give each one a width and height
const PICS = [
  ['flower', 'Flower', 457, 640], ['sun', 'Sun', 640, 639], ['moon', 'Moon', 640, 640], ['rain', 'Rain cloud', 455, 640],
  ['corn', 'Corn', 418, 640], ['star', 'Sleepy star', 620, 640], ['stars-yellow-1', 'Yellow star', 613, 640],
  ['stars-green-1', 'Green star', 613, 640], ['duck', 'Duck', 640, 574], ['frog', 'Frog', 514, 640],
  ['beach-ball', 'Beach ball', 640, 639], ['jingle-bell', 'Jingle bell', 453, 640], ['shakers-1', 'Shakers', 640, 552],
  ['shaker-blue', 'Blue shaker', 378, 640], ['cow-puppet', 'Cow puppet', 194, 640], ['giraffe-puppet', 'Giraffe puppet', 312, 640],
  ['girl', 'Girl saying hello', 502, 640], ['boy', 'Boy waving', 450, 640], ['friends-6', 'Three friends', 640, 380],
  ['friends-4', 'Four friends', 640, 285], ['note-5', 'Music notes', 490, 640], ['ribbons-8', 'Ribbons', 407, 640],
  ['say-hello', 'Say hello', 313, 300],
].map(([id, label, w, h]) => ({ id, label, w, h }));
const MAX_PICS = 3;

// ---- saved details ---------------------------------------------------------

function readJSON(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}
const tt = readJSON(TT_KEY) || { days: [], venue: '', timeFmt: 'ampm' };
const msgMe = readJSON(MSG_KEY) || {};
const saved = readJSON(EMAIL_KEY) || {};
// name, area, phone and booking link start from the Messages page if they were typed there
const me = Object.assign({ name: msgMe.name || '', area: msgMe.area || '', phone: msgMe.phone || '', link: msgMe.link || '', email: '', facebook: '', instagram: '' }, saved.me);
const draft = Object.assign({ template: 'news', look: 'green', pics: ['stars-yellow-1', 'girl', 'stars-green-1'] }, saved.draft);
function save() {
  try { localStorage.setItem(EMAIL_KEY, JSON.stringify({ me, draft })); } catch { /* storage unavailable */ }
}

// ---- wording ---------------------------------------------------------------

const or = (v, fallback) => (v && String(v).trim()) || fallback;
const area = () => or(me.area, 'Baby Sensory');

const TEMPLATES = [
  {
    id: 'news', name: 'Newsletter',
    subject: () => `News from ${area()}`,
    preheader: () => 'What\'s coming up in class, and a few dates for your diary.',
    heading: () => 'Hello from Baby Sensory!',
    body: () => `Hi everyone,\n\nThank you for another lovely few weeks of classes. It's been wonderful watching your little ones explore, giggle and discover something new each week.\n\nHere's what's coming up:\n- Our themed week starts soon, with new songs and sensory surprises\n- Bring along a camera for some special photo moments\n- Remember to rebook for next term to keep your place\n\nAs always, just reply to this email if you have any questions.`,
    classes: false, cta: 'Book your place',
  },
  {
    id: 'spaces', name: 'Spaces available',
    subject: () => `Spaces available at ${area()}`,
    preheader: () => 'A few places have come up in our classes. Book before they go!',
    heading: () => 'Spaces available!',
    body: () => `Hi everyone,\n\nWe have a few spaces in the classes below. Places go quickly, so book soon if you'd like one.\n\nPlease share this with any friends who might like to come along too.`,
    classes: true, hideSold: true, classesTitle: 'Classes with spaces', cta: 'Book now',
  },
  {
    id: 'term', name: 'New term booking',
    subject: () => `Booking is open for next term at ${area()}`,
    preheader: () => 'Our new term timetable is here. Book early to keep your favourite class.',
    heading: () => 'Next term is open for booking',
    body: () => `Hi everyone,\n\nOur new term timetable is ready, and booking is now open!\n\nIf you'd like to keep your place in your current class, please book soon, as any spaces will then be offered to families on the waiting list.\n\nWe can't wait to see you all next term.`,
    classes: true, hideSold: false, classesTitle: 'Our classes', cta: 'Book next term',
  },
  {
    id: 'welcome', name: 'Welcome',
    subject: () => `Welcome to ${area()}`,
    preheader: () => 'Everything you need to know before your first class.',
    heading: () => 'Welcome to Baby Sensory!',
    body: () => `Hi,\n\nWelcome to ${area()}! We're so pleased you're joining us.\n\nA few things before your first class:\n- Please arrive a few minutes early so you can both settle in\n- Bring a blanket or a towel for your baby to lie on\n- There's no need to bring any toys, we have everything ready\n\nIf you have any questions at all, just reply to this email.`,
    classes: false, cta: '',
  },
  {
    id: 'event', name: 'Special event',
    subject: () => `Join us for a special class at ${area()}`,
    preheader: () => 'A special themed class for you and your little one.',
    heading: () => 'You\'re invited!',
    body: () => `Hi everyone,\n\nWe're holding a special themed class, and we'd love you to join us.\n\nDate: (add the date)\nTime: (add the time)\nWhere: ${or(tt.venue, '(add the venue)')}\n\nPlaces are limited, so please book early.`,
    classes: false, cta: 'Book your place',
  },
  {
    id: 'thanks', name: 'End of term thank you',
    subject: () => `Thank you for a lovely term`,
    preheader: () => 'A big thank you from all of us at Baby Sensory.',
    heading: () => 'Thank you for a wonderful term!',
    body: () => `Hi everyone,\n\nThank you so much for a wonderful term at ${area()}. It's been lovely watching your little ones grow and discover new things each week.\n\nWe hope you have a lovely break, and we'd love to see you again next term.`,
    classes: false, cta: 'Book next term',
  },
  {
    id: 'blank', name: 'Blank email',
    subject: () => '', preheader: () => '', heading: () => '', body: () => '', classes: false, cta: '',
  },
];

function applyTemplate(t) {
  Object.assign(draft, {
    template: t.id,
    subject: t.subject(), preheader: t.preheader(), heading: t.heading(), body: t.body(),
    showClasses: t.classes, hideSold: Boolean(t.hideSold), classesTitle: t.classesTitle || 'Our classes',
    cta: t.cta, ctaLink: '',
  });
}
if (draft.subject === undefined) applyTemplate(TEMPLATES.find((t) => t.id === draft.template) || TEMPLATES[0]);

// ---- classes from the timetable page ---------------------------------------

function time(t) {
  if (!t) return '';
  const [hS, m = '00'] = t.split(':');
  const h = Number(hS);
  if (tt.timeFmt === '24h') return `${String(h).padStart(2, '0')}:${m}`;
  const h12 = h % 12 || 12, suf = h < 12 ? 'am' : 'pm';
  return tt.timeFmt === 'short' && m === '00' ? `${h12}${suf}` : `${h12}:${m}${suf}`;
}
const STICKER = { last: 'Last space!', few: 'Last few spaces', sold: 'Sold out' };
function classDays() {
  return (tt.days || []).map((d) => ({
    day: d.day || '',
    place: [(tt.venue ? '' : d.venueName || ''), (d.note || '').trim()].filter(Boolean).join(', '),
    classes: (d.classes || [])
      .filter((c) => !(draft.hideSold && c.sticker === 'sold'))
      .map((c) => ({
        time: `${time(c.start)}${c.end ? ` – ${time(c.end)}` : ''}`,
        age: c.age === 'custom' ? (c.custom || '').trim() : c.age || '',
        sticker: c.sticker || '',
      })),
  })).filter((d) => d.classes.length);
}

// ---- building the email ----------------------------------------------------

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Only web, email and phone links; a bare "www.…" or "facebook.com/…" gets https:// in front
function safeUrl(u) {
  const v = (u || '').trim();
  if (!v) return '';
  if (/^(https?:|mailto:|tel:)/i.test(v)) return v;
  if (/^[\w.-]+\.[a-z]{2,}(\/|$)/i.test(v)) return `https://${v}`;
  return '';
}
const shortUrl = (u) => u.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');

// Plain text to email paragraphs: blank line = new paragraph, lines starting "-" or "•" = bullets,
// web addresses become links.
function linkify(s) {
  return esc(s).replace(/\b(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g, (m) => `<a href="${m}" style="color:${BRAND.greenDark};text-decoration:underline;">${m}</a>`);
}
function bodyHtml(text, look) {
  const p = `margin:0 0 16px 0;font-family:${FONT};font-size:16px;line-height:24px;color:${BRAND.ink};`;
  return text.trim().split(/\n\s*\n/).map((block) => {
    const lines = block.split('\n').map((l) => l.trimEnd());
    const bullet = /^\s*[-•*]\s+/;
    const out = [];
    let list = [];
    let para = [];
    const flushList = () => {
      if (!list.length) return;
      out.push(`<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px 0;">${list.map((li) => `<tr><td valign="top" style="padding:0 10px 6px 4px;font-family:${FONT};font-size:16px;line-height:24px;color:${look.accent === BRAND.yellow ? BRAND.green : look.accent};font-weight:bold;">&#9679;</td><td valign="top" style="padding:0 0 6px 0;font-family:${FONT};font-size:16px;line-height:24px;color:${BRAND.ink};">${linkify(li)}</td></tr>`).join('')}</table>`);
      list = [];
    };
    const flushPara = () => {
      if (!para.length) return;
      out.push(`<p style="${p}">${para.map(linkify).join('<br>')}</p>`);
      para = [];
    };
    for (const l of lines) {
      if (bullet.test(l)) { flushPara(); list.push(l.replace(bullet, '')); } else { flushList(); para.push(l); }
    }
    flushPara();
    flushList();
    return out.join('');
  }).join('');
}

function picsHtml() {
  const chosen = draft.pics.map((id) => PICS.find((p) => p.id === id)).filter(Boolean);
  if (!chosen.length) return '';
  const H = 96;
  const cells = chosen.map((p) => {
    const w = Math.round((p.w / p.h) * H);
    return `<td align="center" valign="bottom" style="padding:0 10px;"><img src="${BASE}assets/elements/${p.id}.png" width="${w}" height="${H}" alt="" style="display:block;border:0;outline:none;width:${w}px;height:${H}px;"></td>`;
  }).join('');
  return `<tr><td align="center" style="padding:24px 24px 0 24px;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>${cells}</tr></table></td></tr>`;
}

function classesHtml(look) {
  if (!draft.showClasses) return '';
  const days = classDays();
  if (!days.length) return '';
  const cell = `font-family:${FONT};font-size:15px;line-height:22px;color:${BRAND.ink};`;
  const rows = days.map((d) => {
    const head = `<tr><td colspan="3" style="padding:14px 0 6px 0;font-family:${SUB};font-size:18px;line-height:24px;color:${BRAND.greenDark};font-weight:bold;border-bottom:2px solid ${BRAND.green};">${esc(d.day)}${d.place ? `<span style="font-family:${FONT};font-size:14px;font-weight:normal;color:${BRAND.ink};"> &nbsp;${esc(d.place)}</span>` : ''}</td></tr>`;
    const cls = d.classes.map((c) => {
      const sold = c.sticker === 'sold';
      const tag = c.sticker
        ? `<span style="display:inline-block;padding:2px 8px;border-radius:10px;background:${sold ? BRAND.white : BRAND.yellow};color:${sold ? BRAND.ink : BRAND.greenDark};font-size:12px;line-height:18px;font-weight:bold;white-space:nowrap;">${STICKER[c.sticker]}</span>`
        : '';
      return `<tr><td valign="top" style="${cell}padding:8px 12px 8px 0;font-weight:bold;white-space:nowrap;${sold ? 'text-decoration:line-through;' : ''}">${esc(c.time)}</td><td valign="top" style="${cell}padding:8px 12px 8px 0;${sold ? 'text-decoration:line-through;' : ''}">${esc(c.age)}</td><td valign="top" align="right" style="${cell}padding:8px 0;">${tag}</td></tr>`;
    }).join('');
    return head + cls;
  }).join('');
  const venue = tt.venue && tt.venue.trim() ? `<p style="margin:10px 0 0 0;font-family:${FONT};font-size:14px;line-height:20px;color:${BRAND.ink};">&#128205; ${esc(tt.venue.trim())}</p>` : '';
  return `<tr><td style="padding:0 32px 8px 32px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${look.foot}" style="background:${look.foot};border-radius:12px;"><tr><td style="padding:16px 20px 18px 20px;">
<p style="margin:0;font-family:${SUB};font-size:20px;line-height:26px;color:${BRAND.ink};">${esc(or(draft.classesTitle, 'Our classes'))}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${rows}</table>${venue}
</td></tr></table></td></tr>`;
}

function buttonHtml() {
  const href = safeUrl(draft.ctaLink) || safeUrl(me.link);
  const text = (draft.cta || '').trim();
  if (!href || !text) return '';
  // A "bulletproof" button: a coloured table cell with a link, which shows in every email client
  return `<tr><td align="center" style="padding:16px 32px 8px 32px;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" bgcolor="${BRAND.green}" style="background:${BRAND.green};border-radius:28px;"><a href="${esc(href)}" target="_blank" style="display:inline-block;padding:14px 32px;font-family:${FONT};font-size:18px;line-height:22px;font-weight:bold;color:${BRAND.white};text-decoration:none;border-radius:28px;">${esc(text)}</a></td></tr></table></td></tr>`;
}

function footerHtml(look) {
  const link = (href, text) => `<a href="${esc(href)}" target="_blank" style="color:${BRAND.greenDark};text-decoration:underline;">${esc(text)}</a>`;
  const bits = [];
  if (me.phone.trim()) bits.push(link(`tel:${me.phone.replace(/[^\d+]/g, '')}`, me.phone.trim()));
  if (me.email.trim()) bits.push(link(`mailto:${me.email.trim()}`, me.email.trim()));
  const web = safeUrl(me.link);
  if (web) bits.push(link(web, 'Book online'));
  const social = [];
  const fb = safeUrl(me.facebook), ig = safeUrl(me.instagram);
  if (fb) social.push(link(fb, 'Facebook'));
  if (ig) social.push(link(ig, 'Instagram'));
  const line = (html) => (html ? `<p style="margin:6px 0 0 0;font-family:${FONT};font-size:14px;line-height:20px;color:${BRAND.ink};">${html}</p>` : '');
  return `<tr><td bgcolor="${look.foot}" align="center" style="background:${look.foot};padding:20px 32px 24px 32px;border-radius:0 0 16px 16px;">
<p style="margin:0;font-family:${SUB};font-size:17px;line-height:22px;color:${BRAND.ink};">${esc(area())}</p>${line(bits.join(' &nbsp;|&nbsp; '))}${line(social.join(' &nbsp;|&nbsp; '))}
</td></tr>`;
}

// The email itself: what lands in the message box when it's pasted
function emailBody() {
  const look = LOOKS.find((l) => l.id === draft.look) || LOOKS[0];
  const heading = (draft.heading || '').trim();
  const signOff = me.name.trim()
    ? `<p style="margin:8px 0 0 0;font-family:${FONT};font-size:16px;line-height:24px;color:${BRAND.ink};">With love,<br><strong>${esc(me.name.trim())}</strong><br>${esc(area())}</p>`
    : '';
  const pre = (draft.preheader || '').trim();
  return `<div style="margin:0;padding:0;background:${look.page};">
${pre ? `<div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;">${esc(pre)}&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;</div>` : ''}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${look.page}" style="background:${look.page};">
<tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" bgcolor="${BRAND.white}" style="width:100%;max-width:600px;background:${BRAND.white};border-radius:16px;">
<tr><td align="center" bgcolor="${BRAND.white}" style="padding:24px 32px 18px 32px;border-radius:16px 16px 0 0;"><img src="${BASE}assets/logo.png" width="240" height="77" alt="${esc(area())}" style="display:block;border:0;outline:none;width:240px;height:77px;"></td></tr>
${heading ? `<tr><td align="center" bgcolor="${look.band}" style="background:${look.band};padding:22px 32px;"><h1 style="margin:0;font-family:${FONT};font-size:30px;line-height:36px;font-weight:bold;color:${look.head};">${esc(heading)}</h1></td></tr>` : ''}
${picsHtml()}
<tr><td style="padding:24px 32px 8px 32px;">${bodyHtml(draft.body || '', look)}</td></tr>
${classesHtml(look)}
${buttonHtml()}
<tr><td style="padding:16px 32px 24px 32px;">${signOff}</td></tr>
${footerHtml(look)}
</table>
</td></tr>
</table>
</div>`;
}

// The whole file, for "Copy HTML code" and "Download"
function emailDocument() {
  const look = LOOKS.find((l) => l.id === draft.look) || LOOKS[0];
  return `<!DOCTYPE html>
<html lang="en-GB" xmlns="http://www.w3.org/1999/xhtml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="color-scheme" content="light">
<title>${esc(draft.subject || '')}</title>
<!--[if mso]><style>table,td,h1,p,a{font-family:Arial,Helvetica,sans-serif !important;}</style><![endif]-->
<style>
  body { margin: 0; padding: 0; }
  img { -ms-interpolation-mode: bicubic; }
  @media (max-width: 620px) { h1 { font-size: 26px !important; line-height: 32px !important; } }
</style>
</head>
<body style="margin:0;padding:0;background:${look.page};">
${emailBody()}
</body>
</html>`;
}

// ---- page ------------------------------------------------------------------

const $ = (id) => document.getElementById(id);

function toggleButton(label, pressed, onClick, swatch) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'theme';
  if (swatch) {
    const s = document.createElement('span');
    s.className = 'sw';
    s.style.background = `linear-gradient(135deg, ${swatch[0]} 50%, ${swatch[1]} 50%)`;
    b.appendChild(s);
  }
  b.append(label);
  b.setAttribute('aria-pressed', String(pressed));
  b.addEventListener('click', onClick);
  return b;
}

function renderTemplates() {
  const box = $('templates');
  box.textContent = '';
  for (const t of TEMPLATES) {
    box.appendChild(toggleButton(t.name, t.id === draft.template, () => {
      applyTemplate(t);
      fillWords();
      renderTemplates();
      build();
    }));
  }
}

function renderLooks() {
  const box = $('looks');
  box.textContent = '';
  for (const l of LOOKS) {
    box.appendChild(toggleButton(l.name, l.id === draft.look, () => { draft.look = l.id; renderLooks(); build(); }, l.sw));
  }
}

function renderPics() {
  const box = $('pics');
  box.textContent = '';
  for (const p of PICS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pic';
    b.title = p.label;
    b.setAttribute('aria-label', p.label);
    const idx = draft.pics.indexOf(p.id);
    b.setAttribute('aria-pressed', String(idx >= 0));
    const img = document.createElement('img');
    img.src = `assets/elements/${p.id}.png`;
    img.alt = '';
    const n = document.createElement('span');
    n.className = 'n';
    n.textContent = idx >= 0 ? String(idx + 1) : '';
    b.append(img, n);
    b.addEventListener('click', () => {
      if (idx >= 0) draft.pics.splice(idx, 1);
      else if (draft.pics.length < MAX_PICS) draft.pics.push(p.id);
      else { $('status').textContent = `You can pick up to ${MAX_PICS} pictures. Tap one you've picked to remove it.`; return; }
      renderPics();
      build();
    });
    box.appendChild(b);
  }
}

const WORDS = ['subject', 'preheader', 'heading', 'body', 'classesTitle', 'cta', 'ctaLink'];
function fillWords() {
  for (const k of WORDS) $(k).value = draft[k] || '';
  $('showClasses').checked = Boolean(draft.showClasses);
  $('hideSold').checked = Boolean(draft.hideSold);
  showClassOpts();
}
function showClassOpts() {
  const hasClasses = (tt.days || []).some((d) => (d.classes || []).length);
  $('classOpts').hidden = !draft.showClasses || !hasClasses;
  $('noClasses').hidden = !draft.showClasses || hasClasses;
}

let timer = 0;
function build() {
  save();
  $('subjectOut').textContent = (draft.subject || '').trim() || '(no subject yet)';
  clearTimeout(timer);
  timer = setTimeout(() => {
    const frame = $('out');
    frame.srcdoc = emailDocument();
  }, 120);
}
// Grow the preview to the height of the email so the page scrolls, not the frame
$('out').addEventListener('load', () => {
  const doc = $('out').contentDocument;
  if (!doc) return;
  const fit = () => { $('out').style.height = `${doc.documentElement.scrollHeight}px`; };
  fit();
  doc.querySelectorAll('img').forEach((img) => img.addEventListener('load', fit));
});

function flash(text) { $('status').textContent = text; }

// Copies the email as formatted content, so it pastes into Outlook or Gmail looking like the preview.
async function copyRich() {
  const html = emailBody();
  const text = $('out').contentDocument ? $('out').contentDocument.body.innerText : '';
  try {
    if (!window.ClipboardItem || !navigator.clipboard || !navigator.clipboard.write) throw new Error('no rich clipboard');
    await navigator.clipboard.write([new ClipboardItem({
      'text/html': new Blob([html], { type: 'text/html' }),
      'text/plain': new Blob([text], { type: 'text/plain' }),
    })]);
    return true;
  } catch {
    // Older browsers: select a hidden copy of the email and use the browser's own copy
    const holder = document.createElement('div');
    holder.style.cssText = 'position:fixed;left:-10000px;top:0;width:640px;';
    holder.innerHTML = html;
    document.body.appendChild(holder);
    const range = document.createRange();
    range.selectNodeContents(holder);
    const sel = getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    sel.removeAllRanges();
    holder.remove();
    return ok;
  }
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}

function bind() {
  for (const k of ['name', 'area', 'phone', 'email', 'link', 'facebook', 'instagram']) {
    $(k).value = me[k] || '';
    $(k).addEventListener('input', () => { me[k] = $(k).value; build(); });
  }
  for (const k of WORDS) {
    $(k).addEventListener('input', () => { draft[k] = $(k).value; build(); });
  }
  $('showClasses').addEventListener('change', () => { draft.showClasses = $('showClasses').checked; showClassOpts(); build(); });
  $('hideSold').addEventListener('change', () => { draft.hideSold = $('hideSold').checked; build(); });

  const view = (phone) => {
    $('frame').classList.toggle('phone', phone);
    $('viewPhone').setAttribute('aria-pressed', String(phone));
    $('viewDesktop').setAttribute('aria-pressed', String(!phone));
    setTimeout(() => $('out').dispatchEvent(new Event('load')), 250);
  };
  $('viewDesktop').addEventListener('click', () => view(false));
  $('viewPhone').addEventListener('click', () => view(true));

  $('copy').addEventListener('click', async () => {
    flash(await copyRich()
      ? 'Email copied. Start a new email in Outlook or Gmail, click in the message box and paste.'
      : 'Your browser wouldn\'t copy it. Try Download .html instead, or another browser.');
  });
  $('copySubject').addEventListener('click', async () => {
    flash(await copyText((draft.subject || '').trim()) ? 'Subject copied. Paste it into the subject line.' : 'Couldn\'t copy. Select the subject above and copy it.');
  });
  $('copyCode').addEventListener('click', async () => {
    flash(await copyText(emailDocument()) ? 'HTML code copied. Paste it into your mailing tool\'s HTML or "code your own" box.' : 'Couldn\'t copy. Try Download .html instead.');
  });
  $('download').addEventListener('click', () => {
    const blob = new Blob([emailDocument()], { type: 'text/html' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${(draft.subject || 'baby-sensory-email').trim().replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'email'}.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    flash('Downloaded. You can open the file to check it, or upload it to a mailing tool.');
  });
}

renderTemplates();
renderLooks();
renderPics();
fillWords();
bind();
build();

// Used by the campaign pack on the timetable page
window.emailPackParts = () => ({ subject: draft.subject || '', preheader: draft.preheader || '', heading: draft.heading || '', body: draft.body || '', html: emailDocument() });
