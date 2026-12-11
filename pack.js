/* Exports with more than one file: every timetable size at once, and the campaign pack
   (timetable sizes, gift voucher and email together in one zip file).
   The voucher and email are made by their own pages, opened out of sight, from the details
   saved on those pages, so the pack always matches what the franchisee set up there. */

function timetableSlug(state) {
  return (state.title || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'timetable';
}

async function timetableFiles(state, images, folder) {
  const files = [];
  for (const id of ALL_SIZES) {
    const cv = document.createElement('canvas');
    drawTimetable(cv, Object.assign({}, state, { size: id }), images);
    const blob = await new Promise((r) => cv.toBlob(r, 'image/png'));
    files.push({ name: `${folder}${timetableSlug(state)}-${SIZES[id].file}.png`, data: blob, label: SIZES[id].label });
  }
  return files;
}

// Opens one of the other pages out of sight and waits until it has loaded
function hiddenPage(src) {
  return new Promise((resolve, reject) => {
    const f = document.createElement('iframe');
    f.setAttribute('aria-hidden', 'true');
    f.tabIndex = -1;
    f.style.cssText = 'position:absolute;left:-10000px;top:0;width:900px;height:700px;border:0;';
    const timer = setTimeout(() => { f.remove(); reject(new Error('timed out')); }, 20000);
    f.onload = () => { clearTimeout(timer); resolve(f); };
    f.src = src;
    document.body.appendChild(f);
  });
}

async function voucherFile() {
  const f = await hiddenPage('voucher.html?pack=1');
  try {
    const w = f.contentWindow;
    for (let i = 0; i < 100 && !w.voucherReady; i++) await new Promise((r) => setTimeout(r, 50));
    await w.voucherReady;
    const cv = w.document.createElement('canvas');
    w.drawVoucher(cv);
    const blob = await new Promise((r) => cv.toBlob(r, 'image/png'));
    return { name: 'Gift voucher/gift-voucher.png', data: blob };
  } finally { f.remove(); }
}

async function emailFiles() {
  const f = await hiddenPage('email.html?pack=1');
  try {
    const w = f.contentWindow;
    for (let i = 0; i < 100 && !w.emailPackParts; i++) await new Promise((r) => setTimeout(r, 50));
    const e = w.emailPackParts();
    const text = [`Subject: ${e.subject}`, e.preheader ? `Preview text: ${e.preheader}` : '', '', e.heading || '', '', e.body || ''].join('\n').replace(/\n{3,}/g, '\n\n');
    return [
      { name: 'Email/email.html', data: e.html },
      { name: 'Email/email-words.txt', data: text },
    ];
  } finally { f.remove(); }
}

async function campaignPack(state, images, progress) {
  progress('Making the timetable in every size…');
  const files = await timetableFiles(state, images, 'Timetable/');
  const missing = [];
  progress('Adding the gift voucher…');
  try { files.push(await voucherFile()); } catch { missing.push('gift voucher'); }
  progress('Adding the email…');
  try { files.push(...await emailFiles()); } catch { missing.push('email'); }

  const sizes = ALL_SIZES.map((id) => `  - ${SIZES[id].label}`).join('\n');
  const readme = `Baby Sensory campaign pack
Made ${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}

Timetable folder: your timetable in every size.
${sizes}

Gift voucher folder: a voucher made from the details on the Gift vouchers page.
Print it, or send it as a picture. Change the details on that page and make the pack again for a different voucher.

Email folder:
  - email.html: open it to check it. To send it, use the Emails page and press "Copy email", then paste into Outlook or Gmail. Mailing tools such as Mailchimp can upload this file.
  - email-words.txt: the subject and wording on their own.
${missing.length ? `\nNot included: the ${missing.join(' and ')}. Open the timetable maker from the website (not from a file on your computer) to add ${missing.length > 1 ? 'them' : 'it'}.\n` : ''}`;
  files.push({ name: 'Read me.txt', data: readme.replace(/\n/g, '\r\n') });

  downloadBlob(await makeZip(files), `${timetableSlug(state)}-campaign-pack.zip`);
  const got = ['timetable in every size', ...(missing.includes('gift voucher') ? [] : ['gift voucher']), ...(missing.includes('email') ? [] : ['email'])];
  return `Saved your campaign pack: ${got.join(', ')}.${missing.length ? ` The ${missing.join(' and ')} couldn't be added here; open the website version to include ${missing.length > 1 ? 'them' : 'it'}.` : ''}`;
}
