/* Gallery of finished examples for inspiration.
   To add one: save the picture in the examples folder, then add a line below with
   the file, a short title, what kind it is, and (for timetables) the theme it uses.
   kind: 'timetable', 'social' (other sizes), or 'other' (vouchers, posters).
   by: who made it, only with their permission (leave it out otherwise). */
const GALLERY = [
  { file: 'example-spring.png', title: 'Spring Term', kind: 'timetable', theme: 'spring', note: 'Facebook post size, with brand pictures at the bottom of each day.' },
  { file: 'example-stickers.png', title: 'SOLD OUT and LAST SPACE stickers', kind: 'timetable', theme: 'spring', note: 'Stickers show parents which classes are filling up.' },
  { file: 'example-easter.png', title: 'Easter Term', kind: 'timetable', theme: 'easter' },
  { file: 'example-summerHoliday.png', title: 'Summer Holiday Term', kind: 'timetable', theme: 'summerHoliday' },
  { file: 'example-autumn.png', title: 'Autumn Term', kind: 'timetable', theme: 'autumn' },
  { file: 'example-christmas.png', title: 'Christmas Term', kind: 'timetable', theme: 'christmas' },
  { file: 'example-plain.png', title: 'Our Classes', kind: 'timetable', theme: 'plain', note: 'The Everyday theme, for any time of year.' },
  { file: 'example-cover-newyear.png', title: 'Facebook cover with QR code', kind: 'social', theme: 'newYear', note: 'Facebook cover size, with term dates and a QR code to the booking page.' },
  { file: 'example-instagram-venues.png', title: 'Two venues on one timetable', kind: 'social', theme: 'easter', note: 'Instagram post size. Each day shows its venue.' },
  { file: 'example-story-pumpkin.png', title: 'Baby Pumpkin story', kind: 'social', theme: 'pumpkin', note: 'Story size, kept clear of Instagram\'s buttons at the top and bottom.' },
  { file: 'example-story.png', title: 'Six days as a story', kind: 'social', theme: 'autumn' },
  { file: 'example-voucher.png', title: 'Gift voucher', kind: 'other', page: 'voucher.html' },
  { file: 'example-party.png', title: 'Party poster', kind: 'other', page: 'party.html' },
];

const FILTERS = [['all', 'Everything'], ['timetable', 'Timetables'], ['social', 'Social media sizes'], ['other', 'Vouchers and posters']];
let filter = 'all';

function render() {
  const bar = document.getElementById('filters');
  bar.innerHTML = '';
  for (const [id, label] of FILTERS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.textContent = label;
    b.setAttribute('aria-pressed', String(filter === id));
    b.addEventListener('click', () => { filter = id; render(); });
    bar.appendChild(b);
  }
  const grid = document.getElementById('grid');
  grid.innerHTML = '';
  for (const item of GALLERY.filter((g) => filter === 'all' || g.kind === filter)) {
    const card = document.createElement('figure');
    card.className = 'card';
    const open = document.createElement('button');
    open.type = 'button';
    open.className = 'thumb';
    open.setAttribute('aria-label', `See ${item.title} bigger`);
    open.innerHTML = '<img alt="" loading="lazy">';
    open.firstChild.src = `examples/${item.file}`;
    open.addEventListener('click', () => show(item));
    const cap = document.createElement('figcaption');
    const h = document.createElement('strong');
    h.textContent = item.title;
    cap.appendChild(h);
    if (item.by || item.note) {
      const p = document.createElement('span');
      p.textContent = [item.by ? `By ${item.by}.` : '', item.note || ''].filter(Boolean).join(' ');
      cap.appendChild(p);
    }
    const a = document.createElement('a');
    a.className = 'use';
    a.href = item.page || `index.html?theme=${encodeURIComponent(item.theme)}`;
    a.textContent = item.page ? 'Make one like this' : `Use the ${(typeof THEME_NAMES !== 'undefined' && THEME_NAMES[item.theme]) || 'same'} theme`;
    cap.appendChild(a);
    card.append(open, cap);
    grid.appendChild(card);
  }
}

const THEME_NAMES = { spring: 'Spring', easter: 'Easter', summer: 'Summer', summerHoliday: 'Summer holiday', autumn: 'Autumn', pumpkin: 'Baby Pumpkin', christmas: 'Christmas', newYear: 'New Year', plain: 'Everyday' };

function show(item) {
  const d = document.getElementById('big');
  d.querySelector('img').src = `examples/${item.file}`;
  d.querySelector('img').alt = item.title;
  d.querySelector('p').textContent = item.title;
  d.showModal();
}
document.getElementById('big').addEventListener('click', (e) => { if (e.target.id === 'big' || e.target.id === 'closeBig') e.currentTarget.close(); });
render();
