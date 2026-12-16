/* THÔNG BÁO CĂN ĐÃ BÁN – app tính giá Prima Bay (dùng chung được cho app khác).
   Cài: dán toàn bộ mã này → chọn hàm caiDat → Chạy (cho phép quyền) → Triển khai → Ứng dụng web (Tôi / Bất kỳ ai) → gửi link cho Claude.
   Mã tự tạo khoá riêng (lưu trong dự án Apps Script của anh), tự tạo Google Sheet "Thông báo app - danh sách máy"
   và cứ 10 phút xem bảng hàng 1 lần. Thông báo chỉ có mã căn + tên dự án. */
const SITE = 'https://viethoangub9889-ux.github.io/primabay-halong/';
const RAW = 'https://raw.githubusercontent.com/viethoangub9889-ux/';
/* [tên dự án, mã dự án, file bảng hàng, các app nhận thông báo]. Aria: đọc bảng của app Aria trước (có tên đại lý). */
const SOURCES = [
  ['Prima Bay', 'prima', RAW + 'primabay-halong/main/data/units.json', ['pb-tinhgia']],
  ['Aria Bay', 'aria', RAW + 'ariabay-halong/main/data/units.json', ['pb-tinhgia', 'aria-tinhgia']],
  ['Aria Bay', 'aria', RAW + 'primabay-halong/main/data/aria.json', ['pb-tinhgia', 'aria-tinhgia']]
];
/* Quỹ độc quyền: [tên, mảng căn trong app, danh sách người xem được]. Căn rời quỹ -> chỉ báo những người xem được quỹ đó. */
const INDEX = RAW + 'primabay-halong/main/tinh-gia/index.html';
const FUNDS = [['Quỹ độc quyền SRT', 'XQ', 'XOK'], ['Quỹ độc quyền THT', 'YQ', 'YOK']];
const HOSTS = /^https:\/\/([a-z0-9-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)\//;

function caiDat() {
  ss_(); keys_();
  ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === 'xemCanBan') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('xemCanBan').timeBased().everyMinutes(10).create();
  xemCanBan();
  Logger.log('Xong. Sheet: ' + ss_().getUrl());
}

function ss_() {
  const p = PropertiesService.getScriptProperties();
  const id = p.getProperty('SHEET');
  if (id) return SpreadsheetApp.openById(id);
  const ss = SpreadsheetApp.create('Thông báo app - danh sách máy');
  p.setProperty('SHEET', ss.getId());
  const a = ss.getSheets()[0]; a.setName('Máy');
  a.appendRow(['Thời gian', 'App', 'Mã NV', 'Tên', 'Endpoint', 'p256dh', 'auth', 'Thiết bị', 'Trạng thái']); a.setFrozenRows(1);
  const b = ss.insertSheet('Căn đã báo');
  b.appendRow(['Mã căn', 'Dự án', 'Thời gian']); b.setFrozenRows(1);
  return ss;
}
function keys_() {
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty('VAPID_D')) {
    const N = N_; let d = B0_;
    while (!d) d = md_(b2n_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Utilities.getUuid() + Utilities.getUuid() + Date.now())), N);
    const q = mulG_(d);
    p.setProperty('VAPID_D', b64u_(n2b_(d, 32)));
    p.setProperty('VAPID_PUB', b64u_([4].concat(n2b_(q[0], 32), n2b_(q[1], 32))));
  }
  return { d: p.getProperty('VAPID_D'), pub: p.getProperty('VAPID_PUB') };
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function str_(v, n) { return String(v == null ? '' : v).slice(0, n); }
function findRow_(sh, endpoint) { const v = sh.getDataRange().getValues(); for (let i = 1; i < v.length; i++) if (v[i][4] === endpoint) return i + 1; return 0; }

function doPost(e) {
  let b; try { b = JSON.parse(e.postData.contents); } catch (x) { return out_({ ok: false }); }
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sh = ss_().getSheetByName('Máy');
    if (b.action === 'sub') {
      const s = b.sub || {}, k = s.keys || {};
      if (!/^[a-z0-9-]{2,30}$/.test(b.app || '') || !HOSTS.test(s.endpoint || '') || !k.p256dh || !k.auth) return out_({ ok: false });
      const row = [new Date(), b.app, str_(b.staff, 30), str_(b.name, 60), str_(s.endpoint, 600), str_(k.p256dh, 200), str_(k.auth, 60), str_(b.ua, 120), 'bật'];
      const r = findRow_(sh, s.endpoint);
      if (r) sh.getRange(r, 1, 1, row.length).setValues([row]); else sh.appendRow(row);
      return out_({ ok: true });
    }
    if (b.action === 'unsub') { const r = findRow_(sh, b.endpoint); if (r) sh.getRange(r, 9).setValue('tắt'); return out_({ ok: true }); }
    return out_({ ok: false });
  } finally { lock.releaseLock(); }
}

/* ?vapid=1 : khoá công khai cho app.  ?latest=1 : nội dung thông báo mới nhất (điện thoại tự lấy khi có thông báo).
   ?latest=1&ep=<endpoint> : tin gần nhất gửi tới đúng máy đó (tin quỹ độc quyền chỉ đến người xem được quỹ).
   ?test=1 : gửi 1 thông báo thử tới máy vừa bật gần nhất (tối đa 1 lần / 2 phút). */
function doGet(e) {
  const q = e.parameter || {}, p = PropertiesService.getScriptProperties();
  if (q.vapid) return out_({ key: keys_().pub });
  if (q.latest) {
    if (q.ep) { const sh = ss_().getSheetByName('Máy'), r = findRow_(sh, q.ep); const m = r && sh.getRange(r, 10).getValue(); if (m) return out_(JSON.parse(m)); }
    return out_(JSON.parse(p.getProperty('LAST') || '{}'));
  }
  if (q.test) {
    const last = Number(p.getProperty('TEST_AT') || 0);
    if (Date.now() - last < 120000) return out_({ ok: false, wait: true });
    p.setProperty('TEST_AT', String(Date.now()));
    return out_(thuThongBao());
  }
  return out_({ ok: true });
}

/* Gửi 1 thông báo thử, chỉ tới máy vừa bật thông báo gần nhất (không gửi cả team). Chạy được ngay trong trình biên tập. */
function thuThongBao() {
  const v = ss_().getSheetByName('Máy').getDataRange().getValues();
  let row = 0; for (let i = 1; i < v.length; i++) if (v[i][8] === 'bật' && (!row || new Date(v[i][0]) >= new Date(v[row][0]))) row = i;
  if (!row) { Logger.log('Chưa có máy nào bật thông báo.'); return { ok: false, none: true }; }
  const r = guiThongBao_([v[row][1]], { title: 'Prima Bay · thử thông báo', body: 'Thông báo căn đã bán đã hoạt động trên máy này.', da: 'prima' }, row);
  Logger.log('Thử tới ' + v[row][3] + ' (' + v[row][1] + '): ' + JSON.stringify(r)); return r;
}

/* Chạy 10 phút/lần: đọc tin bảng hàng (ev: đại lý nào bán, ở giỏ nào; căn mới thêm) + quỹ độc quyền.
   Mỗi máy nhận 1 thông báo gộp mỗi lượt. Lần đầu mỗi nguồn chỉ ghi nhận, không báo. */
function xemCanBan() {
  const lock = LockService.getScriptLock(); if (!lock.tryLock(5000)) return;
  try {
    const sh = ss_().getSheetByName('Căn đã báo');
    const known = new Set(sh.getDataRange().getValues().slice(1).map(r => r[1] + '|' + r[0]));
    const props = PropertiesService.getScriptProperties();
    const tin = [], rows = []; let prima = null;
    for (const [name, da, url, apps] of SOURCES) {
      const res = UrlFetchApp.fetch(url + '?t=' + Date.now(), { muteHttpExceptions: true });
      if (res.getResponseCode() !== 200) continue;
      const j = JSON.parse(res.getContentText()); if (da === 'prima') prima = j;
      const items = [];
      for (const e of (j.ev || [])) {
        const col = e.k === 'them' ? name + '|them' : name;
        if (!e.c || known.has(col + '|' + e.c)) continue;
        known.add(col + '|' + e.c); rows.push([e.c, col, new Date()]); items.push(e);
      }
      for (const c of (j.soldLog || [])) {
        if (known.has(name + '|' + c)) continue;
        known.add(name + '|' + c); rows.push([c, name, new Date()]); items.push({ k: 'ban', c: c, dl: (j.dl || {})[c] || '', g: '' });
      }
      const first = !props.getProperty('SEEN ' + url); props.setProperty('SEEN ' + url, '1');
      if (!first && items.length) tin.push(Object.assign({ apps: apps, da: da, name: name }, cau_(name, items)));
    }
    if (rows.length) sh.getRange(sh.getLastRow() + 1, 1, rows.length, 3).setValues(rows);
    try { xemQuy_(props, tin, prima); } catch (x) { Logger.log('Quỹ: ' + x); }
    if (tin.length) gui_(tin);
  } finally { lock.releaseLock(); }
}

/* Câu thông báo theo mẫu anh Hoàng: "Đại lý MVL vừa bán 1 căn M2-16-24 tại Giỏ hàng chung (GHC) Prima Bay." */
function ds_(cs) { return cs.length + ' căn ' + cs.slice(0, 6).join(', ') + (cs.length > 6 ? ' và ' + (cs.length - 6) + ' căn khác' : ''); }
function ngan_(g) { return g === 'Giỏ hàng chung (GHC)' ? 'GHC' : g; }
function cau_(name, items, quy) {
  const nhom = {}, order = [];
  for (const e of items) { const k = e.k + '|' + (e.dl || '') + '|' + (e.g || ''); if (!nhom[k]) { nhom[k] = []; order.push(k); } nhom[k].push(e); }
  const lines = []; let them = false, du = true;
  for (const k of order) {
    const L = nhom[k], e = L[0], cs = L.map(x => x.c), n = cs.length;
    const noi = quy ? quy : ((e.g ? e.g + ' ' : '') + name);
    if (e.k === 'them') {
      them = true; if (L.some(x => x.nl)) du = false;
      const ai = quy ? quy : ((e.g ? ngan_(e.g) + ' ' : '') + name);
      lines.push({ t: ai + ' thêm ' + n + ' căn', b: ai + ' đã thêm ' + ds_(cs) + '.' });
    } else if (e.dl && /^lock$/i.test(e.dl)) {
      lines.push({ t: 'CĐT vừa khoá ' + n + ' căn', b: 'CĐT vừa khoá ' + ds_(cs) + ' tại ' + noi + '.' });
    } else if (e.dl) {
      lines.push({ t: 'Đại lý ' + e.dl + ' vừa bán ' + n + ' căn', b: 'Đại lý ' + e.dl + ' vừa bán ' + ds_(cs) + ' tại ' + noi + '.' });
    } else if (quy) {
      lines.push({ t: quy + ' bỏ ' + n + ' căn', b: quy + ' vừa bỏ ' + ds_(cs) + ' (đã bán hoặc khoá).' });
    } else {
      lines.push({ t: n + ' căn vừa bán', b: noi + ' vừa bán ' + ds_(cs) + '.' });
    }
  }
  return { lines: lines, them: them, du: du };
}

/* Quỹ độc quyền: so danh sách căn quỹ trong app với lần trước; căn rời quỹ / căn mới vào quỹ.
   Tên đại lý lấy từ cột Đại lý của bảng hàng CĐT (dl), không có thì ghi "đã bán hoặc khoá". Chỉ báo người xem được quỹ. */
function xemQuy_(props, tin, prima) {
  const res = UrlFetchApp.fetch(INDEX + '?t=' + Date.now(), { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) return;
  const html = res.getContentText(), dl = (prima && prima.dl) || {};
  const coLoc = new Set(((prima && prima.units) || []).filter(u => u.loc).map(u => u.c));
  for (const [name, arr, ok] of FUNDS) {
    const list = mang_(html, arr), codes = list.map(x => x.c).filter(Boolean);
    const nv = ((html.match(new RegExp('\\b' + ok + '=\\[([^\\]]*)\\]')) || [])[1] || '').match(/[a-z0-9]+/g) || [];
    if (!codes.length || !nv.length) continue;
    const key = 'QUY ' + arr, prev = props.getProperty(key);
    props.setProperty(key, JSON.stringify(codes));
    if (!prev) continue;
    const old = new Set(JSON.parse(prev)), now = new Set(codes);
    const items = [...old].filter(c => !now.has(c)).map(c => ({ k: 'ban', c: c, dl: dl[c] || '' }))
      .concat(list.filter(x => x.c && !old.has(x.c)).map(x => ({ k: 'them', c: x.c, nl: (x.loc || coLoc.has(x.c)) ? 0 : 1 })));
    if (items.length) tin.push(Object.assign({ apps: ['pb-tinhgia'], da: 'prima', name: 'Prima Bay', nv: nv }, cau_('Prima Bay', items, name)));
  }
}

/* Gộp mọi tin của lượt này thành 1 thông báo cho mỗi máy (điện thoại chỉ lấy được tin gần nhất của máy mình). */
function gop_(T) {
  const lines = [].concat(...T.map(x => x.lines)), names = [...new Set(T.map(x => x.name))];
  const them = T.some(x => x.them), du = T.every(x => x.du);
  const tail = them ? (du ? 'Đã cập nhật vào bảng hàng đầy đủ chỉ căn và phiếu tính giá.' : 'Đã cập nhật vào bảng hàng và phiếu tính giá.') : 'Bảng hàng đã được cập nhật.';
  const body = lines.slice(0, 6).map(l => l.b).join('\n') + (lines.length > 6 ? '\nVà ' + (lines.length - 6) + ' cập nhật khác.' : '') + '\n' + tail;
  const title = names.join(' + ') + ' · ' + (lines.length === 1 ? lines[0].t : lines.length + ' cập nhật bảng hàng');
  return { title: title, body: body, da: T[0].da };
}
function gui_(tin, thu) {
  const sh = ss_().getSheetByName('Máy'), v = sh.getDataRange().getValues();
  if (v[0][9] !== 'Tin gần nhất') sh.getRange(1, 10).setValue('Tin gần nhất');
  const chung = tin.filter(x => !x.nv);
  if (chung.length) { const m = gop_(chung); m.id = String(Date.now()); PropertiesService.getScriptProperties().setProperty('LAST', JSON.stringify(m)); }
  const K = keys_(), jwt = {}; let ok = 0, gone = 0, fail = 0, cuoi = null;
  for (let i = 1; i < v.length; i++) {
    if (v[i][8] !== 'bật') continue;
    const T = tin.filter(x => x.apps.indexOf(v[i][1]) >= 0 && (!x.nv || x.nv.indexOf(String(v[i][2])) >= 0));
    if (!T.length) continue;
    const msg = gop_(T); msg.id = String(Date.now()); if (thu) msg.title = 'THỬ · ' + msg.title;
    sh.getRange(i + 1, 10).setValue(JSON.stringify(msg)); cuoi = msg;
    const ep = v[i][4], aud = ep.match(/^https:\/\/[^/]+/)[0];
    jwt[aud] = jwt[aud] || vapidJwt_(aud, K.d);
    const r = UrlFetchApp.fetch(ep, { method: 'post', payload: '', muteHttpExceptions: true,
      headers: { TTL: '86400', Urgency: 'high', Authorization: 'vapid t=' + jwt[aud] + ', k=' + K.pub } });
    const c = r.getResponseCode();
    if (c >= 200 && c < 300) ok++; else if (c === 404 || c === 410) { gone++; sh.getRange(i + 1, 9).setValue('hết hạn'); } else { fail++; Logger.log(c + ' ' + r.getContentText().slice(0, 200)); }
  }
  /* Máy còn bản app cũ chỉ đọc tin chung (LAST): nếu lượt này không có tin chung, để tin vừa gửi làm tin chung. */
  if (!chung.length && cuoi) PropertiesService.getScriptProperties().setProperty('LAST', JSON.stringify(cuoi));
  Logger.log(JSON.stringify({ sent: ok, gone: gone, fail: fail })); return { sent: ok, gone: gone, fail: fail };
}

/* Gửi thử mẫu tin mới, chỉ tới máy của anh Hoàng (mã NV hoang). Chạy trong trình biên tập. */
function thuMauMoi() {
  const me = ['hoang'], apps = ['pb-tinhgia', 'aria-tinhgia'];
  const tin = [
    Object.assign({ apps: apps, da: 'prima', name: 'Prima Bay', nv: me }, cau_('Prima Bay', [{ k: 'ban', c: 'M2-16-24', dl: 'MVL', g: 'Giỏ hàng chung (GHC)' }, { k: 'them', c: 'M2-16-24', g: 'Giỏ hàng chung (GHC)' }])),
    Object.assign({ apps: apps, da: 'prima', name: 'Prima Bay', nv: me }, cau_('Prima Bay', [{ k: 'ban', c: 'M1-09-19', dl: '' }], 'Quỹ độc quyền THT'))
  ];
  const r = gui_(tin, true); Logger.log('Thử mẫu mới: ' + JSON.stringify(r)); return r;
}
function mang_(html, name) {
  const i = html.indexOf('const ' + name + '=['); if (i < 0) return [];
  let j = i + name.length + 7, depth = 0, q = false;
  for (let k = j; k < html.length; k++) {
    const ch = html[k];
    if (q) { if (ch === '\\') k++; else if (ch === '"') q = false; continue; }
    if (ch === '"') q = true; else if (ch === '[' || ch === '{') depth++;
    else if (ch === ']' || ch === '}') { depth--; if (!depth) return JSON.parse(html.slice(j, k + 1)); }
  }
  return [];
}

/* nv: chỉ gửi những mã nhân viên này (tin quỹ độc quyền). Mỗi máy lưu tin gần nhất của mình ở cột J để điện thoại lấy đúng tin. */
function guiThongBao_(apps, msg, chiDong, nv) {
  msg.id = String(Date.now());
  const sh = ss_().getSheetByName('Máy'); const v = sh.getDataRange().getValues();
  if (!nv) PropertiesService.getScriptProperties().setProperty('LAST', JSON.stringify(msg));
  if (v[0][9] !== 'Tin gần nhất') sh.getRange(1, 10).setValue('Tin gần nhất');
  let ok = 0, gone = 0, fail = 0; const jwt = {}; const K = keys_();
  for (let i = 1; i < v.length; i++) {
    if (v[i][8] !== 'bật' || apps.indexOf(v[i][1]) < 0 || (chiDong && i !== chiDong) || (nv && nv.indexOf(String(v[i][2])) < 0)) continue;
    sh.getRange(i + 1, 10).setValue(JSON.stringify(msg));
    const ep = v[i][4], aud = ep.match(/^https:\/\/[^/]+/)[0];
    jwt[aud] = jwt[aud] || vapidJwt_(aud, K.d);
    const r = UrlFetchApp.fetch(ep, { method: 'post', payload: '', muteHttpExceptions: true,
      headers: { TTL: '86400', Urgency: 'high', Authorization: 'vapid t=' + jwt[aud] + ', k=' + K.pub } });
    const c = r.getResponseCode();
    if (c >= 200 && c < 300) ok++; else if (c === 404 || c === 410) { gone++; sh.getRange(i + 1, 9).setValue('hết hạn'); } else { fail++; Logger.log(c + ' ' + r.getContentText().slice(0, 200)); }
  }
  return { ok: true, sent: ok, gone: gone, fail: fail };
}

function b64u_(bytes) { return Utilities.base64EncodeWebSafe(bytes.map(x => (x & 255) > 127 ? (x & 255) - 256 : (x & 255))).replace(/=+$/, ''); }
function vapidJwt_(aud, priv) {
  const enc = s => b64u_(Utilities.newBlob(s).getBytes());
  const head = enc(JSON.stringify({ typ: 'JWT', alg: 'ES256' })) + '.' + enc(JSON.stringify({ aud: aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: SITE }));
  const d = Utilities.base64DecodeWebSafe(priv + '='.repeat((4 - priv.length % 4) % 4));
  const sig = es256_(Utilities.newBlob(head).getBytes(), d,
    b => Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, b),
    (k, b) => Utilities.computeHmacSignature(Utilities.MacAlgorithm.HMAC_SHA_256, b, k),
    () => Utilities.getUuid());
  return head + '.' + b64u_(sig);
}

/* ---- ES256 (P-256) cho chữ ký VAPID, viết tay bằng BigInt ---- */
const B0_ = BigInt(0);
const B1_ = BigInt(1);
const B2_ = BigInt(2);
const B3_ = BigInt(3);
const B4_ = BigInt(4);
const B8_ = BigInt(8);
const B255_ = BigInt(255);
const P_ = BigInt('0xffffffff00000001000000000000000000000000ffffffffffffffffffffffff');
const N_ = BigInt('0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551');
const A_ = P_ - B3_;
const GX_ = BigInt('0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296');
const GY_ = BigInt('0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5');
function md_(a, m) { const r = a % m; return r < B0_ ? r + m : r; }
function inv_(a, m) { let t = B0_, nt = B1_, r = m, nr = md_(a, m); while (nr) { const q = r / nr; [t, nt] = [nt, t - q * nt]; [r, nr] = [nr, r - q * nr]; } return md_(t, m); }
function jdbl_(p) { const [X, Y, Z] = p; if (!Y) return [B0_, B1_, B0_];
  const YY = md_(Y * Y, P_), S = md_(B4_ * X * YY, P_), ZZ = md_(Z * Z, P_), M = md_(B3_ * X * X + A_ * ZZ * ZZ, P_);
  const X3 = md_(M * M - B2_ * S, P_); return [X3, md_(M * (S - X3) - B8_ * YY * YY, P_), md_(B2_ * Y * Z, P_)]; }
function jadd_(p, q) { if (!p[2]) return q; if (!q[2]) return p;
  const Z1Z1 = md_(p[2] * p[2], P_), Z2Z2 = md_(q[2] * q[2], P_);
  const U1 = md_(p[0] * Z2Z2, P_), U2 = md_(q[0] * Z1Z1, P_), S1 = md_(p[1] * q[2] * Z2Z2, P_), S2 = md_(q[1] * p[2] * Z1Z1, P_);
  if (U1 === U2) return S1 === S2 ? jdbl_(p) : [B0_, B1_, B0_];
  const H = md_(U2 - U1, P_), R = md_(S2 - S1, P_), HH = md_(H * H, P_), HHH = md_(H * HH, P_), V = md_(U1 * HH, P_);
  const X3 = md_(R * R - HHH - B2_ * V, P_); return [X3, md_(R * (V - X3) - S1 * HHH, P_), md_(p[2] * q[2] * H, P_)]; }
function mulG_(k) { let R = [B0_, B1_, B0_], Q = [GX_, GY_, B1_]; while (k > B0_) { if (k & B1_) R = jadd_(R, Q); Q = jdbl_(Q); k >>= B1_; }
  const zi = inv_(R[2], P_), zi2 = md_(zi * zi, P_); return [md_(R[0] * zi2, P_), md_(R[1] * zi2 * zi, P_)]; }
function b2n_(b) { let n = B0_; for (const x of b) n = (n << B8_) | BigInt(x & 255); return n; }
function n2b_(n, len) { const o = []; for (let i = 0; i < len; i++) { o.unshift(Number(n & B255_)); n >>= B8_; } return o; }
/* sha256(bytes)->bytes, hmac(keyBytes,dataBytes)->bytes, rnd()->string ngẫu nhiên: do môi trường cung cấp */
function es256_(msgBytes, dBytes, sha256, hmac, rnd) {
  const d = b2n_(dBytes), e = md_(b2n_(sha256(msgBytes)), N_);
  for (let i = 0; i < 50; i++) {
    const seed = msgBytes.concat(Array.from(rnd() + rnd() + i, c => c.charCodeAt(0) & 255));
    const k = md_(b2n_(hmac(dBytes, seed)), N_); if (!k) continue;
    const r = md_(mulG_(k)[0], N_); if (!r) continue;
    const s = md_(inv_(k, N_) * (e + r * d), N_); if (!s) continue;
    return n2b_(r, 32).concat(n2b_(s, 32));
  }
  throw new Error('sign');
}

/* Gửi thử thông báo đầy đủ cho 1 căn đã bán thật (đọc tên đại lý từ bảng hàng CĐT), chỉ tới máy anh Hoàng. */
function thuCanThat() {
  const c = 'M2-14-22', j = JSON.parse(UrlFetchApp.fetch(SOURCES[0][2] + '?t=' + Date.now()).getContentText());
  const tin = [Object.assign({ apps: ['pb-tinhgia', 'aria-tinhgia'], da: 'prima', name: 'Prima Bay', nv: ['hoang'] },
    cau_('Prima Bay', [{ k: 'ban', c: c, dl: (j.dl || {})[c] || '', g: 'Giỏ hàng chung (GHC)' }]))];
  const r = gui_(tin, true); Logger.log('Thử căn thật ' + c + ' (' + ((j.dl || {})[c] || '?') + '): ' + JSON.stringify(r)); return r;
}
