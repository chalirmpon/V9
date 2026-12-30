/* =====================================================================
 * 🚀 ตัวสร้างระบบ คลังยาอัจฉริยะ V9 (รุ่นเว็บล้วน) — Setup 1.5.0
 * ---------------------------------------------------------------------
 * ใช้ได้ 2 แบบ จากเมนู 🚀 คลังยา V9 ในชีต
 *  1) ทำสำเนาไฟล์ Items → สร้างระบบ: สร้างโฟลเดอร์หลัก + โฟลเดอร์ย่อย + ไฟล์ข้อมูลเว็บ ให้อัตโนมัติ
 *     (ถ้าไฟล์อยู่ในโฟลเดอร์ที่มี Items_Images / Inventory_Images อยู่แล้ว จะใช้โฟลเดอร์นั้น เติมเฉพาะที่ขาด)
 *  2) ดึงข้อมูลจากไฟล์ Items เดิม (อ่านอย่างเดียว ไม่แก้ต้นทาง) ใช้ก่อนย้ายมาใช้เว็บจริง ทำซ้ำได้
 *  3) สร้างไฟล์ต้นแบบเปล่าสำหรับแจก รพ.สต. อื่น (จากไฟล์ที่สร้างระบบแล้ว) ไม่มีรับ-จ่าย ชื่อเจ้าหน้าที่ หรือชื่อหน่วยงานติดไป
 * กันพลาด: ไฟล์ที่ V9 รุ่นเดิมใช้อยู่และมีรายการรับ-จ่ายแล้ว จะไม่ยอมให้สร้างทับ
 * พัฒนาโดย นายเฉลิมพล ศรีนวลแสง นวก.สธ.ชพ.
 * ===================================================================== */
var SU_VERSION = '1.5.0';
var SU_DIRS = ['Items_Images', 'Inventory_Images', 'Backup_Data', 'V9_YearEnd'];
var SU_GITHUB = 'https://chalirmpon.github.io/V9/';
/* แท็บที่ระบบใช้จริง (ชื่อแรก = ชื่อหลัก) แท็บอื่นเป็นรายงานของแอปเดิม */
var SU_TABS = [['Items'], ['Inventory'], ['receive-pay', 'ReceivePay', 'receive pay', 'เหตุผลรับจ่าย', 'เหตุผลรับ-จ่าย'], ['Vendors', 'Vendor', 'ผู้ขาย'],
  ['Borrower', 'Borrowers', 'ผู้ยืม'], ['category'], ['Categories'], ['Unit', 'Units', 'หน่วยนับ'], ['Description', 'ขนาดบรรจุ'], ['Fund', 'Funds', 'แหล่งงบประมาณ']];
var SU_LINKCOLS = ['Pic_Signature', 'SetURL', 'PicSign'];   // คอลัมน์ลิงก์รูปของแอปเดิม — เว็บอ่านรูปจากโฟลเดอร์โดยตรง
var SU_OLDCOLS = ['Export To PDF File', 'PDF File'];        // ที่อยู่ไฟล์ PDF ของแอปเดิม — เว็บไม่ใช้ และมีชื่อโฟลเดอร์ของที่เดิม
var SU_SITECOLS = ['Location', 'Min Qty', 'Max Qty', 'Dose Checked By'];   // ค่าเฉพาะแห่ง (ที่เก็บ เกณฑ์ ชื่อผู้ตรวจขนาดยา) ไม่ส่งต่อให้แห่งอื่น
var SU_TPL = 'V9_SU_TPL', SU_TPLNAME = 'คลังยาอัจฉริยะ V9 (ต้นแบบสำหรับแจก)', SU_TPLIMG = 'รูปยา';
var SU_STATE = 'V9_SU', SU_TOK = 'V9_SU_TOK', SU_IMGFN = 'SU_imageTick';

function onOpen() {
  try {
    var a = SpreadsheetApp.getActiveSpreadsheet();
    SU_menu_(a);
    if (SU_mark_(a).file === a.getId()) a.toast('ไฟล์ต้นแบบสำหรับแจก — ให้กด ไฟล์ → ทำสำเนา แล้วสร้างระบบในไฟล์สำเนา', '📄 ไฟล์ต้นแบบ', 20);
    else if (!siteReady_()) a.toast('กดเมนู 🚀 คลังยา V9 → สร้างระบบ เพื่อสร้างโฟลเดอร์และไฟล์ให้อัตโนมัติ', 'ไฟล์นี้ยังไม่ได้สร้างระบบ', 15);
  } catch (e) { }
}
/* เมนูในชีต: ยังไม่ได้สร้างระบบ = มีปุ่มสร้างระบบ • ใช้งานแล้ว = ปุ่มสร้างระบบหายไป เหลืออัปเดต ส่วนลิงก์/ตั้งรหัสใหม่/ไฟล์ต้นแบบ ย้ายไปเมนูย่อย */
function SU_used_(a) { try { var o = own_(); return !!(o && o.ok && o.url && o.sheet === a.getId()); } catch (e) { return false; } }
function SU_menu_(a) {
  var ui = SpreadsheetApp.getUi(), mn = ui.createMenu('🚀 คลังยา V9'), used = SU_used_(a);
  if (!used) mn.addItem('สร้างระบบ / ลิงก์ใช้งาน', 'SU_open');
  if (typeof UP_open === 'function') mn.addItem('อัปเดต / ย้อนกลับรุ่น', 'UP_open');
  if (used) mn.addSubMenu(ui.createMenu('เครื่องมือเจ้าของไฟล์').addItem('ลิงก์ใช้งาน • ตั้งรหัส Admin ใหม่ • ไฟล์ต้นแบบ', 'SU_open'));
  mn.addToUi();
}
function SU_open() {
  var ui = SpreadsheetApp.getUi();                       // เปิดได้เฉพาะจากชีต (หน้าเว็บเรียกไม่ได้)
  var tok = Utilities.getUuid();
  PropertiesService.getScriptProperties().setProperty(SU_TOK, JSON.stringify({ t: sha_(tok), at: Date.now() }));
  var t = HtmlService.createTemplateFromFile('SetupUI');
  t.TOK = tok;
  ui.showModalDialog(t.evaluate().setWidth(680).setHeight(660), '🚀 คลังยาอัจฉริยะเวอร์ชั่น 9 — ' + (SU_used_(SpreadsheetApp.getActiveSpreadsheet()) ? 'เครื่องมือเจ้าของไฟล์' : 'สร้างระบบ'));
}
/* ทุกคำสั่งต้องมี token จากหน้าต่างที่เปิดในชีต — กันผู้เปิดหน้าเว็บเรียกฟังก์ชันนี้เอง */
function SU_api(tok, action, p) {
  try {
    var k = json_(PropertiesService.getScriptProperties().getProperty(SU_TOK), null);
    if (!k || !tok || k.t !== sha_(String(tok)) || Date.now() - k.at > 6 * 3600e3) throw err_('หน้าต่างนี้หมดอายุ — ปิดแล้วเปิดเมนู 🚀 คลังยา V9 ใหม่');
    if (!Object.prototype.hasOwnProperty.call(SU_ACT, action)) throw err_('ไม่รู้จักคำสั่ง');
    return { ok: true, data: SU_ACT[action](p || {}) };
  } catch (e) { return { ok: false, error: String(e && e.message || e) }; }
}
var SU_ACT = {
  status: function () { return SU_status_(); },
  start: function (p) { return SU_start_(p); },
  step: function (p) { return SU_step_(p); },
  pull: function (p) { return SU_pullStart_(p); },
  tz: function () { return SU_tz_(); },
  images: function () { SU_imageStart_(); return SU_status_(); },
  img: function () { return SU_imgView_(); },
  saveUrl: function (p) { return SU_saveUrl_(p.url); },
  setPw: function (p) { return SU_setPw_(p.pw); },
  tpl: function (p) { return SU_tplStep_(!!p.first); },
  tplShare: function () { return SU_tplShare_(); }
};

/* ---------- สถานะ ---------- */
function SU_ss_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw err_('เปิดจากไฟล์ชีตเท่านั้น');
  return ss;
}
function SU_find_(ss, names) {
  for (var i = 0; i < names.length; i++) { var s = ss.getSheetByName(names[i]); if (s) return s; }
  var low = names.map(function (n) { return n.toLowerCase(); }), all = ss.getSheets();
  for (var j = 0; j < all.length; j++) if (low.indexOf(all[j].getName().trim().toLowerCase()) >= 0) return all[j];
  return null;
}
function SU_count_(ss, names, key) {
  var s = SU_find_(ss, names); if (!s) return 0;
  var c = hdr_(s).c(key); return c ? Math.max(0, SU_keys_(s, c).length) : 0;
}
function SU_keys_(s, c) {
  var lr = s.getLastRow(); if (lr < 2) return [];
  return s.getRange(2, c, lr - 1, 1).getValues().map(function (r) { return str_(r[0]); }).filter(function (x) { return x; });
}
/* template = ไฟล์ต้นแบบเปล่า (ห้ามสร้างระบบในไฟล์นี้) • new = สำเนาใหม่ • old = V9 รุ่นเดิมติดตั้งไว้แต่ยังไม่มีรายการ • busy = V9 รุ่นเดิมใช้งานจริง (ห้ามทับ) • building • ready */
function SU_kind_(ss) {
  var o = own_(), id = ss.getId(), P = PropertiesService.getScriptProperties();
  if (o && o.sheet === id) return o.ok ? 'ready' : 'building';
  if (SU_mark_(ss).file === id) return 'template';
  if (!P.getProperty('DATA_SS_' + id)) return 'new';
  return SU_count_(ss, SU_TABS[1], 'Inventory ID') ? 'busy' : 'old';
}
function SU_st_() { var s = prop_(SU_STATE, null); return s && s.script === ScriptApp.getScriptId() ? s : null; }
function SU_put_(s) { s.script = ScriptApp.getScriptId(); setProp_(SU_STATE, s); return s; }
function SU_parent_(ss) {
  var it = DriveApp.getFileById(ss.getId()).getParents(), f = it.hasNext() ? it.next() : null;
  if (!f || f.getId() === DriveApp.getRootFolder().getId()) return null;
  return f;
}
function SU_isSet_(f) { return !!f && SU_DIRS.slice(0, 2).some(function (n) { return f.getFoldersByName(n).hasNext(); }); }
/* โฟลเดอร์นี้มีระบบของอีกแห่งอยู่แล้ว (เช่น กด ไฟล์ › ทำสำเนา แล้ว Google วางสำเนาไว้ข้างไฟล์เดิม) — สำเนาต้องแยกไปโฟลเดอร์ใหม่ ไม่ใช้รูปและไฟล์สำรองร่วมกัน */
function SU_taken_(f, id) {
  var it = f.getFiles();
  while (it.hasNext()) { var x = it.next(); if (x.getId() !== id && x.getMimeType() === 'application/vnd.google-apps.spreadsheet' && (x.getName() === 'Items' || /ข้อมูลระบบเว็บ V9/.test(x.getName()))) return true; }
  return false;
}
function SU_status_() {
  var ss = SU_ss_(), kind = SU_kind_(ss), o = own_() || {}, st = SU_st_() || {}, it = SU_find_(ss, SU_TABS[0]), par = SU_parent_(ss), adopt = SU_isSet_(par) && !(kind === 'new' && SU_taken_(par, ss.getId()));
  var out = {
    ver: VERSION, su: SU_VERSION, kind: kind, sheet: ss.getName(), sheetUrl: ss.getUrl(), items: SU_count_(ss, SU_TABS[0], 'Item ID'), tx: SU_count_(ss, SU_TABS[1], 'Inventory ID'),
    old: ss.getSheets().filter(function (s) { return !SU_keep_(s.getName()); }).length, folder: adopt ? par.getName() : '', org: '', amphoe: '', province: '', hcode: '', tz: bookTz_(ss), tzOk: bookTz_(ss) === tz_(),
    step: kind === 'building' ? (st.step || '') : '', mode: st.mode || '', admin: CONFIG.ADMIN_USERNAME, github: SU_GITHUB, img: SU_imgView_(), src: o.src || st.src || '', url: o.url || ''
  };
  if (it) {
    var H = hdr_(it), g = function (n) { var c = H.c(n); return c && it.getLastRow() > 1 ? str_(it.getRange(2, c).getValue()) : ''; };
    out.org = g('Hospital Name'); out.amphoe = g('Hospital Amphor'); out.province = g('Hospital Province'); out.hcode = SU_code_(g('Hospital Code'));
  }
  out.needPw = kind === 'new' || (kind === 'old' && !SU_oldAdmin_());   // รุ่นเดิมยังใช้รหัสตั้งต้น 1234 → ต้องตั้งใหม่ก่อนนำข้อมูลจริงมาใส่
  if (kind === 'ready') {
    var f = SU_folder_(); out.folder = f.getName(); out.folderUrl = f.getUrl(); out.org = siteTitle_();
    out.dirs = SU_DIRS.map(function (n) { return { name: n, ok: f.getFoldersByName(n).hasNext() }; });
    out.pw = adminPwInfo_().def ? 'default' : 'set'; out.canPull = !SU_webUsed_(); out.tpl = SU_tplInfo_();
  }
  return out;
}
function SU_keep_(name) { var n = String(name).trim().toLowerCase(); return SU_TABS.some(function (a) { return a.some(function (x) { return x.toLowerCase() === n; }); }); }
function SU_folder_() { return sheetFolder_(); }

/* ---------- เริ่มสร้าง ---------- */
function SU_id_(s) { s = str_(s); var m = /\/d\/([\w-]{20,})/.exec(s) || /^([\w-]{20,})$/.exec(s); return m ? m[1] : ''; }
function SU_checkBook_(ss, what) {
  [[SU_TABS[0], ['Item ID', 'Name', 'Unit', 'category']], [SU_TABS[1], ['Inventory ID', 'Item ID', 'DateTime', 'Amount']]].forEach(function (x) {
    var s = SU_find_(ss, x[0]); if (!s) throw err_('ไม่พบแท็บ ' + x[0][0] + ' ใน' + what);
    var H = hdr_(s), miss = x[1].filter(function (c) { return !H.c(c); });
    if (miss.length) throw err_('แท็บ ' + x[0][0] + ' ใน' + what + ' ขาดคอลัมน์ ' + miss.join(', '));
  });
}
function SU_start_(p) {
  var ss = SU_ss_(), kind = SU_kind_(ss), id = ss.getId(), P = PropertiesService.getScriptProperties();
  if (kind === 'ready') throw err_('ไฟล์นี้สร้างระบบแล้ว');
  if (kind === 'template') throw err_('ไฟล์นี้เป็นต้นแบบสำหรับแจก — ให้กด ไฟล์ → ทำสำเนา แล้วสร้างระบบในไฟล์สำเนา');
  if (kind === 'busy') throw err_('ไฟล์นี้มี V9 รุ่นเดิมใช้งานจริงอยู่ (มีรายการรับ-จ่ายแล้ว) จึงไม่สร้างทับ — ให้ทำสำเนาไฟล์ก่อน แล้วสร้างในสำเนา');
  if (kind === 'building') return { next: SU_st_().step };
  var org = str_(p.org).replace(/\s+/g, ' '), pw = String(p.pw || ''), src = str_(p.src) ? SU_id_(p.src) : '';
  if (org.length < 3 || org.length > 120) throw err_('กรุณากรอกชื่อหน่วยงาน');
  if (str_(p.src) && !src) throw err_('ลิงก์ไฟล์ Items ต้นทางไม่ถูกต้อง');
  if (src === id) throw err_('ไฟล์ต้นทางต้องไม่ใช่ไฟล์นี้');
  var S0 = src ? SpreadsheetApp.openById(src) : ss, hc = p.hcode === undefined ? null : SU_code_(p.hcode), was = SU_hosp_(S0), other = !!was.name && was.name !== org;
  SU_checkBook_(S0, src ? 'ไฟล์ต้นทาง' : 'ไฟล์นี้');
  if (hc && !/^[0-9A-Za-z-]{2,12}$/.test(hc)) throw err_('รหัสหน่วยบริการใช้ได้เฉพาะตัวเลขหรืออักษรอังกฤษ 2–12 ตัว');
  if (hc && was.code === hc && other) throw err_('รหัสหน่วยบริการ ' + hc + ' ยังเป็นของ "' + was.name + '" — ใส่รหัสของ ' + org + ' หรือเว้นว่างไว้ก่อน');
  if (hc === null && was.name !== org) hc = '';   // เปลี่ยนหน่วยงานแต่ไม่ได้ส่งรหัสมา: ไม่ใช้รหัสของที่เดิม
  var carry = kind === 'old' ? SU_oldAdmin_() : null;
  if (pw) SU_checkPw_(pw);
  else if (!carry) throw err_('กรุณาตั้งรหัสผ่านผู้ดูแลระบบ');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var dataId = P.getProperty('DATA_SS_' + id), keep = {};
    if (kind === 'new') {                                  // ค่าที่อาจติดมากับสำเนา (การเชื่อมต่อ token รหัสผ่าน) ต้องไม่ใช้ต่อ
      var tk = P.getProperty(SU_TOK); P.deleteAllProperties(); P.setProperty(SU_TOK, tk);
      ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
    } else {
      var site = prop_('V9_SITE', null), conn = prop_('V9_CONN', {}) || {};
      if (!site && conn.SITE_TITLE) setProp_('V9_SITE', { SITE_TITLE: conn.SITE_TITLE, SUBTITLE: conn.SUBTITLE || '' });
      P.getKeys().forEach(function (k) { if (/^(INS_|V9_CONN|SCHEMA_|FOLDER_|IMGDIRS_NEW_|dv9_r_)/.test(k)) P.deleteProperty(k); });
      if (carry) P.setProperty(ADMIN_PW_KEY, carry);
    }
    if (pw) setAdminPw_(pw);
    setProp_(OWN_KEY, { script: ScriptApp.getScriptId(), sheet: id, ok: 0, at: Date.now(), src: src });
    SU_put_({ mode: kind, step: 'folder', org: org, other: other, amphoe: str_(p.amphoe), province: str_(p.province), hcode: hc, src: src, tx: !!p.tx, images: p.images !== false, trim: p.trim !== false, backup: p.backup !== false, done: [] });
  } finally { lock.releaseLock(); }
  applyConn_();
  return { next: 'folder' };
}
function SU_hosp_(ss) {
  var it = SU_find_(ss, SU_TABS[0]); if (!it || it.getLastRow() < 2) return { name: '', code: '' };
  var H = hdr_(it), g = function (n) { var c = H.c(n); return c ? str_(it.getRange(2, c).getValue()) : ''; };
  return { name: g('Hospital Name').replace(/\s+/g, ' '), code: SU_code_(g('Hospital Code')) };
}
/* รหัสหน่วยบริการ 5 หลัก: ชีตที่เก็บเป็นตัวเลขทำให้เลข 0 นำหน้าหาย (01234 → 1234) จึงเติมคืนก่อนเทียบและก่อนบันทึก */
function SU_code_(v) { var c = str_(v).replace(/\s+/g, ''); return /^\d{3,4}$/.test(c) ? ('00000' + c).slice(-5) : c; }
/* 🕒 ปรับเขตเวลาของไฟล์ที่สร้างระบบไปแล้วให้เป็นเวลาไทย แล้วปิดยอดใหม่เฉพาะปีที่ยอดเปลี่ยน */
function SU_tz_() {
  var ss = SU_ss_(); if (SU_kind_(ss) !== 'ready') throw err_('ต้องสร้างระบบให้เสร็จก่อน');
  if (bookTz_(ss) === tz_()) { var s0 = SU_status_(); s0.tzDone = { changed: false, fy: [] }; return s0; }
  var by = 'ตัวสร้างระบบ (ปรับเขตเวลา)', bk = backupNow_(by, 'สำรองก่อนปรับเขตเวลา');
  var r = withLock_(function () { return fixSheetTz_(ss, SU_find_(ss, SU_TABS[1])); });
  cache_().remove(ck_('base2')); _fyc = null;
  r.backup = bk.name; r.fy = fyRedo_(by, false);
  log_('ตัวสร้างระบบ', 'setup.tz', r);
  var s = SU_status_(); s.tzDone = r; return s;
}
function SU_checkPw_(pw) {
  if (pw.length < 6 || pw.length > 64 || /^\s|\s$/.test(pw)) throw err_('รหัสผ่านต้องยาว 6–64 ตัว และไม่ขึ้นต้นหรือลงท้ายด้วยช่องว่าง');
}
/* ลืมรหัสผ่าน: ผู้ที่แก้ไขชีตได้ตั้งรหัส Admin ใหม่จากหน้าต่างนี้ เครื่องที่เข้าค้างไว้ต้องเข้าใหม่ */
function SU_setPw_(pw) {
  if (SU_kind_(SU_ss_()) !== 'ready') throw err_('ต้องสร้างระบบให้เสร็จก่อน');
  pw = String(pw || ''); SU_checkPw_(pw);
  setAdminPw_(pw); dropRemember_(CONFIG.ADMIN_USERNAME); bumpUserGen_();
  log_('ตัวสร้างระบบ', 'admin.password.set', '');
  return SU_status_();
}
/* รหัสผ่าน Admin ของรุ่นเดิมในไฟล์นี้ — คงไว้ ไม่ต้องตั้งใหม่ */
function SU_oldAdmin_() {
  var P = PropertiesService.getScriptProperties(), cur = P.getProperty(ADMIN_PW_KEY);
  if (cur) return cur;
  var a = json_(P.getProperty('INS_ADMIN'), null);
  if (!a || !a.p) return null;
  var salt = Utilities.getUuid().slice(0, 8);
  return JSON.stringify({ salt: salt, hash: sha_(salt + a.p), at: Date.now() });
}

/* ---------- ทำทีละขั้น (เรียกซ้ำจนจบ ปิดหน้าต่างแล้วเปิดทำต่อได้) ---------- */
var SU_STEPS = ['folder', 'backup', 'tabs', 'clean', 'connect', 'finish'];
function SU_step_(p) {
  var ss = SU_ss_(), st = SU_st_();
  if (!st || !st.step) throw err_('ไม่มีงานค้างอยู่');
  var step = st.step, r = SU_DO[step](ss, st) || {};
  if (!r.more) { st.step = SU_STEPS[SU_STEPS.indexOf(step) + 1] || ''; }
  SU_put_(st);
  return { did: step, msg: r.msg || '', more: !!r.more, next: st.step };
}
var SU_DO = {
  /* 📁 โฟลเดอร์หลัก + โฟลเดอร์ย่อย */
  folder: function (ss, st) {
    var f = SU_parent_(ss), file = DriveApp.getFileById(ss.getId()), made = [], adopted = SU_isSet_(f) && !(st.mode === 'new' && SU_taken_(f, ss.getId()));
    if (!adopted) {
      var root = DriveApp.getRootFolder(), base = 'คลังยาอัจฉริยะ V9 - ' + st.org, name = base, n = 2;
      if (st.folder) f = DriveApp.getFolderById(st.folder);
      else { while (root.getFoldersByName(name).hasNext()) name = base + ' (' + (n++) + ')'; f = root.createFolder(name); st.folder = f.getId(); SU_put_(st); made.push(name); }
      if (!SU_in_(file, f)) file.moveTo(f);
    }
    var old = f.getFoldersByName('V9_Backup');
    if (old.hasNext() && !f.getFoldersByName('Backup_Data').hasNext()) old.next().setName('Backup_Data');
    SU_DIRS.forEach(function (n2) { if (!f.getFoldersByName(n2).hasNext()) { f.createFolder(n2); made.push(n2); } });
    if (file.getName() !== 'Items') file.setName('Items');
    try { if (file.getSharingAccess() !== DriveApp.Access.PRIVATE) file.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.EDIT); } catch (e) { }
    st.folder = f.getId();
    return { msg: (adopted ? 'ใช้โฟลเดอร์เดิม "' : 'โฟลเดอร์หลัก "') + f.getName() + '"' + (made.length ? ' • สร้าง ' + made.join(', ') : ' • โฟลเดอร์ย่อยครบแล้ว') };
  },
  /* 💾 สำรองชีตเดิมก่อนแก้ (เฉพาะไฟล์ที่มี V9 รุ่นเดิม หรือดึงข้อมูลซ้ำ) */
  backup: function (ss, st) {
    if (st.mode === 'new') return { msg: 'ไม่ต้องสำรอง (เป็นไฟล์สำเนา)' };
    var d = DriveApp.getFolderById(st.folder).getFoldersByName('Backup_Data').next(), n = 'ก่อนดึงข้อมูล_ชีต_Items_' + fmt_(new Date(), 'yyyyMMdd_HHmm');
    DriveApp.getFileById(ss.getId()).makeCopy(n, d);
    return { msg: 'สำรองไว้ใน Backup_Data: ' + n };
  },
  /* 📋 แท็บข้อมูล: ดึงจากไฟล์ต้นทาง หรือตัดแท็บรายงานเก่าในสำเนา */
  tabs: function (ss, st) {
    var t0 = Date.now(), done = st.done || (st.done = []);
    fixSheetTz_(ss, SU_find_(ss, SU_TABS[1]));   // 🕒 ชีตใช้เวลาไทย
    if (st.src) {
      var S = SpreadsheetApp.openById(st.src);
      for (var i = 0; i < SU_TABS.length; i++) {
        var key = SU_TABS[i][0]; if (done.indexOf(key) >= 0) continue;
        if (Date.now() - t0 > 150e3) return { more: true, msg: 'คัดลอกแล้ว ' + done.length + ' แท็บ' };
        var a = SU_find_(S, SU_TABS[i]);
        if (a) {
          var web = i === 1 && bookTz_(S) !== bookTz_(ss) ? webDates_(a) : [], nw = a.copyTo(ss), old = SU_find_(ss, SU_TABS[i]);
          putDates_(nw, web);   // แถวที่เว็บเดิมบันทึกในชีตที่ตั้งเขตเวลาอื่น
          if (old) ss.deleteSheet(old);
          nw.setName(a.getName()); if (i < 2 && nw.isSheetHidden()) nw.showSheet();
        }
        done.push(key); SU_put_(st);
      }
    } else if (!st.val) { st.val = 1; }
    SU_unlink_(ss);
    var kept = ss.getSheets().filter(function (s) { return SU_keep_(s.getName()); }), del = ss.getSheets().filter(function (s) { return !SU_keep_(s.getName()) && (st.trim || /^V9_/.test(s.getName())); });
    var F = SU_formulas_(kept), left = [], n = 0;
    for (var j = 0; j < del.length; j++) {
      if (Date.now() - t0 > 200e3) return { more: true, msg: 'ตัดแท็บเก่าแล้ว ' + n + ' แท็บ' };
      var nm = del[j].getName();
      if (F.indexOf("'" + nm + "'!") >= 0 || F.indexOf(nm + '!') >= 0) { left.push(nm); continue; }   // มีสูตรอ้างถึง — เก็บไว้
      ss.deleteSheet(del[j]); n++;
    }
    return { msg: (st.src ? 'ดึงข้อมูล ' + done.length + ' แท็บจากไฟล์ต้นทาง • ' : '') + 'เหลือ ' + ss.getSheets().length + ' แท็บที่ใช้จริง' + (left.length ? ' (เก็บ ' + left.join(', ') + ' เพราะมีสูตรอ้างถึง)' : '') };
  },
  /* 🧹 ปรับข้อมูลให้เป็นของระบบใหม่ */
  clean: function (ss, st) {
    var inv = SU_find_(ss, SU_TABS[1]), it = SU_find_(ss, SU_TABS[0]), msg = [];
    var HT = hdr_(inv), mr = inv.getMaxRows();
    SU_LINKCOLS.forEach(function (c) { var k = HT.c(c); if (k && mr > 1) inv.getRange(2, k, mr - 1, 1).clearContent(); });
    var n = SU_count_(ss, SU_TABS[1], 'Inventory ID');
    if (!st.tx && n) { clearRows_(inv, 'Inventory ID'); msg.push('เริ่มยอดใหม่ (ล้างประวัติรับ-จ่าย ' + n + ' แถวในไฟล์นี้)'); } else msg.push('ประวัติรับ-จ่าย ' + n + ' แถว');
    if (st.mode === 'new' && !st.tx && st.other) { SU_wipe_(SU_find_(ss, SU_TABS[4])); SU_blank_(it, SU_SITECOLS); }   // ผู้ยืมและค่าเฉพาะของที่เดิม
    SU_blank_(it, SU_OLDCOLS);
    var H = hdr_(it), cnt = it.getLastRow() - 1;
    if (cnt > 0) {
      var put = function (name, v) { var c = H.c(name); if (c && v) it.getRange(2, c, cnt, 1).setValues(vals_(it.getRange(2, H.c('Item ID'), cnt, 1).getValues().map(function (r) { return [str_(r[0]) ? v : '']; }))); };
      put('Hospital Name', st.org); put('Hospital Amphor', st.amphoe); put('Hospital Province', st.province);
      if (st.hcode != null && H.c('Hospital Code')) it.getRange(2, H.c('Hospital Code'), cnt, 1).setValues(vals_(it.getRange(2, H.c('Item ID'), cnt, 1).getValues().map(function (r) { return [str_(r[0]) ? st.hcode : '']; })));
      if (!st.images && H.c('Image')) it.getRange(2, H.c('Image'), cnt, 1).clearContent();
    }
    msg.push('ทะเบียนยา ' + SU_count_(ss, SU_TABS[0], 'Item ID') + ' รายการ');
    return { msg: msg.join(' • ') };
  },
  /* 🗄️ ไฟล์ข้อมูลเว็บ + ค่าหน่วยงาน */
  connect: function (ss, st) {
    applyConn_();
    PropertiesService.getScriptProperties().deleteProperty('SCHEMA_' + CONFIG.SPREADSHEET_ID);
    ensureSchema_();
    var D = dss_(), df = DriveApp.getFileById(D.getId()), f = DriveApp.getFolderById(st.folder);
    if (!SU_in_(df, f)) df.moveTo(f);
    var copied = st.src && st.mode !== 'new' ? SU_settings_(st.src) : 0;
    var o = Object.assign({}, settings_().org, { name: st.org }); if (st.amphoe) o.amphoe = st.amphoe; if (st.province) o.province = st.province;
    putSetting_('org', o); rememberOrgName_(st.org);
    var site = siteRaw_(); setProp_('V9_SITE', Object.assign({}, site, { SITE_TITLE: st.org }));
    applyConn_(); cache_().remove(ck_('base2')); baseFolder_();
    return { msg: 'ไฟล์ข้อมูลเว็บ "' + D.getName() + '"' + (copied ? ' • นำค่าตั้งต้น ' + copied + ' หัวข้อมาด้วย' : '') };
  },
  /* ✅ เปิดใช้งาน */
  finish: function (ss, st) {
    var o = prop_(OWN_KEY, {}); o.ok = 1; o.done = Date.now(); o.src = st.src || o.src || ''; setProp_(OWN_KEY, o); applyConn_();
    var ts = ScriptApp.getProjectTriggers();
    if (st.backup && !ts.some(function (t) { return t.getHandlerFunction() === 'nightlyBackup'; })) ScriptApp.newTrigger('nightlyBackup').timeBased().everyDays(1).atHour(2).create();
    try { ensureTick_(); } catch (e) { }
    if (st.images) SU_imageStart_();
    log_('ตัวสร้างระบบ', 'setup.' + st.mode, { ver: VERSION, src: st.src ? 'ไฟล์เดิม' : '', tx: st.tx });
    return { msg: 'พร้อมใช้งาน' + (st.backup ? ' • สำรองอัตโนมัติทุกคืนช่วง 02.00 น.' : '') };
  }
};
function SU_in_(file, folder) { var it = file.getParents(); while (it.hasNext()) if (it.next().getId() === folder.getId()) return true; return false; }
/* ตัดความเชื่อมโยงกับแท็บที่จะลบ: ช่วงที่ตั้งชื่อ และตัวเลือกในเซลล์ที่อ้างแท็บอื่น */
function SU_unlink_(ss) {
  var kept = ss.getSheets().filter(function (s) { return SU_keep_(s.getName()); }), F = SU_formulas_(kept);
  ss.getNamedRanges().forEach(function (r) { try { if (F.indexOf(r.getName()) < 0) r.remove(); } catch (e) { } });
  kept.forEach(function (s) { try { s.getRange(1, 1, s.getMaxRows(), s.getMaxColumns()).clearDataValidations(); } catch (e) { } });
}
function SU_formulas_(sheets) {
  var seen = {};
  sheets.forEach(function (s) { var r = s.getLastRow(), c = s.getLastColumn(); if (!r || !c) return; s.getRange(1, 1, r, c).getFormulas().forEach(function (x) { x.forEach(function (f) { if (f) seen[f.replace(/\d+/g, '#')] = 1; }); }); });
  return Object.keys(seen).join('\n');
}
/* ค่าตั้งของเว็บเดิม (หน่วยงาน ผู้ลงนาม เกณฑ์ บุคลากร ฯลฯ) — ไม่เอาเลขรันเอกสาร และไม่เอาผู้ใช้/รหัสผ่าน */
function SU_settings_(src) {
  try {
    var it = DriveApp.getFileById(src).getParents(); if (!it.hasNext()) return 0;
    var fs = it.next().getFilesByName('Items • ข้อมูลระบบเว็บ V9 (ห้ามลบ)'); if (!fs.hasNext()) return 0;
    var s = SpreadsheetApp.openById(fs.next().getId()).getSheetByName(WA.SETTINGS.name); if (!s || s.getLastRow() < 2) return 0;
    var n = 0, skip = ['adminName', 'lastBackup', 'folderId'];
    s.getRange(2, 1, s.getLastRow() - 1, 2).getValues().forEach(function (r) {
      var k = str_(r[0]); if (SETTING_KEYS.indexOf(k) < 0 || skip.indexOf(k) >= 0) return;
      var v = json_(r[1], undefined); if (v === undefined) return;
      putSetting_(k, v); n++;
    });
    _settings = null; return n;
  } catch (e) { return 0; }
}

/* ---------- 📥 ดึงข้อมูลจากไฟล์เดิมอีกครั้ง (ก่อนวันย้ายมาใช้เว็บจริง) ---------- */
function SU_webUsed_() {
  if (docsData_().length) return true;
  return txData_().tx.some(function (t) { return t.src === 'WEB'; });
}
function SU_pullStart_(p) {
  var ss = SU_ss_(); if (SU_kind_(ss) !== 'ready') throw err_('ต้องสร้างระบบให้เสร็จก่อน');
  if (SU_webUsed_()) throw err_('ระบบใหม่มีรายการที่บันทึกจากเว็บแล้ว ถ้าดึงซ้ำรายการเหล่านั้นจะหาย จึงไม่อนุญาต');
  var o = own_(), src = str_(p.src) ? SU_id_(p.src) : o.src;
  if (!src || src === ss.getId()) throw err_('กรุณาระบุลิงก์ไฟล์ Items ต้นทาง');
  SU_checkBook_(SpreadsheetApp.openById(src), 'ไฟล์ต้นทาง');
  var g = settings_().org || {};
  var rec = prop_(OWN_KEY, {}); rec.ok = 0; rec.src = src; setProp_(OWN_KEY, rec);   // ปิดเว็บชั่วคราวระหว่างดึง
  SU_put_({ mode: 'pull', step: 'folder', org: g.name || siteTitle_(), amphoe: g.amphoe || '', province: g.province || '', src: src, tx: true, images: true, trim: true, backup: false, done: [] });
  return { next: 'folder' };
}

/* ---------- 🖼️ คัดลอกรูปจากโฟลเดอร์เดิม (ทำเบื้องหลังเป็นรอบ จนครบ) ---------- */
function SU_imgInfo_() { return prop_('V9_SU_IMG', null); }
function SU_imageStart_() {
  var n = 0; try { var W = SU_wanted_(); n = IMG_DIRS.reduce(function (a, d) { return a + Object.keys(W[d]).length; }, 0); } catch (e) { }
  setProp_('V9_SU_IMG', { on: 1, total: n, have: 0, miss: 0, at: Date.now() });
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === SU_IMGFN) ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger(SU_IMGFN).timeBased().everyMinutes(5).create();
}
/* ⏱️ เวลาที่เหลือของงานคัดลอกรูป (วินาที): รอรอบถัดไป + รูปที่เหลือ × เวลาต่อรูปที่วัดได้ + ช่วงพักระหว่างรอบ */
function SU_imgView_() {
  var x = SU_imgInfo_(); if (!x) return null;
  if (x.on) {
    var ago = Math.max(0, Date.now() - x.at) / 1000, live = !!x.run && ago < 90, work = Math.max(0, x.total - x.have - x.miss) * (x.r || 1.5);
    x.live = live; x.eta = Math.round((live ? 0 : Math.max(0, 300 - ago)) + Math.max(3, work - (live ? ago : 0)) + Math.floor(work / 260) * 40);
  }
  return x;
}
function SU_imageStop_(x) {
  x.on = 0; setProp_('V9_SU_IMG', x);
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === SU_IMGFN) ScriptApp.deleteTrigger(t); });
}
function SU_wanted_() {
  var W = {}; IMG_DIRS.forEach(function (d) { W[d] = {}; });
  var add = function (s, cols) {
    var H = hdr_(s), lr = s.getLastRow(); if (lr < 2) return;
    cols.forEach(function (n) { var c = H.c(n); if (!c) return; s.getRange(2, c, lr - 1, 1).getValues().forEach(function (r) { var m = /^(Items_Images|Inventory_Images)\/([^\/]+)$/.exec(str_(r[0])); if (m) W[m[1]][m[2]] = 1; }); });
  };
  add(sh_(CONFIG.ITEMS_SHEET_NAME), ['Image', 'Reference']); add(sh_(CONFIG.INVENTORY_SHEET_NAME), ['signature', 'Lot No. Pic', 'Doc Pic']);
  return W;
}
function SU_imageTick() {
  var x = SU_imgInfo_(); if (!x || !x.on || !siteReady_()) return;
  var lock = LockService.getDocumentLock() || LockService.getUserLock(); if (!lock.tryLock(1000)) return;
  try {
    var t0 = Date.now(), W = SU_wanted_(), src = own_().src, sf = null, mk = SU_mark_(ss_()), tf = null, total = 0, have = 0, miss = 0, full = true;
    if (src) { try { var it = DriveApp.getFileById(src).getParents(); sf = it.hasNext() ? it.next() : null; } catch (e) { } }
    if (mk.img) { try { tf = DriveApp.getFolderById(mk.img); } catch (e) { } }   // รูปยาที่มากับไฟล์ต้นแบบ (ใช้ได้แม้คนละ Gmail)
    var jobs = [], n = 0;
    IMG_DIRS.forEach(function (d) {
      var dst = subFolder_(d), got = {}, fi = dst.getFiles(), from = null, names = Object.keys(W[d]);
      while (fi.hasNext()) got[fi.next().getName()] = 1;
      if (sf) { var a = sf.getFoldersByName(d); from = a.hasNext() ? a.next() : null; }
      total += names.length;
      names.forEach(function (n) { if (got[n]) have++; else jobs.push([d, n, dst, from]); });
    });
    var t1 = Date.now(), save = function () { x.total = total; x.have = have; x.miss = miss; x.at = Date.now(); if (n) x.r = (x.at - t1) / 1000 / n; setProp_('V9_SU_IMG', x); };
    x.run = 1; save();                                     // หน้าต่างสร้างระบบอ่านค่านี้ไปแสดงจำนวนรูปและเวลาที่เหลือ
    for (var i = 0; i < jobs.length; i++) {
      if (Date.now() - t0 > 260e3) { full = false; break; }
      var d = jobs[i][0], nm = jobs[i][1], f = null, b = jobs[i][3] ? jobs[i][3].getFilesByName(nm) : null;
      if (b && b.hasNext()) f = b.next();
      if (!f && tf && d === 'Items_Images') { try { var tb = tf.getFilesByName(nm); if (tb.hasNext()) f = tb.next(); } catch (e) { tf = null; } }
      if (!f) f = findFileByName_(nm, d);
      n++;
      if (!f) miss++; else { try { f.makeCopy(nm, jobs[i][2]); have++; } catch (e) { full = false; } }
      if (n % 10 === 0) save();
    }
    x.run = 0; if (n) x.r = (Date.now() - t1) / 1000 / n;
    x.total = total; x.have = have; x.miss = miss; x.at = Date.now();
    if (full) { SU_imageStop_(x); log_('ตัวสร้างระบบ', 'images.done', { total: total, have: have, miss: miss }); } else setProp_('V9_SU_IMG', x);
  } finally { lock.releaseLock(); }
}

/* ---------- 🔗 ลิงก์เว็บหลัง Deploy ---------- */
function SU_saveUrl_(url) {
  var m = /^https:\/\/script\.google\.com\/(?:a\/macros\/[^\/]+|macros)\/s\/[\w-]+\/exec/.exec(str_(url));
  if (!m) throw err_('ลิงก์ต้องขึ้นต้นด้วย https://script.google.com และลงท้ายด้วย /exec');
  if (SU_kind_(SU_ss_()) !== 'ready') throw err_('ต้องสร้างระบบให้เสร็จก่อน');
  var ok = false, why = '';
  try {
    var r = UrlFetchApp.fetch(m[0] + '?__v9web=ping', { muteHttpExceptions: true }), j = json_(r.getContentText(), null);
    ok = !!(j && j.v9web === 1 && j.ver === VERSION);
    if (!ok) why = j && j.v9web === 1 ? 'ลิงก์นี้ยังเป็นรุ่น ' + j.ver + ' — Deploy เป็นเวอร์ชันใหม่ก่อน' : 'เปิดไม่ได้โดยไม่ล็อกอิน — ตั้ง "ผู้มีสิทธิ์เข้าถึง" เป็น "ทุกคน"';
  } catch (e) { why = String(e.message || e); }
  if (!ok) throw err_(why);
  var o = prop_(OWN_KEY, {}); o.url = m[0]; setProp_(OWN_KEY, o);
  try { SU_menu_(SU_ss_()); } catch (e) { }   // ใช้งานได้แล้ว: เอาปุ่มสร้างระบบออกจากเมนูทันที
  return SU_status_();
}

/* ---------- 📄 ไฟล์ต้นแบบเปล่าสำหรับแจก รพ.สต. อื่น ---------- */
/* เครื่องหมายต้นแบบเก็บเป็นโน้ตที่หัวคอลัมน์แรกของ Items (ติดไปกับสำเนา): file = ไฟล์ต้นแบบ • img = โฟลเดอร์รูปยา */
function SU_mark_(ss) {
  try {
    var it = SU_find_(ss, SU_TABS[0]), m = it && /V9TPL file=([\w-]+) img=([\w-]+)/.exec(String(it.getRange(1, 1).getNote() || ''));
    return m ? { file: m[1], img: m[2] } : {};
  } catch (e) { return {}; }
}
function SU_wipe_(sh) { if (sh && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()).clearContent(); }
function SU_blank_(sh, cols) {
  var H = hdr_(sh), n = sh.getLastRow() - 1; if (n < 1) return;
  cols.forEach(function (c) { var k = H.c(c); if (k) sh.getRange(2, k, n, 1).clearContent(); });
}
function SU_tplFolder_(t) {
  if (!t || !t.folder) return null;
  try { var f = DriveApp.getFolderById(t.folder); return f.isTrashed() ? null : f; } catch (e) { return null; }
}
/* ทำทีละช่วง: ไฟล์ → รูป (รูปเยอะทำหลายรอบ หน้าต่างเรียกต่อให้เอง) */
function SU_tplStep_(first) {
  var ss = SU_ss_(); if (SU_kind_(ss) !== 'ready') throw err_('ต้องสร้างระบบให้เสร็จก่อน');
  var t = prop_(SU_TPL, null) || {};
  if (first) {
    var f = SU_tplFolder_(t) || DriveApp.getRootFolder().createFolder(SU_TPLNAME), old = t.file, d = f.getFoldersByName(SU_TPLIMG);
    t = { folder: f.getId(), img: (d.hasNext() ? d.next() : f.createFolder(SU_TPLIMG)).getId(), ver: VERSION, at: Date.now(), done: 0 };
    var tmp = DriveApp.getFileById(ss.getId()).makeCopy('กำลังเตรียมต้นแบบ', f), file;
    try {
      SU_tplClean_(SpreadsheetApp.openById(tmp.getId()));
      SpreadsheetApp.flush();
      file = tmp.makeCopy('คลังยาอัจฉริยะ V9 รุ่น ' + VERSION + ' (ไฟล์ต้นแบบ)', f);   // สำเนาของไฟล์ที่ล้างแล้ว ประวัติการแก้ไขจึงไม่มีข้อมูลเดิม
    } finally { tmp.setTrashed(true); }
    t.file = file.getId();
    var T = SpreadsheetApp.openById(t.file);
    SU_find_(T, SU_TABS[0]).getRange(1, 1).setNote('V9TPL file=' + t.file + ' img=' + t.img + ' (ห้ามลบโน้ตนี้ — ใช้หารูปยาตอนสร้างระบบในไฟล์สำเนา)');
    if (old && old !== t.file) { try { var o = DriveApp.getFileById(old); if (!o.isTrashed()) o.setName('(เก่า) ' + o.getName().replace(/^\(เก่า\) /, '')); } catch (e) { } }
    setProp_(SU_TPL, t);
    var G0 = SU_tplImgs_(t);
    return { more: true, msg: 'ไฟล์ต้นแบบพร้อมแล้ว กำลังคัดลอกรูปยา', have: G0.have, total: G0.want.length };
  }
  if (!t.file) throw err_('ยังไม่ได้เริ่มสร้างไฟล์ต้นแบบ');
  var t0 = Date.now(), G = SU_tplImgs_(t), want = G.want, got = G.got, dst = G.dst, src = subFolder_('Items_Images'), have = 0, seen = 0, miss = 0;
  for (var i = 0; i < want.length; i++) {
    if (got[want[i]]) { have++; seen++; continue; }
    if (Date.now() - t0 > 30e3) { t.have = G.have + have - seen; t.total = want.length; setProp_(SU_TPL, t); return { more: true, msg: 'คัดลอกรูปยาแล้ว ' + t.have + ' จาก ' + want.length, have: t.have, total: want.length }; }   // รอบสั้น ๆ เพื่อให้ตัวเลขบนหน้าต่างขยับ
    var b = src.getFilesByName(want[i]);
    if (b.hasNext()) { b.next().makeCopy(want[i], dst); have++; } else miss++;
  }
  t.have = have; t.total = want.length; t.miss = miss; t.done = 1; setProp_(SU_TPL, t);
  log_('ตัวสร้างระบบ', 'setup.template', { ver: t.ver, file: t.file, img: have, miss: miss });
  return { more: false, msg: 'เสร็จแล้ว', have: have, total: want.length };
}
/* รูปยาที่ต้องมีในต้นแบบ กับที่มีอยู่แล้ว */
function SU_tplImgs_(t) {
  var want = Object.keys(SU_wanted_().Items_Images), dst = DriveApp.getFolderById(t.img), got = {}, it = dst.getFiles();
  while (it.hasNext()) got[it.next().getName()] = 1;
  return { want: want, got: got, dst: dst, have: want.filter(function (n) { return got[n]; }).length };
}
/* ล้างทุกอย่างที่เป็นของหน่วยงานเดิม เหลือทะเบียนยาและตารางอ้างอิง */
function SU_tplClean_(T) {
  T.getSheets().forEach(function (s) { if (!SU_keep_(s.getName())) T.deleteSheet(s); });
  var it = SU_find_(T, SU_TABS[0]), inv = SU_find_(T, SU_TABS[1]), v = SU_find_(T, SU_TABS[3]);
  clearRows_(inv, 'Inventory ID');
  var HT = hdr_(inv), mr = inv.getMaxRows();
  SU_LINKCOLS.forEach(function (c) { var k = HT.c(c); if (k && mr > 1) inv.getRange(2, k, mr - 1, 1).clearContent(); });
  SU_blank_(it, ['Hospital Code', 'Hospital Name', 'Hospital Amphor', 'Hospital Province'].concat(SU_SITECOLS, SU_OLDCOLS));
  SU_wipe_(SU_find_(T, SU_TABS[4]));
  if (v) SU_blank_(v, ['Phone', 'Email', 'URL']);
  if (SU_count_(T, SU_TABS[1], 'Inventory ID')) throw err_('ล้างรายการรับ-จ่ายไม่หมด จึงไม่สร้างไฟล์ต้นแบบ');
}
function SU_tplInfo_() {
  var t = prop_(SU_TPL, null), f = SU_tplFolder_(t); if (!t || !t.file || !f) return null;
  var o = { ver: t.ver, at: t.at, done: !!t.done, have: t.have || 0, total: t.total || 0, miss: t.miss || 0, name: '', folder: f.getName(), folderUrl: f.getUrl(), copy: '', shared: false };
  try { var x = DriveApp.getFileById(t.file); if (x.isTrashed()) return null; o.name = x.getName(); } catch (e) { return null; }
  o.copy = 'https://docs.google.com/spreadsheets/d/' + t.file + '/copy';
  try { o.shared = f.getSharingAccess() === DriveApp.Access.ANYONE_WITH_LINK; } catch (e) { }
  return o;
}
/* เปิดให้ทุกคนที่มีลิงก์ "ดู" โฟลเดอร์ต้นแบบได้ (ไฟล์ต้นแบบ + รูปยา เท่านั้น) — ผู้ใช้กดเอง */
function SU_tplShare_() {
  var t = prop_(SU_TPL, null), f = SU_tplFolder_(t); if (!f || !t.done) throw err_('ต้องสร้างไฟล์ต้นแบบให้เสร็จก่อน');
  f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  log_('ตัวสร้างระบบ', 'setup.template.share', { file: t.file });
  return SU_status_();
}
