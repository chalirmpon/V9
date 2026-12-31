/* =====================================================================
 * 🔄 อัปเดตรุ่นจาก GitHub + ย้อนกลับ  — คลังยาอัจฉริยะ V9 • Update 1.1.2
 * ใช้ได้ทั้งรุ่นที่ใช้คู่กับแอป AppSheet (9.1.6 ขึ้นไป) และรุ่นเว็บล้วน (WEB) เลือกช่องรุ่นให้เองจากโค้ดในไฟล์
 * ---------------------------------------------------------------------
 * ติดตั้งครั้งเดียวต่อแห่ง (ราว 3 นาที)
 *   1) เพิ่มไฟล์สคริปต์ชื่อ Update วางโค้ดนี้ทั้งหมด แล้วบันทึก (ไฟล์นี้ต้องอยู่ท้ายสุด)
 *   2) ช่องฟังก์ชันด้านบนเลือก UP_start กด ▶ เรียกใช้ → ถ้า Google ถามสิทธิ์ ให้ติ๊ก "เลือกทั้งหมด" แล้วกดอนุญาต → รอจนขึ้น ✅
 *   3) การทำให้ใช้งานได้ › จัดการการทำให้ใช้งานได้ › ✏️ › เวอร์ชันใหม่ › ทำให้ใช้งานได้
 *   ครั้งต่อไปกดอัปเดตจากหน้าเว็บ ไม่ต้องวางโค้ดหรือดีพลอยอีก
 * ---------------------------------------------------------------------
 * หลักการ: โค้ดเดิมในไฟล์นี้อยู่ครบเสมอ = "โค้ดเดิม" ค่า CONFIG (รหัสชีต ชื่อหน่วยงาน) ใช้ของแต่ละแห่งตามเดิม
 *   กดอัปเดต → ดึงรุ่นใหม่จาก GitHub มาเก็บในโฟลเดอร์ของแห่งนี้ → ตรวจลายเซ็นและความครบถ้วน → ทดลองเปิด → จึงสลับไปใช้
 *   ไม่ต้องดีพลอยใหม่ ลิงก์เดิมใช้ได้ต่อ ข้อมูลยาและการตั้งค่าไม่เปลี่ยน
 * ย้อนกลับ: จากหน้าเว็บ (⚙️ ตั้งค่า → 💾 สำรองข้อมูล / รุ่น) หรือเมนูในชีต Items
 * กันพลาด: โหลดรุ่นใหม่ไม่ได้ ไฟล์หาย หรือถูกแก้ → กลับไปใช้โค้ดเดิมให้เอง • วางโค้ดที่ใหม่กว่าลงไฟล์ Code → ใช้โค้ดที่วางทันที
 * พัฒนาโดย นายเฉลิมพล ศรีนวลแสง นวก.สธ.ชพ.
 * ===================================================================== */
/** ▶ ครั้งแรก: เลือกฟังก์ชันนี้ แล้วกด เรียกใช้ */
function UP_start() {
  if (ScriptApp.requireAllScopes) ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL);   // สิทธิ์ข้อไหนยังไม่ได้เลือก Google จะเปิดหน้าขอสิทธิ์ซ้ำให้
  var s = UP_st_(), t0 = Date.now(), r = { more: true };
  if (s.on) {
    console.log('ติดตั้งตัวอัปเดตไว้แล้ว ใช้รุ่น ' + UP_ver_(s) + ' • อัปเดตครั้งต่อไปกดที่หน้าเว็บ ⚙️ ตั้งค่า → 💾 สำรองข้อมูล / รุ่น หรือเมนูในชีต Items');
    return;
  }
  console.log('โค้ดเดิมในไฟล์: รุ่น ' + VERSION + ' • กำลังอัปเดตจาก GitHub ใช้เวลาประมาณ 1 นาที');
  try { for (var first = true; r.more; first = false) { r = UP_step_('เจ้าของไฟล์ (ติดตั้งตัวอัปเดต)', first); console.log('✅ ' + r.msg); } }
  catch (e) {
    if (/ล่าสุดอยู่แล้ว/.test(String(e && e.message))) { s = UP_st_(); s.on = 1; s.job = null; UP_put_(s); console.log('✅ ' + e.message); }
    else throw new Error('❌ ' + (e && e.message || e) + ' • เว็บยังใช้รุ่น ' + UP_ver_(UP_st_()) + ' ตามเดิม แก้แล้วกด เรียกใช้ อีกครั้งได้');
  }
  console.log('✅ เสร็จใน ' + Math.round((Date.now() - t0) / 1000) + ' วินาที • เหลือขั้นสุดท้าย: การทำให้ใช้งานได้ › จัดการการทำให้ใช้งานได้ › ✏️ แก้ไข › เวอร์ชัน: เวอร์ชันใหม่ › ทำให้ใช้งานได้');
}
/** ▶ เปิดสำรองข้อมูลอัตโนมัติทุกคืน และตรวจว่ามีทริกเกอร์เก่าที่ไม่มีฟังก์ชันแล้วหรือไม่ (รันซ้ำได้ ไม่สร้างซ้ำ ไม่ลบอะไร) */
function UP_backup() {
  if (ScriptApp.requireScopes) ScriptApp.requireScopes(ScriptApp.AuthMode.FULL, ['script.scriptapp', 'drive', 'spreadsheets'].map(function (x) { return 'https://www.googleapis.com/auth/' + x; }));
  var names = function () { return ScriptApp.getProjectTriggers().map(function (t) { return t.getHandlerFunction(); }); }, had = names().indexOf('nightlyBackup') >= 0;
  if (!had) ScriptApp.newTrigger('nightlyBackup').timeBased().everyDays(1).atHour(2).create();
  var L = names(), old = L.filter(function (n) { return typeof globalThis[n] !== 'function'; });
  if (L.indexOf('nightlyBackup') < 0) throw new Error('❌ เปิดสำรองอัตโนมัติไม่สำเร็จ');
  console.log('✅ สำรองอัตโนมัติทุกคืน ช่วง 02.00–03.00 น. ' + (had ? 'เปิดอยู่แล้ว' : 'เปิดให้แล้ว') + ' • ทริกเกอร์ทั้งหมด: ' + L.join(', '));
  console.log(old.length ? '⚠️ ทริกเกอร์เก่าที่ไม่มีฟังก์ชันแล้ว (ลบได้ที่เมนู ⏰ ทริกเกอร์): ' + old.join(', ') : '✅ ไม่มีทริกเกอร์เก่าค้าง');
}
var UP_VERSION = '1.1.2';
var UP_SITE = 'https://chalirmpon.github.io/V9/release/';
var UP_KEY = '9d987d6cec82d62ee4af9b86bd5f44f5c1d69e0d83456c594f867be8c6559a717a585afc3e831f5686f77127ab0c46193110d2f48af549b764e103d553d7092764fbd304a1eeda0c8929ab79cf72681f947f6b61079b4a649a2ce5c384a6fe1868b0a482f2653579ed45b2d578f308c4c3342eb4699e965983fd78c5f39d7c935864c8541eb4f64ea7aecdbb2c6637a216a9408d4258d2617becdfd71a84aa6f5713228c87bb504f1d15be85bbc2a5ca14b766327cee663a323c0c7f1a21cc6b3827509b72db56dc5a9155d93bef6936fa96da5ffa14a97820a4434f88ec92314fd750628e8a376580127e73c7626743360e779f3dd413b15061f5e4b7d2f695';   // กุญแจสาธารณะ — รับเฉพาะรุ่นที่ผู้พัฒนาลงลายเซ็น
var UP_PROP = 'V9_UP', UP_TOK = 'V9_UP_TOK', UP_DIR = 'V9_Code (ห้ามลบ)';
var UP_WEB = /WEB/.test(VERSION);   // รุ่นเว็บล้วน • ไม่ใช่ = รุ่นที่ใช้คู่กับแอป AppSheet
var UP_FILES = UP_WEB ? ['Code.gs', 'Setup.gs', 'WebGitHub.gs', 'SetupUI.html', 'Index.html'] : ['Code.gs', 'WebGitHub.gs', 'Index.html'];
var UP_FNS = ['login', 'api', 'doGet', 'doPost', 'nightlyBackup', 'v9Tick'].concat(UP_WEB ? ['SU_open', 'SU_api', 'SU_imageTick'] : ['resetAdminPassword', 'resetConnection']);
var UP_STEPS = UP_WEB ? ['check', 'backup', 'get', 'test', 'use'] : ['check', 'get', 'test', 'backup', 'use'];   // รุ่น AppSheet: สำรองด้วยตัวสำรองของรุ่นใหม่
var UP_M;   // โค้ดรุ่นที่ใช้อยู่ในรอบการทำงานนี้ (undefined = ยังไม่โหลด, null = ใช้โค้ดเดิม)
var UP_HARD = null;

function UP_err_(m, hard) { var e = new Error(m); e.hard = !!hard; return e; }
function UP_P_() { return PropertiesService.getScriptProperties(); }
function UP_st_() {
  var s = null; try { s = JSON.parse(UP_P_().getProperty(UP_PROP) || 'null'); } catch (e) { }
  return s && s.script === ScriptApp.getScriptId() ? s : { script: ScriptApp.getScriptId(), ch: 'stable', cur: null, prev: null };
}
function UP_put_(s) { UP_P_().setProperty(UP_PROP, JSON.stringify(s)); return s; }
function UP_hex_(b) { return b.map(function (x) { return ('0' + (x & 255).toString(16)).slice(-2); }).join(''); }
function UP_sha_(t) { return UP_hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, t, Utilities.Charset.UTF_8)); }
/* เทียบเลขรุ่น: 9.9.0-WEB.5 → [9,9,0,5] */
function UP_cmp_(a, b) {
  var A = String(a).match(/\d+/g) || [], B = String(b).match(/\d+/g) || [];
  for (var i = 0; i < Math.max(A.length, B.length); i++) { var d = (+A[i] || 0) - (+B[i] || 0); if (d) return d; }
  return 0;
}
/* วางโค้ดที่ใหม่กว่า (หรือรุ่นเดียวกัน) ลงไฟล์ Code หลังจากเลือกรุ่นไว้ = ใช้โค้ดที่วาง */
function UP_old_(s) { return !!(s.cur && s.b && s.b !== VERSION && UP_cmp_(VERSION, s.cur.ver) >= 0); }
function UP_ver_(s) { return s.cur && !UP_old_(s) ? s.cur.ver : VERSION; }

/* ---------- ค่าของแห่งนี้ (รุ่นที่ใช้คู่กับแอป AppSheet) ---------- */
/* CONFIG ในไฟล์ Code ของแห่งนี้ ก่อนถูกแทนด้วยค่าที่ตั้งจากหน้าเว็บ — ส่งให้รุ่นที่ดาวน์โหลดใช้ต่อ */
function UP_keep_() {
  if (UP_WEB) return null;
  var c = {}, k, D = typeof CONFIG_DEF === 'object' && CONFIG_DEF || {};
  for (k in CONFIG) c[k] = CONFIG[k];
  for (k in D) c[k] = D[k];
  return { CONFIG: c, REPORT_DEFAULTS: typeof REPORT_DEFAULTS === 'object' ? JSON.parse(JSON.stringify(REPORT_DEFAULTS)) : null };
}
function UP_ready_() {
  if (UP_WEB) return siteReady_();
  var id = String(CONFIG.SPREADSHEET_ID || ''), own = null;
  if (!id) return false;
  try { own = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) { }
  return !(UP_sha_(id).slice(0, 16) === '8d0e0029688b85d5' && own && own.getId() !== id);   // สำเนาที่ยังไม่ได้ติดตั้ง ยังชี้ไปที่ชีตต้นแบบ
}
function UP_home_() {
  if (UP_WEB) return sheetFolder_();
  var it = null; try { it = DriveApp.getFileById(CONFIG.SPREADSHEET_ID).getParents(); } catch (e) { }
  return it && it.hasNext() ? it.next() : DriveApp.getRootFolder();
}
/* สำรองก่อนเปลี่ยนรุ่น: ใช้ตัวสำรองของรุ่นใหม่ • ปลายทางเปิดสาธารณะหรือเขียนไม่ได้ → เก็บสำเนาไว้ในไดรฟ์ของฉัน (ส่วนตัว) */
function UP_save_(who, M) {
  try { M.backupNow_(who, 'ก่อนอัปเดต'); return 'สำรองข้อมูลไว้ใน V9_Backup แล้ว'; }
  catch (e) {
    var n = 'V9_Backup ก่อนอัปเดต (ส่วนตัว)', R = DriveApp.getRootFolder(), it = R.getFoldersByName(n), f = it.hasNext() ? it.next() : R.createFolder(n), t = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyyMMdd_HHmm');
    var d = CONFIG.DATA_SPREADSHEET_ID || UP_P_().getProperty('DATA_SS_' + CONFIG.SPREADSHEET_ID);
    [CONFIG.SPREADSHEET_ID, d].forEach(function (id) { if (id) { var x = DriveApp.getFileById(id); x.makeCopy('ก่อนอัปเดต_' + x.getName() + '_' + t, f); } });
    return 'สำรองข้อมูลไว้ใน ไดรฟ์ของฉัน › ' + n + ' แล้ว';
  }
}
/* คำสั่งเฉพาะเจ้าของ: เรียกจากชีต หรือเพิ่มแท็บเปล่าชื่อ RESET ไว้ก่อน (หน้าเว็บเรียกไม่ได้) */
function UP_owner_() {
  try { if (SpreadsheetApp.getUi()) return; } catch (e) { }
  var ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID), t = ss.getSheets().filter(function (x) { return x.getName().trim().toUpperCase() === 'RESET' && x.getLastRow() === 0; })[0];
  if (!t) throw UP_err_('คำสั่งนี้ใช้ได้เฉพาะเจ้าของระบบ — เปิดชีต Items เพิ่มแท็บเปล่าชื่อ RESET แล้วกลับมากด เรียกใช้ อีกครั้ง (ระบบลบแท็บให้เอง)');
  ss.deleteSheet(t);
}
/* ไม่ถูกเรียก: ให้ Google ขอสิทธิ์ที่รุ่นใหม่ใช้ครบในครั้งเดียวตอนกด UP_start */
function UP_scopes_() {
  SpreadsheetApp.openById(''); SpreadsheetApp.getUi(); DriveApp.getRootFolder().createFolder(''); UrlFetchApp.fetch(''); ScriptApp.newTrigger(''); ScriptApp.getProjectTriggers();
  MailApp.sendEmail('', '', ''); MailApp.getRemainingDailyQuota(); CalendarApp.createCalendar(''); CalendarApp.getDefaultCalendar();
}

/* ---------- ลายเซ็นของรุ่น (RSA 2048 / SHA-256) ---------- */
function UP_verify_(text, sig) {
  try {
    var n = BigInt('0x' + UP_KEY), m = BigInt('0x' + UP_hex_(Utilities.base64Decode(sig))), r = m, i;
    if (m >= n) return false;
    for (i = 0; i < 16; i++) r = r * r % n;
    r = r * m % n;                                          // ยกกำลัง 65537
    var h = r.toString(16), want = '3031300d060960864801650304020105000420' + UP_sha_(text), len = UP_KEY.length;
    while (h.length < len) h = '0' + h;
    var pad = '0001'; while (pad.length < len - want.length - 2) pad += 'ff';
    return h === pad + '00' + want;
  } catch (e) { return false; }
}
/* อ่านประกาศรุ่นล่าสุดของช่องที่เลือก: { ver, date, notes[], minUp, files{ชื่อ:{sha,size}} } */
function UP_fetch_(ch) {
  var r;
  try { r = UrlFetchApp.fetch(UP_SITE + (UP_WEB ? '' : 'app-') + (ch === 'test' ? 'test' : 'stable') + '.json?t=' + Date.now(), { muteHttpExceptions: true }); }
  catch (e) { throw UP_err_('ติดต่อ GitHub ไม่ได้ ลองใหม่อีกครั้ง'); }
  if (r.getResponseCode() !== 200) throw UP_err_('ยังไม่มีประกาศรุ่นบน GitHub (รหัส ' + r.getResponseCode() + ')');
  var o = null, m = null; try { o = JSON.parse(r.getContentText('UTF-8')); } catch (e) { }
  if (!o || !o.p || !o.s || !UP_verify_(o.p, o.s)) throw UP_err_('ลายเซ็นของรุ่นไม่ถูกต้อง จึงไม่ติดตั้ง');
  m = JSON.parse(o.p);
  if (m.app !== (UP_WEB ? 'V9WEB' : 'V9APP') || !UP_FILES.every(function (f) { return m.files && m.files[f] && /^[0-9a-f]{64}$/.test(m.files[f].sha); })) throw UP_err_('ประกาศรุ่นไม่ใช่ของคลังยา V9 ' + (UP_WEB ? 'รุ่นเว็บล้วน' : 'รุ่นที่ใช้คู่กับแอป AppSheet'));
  return m;
}
function UP_check_() {
  var s = UP_st_(), m = UP_fetch_(s.ch), now = UP_ver_(s);
  return { ver: m.ver, date: m.date || '', notes: m.notes || [], newer: UP_cmp_(m.ver, now) > 0, now: now, old: UP_cmp_(UP_VERSION, m.minUp || '1.0.0') < 0 };
}

/* ---------- เก็บและโหลดโค้ดรุ่นที่ดาวน์โหลด ---------- */
function UP_folder_() {
  var f = UP_home_(), it = f.getFoldersByName(UP_DIR);
  return it.hasNext() ? it.next() : f.createFolder(UP_DIR);
}
function UP_read_(id, sha) {
  var t, last;
  for (var i = 0; i < 3 && t === undefined; i++) {
    try {
      var f = DriveApp.getFileById(id);
      if (f.isTrashed()) throw UP_err_('ไฟล์โค้ดในโฟลเดอร์ ' + UP_DIR + ' ถูกลบ', 1);
      t = f.getBlob().getDataAsString('UTF-8');
    } catch (e) { if (e.hard) throw e; last = e; Utilities.sleep(300 * (i + 1)); }
  }
  if (t === undefined) throw last;
  if (UP_sha_(t) !== sha) throw UP_err_('ไฟล์โค้ดในโฟลเดอร์ ' + UP_DIR + ' ถูกแก้ไขหรือไม่ครบ', 1);
  return t;
}
function UP_cget_(k) {
  try {
    var C = CacheService.getScriptCache(), n = +C.get(k); if (!n) return '';
    var ks = []; for (var i = 0; i < n; i++) ks.push(k + '_' + i);
    var o = C.getAll(ks), z = ks.map(function (x) { return o[x] || ''; }).join('');
    return Utilities.ungzip(Utilities.newBlob(Utilities.base64Decode(z), 'application/x-gzip')).getDataAsString('UTF-8');
  } catch (e) { return ''; }
}
function UP_cput_(k, t) {
  try {
    var z = Utilities.base64Encode(Utilities.gzip(Utilities.newBlob(t, 'text/plain')).getBytes()), o = {}, n = 0;
    for (var i = 0; i < z.length; i += 95000) o[k + '_' + (n++)] = z.slice(i, i + 95000);
    o[k] = String(n); CacheService.getScriptCache().putAll(o, 21600);
  } catch (e) { }
}
function UP_main_(c) {
  var k = 'v9up_' + c.sm.slice(0, 16), t = UP_cget_(k);
  if (!t || UP_sha_(t) !== c.sm) { t = UP_read_(c.main, c.sm); UP_cput_(k, t); }
  return JSON.parse(t);
}
/* สร้างโค้ดรุ่นที่ดาวน์โหลดเป็นชุดแยก ไม่ปนกับโค้ดเดิมในไฟล์ */
function UP_build_(c) {
  var o = UP_main_(c);
  var H = {
    XFrameOptionsMode: HtmlService.XFrameOptionsMode, SandboxMode: HtmlService.SandboxMode,
    createHtmlOutput: function (x) { return x === undefined ? HtmlService.createHtmlOutput() : HtmlService.createHtmlOutput(x); },
    createTemplate: function (x) { return HtmlService.createTemplate(x); },
    createTemplateFromFile: function (n) {
      if (n === 'SetupUI') return HtmlService.createTemplate(o.setupui);
      if (n === 'Index') { try { return HtmlService.createTemplate(UP_read_(c.html, c.sh)); } catch (e) { UP_HARD = e; throw e; } }
      throw new Error('ไม่พบไฟล์ ' + n);
    }
  };
  var out = UP_FNS.concat(['backupNow_']).map(function (n) { return n + ':typeof ' + n + "==='function'?" + n + ':null'; }).join(',');
  var M = new Function('HtmlService', 'UP_BASE', o.gs + '\n;return {VERSION:VERSION,' + out + '};')(H, UP_keep_());
  if (M.VERSION !== c.ver) throw UP_err_('รุ่นในไฟล์โค้ดไม่ตรงกับที่ประกาศ', 1);
  return M;
}
/* โหลดไม่ได้: จำสาเหตุไว้ และถ้าแน่ชัดว่าเสีย (หรือพลาดติดกัน 3 ครั้ง) กลับไปใช้โค้ดเดิมถาวรจนกว่าจะกดอัปเดตใหม่ */
function UP_fail_(e) {
  try {
    var s = UP_st_(); if (!s.cur) return;
    var n = s.err && s.err.ver === s.cur.ver && Date.now() - s.err.at < 3600e3 ? (s.err.n || 1) + 1 : 1, off = !!(e && e.hard) || n >= 3;
    s.err = { ver: s.cur.ver, at: Date.now(), n: n, msg: String(e && e.message || e).slice(0, 300), off: off };
    if (off) { s.skip = s.cur.ver; s.cur = null; }
    UP_put_(s);
    try { log_('ตัวอัปเดต', off ? 'update.auto-back' : 'update.warn', s.err); } catch (x) { }
  } catch (x) { }
}
function UP_mod_() {
  if (UP_M !== undefined) return UP_M;
  UP_M = null;
  var s = UP_st_(); if (!s.cur || UP_old_(s)) return null;
  try { UP_M = UP_build_(s.cur); } catch (e) { UP_fail_(e); UP_M = null; }
  return UP_M;
}
/* หน้าและคำสั่งของ V9 Fleet อยู่ในไฟล์เดิมของแห่งนี้ (ไม่อยู่ในรุ่นที่ดาวน์โหลด) */
function UP_fleet_(n, a) {
  if (UP_WEB) return false;
  if (n === 'doGet') return !!(a[0] && a[0].parameter && a[0].parameter.page === 'update');
  if (n === 'api') return /^fleet(Status|Apply)$/.test(a[1]);
  return n === 'doPost' && /"fleet(Status|Apply)"/.test(String(a[0] && a[0].postData && a[0].postData.contents || '').slice(0, 400));
}
function UP_call_(n, me, a) {
  if (UP_fleet_(n, a)) return UP_ORIG[n].apply(me, a);
  var M = UP_mod_(), f = M && M[n];
  if (!f) { if (!UP_ORIG[n]) return; return UP_ORIG[n].apply(me, a); }
  if (n !== 'doGet') return f.apply(me, a);
  try {                                                     // หน้าเว็บของรุ่นใหม่เปิดไม่ขึ้น → เปิดด้วยโค้ดเดิม
    var r = f.apply(me, a), p = (a[0] && a[0].parameter) || {};
    if (p.__v9web && r.getContent().slice(0, 11) === '{"ok":false') throw new Error('หน้าเว็บของรุ่นใหม่เปิดไม่ขึ้น: ' + r.getContent().slice(0, 200));
    return r;
  } catch (e) { UP_fail_(UP_HARD || e); UP_HARD = null; return UP_ORIG.doGet.apply(me, a); }   // UP_HARD = สาเหตุจริงที่ WebGitHub แปลงเป็นข้อความไปแล้ว
}

/* ---------- อัปเดตทีละขั้น (หน้าจอเรียกซ้ำจนจบ) ---------- */
function UP_step_(who, first) {
  var s = UP_st_(), j = s.job;
  if (!UP_ready_()) throw UP_err_(UP_WEB ? 'ต้องสร้างระบบให้เสร็จก่อน' : 'ไฟล์นี้ยังไม่ได้ติดตั้งระบบ (ยังชี้ไปที่ชีตต้นแบบ) ให้ติดตั้งระบบให้เสร็จก่อน');
  if (first) { j = s.job = { step: 'check', at: Date.now() }; UP_put_(s); }
  if (!j) throw UP_err_('ยังไม่ได้เริ่มอัปเดต');
  var step = j.step, msg = '';
  if (step === 'check') {
    var m = UP_fetch_(s.ch), now = UP_ver_(s);
    if (UP_cmp_(UP_VERSION, m.minUp || '1.0.0') < 0) throw UP_err_('รุ่น ' + m.ver + ' ต้องใช้ตัวอัปเดตใหม่ ให้ผู้พัฒนาวางไฟล์ Update รุ่น ' + m.minUp + ' ก่อน');
    if (UP_cmp_(m.ver, now) <= 0) throw UP_err_('ใช้รุ่นล่าสุดอยู่แล้ว (' + now + ')');
    j.ver = m.ver; j.files = m.files; msg = 'รุ่น ' + m.ver + ' ลายเซ็นถูกต้อง';
  } else if (step === 'backup') {
    if (UP_WEB) { var M = UP_mod_(); (M && M.backupNow_ || backupNow_)(who, 'ก่อนอัปเดต'); msg = 'สำรองข้อมูลไว้ใน Backup_Data แล้ว'; }
    else msg = UP_save_(who, UP_build_(j.c));
  } else if (step === 'get') {
    var base = UP_SITE + j.ver + '/', T = {};
    UrlFetchApp.fetchAll(UP_FILES.map(function (f) { return { url: base + f + (/\.html$/.test(f) ? '.txt' : '') + '?h=' + j.files[f].sha.slice(0, 12), muteHttpExceptions: true }; })).forEach(function (r, i) {
      var f = UP_FILES[i], t = r.getResponseCode() === 200 ? r.getContentText('UTF-8') : null;
      if (t === null) throw UP_err_('ดาวน์โหลด ' + f + ' ไม่สำเร็จ (รหัส ' + r.getResponseCode() + ') กดลองใหม่ได้');
      if (UP_sha_(t) !== j.files[f].sha) throw UP_err_('ไฟล์ ' + f + ' ไม่ครบหรือถูกเปลี่ยน จึงไม่ติดตั้ง');
      T[f] = t;
    });
    var main = JSON.stringify({ ver: j.ver, gs: ['Code.gs', 'Setup.gs', 'WebGitHub.gs'].filter(function (f) { return T[f]; }).map(function (f) { return T[f]; }).join('\n;\n'), setupui: T['SetupUI.html'] || '' }), d = UP_folder_();
    j.c = { ver: j.ver, sm: UP_sha_(main), sh: UP_sha_(T['Index.html']), at: Date.now() };
    j.c.main = d.createFile('V9_' + j.ver + '_โค้ด.txt', main, 'text/plain').getId();
    j.c.html = d.createFile('V9_' + j.ver + '_หน้าเว็บ.txt', T['Index.html'], 'text/plain').getId();
    msg = 'ดาวน์โหลด ' + UP_FILES.length + ' ไฟล์ ครบถ้วน';
  } else if (step === 'test') {
    var N = UP_build_(j.c), ask = function (k) { return JSON.parse(N.doGet({ parameter: { __v9web: k }, parameters: {} }).getContent()); };
    var p = ask('ping'); if (!p.ok || p.ver !== j.ver) throw UP_err_('ทดลองเปิดรุ่นใหม่ไม่ผ่าน: ' + (p.error || 'รุ่นไม่ตรง') + ' • ยังใช้รุ่นเดิม');
    var g = ask('page'); if (!g.ok || !g.html || g.html.length < 200000 || g.html.indexOf('id="appCode"') < 0) throw UP_err_('ทดลองเปิดหน้าเว็บรุ่นใหม่ไม่ผ่าน: ' + (g.error || 'หน้าเว็บไม่ครบ') + ' • ยังใช้รุ่นเดิม');
    var q = N.api('-', 'bootstrap', {}); if (!q || q.ok !== false || q.code !== 'AUTH') throw UP_err_('ทดลองเรียกคำสั่งของรุ่นใหม่ไม่ผ่าน • ยังใช้รุ่นเดิม');
    msg = 'ทดลองเปิดผ่าน';
  } else if (step === 'use') {
    var lock = LockService.getScriptLock(); lock.waitLock(25000);   // รอให้การบันทึกที่กำลังทำอยู่เสร็จก่อน
    try {
      var from = UP_ver_(s); s.prev = UP_old_(s) ? null : s.cur; s.cur = j.c; s.b = VERSION; s.on = 1; s.job = null; s.err = null; s.skip = ''; UP_put_(s);
    } finally { lock.releaseLock(); }
    UP_cc_(); UP_prune_(s); UP_M = undefined;
    try { log_(who, 'update.use', { from: from, to: s.cur.ver }); } catch (e) { }
    return { did: step, msg: 'ใช้รุ่น ' + s.cur.ver + ' แล้ว', more: false, ver: s.cur.ver };
  }
  j.step = UP_STEPS[UP_STEPS.indexOf(step) + 1]; s.job = j; UP_put_(s);
  return { did: step, msg: msg, more: true, next: j.step };
}
function UP_cc_() { try { CacheService.getScriptCache().remove('dv9_' + String(CONFIG.SPREADSHEET_ID).slice(-8) + '_base2'); } catch (e) { } }
/* เก็บไว้เฉพาะรุ่นที่ใช้กับรุ่นก่อนหน้า ไฟล์อื่นของตัวอัปเดตย้ายลงถังขยะ */
function UP_prune_(s) {
  try {
    var keep = {}; [s.cur, s.prev].forEach(function (c) { if (c) { keep[c.main] = 1; keep[c.html] = 1; } });
    var it = UP_folder_().getFiles();
    while (it.hasNext()) { var f = it.next(); if (!keep[f.getId()] && /^V9_.*_(โค้ด|หน้าเว็บ)\.txt$/.test(f.getName())) f.setTrashed(true); }
  } catch (e) { }
}
/* ย้อนกลับ: to = 'prev' รุ่นก่อนหน้า • 'base' โค้ดเดิมในไฟล์ */
function UP_back_(who, to) {
  var s = UP_st_(), from = UP_ver_(s), t = to === 'prev' ? s.prev : null;
  if (to === 'prev' && !t) throw UP_err_('ไม่มีรุ่นก่อนหน้าให้ย้อนกลับ');
  if (to === 'base' && UP_ver_(s) === VERSION) throw UP_err_('ใช้โค้ดเดิมในไฟล์อยู่แล้ว');
  if (t) UP_build_(t);                                      // โหลดไม่ได้ = ไม่สลับ
  var lock = LockService.getScriptLock(); lock.waitLock(25000);
  try { var old = UP_old_(s) ? null : s.cur; s.cur = t; s.prev = old; s.b = VERSION; s.skip = old ? old.ver : ''; s.job = null; s.err = null; UP_put_(s); } finally { lock.releaseLock(); }
  UP_cc_(); UP_M = undefined;
  try { log_(who, 'update.back', { from: from, to: UP_ver_(s), way: to }); } catch (e) { }
  return UP_status_();
}
function UP_status_() {
  var s = UP_st_(); if (UP_old_(s)) s.cur = s.prev = null;
  return { up: UP_VERSION, ver: UP_ver_(s), src: s.cur ? 'github' : 'file', at: s.cur ? s.cur.at : 0, base: VERSION, prev: s.prev ? s.prev.ver : '', ch: s.ch, skip: s.skip || '', err: s.err || null, step: s.job ? s.job.step : '' };
}

/* ---------- หน้าต่างในชีต (ใช้ได้แม้หน้าเว็บเปิดไม่ขึ้น) ---------- */
function UP_open() {
  var ui = SpreadsheetApp.getUi(), tok = Utilities.getUuid();
  UP_P_().setProperty(UP_TOK, JSON.stringify({ t: UP_sha_(tok), at: Date.now() }));
  var h = UP_UI; if (!UP_WEB) h = h.replace('check: 5, backup: 20, get: 10, test: 15, use: 5', 'check: 5, get: 10, test: 15, backup: 20, use: 5').replace('🚀 คลังยา V9 › อัปเดต', '🔄 อัปเดต V9 › อัปเดต');
  ui.showModalDialog(HtmlService.createHtmlOutput(h.replace('@@TOK@@', tok)).setWidth(620).setHeight(600), '🔄 อัปเดต / ย้อนกลับรุ่น');
}
function UP_api(tok, action, p) {
  try {
    var k = null; try { k = JSON.parse(UP_P_().getProperty(UP_TOK) || 'null'); } catch (e) { }
    if (!k || !tok || k.t !== UP_sha_(String(tok)) || Date.now() - k.at > 6 * 3600e3) throw UP_err_('หน้าต่างนี้หมดอายุ — ปิดแล้วเปิดเมนูในชีตใหม่');
    if (!UP_ready_()) throw UP_err_('ต้องสร้างระบบในไฟล์นี้ให้เสร็จก่อน จึงจะอัปเดตได้');
    p = p || {}; var who = 'เจ้าของไฟล์ (จากชีต)', d;
    if (action === 'upStatus') d = UP_status_();
    else if (action === 'upCheck') d = UP_check_();
    else if (action === 'upStep') d = UP_step_(who, !!p.first);
    else if (action === 'upBack') d = UP_back_(who, p.to);
    else if (action === 'upCh') { var s = UP_st_(); s.ch = p.ch === 'test' ? 'test' : 'stable'; UP_put_(s); d = UP_status_(); }
    else throw UP_err_('ไม่รู้จักคำสั่ง');
    return { ok: true, data: d };
  } catch (e) { return { ok: false, error: String(e && e.message || e) }; }
}
var UP_UI = "<!DOCTYPE html><html lang=\"th\"><head><meta charset=\"utf-8\"><base target=\"_blank\"><style>\n*{box-sizing:border-box}body{margin:0;padding:16px 18px;font:15px/1.6 Sarabun,\"Noto Sans Thai\",Tahoma,sans-serif;color:#132f47;background:#f2f6f8}h3{font-size:18px;margin:0}\n.card{background:#fff;border:1px solid #d3e0e6;border-radius:14px;padding:14px 16px;margin:0 0 12px}.row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.sp{flex:1}\n.btn{font:inherit;font-weight:700;border:1px solid #b6c8d1;background:#fff;border-radius:10px;min-height:42px;padding:0 16px;cursor:pointer;color:#132f47}.btn.sm{min-height:38px;padding:0 12px;font-size:14px}.btn.pri{background:#0f766e;border-color:#0f766e;color:#fff}.btn:disabled{opacity:.5}\n.okbox{background:#e8f6ee;border:1px solid #a9d9bd;border-radius:10px;padding:9px 13px}.warnbox{background:#fff6e0;border:1px solid #ecd08f;border-radius:10px;padding:9px 13px}.small,.hint{font-size:13px;color:#4a6577}.okbox .small{color:#2c5a45}\n</style></head><body><div class=\"card\" id=\"c\">กำลังโหลด…</div>\n<div class=\"card\"><label class=\"row\" style=\"cursor:pointer\"><input type=\"checkbox\" id=\"ch\" style=\"width:19px;height:19px\"><span><b>รับรุ่นทดสอบก่อนแห่งอื่น</b><br><span class=\"hint\">สำหรับไฟล์ทดลองของผู้พัฒนาเท่านั้น</span></span></label></div>\n<script>\nconst TOK = '@@TOK@@';\nconst call = (a, p) => new Promise((ok, no) => google.script.run.withSuccessHandler(r => r && r.ok ? ok(r.data) : no(new Error((r && r.error) || 'เกิดข้อผิดพลาด'))).withFailureHandler(no).UP_api(TOK, a, p || {}));\nfunction upCard(box, o) {\n  const E = { check: 5, backup: 20, get: 10, test: 15, use: 5 };\n  const N = { check: '🔍 ตรวจรุ่นและลายเซ็น', backup: '💾 สำรองข้อมูลก่อนอัปเดต', get: '⬇️ ดาวน์โหลดจาก GitHub', test: '🧪 ทดลองเปิดรุ่นใหม่', use: '✅ เปลี่ยนไปใช้รุ่นใหม่' };\n  const K = Object.keys(E), q = s => box.querySelector(s), x = s => String(s == null ? '' : s).replace(/[&<>\"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '\"': '&quot;', \"'\": '&#39;' })[c]);\n  const dur = s => { s = Math.max(1, s); if (s < 60) return Math.ceil(s / 5) * 5 + ' วินาที'; s = Math.ceil(s / 10) * 10; const m = Math.floor(s / 60), r = s % 60; return m + ' นาที' + (r ? ' ' + r + ' วินาที' : ''); };\n  const hm = t => { const d = new Date(t); return ('0' + d.getHours()).slice(-2) + '.' + ('0' + d.getMinutes()).slice(-2) + ' น.'; };\n  let T = null, st = null, nw = null, busy = false;\n  const err = e => { q('.up-msg').innerHTML = `<div class=\"warnbox\">${x(e.message || e)}</div>`; };\n  const draw = () => {\n    const canNew = nw && nw.newer;\n    box.innerHTML = `<div class=\"row\"><h3 style=\"margin:0\">🔄 รุ่นของระบบ</h3><span class=\"sp\"></span><button class=\"btn sm\" data-up=\"check\">🔍 ตรวจรุ่นใหม่</button></div>\n      <div style=\"margin-top:8px\">ใช้อยู่: <b>รุ่น ${x(st.ver)}</b> <span class=\"small mute\">${st.src === 'github' ? 'ดาวน์โหลดจาก GitHub เมื่อ ' + x(new Date(st.at).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' })) : 'โค้ดเดิมในไฟล์นี้'}${st.ch === 'test' ? ' • ช่องทดสอบ' : ''}</span></div>\n      ${st.err ? `<div class=\"warnbox\" style=\"margin-top:8px\">⚠️ รุ่น ${x(st.err.ver)} ${st.err.off ? 'ใช้ต่อไม่ได้ ระบบกลับมาใช้โค้ดเดิมให้แล้ว' : 'โหลดไม่ได้ชั่วคราว'} เมื่อ ${hm(st.err.at)}<br><span class=\"small\">${x(st.err.msg)}</span></div>` : ''}\n      ${nw ? (canNew ? `<div class=\"okbox\" style=\"margin-top:8px\"><b>🆕 มีรุ่นใหม่ ${x(nw.ver)}</b> <span class=\"small\">${x(nw.date)}</span>${nw.notes.length ? `<ul style=\"margin:6px 0 0;padding-left:20px\">${nw.notes.map(t => `<li>${x(t)}</li>`).join('')}</ul>` : ''}\n        ${nw.old ? '<div class=\"small\" style=\"margin-top:6px\">รุ่นนี้ต้องใช้ตัวอัปเดตใหม่ ติดต่อผู้พัฒนา</div>' : `<div class=\"row\" style=\"margin-top:10px\"><button class=\"btn pri\" data-up=\"go\">⬆️ อัปเดตเป็นรุ่น ${x(nw.ver)}</button><span class=\"small\">ใช้เวลาประมาณ 1 นาที • ข้อมูลยาไม่เปลี่ยน</span></div>`}</div>` : '<div class=\"okbox\" style=\"margin-top:8px\">✅ ใช้รุ่นล่าสุดอยู่แล้ว</div>') : ''}\n      <div class=\"up-msg\" style=\"margin-top:8px\"></div><div class=\"up-pg\"></div>\n      <div class=\"row\" style=\"margin-top:10px\">${st.prev ? `<button class=\"btn sm\" data-up=\"prev\">↩️ กลับไปรุ่นก่อนหน้า (${x(st.prev)})</button>` : ''}${st.src === 'github' ? `<button class=\"btn sm\" data-up=\"base\">🛟 ใช้โค้ดเดิมในไฟล์ (${x(st.base)})</button>` : ''}</div>\n      <div class=\"hint\" style=\"margin-top:8px\">ย้อนกลับแล้วข้อมูลยาและรายการรับ-จ่ายอยู่ครบ • ถ้าหน้าเว็บเปิดไม่ขึ้น ย้อนกลับได้ที่ชีต Items › เมนู 🚀 คลังยา V9 › อัปเดต / ย้อนกลับรุ่น</div>`;\n    box.querySelectorAll('[data-up]').forEach(b => b.onclick = () => act[b.dataset.up](b));\n  };\n  const lock = v => { busy = v; box.querySelectorAll('[data-up]').forEach(b => b.disabled = v); };\n  const load = async () => { st = await o.call('upStatus', {}); draw(); };\n  const check = async quiet => { try { nw = await o.call('upCheck', {}); if (box.isConnected && !busy) draw(); } catch (e) { if (!quiet && q('.up-msg')) err(e); } };\n  const twice = b => { if (b.dataset.ok === '1') return true; b.dataset.ok = '1'; b.textContent = 'กดอีกครั้งเพื่อยืนยัน'; return false; };\n  const back = async (b, to) => {\n    if (!twice(b)) return; lock(true); q('.up-msg').innerHTML = '<div class=\"small\">กำลังย้อนกลับ… ประมาณ 10 วินาที</div>';\n    try { st = await o.call('upBack', { to }); nw = null; busy = false; draw(); done('ย้อนกลับมาใช้รุ่น ' + st.ver + ' แล้ว'); } catch (e) { lock(false); err(e); }\n  };\n  const done = t => { q('.up-msg').innerHTML = `<div class=\"okbox\"><b>✅ ทำงานตามขั้นตอนเสร็จสิ้นแล้ว</b><br>${x(t)}<br><span class=\"small\">${o.reload ? 'กดโหลดหน้าใหม่ เครื่องอื่นที่เปิดค้างไว้ให้ปิดแล้วเปิดใหม่' : 'หน้าเว็บของทุกเครื่องให้ปิดแล้วเปิดใหม่'}</span>${o.reload ? '<div style=\"margin-top:8px\"><button class=\"btn pri\" data-r>🔄 โหลดหน้าใหม่</button></div>' : ''}</div>`; if (o.reload) q('[data-r]').onclick = o.reload; };\n  const go = async () => {\n    lock(true); q('.up-msg').innerHTML = '';\n    q('.up-pg').innerHTML = `<div class=\"row\" style=\"margin-top:6px\"><b class=\"up-l\" style=\"font-size:17px\"></b><span class=\"sp\"></span><b class=\"up-p\"></b></div><div style=\"height:12px;border-radius:6px;background:rgba(128,150,160,.28);overflow:hidden;margin:6px 0\"><div class=\"up-b\" style=\"height:100%;width:0;background:#0f766e;transition:width .9s linear\"></div></div><div class=\"small up-e\"></div>${K.map(k => `<div class=\"row small\" data-s=\"${k}\" style=\"padding:3px 0\"><span>⬜</span><span>${N[k]}</span><span class=\"sp\"></span><span>ประมาณ ${dur(E[k])}</span></div>`).join('')}<div class=\"small mute\">อย่าปิดหน้านี้จนกว่าจะเสร็จ ระหว่างนี้คนอื่นใช้งานต่อได้</div>`;\n    const t0 = Date.now(); let i = 0, ts = t0, mx = 0;\n    const tick = () => {\n      const n = Date.now(), el = (n - t0) / 1000, over = (n - ts) / 1000 - E[K[i]], left = Math.max(0, -over) + K.slice(i + 1).reduce((a, k) => a + E[k], 0);\n      mx = Math.min(99, Math.max(mx, Math.round(el / (el + Math.max(left, 1)) * 100)));\n      if (!q('.up-l')) return clearInterval(T);\n      q('.up-l').textContent = '⏱️ ' + (over > 10 ? 'ช้ากว่าที่คาด กำลังทำต่อ' : left > 5 ? 'เหลือประมาณ ' + dur(left) : 'ใกล้เสร็จแล้ว'); q('.up-p').textContent = mx + '%'; q('.up-b').style.width = mx + '%';\n      q('.up-e').textContent = 'ผ่านไปแล้ว ' + Math.floor(el / 60) + ':' + ('0' + Math.floor(el % 60)).slice(-2) + ' นาที' + (over > 10 ? '' : ' • คาดว่าเสร็จ ' + hm(n + left * 1000));\n    };\n    const mark = (k, ic, m) => { const r = q(`[data-s=\"${k}\"]`); if (r) { r.children[0].textContent = ic; if (m) r.children[3].textContent = m; } };\n    T = setInterval(tick, 1000); tick();\n    try {\n      for (let first = true, r = { more: true }; r.more; first = false) {\n        mark(K[i], '⏳'); r = await o.call('upStep', { first }); mark(K[i], '✅', 'ใช้ ' + Math.max(1, Math.round((Date.now() - ts) / 1000)) + ' วินาที'); ts = Date.now(); i = Math.min(i + 1, K.length - 1);\n        if (!r.more) { clearInterval(T); st = await o.call('upStatus', {}); nw = null; busy = false; draw(); done('ใช้รุ่น ' + r.ver + ' แล้ว ใช้เวลา ' + dur((Date.now() - t0) / 1000)); }\n      }\n    } catch (e) { clearInterval(T); mark(K[i], '❌'); if (q('.up-l')) q('.up-l').textContent = '⏸️ หยุดที่ขั้นนี้ ยังใช้รุ่น ' + st.ver + ' ตามเดิม'; lock(false); err(e); }\n  };\n  const act = { check: () => { q('.up-msg').innerHTML = '<div class=\"small\">กำลังตรวจ…</div>'; check(); }, go, prev: b => back(b, 'prev'), base: b => back(b, 'base') };\n  return load().then(() => check(true)).catch(e => { box.innerHTML = `<h3>🔄 รุ่นของระบบ</h3><div class=\"small\">${x(e.message || e)}</div>`; });\n}\n\nconst C = document.getElementById('c'), H = document.getElementById('ch'), open1 = () => upCard(C, { call });\nopen1(); call('upStatus').then(s => { H.checked = s.ch === 'test'; }).catch(() => {});\nH.onchange = () => { H.disabled = true; call('upCh', { ch: H.checked ? 'test' : 'stable' }).then(open1).finally(() => { H.disabled = false; }); };\n</script></body></html>\n";

/* ---------- ห่อคำสั่งของไฟล์อื่นครั้งเดียว ---------- */
var UP_ORIG = (typeof UP_ORIG === 'object' && UP_ORIG) || {};
(function () {
  if (UP_ORIG.api) return;
  var w = function (n, f) { UP_ORIG[n] = f; var g = function () { return UP_call_(n, this, arguments); }; try { Object.defineProperty(g, 'name', { value: n }); } catch (e) { } return g; };
  login = w('login', login); api = w('api', api); doGet = w('doGet', doGet); doPost = w('doPost', typeof doPost === 'function' ? doPost : null);
  if (UP_WEB) { SU_open = w('SU_open', SU_open); SU_api = w('SU_api', SU_api); SU_imageTick = w('SU_imageTick', SU_imageTick); }
  nightlyBackup = w('nightlyBackup', typeof nightlyBackup === 'function' ? nightlyBackup : null); v9Tick = w('v9Tick', typeof v9Tick === 'function' ? v9Tick : null);
  if (!UP_WEB) {
    var own = function (f) { return !f || typeof ownerOnly_ === 'function' ? f : function () { UP_owner_(); return f.apply(this, arguments); }; };   // รุ่นก่อน 9.9.2 ไม่มีตัวกัน
    resetAdminPassword = w('resetAdminPassword', own(typeof resetAdminPassword === 'function' ? resetAdminPassword : null));
    resetConnection = w('resetConnection', own(typeof resetConnection === 'function' ? resetConnection : null));
  }
  if (!UP_WEB || typeof upBrief_ !== 'function') {   // เมนูในชีต (รุ่นเว็บที่มีเมนูนี้แล้วไม่ต้องเพิ่ม)
    var o0 = typeof onOpen === 'function' ? onOpen : null;
    onOpen = function (e) {
      try { if (o0) o0.apply(this, arguments); } catch (x) { }
      SpreadsheetApp.getUi().createMenu('🔄 อัปเดต V9').addItem('อัปเดต / ย้อนกลับรุ่น', 'UP_open').addToUi();
    };
  }
})();
