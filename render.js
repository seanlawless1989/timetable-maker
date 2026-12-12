/* Draws a timetable onto a canvas from the details entered in the form.
   Layout follows the Canva timetables: logo top centre, title under it,
   one tall column per day alternating brand green and yellow. */

// Brand book fonts: Museo Sans Rounded (headers bold, body) and Delius (sub-headers).
// Museo Sans Rounded is a paid font, so Nunito (free, rounded) stands in for it.
const FONT = "Nunito, Arial, sans-serif";
const SUB_FONT = "Delius, Arial, sans-serif";
const LOGO_FONT = "Andika, Arial, sans-serif";

// file: the name used for the downloaded picture. safe: space Instagram or Facebook cover with their own buttons.
const SIZES = {
  post: { label: 'Facebook post (same as your Canva)', W: 940, H: 788, scale: 2, file: 'facebook-post' },
  igpost: { label: 'Instagram post (portrait)', W: 1080, H: 1350, scale: 1, file: 'instagram-post' },
  square: { label: 'Instagram square', W: 1080, H: 1080, scale: 1, file: 'instagram-square' },
  story: { label: 'Instagram / Facebook story', W: 1080, H: 1920, scale: 1, file: 'story', safeTop: 170, safeBottom: 190 },
  cover: { label: 'Facebook cover', W: 1640, H: 624, scale: 1, file: 'facebook-cover' },
  a4: { label: 'A4 poster to print', W: 1240, H: 1754, scale: 2, file: 'a4-print' },
};
// The set made by "Download all sizes"
const ALL_SIZES = ['a4', 'igpost', 'story', 'cover', 'post'];

const HELLO_BABY = 'Hello Baby (birth - 12 weeks)';

function formatTime(t, fmt) {
  if (!t) return '';
  const [hS, mS] = t.split(':');
  const h = Number(hS), m = mS || '00';
  if (fmt === '24h') return `${String(h).padStart(2, '0')}:${m}`;
  const suffix = h < 12 ? 'am' : 'pm';
  const h12 = h % 12 || 12;
  if (fmt === 'short' && m === '00') return `${h12}${suffix}`;
  return `${h12}:${m}${suffix}`;
}

function classLines(cls, opts) {
  const start = formatTime(cls.start, opts.timeFmt);
  const end = formatTime(cls.end, opts.timeFmt);
  const time = end ? `${start} - ${end}` : start;
  const age = cls.age === 'custom' ? (cls.custom || '').trim() : cls.age;
  const wrapAge = (a) => (opts.brackets && a ? `(${a})` : a);
  const lines = [];
  if (time) lines.push({ text: time, kind: 'time' });
  if (age === HELLO_BABY) {
    lines.push({ text: 'Hello Baby', kind: 'label' });
    lines.push({ text: wrapAge('birth - 12 weeks'), kind: 'age' });
  } else if (age) {
    lines.push({ text: wrapAge(age), kind: 'age' });
  }
  return lines;
}

const STICKERS = { sold: 'SOLD OUT', last: 'LAST SPACE', few: 'LAST FEW SPACES' };

// A tilted label stuck across a class, like a "sold out" sticker on a poster
function drawSticker(c, text, cx, cy, colW, px, onGreen, s, tilt, coverH = 0) {
  let size = px * 0.95;
  c.font = `900 ${size}px ${FONT}`;
  const maxW = colW * 0.86 - size * 1.2;
  while (c.measureText(text).width > maxW && size > 9 * s) {
    size *= 0.94;
    c.font = `900 ${size}px ${FONT}`;
  }
  // a sold-out sticker is sized to hide the whole class underneath it
  const w = Math.max(c.measureText(text).width + size * 1.2, coverH ? colW * 0.84 : 0);
  const h = Math.max(size * 1.75, coverH * 1.02);
  c.save();
  c.translate(cx, cy);
  c.rotate(tilt);
  c.shadowColor = 'rgba(0,0,0,0.3)';
  c.shadowBlur = 8 * s;
  c.shadowOffsetY = 3 * s;
  c.fillStyle = BRAND.white;
  c.beginPath();
  c.roundRect(-w / 2 - 4 * s, -h / 2 - 4 * s, w + 8 * s, h + 8 * s, 10 * s);
  c.fill();
  c.shadowColor = 'transparent';
  // brand pairings: green on yellow, yellow on green
  c.fillStyle = onGreen ? BRAND.yellow : BRAND.green;
  c.beginPath();
  c.roundRect(-w / 2, -h / 2, w, h, 7 * s);
  c.fill();
  c.fillStyle = onGreen ? BRAND.green : BRAND.yellow;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, 0, size * 0.05);
  c.restore();
}

function wrapText(c, text, maxW) {
  const words = text.split(/\s+/).filter(Boolean);
  const out = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (c.measureText(test).width <= maxW || !line) line = test;
    else {
      out.push(line);
      line = w;
    }
  }
  if (line) out.push(line);
  return out;
}

/* Logo cloud drawn in code to match the brand book's primary logo.
   The brand book asks for the original artwork, so a logo.png placed next to
   index.html (or uploaded in the form) is always used instead when present. */
const CLOUD = [
  [0.10, 0.30], [0.17, 0.06], [0.32, 0.02], [0.48, 0.08], [0.66, 0.0], [0.84, 0.05],
  [0.91, 0.28], [0.98, 0.52], [0.99, 0.80], [0.93, 0.97], [0.70, 1.0], [0.45, 0.96],
  [0.20, 1.0], [0.04, 0.95], [0.0, 0.70], [0.04, 0.45],
];

function cloudPath(c, x, y, w, h) {
  // closed Catmull-Rom spline through the cloud points
  const P = CLOUD.map(([px, py]) => [x + px * w, y + py * h]);
  const n = P.length;
  c.beginPath();
  c.moveTo(P[0][0], P[0][1]);
  for (let i = 0; i < n; i++) {
    const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
    c.bezierCurveTo(
      p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6,
      p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6,
      p2[0], p2[1]);
  }
  c.closePath();
}

function drawLogo(c, cx, top, w, s, logoImg) {
  const h = w * 0.3;
  if (logoImg) {
    const k = Math.min((w * 1.05) / logoImg.width, (h * 1.25) / logoImg.height);
    const iw = logoImg.width * k, ih = logoImg.height * k;
    c.drawImage(logoImg, cx - iw / 2, top + (h - ih) / 2, iw, ih);
    return top + h;
  }
  const x = cx - w / 2, y = top;
  const band = h * 0.085;
  // white border (shows on non-white backgrounds, as the brand book notes)
  c.save();
  c.shadowColor = 'rgba(0,0,0,0.15)';
  c.shadowBlur = 6 * s;
  cloudPath(c, x - band, y - band, w + band * 2, h + band * 2);
  c.fillStyle = BRAND.white;
  c.fill();
  c.restore();
  // dotted edge inside the white border
  cloudPath(c, x - band * 0.45, y - band * 0.45, w + band * 0.9, h + band * 0.9);
  c.strokeStyle = '#A8D57D';
  c.lineWidth = band * 0.32;
  c.setLineDash([0.1, band * 0.55]);
  c.lineCap = 'round';
  c.stroke();
  c.setLineDash([]);
  cloudPath(c, x, y, w, h);
  c.fillStyle = BRAND.green;
  c.fill();

  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  const fs = h * 0.36;
  c.font = `400 ${fs}px ${LOGO_FONT}`;
  c.fillStyle = BRAND.yellow;
  c.fillText('Baby Sensory', cx, y + h * 0.52);
  const tw = c.measureText('Baby Sensory').width;
  c.font = `400 ${fs * 0.22}px ${LOGO_FONT}`;
  c.fillText('TM', cx + tw / 2 + fs * 0.16, y + h * 0.27);
  let ts = h * 0.15;
  c.font = `400 ${ts}px ${LOGO_FONT}`;
  const tag = 'Precious Early Learning for Babies';
  while (c.measureText(tag).width > w * 0.78) {
    ts *= 0.95;
    c.font = `400 ${ts}px ${LOGO_FONT}`;
  }
  c.fillStyle = BRAND.greenTint;
  c.fillText(tag, cx, y + h * 0.78);
  return top + h + band;
}

function drawPicture(c, img, cx, cy, maxW, maxH) {
  if (!img) return;
  const k = Math.min(maxW / img.width, maxH / img.height);
  const w = img.width * k, h = img.height * k;
  c.drawImage(img, cx - w / 2, cy - h / 2, w, h);
}

function drawCover(c, img, W, H) {
  const k = Math.max(W / img.width, H / img.height);
  const iw = img.width * k, ih = img.height * k;
  c.drawImage(img, (W - iw) / 2, (H - ih) / 2, iw, ih);
}

/* ---------- Details shared with the form ---------- */

// Venues: a list of names; each day says which one it is at (by number, 0 = the first)
function venueList(state) {
  if (Array.isArray(state.venues)) return state.venues.map((v) => ((v && v.name) || '').trim());
  return [(state.venue || '').trim()];
}
function dayVenue(state, d) {
  const i = Number.isInteger(d.venue) ? d.venue : 0;
  return venueList(state)[i] || '';
}
function usesSeveralVenues(state) {
  return new Set((state.days || []).map((d) => dayVenue(state, d)).filter(Boolean)).size > 1;
}
const shortLink = (u) => (u || '').trim().replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');
function contactLine(state) {
  if (!state.showContact) return '';
  const c = state.contact || {};
  return [(c.phone || '').trim(), shortLink(c.link)].filter(Boolean).join('  ·  ');
}
// The booking page as a full web address, or '' if it doesn't look like one
function bookingUrl(state) {
  let u = ((state.contact || {}).link || '').trim();
  if (!u) return '';
  if (!/^https?:\/\//i.test(u)) u = `https://${u}`;
  try {
    const x = new URL(u);
    return /\.[a-z]{2,}$/i.test(x.hostname) ? x.href : '';
  } catch { return ''; }
}
function termText(state, days) {
  if (!state.showTerm || !state.term || typeof termDates !== 'function') return '';
  const t = termDates(state.term.start, state.term.weeks, state.term.skip ? [state.term.skip] : [], [...new Set(days.map((d) => d.day))]);
  return t ? termLine(t) : '';
}

/* QR code on a white tile with "Scan to book" under it. Returns the tile height. */
function drawQr(c, url, cx, top, size, s) {
  if (typeof qrcode === 'undefined' || !url) return 0;
  const qr = qrcode(0, 'M');
  qr.addData(url);
  qr.make();
  const n = qr.getModuleCount();
  const quiet = 3;
  const unit = size / (n + quiet * 2);
  const labelH = 26 * s;
  const x0 = cx - size / 2;
  c.save();
  c.shadowColor = 'rgba(0,0,0,0.18)';
  c.shadowBlur = 8 * s;
  c.fillStyle = BRAND.white;
  c.beginPath();
  c.roundRect(x0, top, size, size + labelH, 10 * s);
  c.fill();
  c.restore();
  // black tint on white is a brand pairing, and scans well
  c.fillStyle = BRAND.ink;
  for (let r = 0; r < n; r++) {
    for (let q = 0; q < n; q++) {
      if (qr.isDark(r, q)) c.fillRect(x0 + (quiet + q) * unit, top + (quiet + r) * unit, unit + 0.05, unit + 0.05);
    }
  }
  c.fillStyle = BRAND.green;
  c.font = `900 ${15 * s}px ${FONT}`;
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.fillText('Scan to book', cx, top + size + labelH * 0.42);
  return size + labelH;
}

/* How readable the title is: samples the background behind it before the title is drawn. */
function hexRgb(h) { return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); }
function luminance([r, g, b]) {
  const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
function contrastRatio(a, b) {
  const la = luminance(a), lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
function sampleBehind(c, scale, x, y, w, h, colour) {
  try {
    const X = Math.max(0, Math.round(x * scale)), Y = Math.max(0, Math.round(y * scale));
    const data = c.getImageData(X, Y, Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale))).data;
    const fg = hexRgb(colour), yellow = hexRgb(BRAND.yellow), green = hexRgb(BRAND.green);
    const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 70;
    const ratios = [];
    let ny = 0, ng = 0;
    for (let i = 0; i < data.length; i += 4 * 7) {
      const px = [data[i], data[i + 1], data[i + 2]];
      ratios.push(contrastRatio(px, fg));
      if (near(px, yellow)) ny++;
      if (near(px, green)) ng++;
    }
    ratios.sort((a, b) => a - b);
    return { contrast: ratios[Math.floor(ratios.length / 2)], yellow: ny / ratios.length, green: ng / ratios.length };
  } catch { return null; }
}

// Fits text on one line by shrinking it; returns the size used
function fitLine(c, text, weight, size, family, maxW, min) {
  c.font = `${weight} ${size}px ${family}`;
  while (text && c.measureText(text).width > maxW && size > min) {
    size *= 0.95;
    c.font = `${weight} ${size}px ${family}`;
  }
  return size;
}

function drawShadowText(c, text, x, y, colour, s) {
  c.save();
  const light = colour === BRAND.white;
  c.shadowColor = light ? 'rgba(0,0,0,0.55)' : 'rgba(255,255,255,0.95)';
  c.shadowBlur = 14 * s;
  c.fillStyle = colour;
  c.fillText(text, x, y);
  c.shadowBlur = 6 * s;
  c.fillText(text, x, y);
  c.restore();
}

function drawPill(c, text, cx, bottomY, maxW, s, report) {
  const base = 24 * s;
  const vs = fitLine(c, text, 800, base, FONT, maxW - 48 * s, 11 * s);
  report.footScale = vs / base;
  const pillH = vs * 1.9;
  const pillW = Math.min(c.measureText(text).width + 48 * s, maxW);
  const pillY = bottomY - pillH;
  c.fillStyle = 'rgba(255,255,255,0.95)';
  c.beginPath();
  c.roundRect(cx - pillW / 2, pillY, pillW, pillH, pillH / 2);
  c.fill();
  c.fillStyle = BRAND.green;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, cx, pillY + pillH / 2 + vs * 0.04);
  c.textBaseline = 'alphabetic';
  return pillY;
}

/* Main entry. state: the form details. images: { logo, background, elements } as loaded Image objects.
   Returns a report the brand checks use: how far text was shrunk, how readable the title is, and so on. */
function drawTimetable(canvas, state, images = {}) {
  const size = SIZES[state.size] || SIZES.post;
  const { W, H, scale } = size;
  canvas.width = W * scale;
  canvas.height = H * scale;
  const c = canvas.getContext('2d', { willReadFrequently: true });
  c.setTransform(scale, 0, 0, scale, 0, 0);
  const wide = W / H > 2;
  const s = wide ? H / 640 : Math.min(W / 940, H / 788) * (W > H ? 1 : 1.08);
  const theme = THEMES[state.theme] || THEMES.spring;
  const days = (state.days || []).filter((d) => d.day || d.classes.length);
  const report = { size: state.size, titleScale: 1, textScale: 1, fits: true, footScale: 1, title: null };

  // Background
  if (images.background) drawCover(c, images.background, W, H);
  else theme.background(c, W, H, s);

  // Facebook trims the sides of a cover on phones, so keep clear of the edges
  const margin = (wide ? 80 : 30) * s;
  const safeTop = size.safeTop || 0, safeBottom = size.safeBottom || 0;
  const showPics = state.decorations !== false;
  const els = images.elements || {};
  const cornerIds = (state.cornerPics || theme.cornerPics || []).filter((id) => els[id]);
  const footIds = showPics ? (state.footPics || theme.footPics || []).filter((id) => els[id]) : [];
  const qrUrl = state.qr ? bookingUrl(state) : '';
  report.qr = state.qr ? (qrUrl ? 'ok' : 'nolink') : 'off';
  const several = usesSeveralVenues(state);
  const footVenue = several ? '' : (days.map((d) => dayVenue(state, d)).find(Boolean) || venueList(state)[0] || '');
  const footText = [footVenue, contactLine(state)].filter(Boolean).join('  ·  ');
  const term = termText(state, days);
  const title = (state.title || '').trim();
  let region;

  if (!wide) {
    const logoW = 300 * s;
    const logoTop = (W > H ? 16 : 40) * s + safeTop;
    const logoBottom = drawLogo(c, W / 2, logoTop, logoW, s, images.logo);
    const cy = logoTop + 60 * s;
    const L = { x: margin + 62 * s, y: cy }, R = { x: W - margin - 62 * s, y: cy };
    if (showPics) {
      if (cornerIds.length) {
        drawPicture(c, els[cornerIds[0]], L.x, L.y, 130 * s, 118 * s);
        if (!qrUrl) drawPicture(c, els[cornerIds[1] || cornerIds[0]], R.x, R.y, 130 * s, 118 * s);
      } else {
        c.save();
        if (qrUrl) { c.beginPath(); c.rect(0, 0, W / 2, H); c.clip(); }
        theme.corners(c, L, R, s);
        c.restore();
      }
    }
    if (qrUrl) drawQr(c, qrUrl, R.x, cy - 66 * s, 118 * s, s);

    // Title
    let titleSize = 54 * s;
    const titleMax = W - 2 * (margin + 120 * s);
    titleSize = fitLine(c, title, 800, titleSize, FONT, titleMax, 24 * s);
    report.titleScale = titleSize / (54 * s);
    const titleBase = logoBottom + 14 * s + titleSize * 0.85;
    let bottomOfHead = titleBase;
    if (title) {
      c.textAlign = 'center';
      const tw = c.measureText(title).width;
      report.title = sampleBehind(c, scale, W / 2 - tw / 2, titleBase - titleSize * 0.7, tw, titleSize * 0.7, theme.titleColour);
      drawShadowText(c, title, W / 2, titleBase, theme.titleColour, s);
    }
    if (term) {
      const ts = fitLine(c, term, 400, 22 * s, SUB_FONT, W - 2 * margin, 11 * s);
      const base = titleBase + ts * 1.45;
      c.textAlign = 'center';
      drawShadowText(c, term, W / 2, base, theme.titleColour, s);
      bottomOfHead = base - 4 * s;
    }

    let colBottom = H - (W > H ? 0 : 30 * s) - safeBottom;
    if (footText) colBottom = drawPill(c, footText, W / 2, H - 12 * s - safeBottom, W - 2 * margin, s, report) - 10 * s;
    region = { x0: margin, x1: W - margin, top: bottomOfHead + 22 * s, bottom: colBottom };
  } else {
    // Wide (Facebook cover): logo, title and details on the left, the days on the right
    const sideW = W * 0.25;
    const scx = margin + sideW / 2;
    const logoW = Math.min(sideW * 0.92, 300 * s);
    const logoBottom = drawLogo(c, scx, 26 * s, logoW, s, images.logo);
    let y = logoBottom + 6 * s;
    let ts = 48 * s;
    c.font = `800 ${ts}px ${FONT}`;
    let lines = wrapText(c, title, sideW);
    while (ts > 20 * s && (lines.length > 2 || lines.some((l) => c.measureText(l).width > sideW))) {
      ts *= 0.95;
      c.font = `800 ${ts}px ${FONT}`;
      lines = wrapText(c, title, sideW);
    }
    report.titleScale = ts / (48 * s);
    c.textAlign = 'center';
    if (lines.length) {
      const widest = Math.max(...lines.map((l) => c.measureText(l).width));
      report.title = sampleBehind(c, scale, scx - widest / 2, y + ts * 0.25, widest, lines.length * ts * 1.1, theme.titleColour);
    }
    for (const l of lines) {
      y += ts * 1.05;
      drawShadowText(c, l, scx, y, theme.titleColour, s);
    }
    if (term) {
      c.font = `400 ${21 * s}px ${SUB_FONT}`;
      for (const l of wrapText(c, term, sideW).slice(0, 3)) {
        y += 21 * s * 1.3;
        drawShadowText(c, l, scx, y, theme.titleColour, s);
      }
    }
    let sideBottom = H - 26 * s;
    if (footText) sideBottom = drawPill(c, footText, scx, H - 26 * s, sideW + 40 * s, s, report) - 10 * s;
    const room = sideBottom - y - 14 * s;
    if (qrUrl && room > 90 * s) {
      const q = Math.min(room - 30 * s, 150 * s);
      drawQr(c, qrUrl, scx, y + 14 * s + (room - q - 26 * s) / 2, q, s);
    } else if (showPics && cornerIds.length && room > 60 * s) {
      drawPicture(c, els[cornerIds[0]], scx, y + 14 * s + room / 2, sideW * 0.6, room * 0.9);
    }
    region = { x0: margin + sideW + 40 * s, x1: W - margin, top: 26 * s, bottom: H - 26 * s };
  }

  if (!days.length) return report;

  // Columns
  const colTop = region.top;
  const n = days.length;
  // Tall formats put days on two rows so the text can stay large
  // very tall (stories) use two days per row so each column is wide enough
  const rows = wide ? 1 : (W < H * 0.6 && n > 4) ? Math.ceil(n / 2) : ((W < H * 0.95 && n > 3) || (W < H * 1.05 && n > 4) || n > 6 ? 2 : 1);
  const perRow = Math.ceil(n / rows);
  const rowGap = 18 * s;
  const rowH = (region.bottom - colTop - (rows - 1) * rowGap) / rows;
  const colW = (region.x1 - region.x0) / perRow;
  const pad = 10 * s;
  const radius = Math.min(colW / 2, rowH / 3);
  const cells = days.map((d, i) => {
    const r = Math.floor(i / perRow);
    const inRow = r === rows - 1 ? n - r * perRow : perRow;
    const startX = region.x0 + ((perRow - inRow) * colW) / 2;
    const top = colTop + r * (rowH + rowGap);
    return { x: startX + (i - r * perRow) * colW, top, bottom: top + rowH, last: i - r * perRow === inRow - 1, green: (i % 2 === 0) };
  });
  const textBottomOf = (cell) => cell.bottom - radius * 0.45;

  // Find the largest text size that fits every column
  const opts = { timeFmt: state.timeFmt, brackets: state.brackets !== false };
  const sizesAt = (k) => ({
    head: 30 * s * k,
    note: 19 * s * k,
    time: 25 * s * k,
    label: 22 * s * k,
    age: 21 * s * k,
  });
  const lineH = 1.22;
  const blockGapMin = 12 * s;

  function layoutDay(d, k, cell) {
    const z = sizesAt(Math.min(k, 1.25));
    const maxW = colW - 2 * pad;
    c.font = `400 ${z.head}px ${SUB_FONT}`;
    const head = d.day ? [d.day] : [];
    let ok = head.every((t) => c.measureText(t).width <= maxW);
    // the venue (when the timetable has more than one) and the date or place go under the day
    const note = [];
    const place = several ? dayVenue(state, d) : '';
    for (const [text, bold] of [[place, true], [(d.note || '').trim(), false]]) {
      if (!text) continue;
      c.font = `${bold ? 800 : 400} ${z.note}px ${FONT}`;
      for (const t of wrapText(c, text, maxW)) {
        if (c.measureText(t).width > maxW) ok = false;
        note.push({ text: t, bold });
      }
    }
    const blocks = d.classes.map((cls) => {
      const lines = [];
      for (const ln of classLines(cls, opts)) {
        const px = z[ln.kind];
        c.font = `${ln.kind === 'age' ? 700 : 800} ${px}px ${FONT}`;
        const wrapped = wrapText(c, ln.text, maxW);
        // prefer slightly smaller text over breaking a short line in two
        if (wrapped.length > 1 && k > 0.8 && ln.kind !== 'time') ok = false;
        for (const t of wrapped) {
          if (c.measureText(t).width > maxW) ok = false;
          lines.push({ text: t, kind: ln.kind, px });
        }
      }
      const sticker = STICKERS[cls.sticker] || '';
      // LAST SPACE stickers go under the class so it stays readable; SOLD OUT covers it
      const stickerH = sticker && cls.sticker !== 'sold' ? z.time * 2 : 0;
      const h = lines.reduce((a, l) => a + l.px * lineH, 0) + stickerH;
      return { lines, h, sticker, stickerH, stickerPx: z.time * 0.82 };
    }).filter((b) => b.lines.length);
    const headH = head.length * z.head * 1.25 + note.length * z.note * lineH;
    const startY = cell.top + 18 * s + headH + 14 * s;
    const total = blocks.reduce((a, b) => a + b.h, 0) + Math.max(0, blocks.length - 1) * blockGapMin;
    ok = ok && startY + total <= textBottomOf(cell);
    return { ok, z, head, note, blocks, startY, total };
  }

  let k = W > H ? 1.15 : 1.3;
  let layouts;
  for (; k >= 0.45; k -= 0.05) {
    layouts = days.map((d, i) => layoutDay(d, k, cells[i]));
    if (layouts.every((l) => l.ok)) break;
  }
  // how big the times end up compared with the picture (1 = like the Canva originals)
  report.textScale = (25 * s * Math.min(Math.max(k, 0.45), 1.25)) / Math.min(W, H * 1.3) / 0.03;
  report.fits = layouts.every((l) => l.ok);

  days.forEach((d, i) => {
    const cell = cells[i];
    const x = cell.x;
    const green = cell.green;
    const fill = green ? BRAND.green : BRAND.yellow;
    // Brand book pairings: yellow or white on green, green on yellow
    const headCol = green ? BRAND.yellow : BRAND.green;
    const bodyCol = green ? BRAND.white : BRAND.green;
    c.fillStyle = fill;
    c.beginPath();
    c.roundRect(x, cell.top, colW + (cell.last ? 0 : 0.5), cell.bottom - cell.top, [4 * s, 4 * s, radius, radius]);
    c.fill();
    if (theme.outline && !images.background) {
      c.strokeStyle = 'rgba(255,255,255,0.9)';
      c.lineWidth = 3 * s;
      c.stroke();
    }

    const L = layouts[i];
    const cx = x + colW / 2;
    c.textAlign = 'center';
    let y = cell.top + 18 * s;
    c.fillStyle = headCol;
    c.font = `400 ${L.z.head}px ${SUB_FONT}`;
    for (const t of L.head) {
      y += L.z.head;
      // Delius only comes in one weight, so thicken it slightly for legibility
      c.strokeStyle = headCol;
      c.lineWidth = L.z.head * 0.045;
      c.lineJoin = 'round';
      c.strokeText(t, cx, y);
      c.fillText(t, cx, y);
      y += L.z.head * 0.25;
    }
    for (const t of L.note) {
      c.font = `${t.bold ? 800 : 400} ${L.z.note}px ${FONT}`;
      y += L.z.note;
      c.fillText(t.text, cx, y);
      y += L.z.note * (lineH - 1);
    }

    // Spread the classes down the column, like the Canva versions
    const avail = textBottomOf(cell) - L.startY;
    const nb = L.blocks.length;
    const free = avail - L.blocks.reduce((a, b) => a + b.h, 0);
    // leave room at the bottom of the column when a picture goes there
    const maxGap = footIds.length ? 34 * s : 110 * s;
    const gap = nb > 0 ? Math.min(free / (nb + 0.4), maxGap) : 0;
    y = L.startY + gap * 0.25;
    c.fillStyle = bodyCol;
    const stickers = [];
    for (const b of L.blocks) {
      const blockTop = y;
      for (const ln of b.lines) {
        c.font = `${ln.kind === 'age' ? 700 : 800} ${ln.px}px ${FONT}`;
        y += ln.px;
        c.fillText(ln.text, cx, y);
        y += ln.px * (lineH - 1);
      }
      if (b.sticker && !b.stickerH) {
        // sold out: stuck across the time, bigger and tilted more
        stickers.push({ text: b.sticker, mid: (blockTop + y) / 2 + b.lines[0].px * 0.08, px: b.stickerPx * 1.3, tilt: -0.1, coverH: y - blockTop });
      } else if (b.sticker) {
        stickers.push({ text: b.sticker, mid: y + b.stickerH * 0.56, px: b.stickerPx, tilt: -0.07 });
        y += b.stickerH;
      }
      y += Math.max(gap, blockGapMin);
    }
    // stickers use the other column colour so they stand out
    for (const st of stickers) drawSticker(c, st.text, cx, st.mid, colW, st.px, green, s, st.tilt, st.coverH);

    // Brand picture in the space left at the bottom of the column
    if (footIds.length) {
      const top = y - Math.max(gap, blockGapMin) + 12 * s;
      const bottom = cell.bottom - 10 * s;
      const room = bottom - top;
      if (room > 56 * s) {
        // skip pictures that would vanish into the column colour (green stars on green, etc.)
        const clash = (id) => (green ? /^(stars-green|note-)/ : /^stars-yellow/).test(id);
        let pick = null;
        for (let j = 0; j < footIds.length && !pick; j++) {
          const id = footIds[(i + j) % footIds.length];
          if (!clash(id)) pick = id;
        }
        const img = pick && els[pick];
        const sz = Math.min(room * 0.86, 150 * s);
        drawPicture(c, img, cx, top + room * 0.5, Math.min(colW * 0.66, sz), sz);
      }
    }
  });
  return report;
}
