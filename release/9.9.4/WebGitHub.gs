/* =====================================================================
 * 🌐 เปิดคลังยาอัจฉริยะ V9 จากเว็บภายนอก (GitHub Pages)  — WebGitHub 1.0.1
 * ---------------------------------------------------------------------
 * ได้อะไร: เปิดระบบจาก https://chalirmpon.github.io/V9/?api=<ลิงก์ /exec ของหน่วยงาน>
 *   • ไม่มีแถบ "แอปพลิเคชันนี้สร้างโดยผู้ใช้ Google Apps Script"
 *   • กล้องสดสแกนบาร์โค้ด / QR ใช้ได้ (หน้า Apps Script ของโปรเจกต์ใหม่ Google ปิดกล้องสดไว้)
 *   • ติดตั้งเป็นแอปบนมือถือ / คอม เปิดเต็มจอได้
 * หลักการ: หน้า GitHub โหลดหน้าเว็บ V9 "สด" จากโปรเจกต์นี้ แล้วส่งคำสั่ง api / login กลับมาที่ doPost
 *   ข้อมูล ผู้ใช้ รหัสผ่าน ยังอยู่ที่ชีตและระบบนี้เหมือนเดิม • ออกรุ่นใหม่ของ V9 ไม่ต้องอัปโหลด GitHub ใหม่
 *
 * วิธีติดตั้ง: เพิ่มไฟล์สคริปต์ชื่อ WebGitHub (ไฟล์นี้) ในโปรเจกต์ V9 → Deploy › Manage deployments › แก้ไข › New version
 *   • ไม่ต้องแก้ Code.gs — ไฟล์นี้ห่อ doGet / doPost เดิมไว้เอง วาง Code.gs รุ่นใหม่ทับได้ตามปกติ
 *   • ชื่อไฟล์ต้องอยู่หลัง Code (ขึ้นต้นด้วย W) เพื่อให้ทำงานหลัง Code.gs
 *   • Web app ต้องตั้ง "ผู้มีสิทธิ์เข้าถึง: ทุกคน" (Anyone) เหมือนเดิม
 * ความปลอดภัย: รับเฉพาะคำสั่ง api และ login ที่หน้าเว็บ V9 ใช้อยู่แล้ว (สิทธิ์และการตรวจรหัสผ่านเหมือนเปิดจากลิงก์ Google)
 * พัฒนาโดย นายเฉลิมพล ศรีนวลแสง นวก.สธ.ชพ.
 * ===================================================================== */
var WEBGH_VERSION = '1.0.1';
/* คำสั่งที่หน้าเว็บภายนอกเรียกได้ — ตรงกับที่หน้าเว็บ V9 เรียกผ่าน google.script.run */
var WEBGH_FNS = {
  api: function (a) { return api(a[0], a[1], a[2]); },
  login: function (a) { return login(a[0], a[1], a[2]); }
};
var WEBGH_ORIG = (typeof WEBGH_ORIG === 'object' && WEBGH_ORIG) || {};

function webghOut_(o) {
  o.v9web = 1;
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function webghErr_(x) { return String((x && x.message) || x || 'เกิดข้อผิดพลาด'); }
function webghTitle_() {
  try { return siteTitle_(); } catch (e) { }
  try { return CONFIG.SITE_TITLE; } catch (e) { return ''; }
}
function webghInfo_() {
  return {
    ok: true, gh: WEBGH_VERSION,
    ver: (typeof VERSION !== 'undefined') ? VERSION : '',
    app: (typeof CONFIG !== 'undefined' && CONFIG.APP_NAME) || 'คลังยาอัจฉริยะ V9',
    title: webghTitle_(),
    logo: (typeof CONFIG !== 'undefined' && CONFIG.LOGO_URL) || ''
  };
}

/* GET  ?__v9web=ping → ชื่อหน่วยงาน/รุ่น (ใช้ตรวจลิงก์)   ?__v9web=page → หน้าเว็บ V9 ทั้งหน้า (สร้างจาก doGet เดิม) */
function webghGet_(e) {
  var p = (e && e.parameter) || {};
  var mode = p.__v9web;
  if (!mode) return WEBGH_ORIG.get.apply(this, arguments);
  try {
    var o = webghInfo_();
    if (mode === 'page') {
      var q = {}, qs = {};
      Object.keys(p).forEach(function (k) { if (k !== '__v9web') q[k] = p[k]; });
      Object.keys((e && e.parameters) || {}).forEach(function (k) { if (k !== '__v9web') qs[k] = e.parameters[k]; });
      var page = WEBGH_ORIG.get.call(this, { parameter: q, parameters: qs, queryString: '', contextPath: '', contentLength: -1 });
      o.html = page.getContent();
    }
    return webghOut_(o);
  } catch (x) {
    return webghOut_({ ok: false, gh: WEBGH_VERSION, error: webghErr_(x) });
  }
}

/* POST {"__v9web":1,"fn":"api"|"login","args":[…]} → { v9web:1, ok:true, r:<ผลลัพธ์> } • อย่างอื่น (เช่น LINE webhook) ส่งต่อ doPost เดิม */
function webghPost_(e) {
  var body = (e && e.postData && e.postData.contents) || '';
  if (body.indexOf('"__v9web"') < 0) return WEBGH_ORIG.post ? WEBGH_ORIG.post.apply(this, arguments) : webghOut_({ ok: false, error: 'ไม่รองรับ' });
  var b = null;
  try { b = JSON.parse(body); } catch (x) { b = null; }
  if (!b || b.__v9web !== 1) return WEBGH_ORIG.post ? WEBGH_ORIG.post.apply(this, arguments) : webghOut_({ ok: false, error: 'คำขอไม่ถูกต้อง' });
  try {
    var f = Object.prototype.hasOwnProperty.call(WEBGH_FNS, b.fn) ? WEBGH_FNS[b.fn] : null;
    if (!f) return webghOut_({ ok: false, error: 'ไม่อนุญาตคำสั่งนี้: ' + String(b.fn).slice(0, 40) });
    return webghOut_({ ok: true, r: f(Array.isArray(b.args) ? b.args : []) });
  } catch (x) {
    return webghOut_({ ok: false, error: webghErr_(x) });
  }
}

/* ตรวจจากตัวแก้ไขสคริปต์: เรียกใช้ฟังก์ชันนี้แล้วดูบันทึกการดำเนินการ */
function webGitHubCheck() {
  var ok = false;
  try {   // ถามผ่าน doGet ตัวจริง (อาจมีไฟล์อื่นห่อต่อ เช่น WebUpdate) — ต้องตอบแบบ WebGitHub
    var j = JSON.parse(doGet({ parameter: { __v9web: 'ping' }, parameters: { __v9web: ['ping'] } }).getContent());
    ok = !!WEBGH_ORIG.get && j && j.v9web === 1 && doPost.name === 'webghPost_';
  } catch (e) { ok = false; }
  var url = '';
  try { url = ScriptApp.getService().getUrl() || ''; } catch (e) { }
  Logger.log((ok ? '✅' : '❌') + ' WebGitHub ' + WEBGH_VERSION + (ok ? ' พร้อมใช้งาน' : ' ไม่ได้ทำงาน — ชื่อไฟล์ต้องอยู่หลัง Code (เช่น WebGitHub)'));
  if (/\/exec$/.test(url)) Logger.log('ลิงก์สำหรับเปิดจาก GitHub: https://chalirmpon.github.io/V9/?api=' + url);
  else Logger.log('ยังไม่พบลิงก์ /exec — Deploy เป็นเว็บแอปก่อน (หรือ Deploy › Manage deployments › New version)');
}

/* ห่อ doGet / doPost เดิมครั้งเดียว (ไฟล์นี้ทำงานหลัง Code.gs) */
if (!WEBGH_ORIG.get && typeof doGet === 'function') {
  WEBGH_ORIG.get = doGet;
  WEBGH_ORIG.post = (typeof doPost === 'function') ? doPost : null;
  doGet = webghGet_;
  doPost = webghPost_;
}
