/* Shareable links: the whole timetable is packed into the link itself (after the #),
   so nothing is uploaded anywhere. Uploaded logos and photos are left out to keep links short. */

const SHARE_FIELDS = ['theme', 'title', 'titleEdited', 'venues', 'size', 'timeFmt', 'brackets', 'decorations',
  'cornerPics', 'footPics', 'days', 'term', 'showTerm', 'qr', 'showContact'];

function b64url(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function unb64url(s) {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
}
async function streamBytes(bytes, stream) {
  const out = new Blob([bytes]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

async function encodeShare(state) {
  const pick = {};
  for (const k of SHARE_FIELDS) if (state[k] !== undefined) pick[k] = state[k];
  // phone and booking link go too, because they show on the timetable; the franchisee's name does not
  const c = state.contact || {};
  pick.contact = { phone: c.phone || '', link: c.link || '' };
  const bytes = new TextEncoder().encode(JSON.stringify(pick));
  if (typeof CompressionStream !== 'undefined') {
    try { return `z${b64url(await streamBytes(bytes, new CompressionStream('deflate-raw')))}`; } catch { /* fall through */ }
  }
  return `j${b64url(bytes)}`;
}

async function decodeShare(code) {
  try {
    const kind = code[0];
    let bytes = unb64url(code.slice(1));
    if (kind === 'z') bytes = await streamBytes(bytes, new DecompressionStream('deflate-raw'));
    else if (kind !== 'j') return null;
    const obj = JSON.parse(new TextDecoder().decode(bytes));
    if (!obj || !Array.isArray(obj.days)) return null;
    return obj;
  } catch { return null; }
}

async function shareLink(state) {
  const base = location.href.split('#')[0].split('?')[0];
  return `${base}#t=${await encodeShare(state)}`;
}
