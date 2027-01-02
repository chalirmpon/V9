/* =====================================================================
 * คลังยาอัจฉริยะ V9 — Google Apps Script Web App
 * ใช้ชีตชุดเดียวกับแอป AppSheet คลังยา (แท็บ Items / Inventory)
 * บริหารคลังตามระเบียบกระทรวงการคลังว่าด้วยการจัดซื้อจัดจ้างและการบริหารพัสดุภาครัฐ พ.ศ. 2560
 * (หมวด 9 การบริหารพัสดุ: การเก็บ • การเบิกจ่าย • การยืม • การตรวจสอบประจำปี • การจำหน่าย)
 * พัฒนาโดย นายเฉลิมพล ศรีนวลแสง นวก.สธ.ชพ.
 * ===================================================================== */

/* ค่าของหน่วยงาน: ถ้าโค้ดชุดนี้ดาวน์โหลดมาจาก GitHub ให้ใช้ค่าในไฟล์ Code ของหน่วยงานเสมอ */
function UP_KEEP_(k, d) { const o = typeof UP_BASE === 'object' && UP_BASE && UP_BASE[k]; if (!o) return d; Object.keys(o).forEach(function (x) { d[x] = o[x]; }); return d; }
const CONFIG = UP_KEEP_('CONFIG', {
  SPREADSHEET_ID:       '',   // รหัสชีต Items ของหน่วยงาน (รุ่นที่อัปเดตผ่าน GitHub ใช้ค่าจากโค้ดเดิมในไฟล์ของหน่วยงานเอง)
  INVENTORY_SHEET_NAME: 'Inventory',
  ITEMS_SHEET_NAME:     'Items',

  ADMIN_USERNAME:       'Admin',
  ADMIN_PASSWORD:       '1234',   // รหัสผ่านตั้งต้นของ Admin — เปลี่ยนรหัสจริงได้ที่หน้าเว็บ 👤 บัญชีของฉัน (ลืมรหัส: ดู resetAdminPassword ด้านล่าง)

  SITE_TITLE:           'โรงพยาบาลส่งเสริมสุขภาพตำบล Template',
  SUBTITLE:             'สังกัดกองสาธารณสุข องค์การบริหารส่วนจังหวัดขอนแก่น',
  LOGO_URL:             'https://i.ibb.co/93YBBKKf/image.png',

  APP_NAME:             'คลังยาอัจฉริยะเวอร์ชั่น 9',
  APPSHEET_APP_NAME:    '',   // ว่าง = ตรวจหาจากคอลัมน์ SetURL ในชีตอัตโนมัติ (เช่น MyDrugApp-123456789)
  APP_FOLDER_ID:        '',   // ว่าง = โฟลเดอร์เดียวกับไฟล์ชีต Items (สร้าง Items_Images / Inventory_Images ให้อัตโนมัติถ้ายังไม่มี)
  DATA_SPREADSHEET_ID:  '',   // ไฟล์ข้อมูลของเว็บ (ผู้ใช้/เอกสาร/ตั้งค่า/ตรวจนับ/บันทึกการใช้งาน) ว่าง = สร้างให้อัตโนมัติข้างไฟล์ชีต
  BACKUP_KEEP:          7      // จำนวนไฟล์สำรองที่เก็บไว้
});
/* หมายเหตุ: ชื่อหน่วยงาน / สังกัด / โลโก้บนหัวเว็บ เปลี่ยนได้ที่ ⚙️ ตั้งค่า → 🏥 หน่วยงาน
   รหัสชีต ชื่อแท็บ และโฟลเดอร์รูป เปลี่ยนได้ที่ ⚙️ ตั้งค่า → 🔌 เชื่อมต่อชีต
   (เก็บใน Script Properties และใช้แทนค่าด้านบน) ถ้าตั้งผิดจนเข้าระบบไม่ได้ ให้เพิ่มแท็บเปล่าชื่อ RESET ในชีต แล้วเรียกฟังก์ชัน resetConnection */

/* =====================================================================
 * 🔑 รหัสผ่าน Admin
 * • เปลี่ยนรหัสผ่าน: เข้าสู่ระบบด้วย Admin → กดชื่อผู้ใช้มุมขวาบน (👤 บัญชีของฉัน) → เปลี่ยนรหัสผ่าน
 *   รหัสใหม่เก็บแบบเข้ารหัสใน Script Properties — ไม่หายเมื่อวาง Code.gs รุ่นใหม่ทับ
 * • ลืมรหัสผ่าน: เปิดชีต Items เพิ่มแท็บเปล่าชื่อ RESET → กลับมาที่หน้านี้ เลือกฟังก์ชัน resetAdminPassword ที่แถบด้านบน → กด ▶ เรียกใช้ (Run)
 *   → Admin กลับมาใช้รหัสผ่านใน CONFIG ด้านบน (ADMIN_PASSWORD เริ่มต้น 1234)
 *   → ทุกเครื่องที่เข้าระบบด้วย Admin อยู่จะถูกออกจากระบบ แล้วเข้าใหม่ด้วยรหัสเดิมได้ทันที
 * ===================================================================== */
const ADMIN_PW_KEY = 'V9_ADMINPW';
/* 9.9.2 คำสั่งเฉพาะเจ้าของระบบ — Google ให้หน้าเว็บเรียกฟังก์ชันที่ชื่อไม่ลงท้ายด้วย _ ได้ทุกตัว จึงต้องพิสูจน์ก่อนทำงาน ผ่านเมื่อ
   (1) ผู้ที่แก้ไขชีตได้เพิ่มแท็บเปล่าชื่อ RESET ไว้ — ใช้ได้ครั้งเดียว ระบบลบแท็บให้ก่อนทำงาน หรือ
   (2) เรียกจากเมนู/หน้าต่างในชีต (หน้าเว็บ ตัวตั้งเวลา และตัวแก้ไขสคริปต์เปิดหน้าต่างของชีตไม่ได้)
   ลองขั้นตอนโดยไม่รีเซ็ตอะไร: เพิ่มแท็บ RESET แล้วเรียกใช้ checkOwner */
const OWNER_TAB = 'RESET';
function fromSheet_() { try { return !!SpreadsheetApp.getUi(); } catch (e) { return false; } }
function ownerOnly_() {
  if (fromSheet_()) return;
  const ok = [function () { return SpreadsheetApp.getActiveSpreadsheet(); }, function () { return SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID); }].some(function (open) {
    try {
      const ss = open(), sh = ss && ss.getSheets().filter(function (x) { return x.getName().trim().toUpperCase() === OWNER_TAB && x.getLastRow() === 0; })[0];
      if (!sh) return false;
      ss.deleteSheet(sh);
      return true;
    } catch (e) { return false; }
  });
  if (!ok) throw err_('คำสั่งนี้ใช้ได้เฉพาะเจ้าของระบบ — เปิดชีต Items เพิ่มแท็บเปล่าชื่อ ' + OWNER_TAB + ' แล้วกด ▶ เรียกใช้ อีกครั้ง (ระบบจะลบแท็บนี้ให้เอง)', 'OWNER');
}
function checkOwner() {
  ownerOnly_();
  Logger.log('✅ ขั้นตอนใช้ได้ — ยังไม่ได้รีเซ็ตอะไร');
}
function resetAdminPassword() {
  ownerOnly_();
  const P = PropertiesService.getScriptProperties(), had = !!P.getProperty(ADMIN_PW_KEY);
  P.deleteProperty(ADMIN_PW_KEY);
  dropRemember_(CONFIG.ADMIN_USERNAME);   // ยกเลิก "จำการเข้าสู่ระบบ" ของ Admin ทุกเครื่อง
  bumpUserGen_();                         // เครื่องที่เปิดค้างไว้ตรวจรหัสใหม่ → ออกจากระบบ
  try { log_('Apps Script', 'admin.password.reset', had ? 'กลับไปใช้รหัสผ่านใน CONFIG' : 'ใช้รหัสผ่านใน CONFIG อยู่แล้ว'); } catch (e) { }
  const msg = '✅ รีเซ็ตรหัสผ่าน Admin แล้ว — เข้าสู่ระบบด้วยชื่อผู้ใช้ "' + CONFIG.ADMIN_USERNAME + '" รหัสผ่าน "' + CONFIG.ADMIN_PASSWORD +
    '" แล้วตั้งรหัสใหม่ที่ 👤 บัญชีของฉัน' + (had ? '' : ' (ก่อนหน้านี้ใช้รหัสใน CONFIG อยู่แล้ว)');
  Logger.log(msg);
  return msg;
}

/* ค่าเริ่มต้นของหน่วยงาน/ผู้ลงนาม — ว่างไว้ ให้แต่ละแห่งกรอกเองที่ ⚙️ ตั้งค่า */
const REPORT_DEFAULTS = UP_KEEP_('REPORT_DEFAULTS', {
  org: { name: '', parent: '', amphoe: '', province: '', zip: '', phone: '', fax: '-', contactName: '', contactPos: '' },
  signers: [
    { prefix: 'ลงชื่อ', suffix: 'ผู้จัดทำ', name: '', pos: 'เจ้าหน้าที่ผู้รับผิดชอบคลังยา' },
    { prefix: 'ลงชื่อ', suffix: '', name: '', pos: 'หัวหน้าหน่วยงาน' },
    { prefix: 'ลงชื่อ', suffix: '', name: '', pos: '' },
    { prefix: 'ลงชื่อ', suffix: '', name: '', pos: '' }
  ],
  committee: [
    { role: 'ประธานกรรมการ', name: '', pos: '' },
    { role: 'กรรมการ', name: '', pos: '' },
    { role: 'กรรมการเลขานุการ', name: '', pos: '' }
  ],
  supplier: ''
});

if (CONFIG.APP_NAME === 'คลังยาอัจฉริยะ V9') CONFIG.APP_NAME = 'คลังยาอัจฉริยะเวอร์ชั่น 9';   // 9.9.5 ค่าเดิมใน CONFIG ของแต่ละแห่ง
const VERSION = '9.9.7';
const DEV_CREDIT = 'พัฒนาโดย นายเฉลิมพล ศรีนวลแสง นวก.สธ.ชพ.';

/* คอลัมน์ที่เว็บเพิ่มต่อท้ายแท็บของ AppSheet (ไม่แทรกกลาง ไม่เปลี่ยนชื่อคอลัมน์เดิม) */
const ITEM_EXTRA = ['Min Qty', 'Max Qty', 'Location', 'Active', 'Old ID',
  'Dose Unit', 'Max Dose/Time (mg)', 'Max Dose/Day (mg)', 'Times/Day', 'Min Age (yr)', 'Dose by Age', 'Dose Checked By'];   // 9.2 ข้อมูลขนาดยาเพิ่มเติม
const INV_EXTRA = ['Doc No', 'From-To', 'Remark', 'Fund', 'Source', 'Loan ID', 'Doc Pic'];   // 9.8 Doc Pic = รูปใบส่งของ/ใบเบิกรูปแรกของใบ (ให้แอป AppSheet เห็น)
const WA = {
  SETTINGS: { name: 'V9_Settings', head: ['Key', 'Value', 'Updated'] },
  USERS:    { name: 'V9_Users', head: ['Username', 'PassHash', 'Salt', 'Name', 'Position', 'Role', 'Dept', 'Active', 'Created', 'LastLogin'] },
  DOCS:     { name: 'V9_Docs', head: ['DocNo', 'Type', 'Status', 'DocDate', 'CreatedAt', 'CreatedBy', 'Requester', 'ReqPos', 'Dept', 'Purpose', 'FromTo', 'Fund', 'RefNo', 'Reason', 'Lines', 'TotalValue', 'ApprovedBy', 'ApprovedAt', 'ApproveNote', 'IssuedBy', 'IssuedAt', 'Receiver', 'Remark', 'Sigs', 'Files', 'TxIds', 'Extra', 'UpdatedAt'] },
  COUNTS:   { name: 'V9_Counts', head: ['CountID', 'Date', 'Title', 'Status', 'Scope', 'Committee', 'CreatedBy', 'CreatedAt', 'PostedBy', 'PostedAt', 'TxIds', 'Note'] },
  CLINES:   { name: 'V9_CountLines', head: ['CountID', 'Item ID', 'Lot', 'Exp', 'SysQty', 'Counted', 'Note', 'By', 'At'] },
  LOG:      { name: 'V9_Log', head: ['Time', 'User', 'Action', 'Detail'] },
  YEAREND:  { name: 'V9_YearEnd', head: ['FY', 'Item ID', 'Name', 'Unit', 'Category', 'Lot', 'Exp', 'Qty', 'Price', 'Value', 'ClosedAt', 'ClosedBy'] }   // 9.3 ยอดยกไปเมื่อปิดยอดสิ้นปีงบ
};
const ROLE_PERMS = {
  admin:    ['*'],
  officer:  ['view', 'req', 'item.edit', 'receive', 'issue', 'loan', 'dispose', 'tx.edit', 'count', 'label', 'report', 'plan'],
  approver: ['view', 'req', 'approve', 'label', 'report', 'plan'],
  staff:    ['view', 'req']
};
const ROLE_NAMES = { admin: 'ผู้ดูแลระบบ', officer: 'เจ้าหน้าที่คลังยา', approver: 'ผู้อนุมัติ', staff: 'ผู้ใช้งานทั่วไป' };
/* เหตุผลรับ-จ่ายที่ระบบใช้เอง (เพิ่มให้อัตโนมัติ ไม่ต้องตั้งค่า) */
const SYS_REASON = {
  borrowIn: 'ยืมจากหน่วยงานอื่น', lendBack: 'รับคืนจากการให้ยืม', countPlus: 'ปรับปรุงยอดจากการตรวจนับ(เพิ่ม)',
  lendOut: 'ให้ยืม', borrowBack: 'คืนยาที่ยืม', dispose: 'จำหน่าย(ยาหมดอายุ/เสื่อมสภาพ)', countMinus: 'ปรับปรุงยอดจากการตรวจนับ(ลด)', opening: 'ยอดยกมา'
};

/* =====================================================================
 * ENGINE — ฟังก์ชันคำนวณที่ใช้ร่วมกันทั้งฝั่งเซิร์ฟเวอร์และหน้าเว็บ
 * (ชุดเดียวกันนี้ถูกคัดลอกไว้ใน Index.html ตอน build ห้ามเรียก API ของ GAS ในกลุ่มนี้)
 * ===================================================================== */
// <ENGINE>
function ENG_r(n, d) {
  const p = Math.pow(10, d == null ? 2 : d);
  const x = Number(n) || 0;
  return Math.round(x * p + (x >= 0 ? 1e-7 : -1e-7)) / p;
}
function ENG_lk(s) { return String(s == null ? '' : s).trim().replace(/\s+/g, ' ').toUpperCase(); }
function ENG_cmp(a, b) {
  return (a.dt - b.dt) || ((b.qty > 0 ? 1 : 0) - (a.qty > 0 ? 1 : 0)) || (a.seq - b.seq);
}
function ENG_ex(l) { return l.exp ? l.exp : 9e15; }
/* ตัดจ่ายจากล็อต: ล็อตที่ระบุก่อน แล้วตามด้วย FEFO (หมดอายุก่อน-จ่ายก่อน) — แก้ไขอาร์เรย์ lots โดยตรง */
function ENG_take(lots, qty, lot, strict) {
  const parts = []; let need = qty, val = 0;
  const lk = ENG_lk(lot);
  const target = lot != null && (lk !== '' || !!strict);   // strict + ล็อตว่าง = ตัดเฉพาะยาที่ไม่ระบุล็อต
  const push = function (l, take) {
    const last = parts[parts.length - 1];
    if (last && last.p === l.p && last.lk === l.lk && last.exp === l.exp) last.q = ENG_r(last.q + take, 4);
    else parts.push({ q: ENG_r(take, 4), p: l.p, lot: l.lot, lk: l.lk, exp: l.exp || null, mfg: l.mfg || '', src: l.id });
    val += take * l.p;
  };
  if (target) {
    for (let i = 0; i < lots.length && need > 1e-9; i++) {
      const l = lots[i]; if (!(l.q > 1e-9) || l.lk !== lk) continue;
      const take = Math.min(need, l.q); push(l, take); l.q -= take; need -= take;
    }
  }
  if (need > 1e-9 && !(strict && target)) {
    const idx = [];
    for (let i = 0; i < lots.length; i++) if (lots[i].q > 1e-9) idx.push(i);
    idx.sort(function (a, b) { return (ENG_ex(lots[a]) - ENG_ex(lots[b])) || (lots[a].dt - lots[b].dt) || (a - b); });
    for (let k = 0; k < idx.length && need > 1e-9; k++) {
      const l = lots[idx[k]];
      const take = Math.min(need, l.q); push(l, take); l.q -= take; need -= take;
    }
  }
  for (let i = lots.length - 1; i >= 0; i--) if (Math.abs(lots[i].q) < 1e-9) lots.splice(i, 1);
  return { parts: parts, val: ENG_r(val, 2), short: need > 1e-9 ? ENG_r(need, 4) : 0 };
}
/* ทดลองตัดจ่าย (ไม่แก้ไขข้อมูลจริง) */
function ENG_alloc(lots, qty, lot, strict) {
  const copy = lots.map(function (l) { return Object.assign({}, l); });
  return ENG_take(copy, qty, lot, strict);
}
/* บัญชีคุมยา 1 รายการ แยกล็อต/วันหมดอายุ
 * list: [{id,dt,qty,price,lot,exp,mfg,seq,...}]  opt: {from, to, moves}
 * คืน: ยกมา / รับ / จ่าย / คงเหลือ (จำนวน+มูลค่า) และล็อตที่เหลือ */
function ENG_ledger(list, opt) {
  opt = opt || {};
  const from = opt.from == null ? null : opt.from, to = opt.to == null ? null : opt.to;
  const L = list.slice().sort(ENG_cmp);
  const lots = [];
  let q = 0, opened = from == null;
  const R = { openQ: 0, openV: 0, inQ: 0, inV: 0, outQ: 0, outV: 0, closeQ: 0, closeV: 0, moves: [], lots: [], lastIn: null, lastOut: null, lastPrice: 0, firstDt: null, deficit: false, nIn: 0, nOut: 0 };
  const lotVal = function () { let s = 0; for (let i = 0; i < lots.length; i++) s += lots[i].q * lots[i].p; return ENG_r(s, 2); };
  for (let k = 0; k < L.length; k++) {
    const t = L[k];
    if (to != null && t.dt > to) break;
    if (!opened && t.dt >= from) { R.openQ = ENG_r(q, 4); R.openV = lotVal(); opened = true; }
    if (R.firstDt == null) R.firstDt = t.dt;
    let parts = [], val = 0;
    if (t.qty > 0) {
      let rem = t.qty;
      for (let i = 0; i < lots.length && rem > 1e-9; i++) {
        if (lots[i].q < 0) { const take = Math.min(rem, -lots[i].q); lots[i].q += take; rem -= take; }
      }
      for (let i = lots.length - 1; i >= 0; i--) if (Math.abs(lots[i].q) < 1e-9) lots.splice(i, 1);
      if (rem > 1e-9) lots.push({ q: rem, p: t.price, dt: t.dt, exp: t.exp || null, lot: t.lot || '', lk: ENG_lk(t.lot), mfg: t.mfg || '', id: t.id });
      val = ENG_r(t.qty * t.price, 2);
      parts.push({ q: t.qty, p: t.price, lot: t.lot || '', lk: ENG_lk(t.lot), exp: t.exp || null, mfg: t.mfg || '' });
      if (t.price) R.lastPrice = t.price;
      R.lastIn = t.dt;
    } else if (t.qty < 0) {
      const a = ENG_take(lots, -t.qty, t.lot, false);
      parts = a.parts; val = a.val;
      if (a.short > 1e-9) {
        const p = t.price || R.lastPrice || 0;
        parts.push({ q: a.short, p: p, lot: t.lot || '', lk: ENG_lk(t.lot), exp: t.exp || null, deficit: true });
        val += a.short * p;
        lots.push({ q: -a.short, p: p, dt: t.dt, exp: t.exp || null, lot: t.lot || '', lk: ENG_lk(t.lot), deficit: true, id: t.id });
      }
      val = -ENG_r(val, 2); R.lastOut = t.dt;
    }
    q = ENG_r(q + t.qty, 4);
    const inRange = from == null || t.dt >= from;
    if (inRange) {
      if (t.qty > 0) { R.inQ += t.qty; R.inV += val; R.nIn++; } else if (t.qty < 0) { R.outQ += -t.qty; R.outV += -val; R.nOut++; }
      if (opt.moves) R.moves.push({ t: t, qty: t.qty, val: val, parts: parts, balQ: q, balV: lotVal() });
    }
  }
  if (!opened) { R.openQ = ENG_r(q, 4); R.openV = lotVal(); }
  R.inQ = ENG_r(R.inQ, 4); R.outQ = ENG_r(R.outQ, 4); R.inV = ENG_r(R.inV, 2); R.outV = ENG_r(R.outV, 2);
  R.closeQ = ENG_r(q, 4); R.closeV = lotVal();
  for (let i = 0; i < lots.length; i++) {
    if (lots[i].q < -1e-9) R.deficit = true;
    R.lots.push({ q: ENG_r(lots[i].q, 4), p: lots[i].p, dt: lots[i].dt, exp: lots[i].exp || null, lot: lots[i].lot, lk: lots[i].lk, mfg: lots[i].mfg || '', id: lots[i].id, deficit: !!lots[i].deficit });
  }
  return R;
}
/* รวมล็อตคงเหลือที่ราคาเท่ากัน (ใช้ในแบบรายงานที่แสดงราคาต่อหน่วย) */
function ENG_lotsByPrice(lots) {
  const m = {}, order = [];
  for (let i = 0; i < lots.length; i++) {
    const l = lots[i]; if (!(l.q > 1e-9)) continue;
    const k = String(ENG_r(l.p, 4));
    if (!m[k]) { m[k] = { q: 0, p: l.p }; order.push(k); }
    m[k].q = ENG_r(m[k].q + l.q, 4);
  }
  return order.map(function (k) { return m[k]; });
}
function ENG_fy(ms) {
  const d = new Date(ms); const y = d.getFullYear(), m = d.getMonth();
  return (m >= 9 ? y + 1 : y) + 543;
}
function ENG_fyRange(fyBE) {
  const y = Number(fyBE) - 543;
  return { from: new Date(y - 1, 9, 1, 0, 0, 0, 0).getTime(), to: new Date(y, 8, 30, 23, 59, 59, 999).getTime() };
}
function ENG_eanCheck(s12) {
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += Number(s12.charAt(i)) * (i % 2 ? 3 : 1);
  return String((10 - (sum % 10)) % 10);
}
function ENG_isEan13(s) {
  s = String(s || '');
  return /^\d{13}$/.test(s) && ENG_eanCheck(s.slice(0, 12)) === s.charAt(12);
}
function ENG_nextInternal(ids, prefix) {
  prefix = String(prefix || '2902').replace(/\D/g, '').slice(0, 10) || '2902';
  const len = 12 - prefix.length;
  let max = 0;
  const re = new RegExp('^' + prefix + '(\\d{' + len + '})\\d$');
  for (let i = 0; i < ids.length; i++) {
    const m = re.exec(String(ids[i] || ''));
    if (m) { const n = Number(m[1]); if (n > max) max = n; }
  }
  const body = prefix + String(max + 1).padStart(len, '0');
  return body + ENG_eanCheck(body);
}
function ENG_status(bal, min) {
  if (bal < -1e-9) return 'neg';
  if (Math.abs(bal) < 1e-9) return 'out';
  if (min > 0 && bal <= min) return 'low';
  return 'ok';
}
function ENG_catNo(cat) { const m = /^\s*(\d+)/.exec(String(cat || '')); return m ? Number(m[1]) : 99; }
function ENG_isNonDrug(cat) { return /(ไม่ใช่ยา|มิใช่ยา|non\s*-?\s*drug)/i.test(String(cat || '')); }
function ENG_day0(ms) { const d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); }
function ENG_expDays(exp, now) { if (!exp) return null; return Math.round((ENG_day0(exp) - ENG_day0(now || Date.now())) / 864e5); }
/* Min/Max จากอัตราการใช้ (ค่าเริ่มต้นตาม V8: Max = ใช้ต่อวัน × 390, Min = Max ÷ 4) */
function ENG_minmax(outQ, windowDays, maxDays, minRatio) {
  const daily = windowDays > 0 ? outQ / windowDays : 0;
  const max = daily > 0 ? Math.ceil(daily * (maxDays || 390)) : 0;
  return { daily: daily, monthly: daily * 30, max: max, min: max ? Math.ceil(max * (minRatio == null ? 0.25 : minRatio)) : 0 };
}
/* การจ่ายที่นับเป็น "การใช้" (ไม่รวมให้ยืม/คืน/โอน/จำหน่าย/ปรับยอด) */
function ENG_isUse(t) { return t.qty < 0 && !/ยืม|คืน|โอน|จำหน่าย|ทำลาย|หมดอายุ|เสื่อม|ปรับปรุง|ยกมา/.test(t.reason || '') && !t.loan; }
/* สถานะรายตัว: คงเหลือ มูลค่า Min/Max Lot ถัดไปที่จะหมดอายุ (ใช้ทั้งหน้าเว็บและระบบแจ้งเตือน) */
function ENG_stats(it, lst, mmS, now) {
  mmS = mmS || {}; now = now || Date.now();
  const win = Number(mmS.window) || 180, wFrom = now - win * 864e5;
  const l = ENG_ledger(lst || [], {});
  let use = 0;
  for (let i = 0; i < (lst || []).length; i++) { const t = lst[i]; if (t.dt >= wFrom && ENG_isUse(t)) use += -t.qty; }
  const mm = ENG_minmax(use, win, Number(mmS.maxDays) || 390, mmS.minRatio == null ? 0.25 : Number(mmS.minRatio));
  const minQ = it.min !== '' && it.min != null ? Number(it.min) : mm.min;
  const maxQ = it.max !== '' && it.max != null ? Number(it.max) : mm.max;
  let nx = null, expQ = 0;
  for (let i = 0; i < l.lots.length; i++) {
    const x = l.lots[i];
    if (x.q > 1e-9 && x.exp) { if (nx == null || x.exp < nx) nx = x.exp; if (ENG_expDays(x.exp, now) < 0) expQ += x.q; }
  }
  return { l: l, mm: mm, minQ: minQ, maxQ: maxQ, bal: l.closeQ, val: l.closeV, status: ENG_status(l.closeQ, minQ), nextExp: nx, expQ: ENG_r(expQ, 4), expDays: nx ? ENG_expDays(nx, now) : null };
}
/* อ่านวันที่จากข้อความที่พิมพ์/สแกนจากฉลาก เช่น "21 03 26", "30.09.2027", "06/2026", "14 Nov 2029", "040328", "2027-03", "EXP 03/27"
   ปี พ.ศ. แปลงเป็น ค.ศ. ให้ • ระบุแค่เดือน/ปี = วันสุดท้ายของเดือน */
function ENG_looseDate(v) {
  let s = String(v == null ? '' : v).trim();
  if (!s) return null;
  const yr = function (y) { y = Number(y); if (y < 100) y = y >= 60 ? 2500 + y - 543 : 2000 + y; else if (y > 2400) y -= 543; return y; };
  const ok = function (y, m, d) { if (m < 1 || m > 12 || d < 1 || d > 31 || y < 1990 || y > 2100) return null; const t = new Date(y, m - 1, d); return t.getMonth() === m - 1 ? t.getTime() : null; };
  const eom = function (y, m) { return ok(y, m, new Date(y, m, 0).getDate()); };
  let m0 = /(?:^|\D)(\d{4})[-\/.](\d{1,2})(?:[-\/.](\d{1,2}))?(?!\d)/.exec(s);
  if (m0) { const y = yr(m0[1]), mo = Number(m0[2]); const r = m0[3] ? ok(y, mo, Number(m0[3])) : eom(y, mo); if (r) return r; }
  const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
    'ม.ค': 1, 'ก.พ': 2, 'มี.ค': 3, 'เม.ย': 4, 'พ.ค': 5, 'มิ.ย': 6, 'ก.ค': 7, 'ส.ค': 8, 'ก.ย': 9, 'ต.ค': 10, 'พ.ย': 11, 'ธ.ค': 12 };
  let mon = 0;
  const low = s.toLowerCase();
  Object.keys(MON).forEach(function (k) { if (!mon && low.indexOf(k) >= 0) { mon = MON[k]; s = s.replace(new RegExp(k.replace(/\./g, '\\.') + '[a-z.]*', 'i'), ' # '); } });
  const g = s.match(/\d+|#/g) || [];
  if (mon) {
    const nums = g.filter(function (x) { return x !== '#'; });
    if (nums.length >= 2) return ok(yr(nums[1]), mon, Number(nums[0]));
    if (nums.length === 1) return eom(yr(nums[0]), mon);
    return null;
  }
  for (let i = 0; i < g.length; i++) {
    const x = g[i];
    if (/^\d{8}$/.test(x)) { const r = ok(yr(x.slice(4)), +x.slice(2, 4), +x.slice(0, 2)) || ok(yr(x.slice(0, 4)), +x.slice(4, 6), +x.slice(6)); if (r) return r; }
    if (/^\d{6}$/.test(x)) { const r = ok(yr(x.slice(4)), +x.slice(2, 4), +x.slice(0, 2)); if (r) return r; }
    if (i + 2 < g.length && /^\d{1,2}$/.test(x) && /^\d{1,2}$/.test(g[i + 1]) && /^(\d{2}|\d{4})$/.test(g[i + 2])) {
      const r = ok(yr(g[i + 2]), +g[i + 1], +x); if (r) return r;
    }
    if (i + 1 < g.length && /^\d{1,2}$/.test(x) && /^\d{4}$/.test(g[i + 1])) { const r = eom(yr(g[i + 1]), +x); if (r) return r; }
  }
  if (g.length === 2 && /^\d{1,2}$/.test(g[0]) && /^\d{2}$/.test(g[1]) && +g[0] <= 12) return eom(yr(g[1]), +g[0]);   // 03/27 = มี.ค. 2027
  return null;
}
/* อ่านวันหมดอายุจากช่อง Exp.Date ที่อาจมีวันผลิตปนอยู่: ใช้วันที่หลังคำว่า EXP / สิ้นอายุ ก่อน
   ถ้าไม่มีคำนำ แต่มีวันที่เต็มสองวันห่างกัน 28 วันถึง 10 ปี ใช้วันที่หลังกว่า (วันหมดอายุอยู่หลังวันผลิตเสมอ) */
function ENG_expText(v) {
  const s = String(v == null ? '' : v), one = ENG_looseDate(s);
  if (!one) return one;
  const tag = /(?:exp(?:iry|ired|ires)?|หมดอายุ|สิ้นอายุ)[^0-9]*?(?:date)?[^0-9]*(\d.*)$/i.exec(s);
  if (tag) { const r = ENG_looseDate(tag[1]); if (r) return r; }
  const re = /(^|\D)(\d{1,2})[ .\/-](\d{1,2})[ .\/-](\d{4}|\d{2})(?!\d)/g, D = [], lo = new Date(2015, 0, 1).getTime();
  let m;
  while ((m = re.exec(s))) {
    const r = ENG_looseDate(m[2] + '/' + m[3] + '/' + m[4]);
    if (r && r >= lo) D.push(r); else re.lastIndex = m.index + m[1].length + m[2].length;   // เลขล็อตที่ติดกันไม่ใช่วันที่ ให้เริ่มอ่านจากเลขถัดไป
  }
  if (D.length === 1 && one < lo) return D[0];
  if (D.length < 2) return one;
  const a = Math.min.apply(null, D), b = Math.max.apply(null, D), gap = (b - a) / 864e5;
  return gap >= 28 && gap <= 3653 ? b : one;
}
/* อ่าน Lot / วันหมดอายุ / วันผลิต จากข้อความ GS1 (DataMatrix / GS1-128 บนฉลากยา) หรือข้อความที่พิมพ์ เช่น "(17)270331(10)AB123" */
function ENG_gs1(raw) {
  let s = String(raw == null ? '' : raw).trim();
  if (!s) return null;
  s = s.replace(/^\]([CdQe])[0-9]/, '');
  const GS = String.fromCharCode(29);
  const out = {}, paren = /\(\d{2,4}\)/.test(s);
  const ymd = function (v) {
    if (!/^\d{6}$/.test(v)) return null;
    const y = 2000 + Number(v.slice(0, 2)), m = Number(v.slice(2, 4)); let d = Number(v.slice(4, 6));
    if (m < 1 || m > 12) return null;
    if (!d) d = new Date(y, m, 0).getDate();   // วันที่ 00 = สิ้นเดือน (ตามมาตรฐาน GS1)
    return new Date(y, m - 1, d).getTime();
  };
  const fixed = { '00': 18, '01': 14, '02': 14, '11': 6, '13': 6, '15': 6, '16': 6, '17': 6 };
  const vari = { '10': 1, '21': 1, '240': 1, '241': 1, '30': 1, '37': 1, '90': 1, '91': 1, '92': 1 };
  if (paren) {   // รูปแบบอ่านได้ (01)…(17)…(10)…
    const re = /\((\d{2,4})\)([^(]*)/g; let m;
    while ((m = re.exec(s))) out[m[1]] = m[2].replace(new RegExp(GS, 'g'), '').trim();
  } else {
    if (!/^(00|01|02|1[0-7]|21|24[01]|30|37|9\d)/.test(s) || s.length < 8) return null;
    let i = 0, guard = 0;
    while (i < s.length && guard++ < 20) {
      if (s.charAt(i) === GS) { i++; continue; }
      let ai = s.substr(i, 2);
      if (ai === '24') ai = s.substr(i, 3);
      if (fixed[ai]) { out[ai] = s.substr(i + ai.length, fixed[ai]); i += ai.length + fixed[ai]; continue; }
      if (vari[ai]) { const st = i + ai.length; let e = s.indexOf(GS, st); if (e < 0) e = s.length; out[ai] = s.slice(st, e); i = e; continue; }
      break;
    }
  }
  const r = { gtin: out['01'] || out['02'] || '', lot: out['10'] || '', exp: out['17'] ? ymd(out['17']) : null, mfg: out['11'] ? ymd(out['11']) : null, serial: out['21'] || '' };
  return r.lot || r.exp || (paren && r.gtin) ? r : null;
}
// </ENGINE>

/* =====================================================================
 * Utilities
 * ===================================================================== */
/* =====================================================================
 * 9.9.4 — ทำงานเร็วขึ้น
 * 1) อ่านแต่ละแท็บครั้งเดียวต่อ 1 คำสั่ง (ถามชีตซ้ำครั้งละ 50-100 มิลลิวินาที)
 *    เขียนแท็บไหน ค่าที่จำไว้ของแท็บนั้นถูกทิ้งทันที • ได้ล็อกแล้วอ่านใหม่ทุกแท็บเสมอ (เลขที่เอกสารและยอดไม่คลาดเคลื่อน)
 * 2) บันทึกเสร็จ ส่งข้อมูลล่าสุดกลับในคำตอบเดียวกัน หน้าเว็บจึงไม่ต้องโหลดซ้ำทั้งระบบ
 * 3) ส่งแจ้งเตือน (อีเมล / Telegram / LINE) หลังตอบผู้ใช้แล้ว • หน้าเว็บปิดไปก่อน ตัวตั้งเวลารายชั่วโมงส่งให้
 * คำสั่งที่จัดการทั้งไฟล์ (กู้คืน ล้างข้อมูล สำรอง ปิดปี อัปเดต) ไม่ใช้ทางลัดนี้
 * ===================================================================== */
const FAST_ACT = ('bootstrap nextId setItemActive saveItem deleteItem itemUnits saveReceive saveQ saveRequest approveRequest issueRequest saveLoan returnLoan saveDispose ' +
  'cancelDoc updateDocInfo editTx deleteTx saveCount deleteCount postCount saveSettings saveUser deleteUser addReason addPerson savePeople saveDose saveNote noteLine fixLotExp ' +
  'lists listAdd listAddMany listEdit listDel listShow listDefault listHarvest').split(' ');
const FAST_BIG = ['V9_Log', 'V9_YearEnd'];   // แท็บใหญ่ที่ไม่ต้องอ่านทั้งแท็บ
const REF_TTL = 600;                          // วินาที: รายการอ้างอิงที่จำไว้ใช้หลังบันทึก (เปิดหน้า/กด 🔄 อ่านชีตจริงเสมอ)
let _fast = false, _bookW = new WeakMap(), _rawOf = new WeakMap(), _snaps = [], _touch = {}, _ref = null, _refPut = {}, _refDel = [], _refSeen = {}, _refAll = false;

function raw_(x) { return (x && typeof x === 'object' && _rawOf.get(x)) || x; }
function rawArgs_(a) { return Array.prototype.map.call(a, raw_); }
function isRead_(k) { return /^(get|is|can|to[A-Z])/.test(k); }
function fastOn_() { fastReset_(); _fast = true; _touch = {}; }
function fastOff_() {
  if (!_fast) return;
  try { if (_refDel.length) cache_().removeAll(_refDel.map(refKey_)); } catch (e) { }
  try {
    if (_refAll) { const seen = Object.keys(_refSeen).filter(function (n) { return _refSeen[n]; }); if (seen.length) _refPut[ck_('refs')] = JSON.stringify(seen); }   // โหลดทั้งหน้า: จำว่าใช้แท็บใดบ้าง
    if (Object.keys(_refPut).length) cache_().putAll(_refPut, REF_TTL);
  } catch (e) { }
  _fast = false; fastReset_();
}
function fastReset_() {
  _bookW = new WeakMap(); _rawOf = new WeakMap(); _snaps = []; _ref = null; _refPut = {}; _refDel = []; _refSeen = {}; _refAll = false;
  Object.keys(_wa).forEach(function (k) { delete _wa[k]; });
}
/* ทิ้งค่าที่จำไว้ทุกแท็บ (เรียกทันทีหลังได้ล็อก) */
function snapClear_() { _snaps.forEach(function (S) { S.v = null; S.meta = {}; }); _settings = null; _fyc = null; }
/* แอป AppSheet เขียนชีตเดียวกันโดยไม่รอล็อกของเว็บ: ก่อนเพิ่มแถวต้องอ่านแถวสุดท้ายจากชีตจริงเสมอ */
function snapDrop_(sh) { const t = raw_(sh); _snaps.forEach(function (S) { if (S.t === t) { S.v = null; S.meta = {}; } }); }
function touched_(name) { return !!_touch[name]; }
function refKey_(name) { return ck_('ref_' + Utilities.base64EncodeWebSafe(name, Utilities.Charset.UTF_8).slice(0, 80)); }

/* ห่อวัตถุของ Google: เมธอดที่เตรียมไว้ใช้ของเรา ที่เหลือส่งต่อของจริง */
function wrap_(own, real, onWrite) {
  const p = new Proxy(own, {
    get: function (o, k) {
      if (typeof k !== 'string') return undefined;
      if (Object.prototype.hasOwnProperty.call(o, k)) return o[k];
      const r = real(); if (typeof r[k] !== 'function') return r[k];
      return function () { const x = r[k].apply(r, rawArgs_(arguments)); if (!isRead_(k)) onWrite(k); return x === r ? p : x; };
    }
  });
  return p;
}
function fastBook_(b) {
  let p = _bookW.get(b); if (p) return p;
  let byName = {}, all = null;
  const sheet = function (t, name) { return t ? fastSheet_(t, name, items, function () { byName = {}; all = null; }) : null; };
  const items = function () { try { return b.getId() === CONFIG.SPREADSHEET_ID; } catch (e) { return false; } };
  p = wrap_({
    getSheetByName: function (n) { if (!Object.prototype.hasOwnProperty.call(byName, n)) byName[n] = sheet(b.getSheetByName(n), n); return byName[n]; },
    getSheets: function () {
      if (!all) all = b.getSheets().map(function (t) { const n = t.getName(); if (!byName[n]) byName[n] = sheet(t, n); return byName[n]; });
      return all.slice();
    },
    insertSheet: function () { byName = {}; all = null; const t = b.insertSheet.apply(b, rawArgs_(arguments)); const n = t.getName(); return (byName[n] = sheet(t, n)); }
  }, function () { return b; }, function () { byName = {}; all = null; });
  _bookW.set(b, p); _rawOf.set(p, b);
  return p;
}
/* Items / Inventory มักมีแถวว่างหรือแถวสูตรรอไว้เป็นพัน: ดูคอลัมน์รหัสก่อน แล้วอ่านเฉพาะแถวที่มีรหัส (รหัสไม่อยู่คอลัมน์แรก = อ่านทั้งตาราง) */
function byKey_(t, name, R, C) {
  const key = name === CONFIG.ITEMS_SHEET_NAME ? 'Item ID' : name === CONFIG.INVENTORY_SHEET_NAME ? 'Inventory ID' : '';
  if (!key || R < 60) return null;
  const k = t.getRange(1, 1, R, 1).getValues();
  if (normH_(k[0][0]) !== normH_(key)) return null;
  let n = R; while (n > 1 && (k[n - 1][0] === '' || k[n - 1][0] == null)) n--;
  return trim_(t.getRange(1, 1, n, C).getValues());
}
/* ตัดแถวและคอลัมน์ว่างท้ายตาราง */
function trim_(v) {
  const has = function (x) { return x !== '' && x !== null && x !== undefined; };
  let n = v.length, w = 0; while (n && !v[n - 1].some(has)) n--;
  for (let i = 0; i < n; i++) { let c = v[i].length; while (c > w && !has(v[i][c - 1])) c--; if (c > w) w = c; }
  return v.slice(0, n).map(function (r) { return r.slice(0, w); });
}
function fastSheet_(t, name, inItems, renamed) {
  const S = { t: t, name: name, v: null, lr: 0, lc: 0, loads: 0, meta: {}, ref: null };
  const isRef = function () { return S.ref === null ? (S.ref = !!(inItems() && name !== CONFIG.ITEMS_SHEET_NAME && name !== CONFIG.INVENTORY_SHEET_NAME)) : S.ref; };
  const dirty = function (k) { S.v = null; if (!/^(setValues?|setFormulas?(R1C1)?|clearContent|setNumberFormats?|setNote)$/.test(k)) S.meta = {}; _touch[name] = 1; if (isRef() && _refDel.indexOf(name) < 0) { _refDel.push(name); delete _refPut[refKey_(name)]; } };
  const load = function () {
    if (S.v) return true;
    if (FAST_BIG.indexOf(name) >= 0) return false;
    if (S.loads >= 6) return false;            // เขียนสลับอ่านหลายรอบ: กลับไปอ่านเฉพาะช่วงที่ขอ
    let v = null;
    if (_ref && isRef() && !_touch[name]) { const c = _ref[refKey_(name)]; if (c) { try { v = JSON.parse(c); } catch (e) { v = null; } } }
    if (!v) {
      const R = t.getMaxRows(), C = t.getMaxColumns();   // ขนาดตารางรู้ได้ทันที • getDataRange ต้องถาม Google เพิ่มอีกรอบ (ช้ากว่า 3-5 เท่า)
      v = byKey_(t, name, R, C) || trim_(R * C <= 150000 ? t.getRange(1, 1, R, C).getValues() : t.getDataRange().getValues()); S.loads++; _refSeen[name] = isRef();
      if (isRef() && !v.some(function (r) { return r.some(function (x) { return x instanceof Date; }); })) {
        const j = JSON.stringify(v); if (j.length < 30000) _refPut[refKey_(name)] = j;
      }
    }
    S.lr = v.length; S.lc = v.length ? v[0].length : 0;
    S.v = v;
    return true;
  };
  const meta = function (k) { return function () { return k in S.meta ? S.meta[k] : (S.meta[k] = t[k]()); }; };
  const cut = function (r, c, h, w) {
    const out = [];
    for (let i = r - 1; i < r - 1 + h; i++) {
      const a = i < S.v.length ? S.v[i].slice(c - 1, c - 1 + w) : [];
      while (a.length < w) a.push('');
      out.push(a);
    }
    return out;
  };
  const p = wrap_({
    getName: function () { return S.name; },
    getLastRow: function () { return load() ? S.lr : meta('getLastRow')(); },
    getLastColumn: function () { return load() ? S.lc : meta('getLastColumn')(); },
    getMaxRows: meta('getMaxRows'), getMaxColumns: meta('getMaxColumns'),
    getRange: function (r, c, h, w) {
      const A = rawArgs_(arguments);
      h = h === undefined ? 1 : h; w = w === undefined ? 1 : w;
      let nat = null; const N = function () { return nat || (nat = t.getRange.apply(t, A)); };
      if (!(typeof r === 'number' && typeof c === 'number' && r >= 1 && c >= 1 && h >= 1 && w >= 1)) N();   // ผิดรูปแบบ: ให้ Google ตรวจและแจ้งเหมือนเดิม
      else return wrap_({
        getValues: function () { return load() ? cut(r, c, h, w) : N().getValues(); },
        getValue: function () { return load() ? cut(r, c, 1, 1)[0][0] : N().getValue(); }
      }, N, dirty);
      return wrap_({}, N, dirty);
    },
    setName: function (n) { t.setName(n); dirty(); S.name = name = n; renamed(); return p; }
  }, function () { return t; }, dirty);
  _snaps.push(S); _rawOf.set(p, t);
  return p;
}

/* ข้อมูลล่าสุดที่ส่งกลับพร้อมผลบันทึก (ส่วนที่ไม่ได้เปลี่ยน เช่น ผู้ใช้ รอบตรวจนับ ไม่ส่งซ้ำ) */
function syncData_(s) {
  try {
    const names = json_(cache_().get(ck_('refs')), []) || [];
    _ref = names.length ? cache_().getAll(names.map(refKey_)) || {} : {};
  } catch (e) { _ref = {}; }
  return API.bootstrap.run({ _part: 1 }, s);
}

/* แจ้งเตือนหลังตอบผู้ใช้: เก็บคิวใน Script Properties แล้วหน้าเว็บสั่งส่งในคำขอถัดไป */
const NQ_ = 'V9_NQ_';
function notifyLater_(action, p, res, s) {
  const no = res && res.no; if (!no) return 0;
  const cfg = notifyCfg_();
  if (!CH_.some(function (c) { return chOn_(cfg, c); })) return 0;
  PropertiesService.getScriptProperties().setProperty(NQ_ + Utilities.getUuid().slice(0, 13), JSON.stringify({ t: Date.now(), a: action, k: str_(p.kind), d: { no: no, status: res.status || '' }, n: s.name }));
  return 1;
}
function notifyFlush_(age) {
  const P = PropertiesService.getScriptProperties(), lock = LockService.getScriptLock(), L = [];
  if (!lock.tryLock(8000)) return 0;
  try {
    const all = P.getProperties(), lim = Date.now() - (age || 0);
    Object.keys(all).forEach(function (k) {
      if (k.indexOf(NQ_) !== 0) return;
      const x = json_(all[k], null);
      if (x && x.t > lim && age) return;
      P.deleteProperty(k); if (x) L.push(x);
    });
  } finally { lock.releaseLock(); }
  L.sort(function (a, b) { return a.t - b.t; }).forEach(function (x) {
    if (Date.now() - x.t > 864e5) return;
    try { notifyAfter_(x.a, { kind: x.k }, x.d, { name: x.n, at: x.t }); } catch (e) { }
  });
  return L.length;
}

/* ไฟล์ชีตของ AppSheet มีแท็บสูตรขนาดใหญ่ บริการสเปรดชีตอาจหมดเวลาเป็นครั้งคราว — ลองใหม่เฉพาะงานที่ทำซ้ำได้ปลอดภัย */
function isTimeout_(e) { return /หมดเวลา|timed? ?out|Service (Spreadsheets|error)|บริการ.*(สเปรดชีต|ไม่พร้อม)|Internal error|ข้อผิดพลาดภายใน|try again|ลองอีกครั้ง/i.test(String((e && e.message) || e)); }
function retry_(fn, times) {
  times = times || 4;
  for (let i = 1; ; i++) {
    try { return fn(); } catch (e) {
      if (i >= times || !isTimeout_(e)) throw e;
      Utilities.sleep(1500 * i);
    }
  }
}
let _ss = null, _dss = null;
function ss_() { if (!_ss) _ss = retry_(function () { return SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID); }); return _fast ? fastBook_(_ss) : _ss; }
/* ไฟล์ข้อมูลของเว็บ (แยกจากไฟล์ของ AppSheet เพื่อไม่ให้การบันทึกของเว็บไปกระตุ้นสูตรขนาดใหญ่) */
function dss_() { const d = dssRaw_(); return _fast ? fastBook_(d) : d; }
function dssRaw_() {
  if (_dss) return _dss;
  const p = PropertiesService.getScriptProperties(), k = 'DATA_SS_' + CONFIG.SPREADSHEET_ID;
  const id = CONFIG.DATA_SPREADSHEET_ID || p.getProperty(k);
  if (id) { try { return (_dss = retry_(function () { return SpreadsheetApp.openById(id); })); } catch (e) { if (CONFIG.DATA_SPREADSHEET_ID) throw e; } }
  const lock = _inLock ? null : LockService.getScriptLock();
  if (lock) lock.waitLock(30000);
  try {
    const again = p.getProperty(k);
    if (again && again !== id) return (_dss = SpreadsheetApp.openById(again));
    let name = 'คลังยาอัจฉริยะ V9';
    try { name = DriveApp.getFileById(CONFIG.SPREADSHEET_ID).getName(); } catch (e) { }
    const ss = SpreadsheetApp.create(name + ' • ข้อมูลระบบเว็บ V9 (ห้ามลบ)');
    try { const par = DriveApp.getFileById(CONFIG.SPREADSHEET_ID).getParents(); if (par.hasNext()) DriveApp.getFileById(ss.getId()).moveTo(par.next()); } catch (e) { }
    p.setProperty(k, ss.getId());
    return (_dss = ss);
  } finally { if (lock) lock.releaseLock(); }
}
function sh_(name, mustExist) {
  const s = ss_().getSheetByName(name);
  if (!s && mustExist !== false) throw err_('ไม่พบแท็บ "' + name + '" ในชีต');
  return s;
}
function err_(msg, code) { const e = new Error(msg); e.code = code || ''; return e; }
function str_(v) {
  if (v == null) return '';
  if (typeof v === 'number' && isFinite(v) && Math.abs(v) >= 1e15) return v.toFixed(0);
  return String(v).trim();
}
function num_(v) {
  if (v === '' || v == null) return 0;
  if (typeof v === 'number') return isFinite(v) ? v : 0;
  const n = Number(String(v).replace(/[,\s฿]/g, ''));
  return isFinite(n) ? n : 0;
}
function numOrBlank_(v) { return (v === '' || v == null) ? '' : num_(v); }
function normH_(s) { return String(s == null ? '' : s).trim().toLowerCase().replace(/\s+/g, ' '); }
/* ล็อกการเขียน + จองเลขที่เอกสาร: nextSeq_ ในล็อกจะ "จอง" เลขไว้ก่อน
 * บันทึกสำเร็จ → ยืนยันเลข • ล้มเหลวก่อนเขียนข้อมูล → คืนเลข (เลขไม่ข้าม) • ล้มเหลวหลังเขียนแล้ว → ยืนยันเลขกันเลขซ้ำ */
let _inLock = false, _wrote = false, _seqPend = null;
function withLock_(fn) {
  if (_inLock) return fn();
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) throw err_('ระบบกำลังบันทึกข้อมูลของผู้ใช้อื่น กรุณาลองใหม่อีกครั้ง');
  _inLock = true; _wrote = false; _seqPend = {}; if (_fast) snapClear_();
  let done = false;
  try { const r = fn(); done = true; return r; }
  finally {
    try { if (done || _wrote) seqCommit_(); }
    finally {
      const w = _wrote || Object.keys(_touch).length > 0;
      _inLock = false; _wrote = false; _seqPend = null;
      try { if (w) SpreadsheetApp.flush(); } finally { lock.releaseLock(); }   // ลงชีตจริงก่อน แล้วจึงให้คนถัดไปบันทึก
    }
  }
}
function tz_() { return Session.getScriptTimeZone() || 'Asia/Bangkok'; }
function fixDate_(d) {
  if (!(d instanceof Date) || isNaN(d.getTime())) return null;
  const y = d.getFullYear();
  if (y > 2400) { const x = new Date(d.getTime()); x.setFullYear(y - 543); return x; }
  return d;
}
/* แปลงค่าวันที่จากชีต (Date หรือข้อความแบบ M/D/YYYY H:mm:ss ของ AppSheet) เป็นมิลลิวินาที */
function toMs_(v) {
  if (v === '' || v == null) return null;
  if (v instanceof Date) { const d = fixDate_(v); return d ? d.getTime() : null; }
  if (typeof v === 'number') return v > 1e11 ? v : null;
  const s = String(v).trim();
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s](\d{1,2}):(\d{2})(?::(\d{2}))?)?/.exec(s);
  if (m) {
    let y = +m[1]; if (y > 2400) y -= 543;
    return new Date(y, +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0)).getTime();
  }
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[\s,:]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/.exec(s);
  if (m) {
    let a = +m[1], b = +m[2], y = +m[3];
    if (y > 2400) y -= 543;
    let mo = a, da = b;              // AppSheet (en-US) = เดือน/วัน/ปี
    if (a > 12 && b <= 12) { mo = b; da = a; }
    return new Date(y, mo - 1, da, +(m[4] || 0), +(m[5] || 0), +(m[6] || 0)).getTime();
  }
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d.getTime();
}
function parseLooseDate_(v) { return v instanceof Date ? toMs_(v) : ENG_looseDate(v); }
function parseExpText_(v) { return v instanceof Date ? toMs_(v) : ENG_expText(v); }
function fmt_(d, f) { return Utilities.formatDate(d, tz_(), f); }
/* ---------- 🕒 เขตเวลาของชีต ----------
 * ชีตที่สร้างจากแอปต้นแบบมักตั้งเขตเวลาเป็น America/Los_Angeles ทั้งที่ตัวเลขที่ AppSheet เขียนเป็นเวลาไทย
 * Apps Script จึงอ่านช้าไป 14–15 ชม. (วันที่เลื่อน ข้ามเดือน ข้ามปีงบ) • แก้โดยตั้งเขตเวลาของชีตให้ตรงกับสคริปต์
 * ตัวเลขที่เห็นในชีตไม่เปลี่ยน ยกเว้นช่องที่เว็บเป็นผู้เขียน ซึ่งเขียนกลับให้เป็นเวลาไทย */
function isDate_(v) { return Object.prototype.toString.call(v) === '[object Date]' && !isNaN(v.getTime()); }
function bookTz_(ss) { return str_(ss.getSpreadsheetTimeZone()) || tz_(); }
function tzInfo_() { const a = bookTz_(ss_()), b = tz_(); return { sheet: a, script: b, ok: a === b }; }
/* วันเวลาที่เป็นตัวเลขเดียวกับที่เห็นในชีตของเขตเวลา from */
function wallDate_(v, from) {
  const m = Utilities.formatDate(v, from, 'yyyy|MM|dd|HH|mm|ss|SSS').split('|').map(Number);
  return new Date(m[0], m[1] - 1, m[2], m[3], m[4], m[5], m[6]);
}
/* ช่องวันที่ใดเว็บเป็นผู้เขียน (เวลาที่อ่านได้ถูกอยู่แล้ว)
 * • DateTime: แถวที่ Source = WEB หรือแถวที่เคยแก้วันที่จากหน้าเว็บ (ดูจากบันทึกการใช้งาน)
 * • วันหมดอายุ ฯลฯ: เว็บเขียนเป็นเที่ยงคืนเวลาไทยเสมอ ส่วนแอปเขียนเป็นเที่ยงคืนตามเขตเวลาของชีต */
function webCells_(H) {
  const cs = H.c('Source'), ci = H.c('Inventory ID'), cd = H.c('DateTime'), E = {};
  if (cd) {
    try {
      const L = waSheet_(WA.LOG), n = L.getLastRow() - 1;
      if (n > 0) L.getRange(2, 3, n, 2).getValues().forEach(function (r) {
        if (str_(r[0]) !== 'tx.edit') return;
        const d = json_(r[1], null); if (d && d.id && d.after && d.after.dt) E[d.id] = Number(d.after.dt);
      });
    } catch (e) { }
  }
  return function (row, j, v) {
    if (j === cd - 1) return (!!cs && str_(row[cs - 1]) === 'WEB') || Math.abs(v.getTime() - (E[str_(row[ci - 1])] || 0)) < 1500;
    return v.getHours() === 0 && v.getMinutes() === 0 && v.getSeconds() === 0;
  };
}
/* ตัวแปลงแถวที่อ่านจากไฟล์ซึ่งตั้งเขตเวลาต่างจากไฟล์ปลายทาง (null = เขตเวลาเดียวกัน) */
function tzConv_(src, dst, H) {
  const from = bookTz_(src); if (from === bookTz_(dst)) return null;
  const seen = {}, web = webCells_(H);
  return function (row) {
    return row.map(function (v, j) { if (!isDate_(v) || web(row, j, v)) return v; const k = v.getTime(); return seen[k] || (seen[k] = wallDate_(v, from)); });
  };
}
/* ช่องวันที่ที่เว็บเขียนไว้ (ไม่รวมคอลัมน์ที่ชีตคำนวณเอง) — อ่านก่อนเปลี่ยนเขตเวลา แล้วเขียนกลับหลังเปลี่ยน */
function webDates_(sh) {
  const H = hdr_(sh), ci = H.c('Inventory ID'), lr = sh.getLastRow(), out = []; if (!ci || lr < 2) return out;
  const skip = computedCols_(sh, H.n), R = sh.getRange(2, 1, lr - 1, H.n), V = R.getValues(), F = R.getFormulas(), web = webCells_(H);
  V.forEach(function (r, i) { r.forEach(function (v, j) { if (isDate_(v) && !skip[j] && !F[i][j] && str_(r[ci - 1]) && web(r, j, v)) out.push({ id: str_(r[ci - 1]), r: i + 2, c: j + 1, v: v }); }); });
  return out;
}
function putDates_(sh, L) {   // หาแถวจากรหัสอีกครั้ง เผื่อมีผู้เพิ่ม/ลบแถวจากแอประหว่างนี้
  if (!L.length) return 0;
  const H = hdr_(sh), ci = H.c('Inventory ID'), at = {}; let n = 0;
  sh.getRange(2, ci, sh.getLastRow() - 1, 1).getValues().forEach(function (r, i) { at[str_(r[0])] = i + 2; });
  L.forEach(function (x) { if (at[x.id]) { sh.getRange(at[x.id], x.c).setValue(val_(x.v)); n++; } });
  return n;
}
function fixSheetTz_(ss, inv) {
  const from = bookTz_(ss), to = tz_(); if (from === to) return { from: from, to: to, changed: false, web: 0 };
  const L = inv ? webDates_(inv) : [];
  ss.setSpreadsheetTimeZone(to); SpreadsheetApp.flush();
  putDates_(inv, L); SpreadsheetApp.flush();
  return { from: from, to: to, changed: true, web: L.length };
}
/* ปิดยอดใหม่เฉพาะปีที่ยอดเปลี่ยน (all = ทุกปีที่เคยปิด) */
function fyRedo_(by, all) {
  const out = [];
  Object.keys(fyCfg_().closed).sort().forEach(function (k) {
    const old = fyCfg_().closed[k];
    if (all || fySnap_(Number(k)).sum.sig !== old.sig) { const x = fyClose_(Number(k), by, false); out.push({ fy: Number(k), was: old.value, now: x.value, pdfErr: x.pdfErr }); }
  });
  return out;
}
/* ---------- 🔤 เขียนข้อความให้เป็นข้อความ ----------
 * Google Sheets แปลงข้อความเองเหมือนพิมพ์ในช่อง เช่น Lot 0310410 → 310410, 14 Nov 2024 → วันที่, =… → สูตร
 * ใส่ ' นำหน้า (ไม่แสดงในช่อง และอ่านกลับไม่มี ') เพื่อให้เก็บตรงตามที่กรอก */
function val_(v) { return typeof v === 'string' && v && (/\d/.test(v) || /^\s*[=+\-'@.]/.test(v) || /^\s*(true|false)\s*$/i.test(v)) ? "'" + v : v; }
function vals_(rows) { return rows.map(function (r) { return r.map(val_); }); }
/* เขียนทีละช่องตามชื่อคอลัมน์ โดยไม่แตะคอลัมน์ที่ชีตคำนวณเอง (เขียนทับแล้วสูตรทั้งคอลัมน์จะเป็น #REF!) */
function cellSetter_(sh, H) {
  const skip = computedCols_(sh, H.n);
  return function (r, k, v) { const c = H.c(k); if (c && !skip[c - 1]) sh.getRange(r, c).setValue(val_(v)); };
}
function hhmmss_() { return fmt_(new Date(), 'HHmmss'); }
function newInvId_(used) {
  for (let i = 0; i < 50; i++) {
    const id = Utilities.getUuid().replace(/-/g, '').slice(0, 8);
    if (!used || !used[id]) { if (used) used[id] = 1; return id; }
  }
  throw err_('สร้างรหัสรายการไม่สำเร็จ');
}
function sha_(s) {
  const b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8);
  return b.map(function (x) { return ((x + 256) % 256).toString(16).padStart(2, '0'); }).join('');
}
function json_(s, def) { try { return s ? JSON.parse(s) : def; } catch (e) { return def; } }
function log_(user, action, detail) {
  try {
    const sh = waSheet_(WA.LOG);
    let d = typeof detail === 'string' ? detail : JSON.stringify(detail || '');
    if (d.length > 45000) d = d.slice(0, 45000) + '…';
    sh.appendRow(vals_([[new Date(), user || '', action, d]])[0]);
  } catch (e) { /* ไม่ให้การบันทึก log ทำให้งานหลักล้ม */ }
}
const TH_MONTH = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];

/* =====================================================================
 * Sheet IO
 * ===================================================================== */
function hdr_(sh) {
  const lc = Math.max(1, sh.getLastColumn());
  const names = sh.getRange(1, 1, 1, lc).getValues()[0].map(function (x) { return String(x == null ? '' : x).trim(); });
  let n = names.length; while (n > 1 && !names[n - 1]) n--;
  const map = {}, exact = {};
  for (let i = 0; i < n; i++) {
    const k = normH_(names[i]); if (!k) continue;
    (map[k] = map[k] || []).push(i + 1);
    const e = names[i].replace(/\s+/g, ' '); (exact[e] = exact[e] || []).push(i + 1);
  }
  // หัวคอลัมน์รหัสยาถูกพิมพ์เกิน (เช่น "Item IDmm"): ใช้คอลัมน์แรกเป็นรหัสยา โดยไม่แก้หัวคอลัมน์ เพราะแอป AppSheet อาจผูกกับชื่อนั้นอยู่
  if (sh.getName() === CONFIG.ITEMS_SHEET_NAME && !exact['Item ID'] && !map[normH_('Item ID')] && /^item\s*id/i.test(names[0] || '')) { exact['Item ID'] = [1]; map[normH_('Item ID')] = [1]; }
  return {
    names: names.slice(0, n), n: n,
    // ชื่อตรงตัว (แยกตัวพิมพ์เล็ก-ใหญ่ เช่น "Month KeyIn" กับ "MONTH KeyIn") ก่อน แล้วจึงเทียบแบบไม่สนตัวพิมพ์
    c: function (name, nth) { const a = exact[String(name).trim().replace(/\s+/g, ' ')] || map[normH_(name)]; return a ? (a[nth || 0] || 0) : 0; }
  };
}
function lastKeyRow_(sh, col) {
  const lr = sh.getLastRow();
  if (lr < 2 || !col) return Math.max(lr, 1);
  const v = sh.getRange(2, col, lr - 1, 1).getValues();
  for (let i = v.length - 1; i >= 0; i--) if (v[i][0] !== '' && v[i][0] != null) return i + 2;
  return 1;
}
function readAll_(sh, keyName) {
  return retry_(function () {
    const H = hdr_(sh);
    const last = lastKeyRow_(sh, H.c(keyName));
    const rows = last > 1 ? sh.getRange(2, 1, last - 1, H.n).getValues() : [];
    return { H: H, rows: rows, last: last };
  });
}
/* คอลัมน์ที่ชีตคำนวณเอง (หัวคอลัมน์เป็นสูตร หรือแถว 2 เป็น ARRAYFORMULA) — เว็บจะไม่เขียนทับ */
function computedCols_(sh, nc) {
  const out = new Array(nc).fill(false);
  try {
    const F = sh.getRange(1, 1, sh.getLastRow() >= 2 ? 2 : 1, nc).getFormulas(), h = F[0], r2 = F[1] || [];
    for (let c = 0; c < nc; c++) {
      if (h[c]) out[c] = true;
      else if (r2[c] && /ARRAYFORMULA|BYROW|MAP\(|QUERY\(|FILTER\(/i.test(r2[c])) out[c] = true;
    }
  } catch (e) { }
  return out;
}
/* เพิ่มแถวต่อท้ายแถวข้อมูลสุดท้าย (ดูจากคอลัมน์คีย์)
 * - ไม่เขียนทับคอลัมน์ที่ชีตคำนวณเอง
 * - ถ้าแถวก่อนหน้ามีสูตรรายแถว จะคัดลอกสูตรนั้นลงมาแทนค่า */
function appendRows_(sh, keyCol, rows, _try) {
  if (!rows.length) return 0;
  _wrote = true; snapDrop_(sh);   // แอป AppSheet อาจเพิ่มแถวไปแล้วระหว่างนี้
  const last = lastKeyRow_(sh, keyCol), start = last + 1, n = rows.length, nc = rows[0].length;
  const maxR = sh.getMaxRows();
  if (start + n - 1 > maxR) sh.insertRowsAfter(maxR, start + n - 1 - maxR);
  const maxC = sh.getMaxColumns();
  if (nc > maxC) sh.insertColumnsAfter(maxC, nc - maxC);
  const skip = computedCols_(sh, nc);
  const near = last >= 2 ? sh.getRange(last, 1, n + 1, nc).getFormulasR1C1() : null;   // แถวสุดท้าย + แถวที่จะเขียน
  let tpl = near ? near[0] : [];
  if (last < 2) {   // ชีตว่าง (เช่น หลังล้างข้อมูล) ที่เก็บสูตรรายแถวไว้ในแถว 2 — ใช้แถว 2 เป็นต้นแบบ
    const f2 = sh.getRange(2, 1, 1, nc).getFormulasR1C1()[0];
    if (f2.some(function (x) { return x; })) tpl = f2;
  }
  const tgt = near ? near.slice(1) : sh.getRange(start, 1, n, nc).getFormulas();
  if ((_try || 0) < 4 && start + n - 1 <= maxR && raw_(sh).getRange(start, keyCol, n, 1).getValues().some(function (r) { return r[0] !== '' && r[0] != null; })) return appendRows_(sh, keyCol, rows, (_try || 0) + 1);   // มีแถวใหม่จากแอป: ขยับไปต่อท้าย
  const colT = []; for (let c = 0; c < nc; c++) colT.push(skip[c] ? 's' : (tpl[c] && !/ARRAYFORMULA/i.test(tpl[c])) ? 'f' : 'v');
  if (colT.every(function (t) { return t === 'v'; }) && !tgt.some(function (r) { return r.some(function (x) { return !!x; }); })) { sh.getRange(start, 1, n, nc).setValues(vals_(rows)); return start; }
  /* แถวที่ปลายทางมีสูตรอยู่แล้วในคอลัมน์ค่า ต้องเขียนทีละแถวเพื่อไม่ทับสูตร — แถวอื่นเขียนเป็นก้อนตามช่วงคอลัมน์ (เร็วแม้หลายพันแถว) */
  const dirty = function (i) { for (let c = 0; c < nc; c++) if (colT[c] === 'v' && tgt[i][c]) return true; return false; };
  const block = function (i0, i1) {
    const cnt = i1 - i0;
    for (let c = 0; c < nc;) {
      const t = colT[c]; let e = c; while (e < nc && colT[e] === t) e++;
      if (t === 'v') sh.getRange(start + i0, c + 1, cnt, e - c).setValues(vals_(rows.slice(i0, i1).map(function (r) { return r.slice(c, e); })));
      else if (t === 'f') { const f = tpl.slice(c, e); sh.getRange(start + i0, c + 1, cnt, e - c).setFormulasR1C1(Array.from({ length: cnt }, function () { return f; })); }
      c = e;
    }
  };
  const one = function (i) {
    const typeOf = function (c) { return colT[c] === 'v' && tgt[i][c] ? 's' : colT[c]; };
    for (let c = 0; c < nc;) {
      const t = typeOf(c); let e = c; while (e < nc && typeOf(e) === t) e++;
      if (t === 'v') sh.getRange(start + i, c + 1, 1, e - c).setValues(vals_([rows[i].slice(c, e)]));
      else if (t === 'f') sh.getRange(start + i, c + 1, 1, e - c).setFormulasR1C1([tpl.slice(c, e)]);
      c = e;
    }
  };
  for (let i = 0; i < n;) {
    if (dirty(i)) { one(i); i++; continue; }
    let j = i; while (j < n && !dirty(j)) j++;
    block(i, j); i = j;
  }
  return start;
}
/* เขียน 1 แถวต่อท้ายแท็บของเว็บ (ขยายจำนวนแถวของชีตให้อัตโนมัติ) */
function putRow_(sh, row) {
  _wrote = true;
  const r = lastKeyRow_(sh, 1) + 1, maxR = sh.getMaxRows();
  if (r > maxR) sh.insertRowsAfter(maxR, Math.max(50, r - maxR));
  sh.getRange(r, 1, 1, row.length).setValues(vals_([row]));
  return r;
}
function findRow_(sh, col, key) {
  const lr = sh.getLastRow(); if (lr < 2) return 0;
  const v = sh.getRange(2, col, lr - 1, 1).getValues();
  const k = String(key);
  for (let i = 0; i < v.length; i++) if (str_(v[i][0]) === k) return i + 2;
  return 0;
}
function deleteRowsByKeys_(sh, col, keys) {
  const set = {}; keys.forEach(function (k) { set[String(k)] = 1; });
  const lr = sh.getLastRow(); if (lr < 2) return [];
  const H = hdr_(sh);
  const all = sh.getRange(2, 1, lr - 1, H.n).getValues();
  const hit = [];
  for (let i = 0; i < all.length; i++) if (set[str_(all[i][col - 1])]) hit.push(i + 2);
  const removed = hit.map(function (r) { return all[r - 2].map(function (x) { return x instanceof Date ? x.getTime() : x; }); });
  for (let i = hit.length - 1; i >= 0;) {
    let j = i; while (j > 0 && hit[j - 1] === hit[j] - 1) j--;
    sh.deleteRows(hit[j], hit[i] - hit[j] + 1);
    i = j - 1;
  }
  return removed;
}
const _wa = {};
function waSheet_(def) {
  if (_wa[def.name]) return _wa[def.name];
  return (_wa[def.name] = retry_(function () {
    const D = dss_();
    let s = D.getSheetByName(def.name);
    if (!s) {
      const all = D.getSheets();   // ไฟล์ใหม่มีแผ่นงานว่าง 1 แผ่น — ใช้แผ่นนั้นแทนการสร้างเพิ่ม
      if (all.length === 1 && all[0].getLastRow() === 0 && !/^V9_/.test(all[0].getName())) { s = all[0]; s.setName(def.name); }
      else s = D.insertSheet(def.name);
    } else if ((_fast && def.name === WA.LOG.name) || str_(s.getRange(1, 1).getValue()) === def.head[0]) return s;
    const n = def.head.length, maxC = s.getMaxColumns();
    if (n > maxC) s.insertColumnsAfter(maxC, n - maxC);
    s.getRange(1, 1, 1, n).setValues(vals_([def.head]));
    s.setFrozenRows(1);
    return s;
  }));
}
function ensureCols_(sh, extra) {
  const H = hdr_(sh);
  const miss = extra.filter(function (x) { return !H.c(x); });
  if (!miss.length) return false;
  const start = H.n + 1, maxC = sh.getMaxColumns();
  if (start + miss.length - 1 > maxC) sh.insertColumnsAfter(maxC, start + miss.length - 1 - maxC);
  sh.getRange(1, start, 1, miss.length).setValues(vals_([miss]));
  return true;
}
/* เตรียมโครงสร้าง: ทำทีละขั้น ทำซ้ำได้ (ขั้นที่ทำแล้วจะข้าม) และลองใหม่เมื่อบริการสเปรดชีตหมดเวลา */
function ensureSchema_() {
  const p = PropertiesService.getScriptProperties();
  const key = 'SCHEMA_' + CONFIG.SPREADSHEET_ID;
  const D = dss_();
  if (p.getProperty(key) === VERSION && D.getSheetByName(WA.SETTINGS.name)) return;
  withLock_(function () {
    retry_(function () { ensureCols_(sh_(CONFIG.ITEMS_SHEET_NAME), ITEM_EXTRA); });
    retry_(function () { ensureCols_(sh_(CONFIG.INVENTORY_SHEET_NAME), INV_EXTRA); });
    Object.keys(WA).forEach(function (k) { waSheet_(WA[k]); });
    migrateWebTabs_();
    retry_(seedSettings_);
    try { fundSheet_(true); } catch (e) { }   // 9.8 แท็บ Fund (แหล่งงบประมาณ) ให้แอป AppSheet ใช้รายการเดียวกัน
  });
  p.setProperty(key, VERSION);
}
/* รุ่นก่อนเก็บแท็บ V9_ ไว้ในไฟล์ของ AppSheet — ย้ายข้อมูลที่มีมาไว้ในไฟล์ข้อมูลของเว็บ (ไม่ลบของเดิม) */
function migrateWebTabs_() {
  Object.keys(WA).forEach(function (k) {
    const def = WA[k];
    try {
      const old = ss_().getSheetByName(def.name); if (!old || old.getLastRow() < 2) return;
      const s = waSheet_(def); if (s.getLastRow() > 1) return;
      const n = def.head.length, rows = old.getRange(2, 1, old.getLastRow() - 1, Math.min(n, old.getLastColumn())).getValues();
      if (rows.length + 1 > s.getMaxRows()) s.insertRowsAfter(s.getMaxRows(), rows.length + 1 - s.getMaxRows());
      s.getRange(2, 1, rows.length, rows[0].length).setValues(vals_(rows));
    } catch (e) { }
  });
}
/* =====================================================================
 * Settings
 * ===================================================================== */
function defaultSettings_() {
  const sg = REPORT_DEFAULTS.signers;
  return {
    org: JSON.parse(JSON.stringify(REPORT_DEFAULTS.org)),
    signers: JSON.parse(JSON.stringify(sg)),
    committee: JSON.parse(JSON.stringify(REPORT_DEFAULTS.committee)),
    docSigners: {
      officer: { name: '', pos: 'เจ้าหน้าที่ผู้รับผิดชอบคลังยา' },
      director: { name: sg[1].name, pos: sg[1].pos },
      inspector: { name: '', pos: 'ผู้ตรวจรับพัสดุ' }
    },
    reasons: {
      in: ['รับยา(จากโรงพยาบาล)', 'รับซื้อ/จัดซื้อ', 'รับโอนจากหน่วยงานอื่น', 'รับบริจาค', 'ยอดยกมา'],
      out: ['จ่ายยา(ภายในสถานบริการ)', 'จ่ายให้หน่วยบริการ/ชุมชน', 'โอน/คืนให้โรงพยาบาล']
    },
    reasonKeys: {},
    supplier: REPORT_DEFAULTS.supplier,
    funds: ['รับจากโรงพยาบาลแม่ข่าย (CUP)', 'เงินบำรุง', 'เงินอุดหนุน อบจ.', 'เงินกองทุนหลักประกันสุขภาพ', 'รับบริจาค', 'อื่น ๆ'],
    depts: ['ห้องจ่ายยา', 'งานบริการ/รักษาพยาบาล', 'งานส่งเสริมสุขภาพ (ANC/EPI)', 'งานป้องกันควบคุมโรค', 'งานทันตสาธารณสุข', 'งานแพทย์แผนไทย', 'งานชุมชน/อสม.', 'หน่วยบริการเคลื่อนที่'],
    doc: { prefixR: 'รย.', prefixI: 'จย.', prefixQ: 'บย.', prefixL: 'ยม.', prefixD: 'จน.', prefixC: 'ตน.', prefixN: 'สข.', reset: 'fiscal', requireApproval: false, allowNegative: false, updatePrice: true },
    code: { prefix: '2902' },
    alert: { nearDays: 30, warnDays: 90, watchDays: 180, idleDays: 180 },
    minmax: { window: 180, maxDays: 390, minRatio: 0.25 },
    label: { type: 'both', content: 'id', size: '50x30', w: 50, h: 30, layout: 'a4', copies: 1, skip: 0, org: true, name: true, price: false, unit: false, cat: false, exp: false },
    adminName: 'ผู้ดูแลระบบ',
    appsheetApp: '',
    sigDate: '',   // 9.8.3 วันที่ใต้ลายเซ็นในใบรับ / ใบเบิก-จ่าย / หลักฐานการยืม: '' = ตามเวลาที่บันทึกในระบบ (เดิม) • blank = เว้นว่างให้เขียนเอง • doc = ใช้วันที่ของเอกสาร
    // 9.2 ระบบเตือนความปลอดภัย: ไม่ตัดจ่ายจาก Lot หมดอายุ • เตือนจำนวนผิดปกติ (เท่าของค่าเฉลี่ย) • ยากลุ่มเสี่ยงต้องรับทราบข้อควรระวัง
    safety: { skipExpired: true, blockEmpty: true, qtyFactor: 3, highAlertCats: null, ackHighAlert: true }   // 9.4 blockEmpty = ห้ามจ่ายยาที่คงเหลือ 0 / มีแต่ Lot หมดอายุ
  };
}
const SIG_DATE_MODES = ['', 'blank', 'doc'];   // 9.8.3
const SETTING_KEYS = ['org', 'signers', 'committee', 'docSigners', 'reasons', 'reasonKeys', 'supplier', 'funds', 'depts', 'doc', 'code', 'alert', 'minmax', 'label', 'adminName', 'appsheetApp', 'lastBackup', 'folderId', 'people', 'safety', 'listHide', 'pickLists', 'sigDate'];
const MERGE_KEYS = ['org', 'docSigners', 'doc', 'code', 'alert', 'minmax', 'label', 'reasons', 'safety'];
function readSettingsRaw_() {
  const sh = waSheet_(WA.SETTINGS);
  const lr = sh.getLastRow();
  const out = {};
  if (lr < 2) return out;
  sh.getRange(2, 1, lr - 1, 2).getValues().forEach(function (r) { if (r[0]) out[String(r[0])] = r[1]; });
  return out;
}
let _settings = null;
function settings_() {
  if (_settings) return _settings;
  const def = defaultSettings_(), raw = readSettingsRaw_();
  const s = def;
  SETTING_KEYS.forEach(function (k) {
    if (raw[k] === undefined || raw[k] === '') return;
    const v = json_(raw[k], undefined);
    if (v === undefined) return;
    if (MERGE_KEYS.indexOf(k) >= 0 && v && typeof v === 'object' && !Array.isArray(v)) s[k] = Object.assign({}, def[k], v);
    else s[k] = v;
  });
  return (_settings = s);
}
function putSetting_(key, value) {
  const sh = waSheet_(WA.SETTINGS);
  const v = typeof value === 'string' && key.indexOf('seq:') === 0 ? value : JSON.stringify(value);
  const r = findRow_(sh, 1, key);
  if (r) sh.getRange(r, 2, 1, 2).setValues(vals_([[v, new Date()]]));
  else sh.appendRow(vals_([[key, v, new Date()]])[0]);
  _settings = null; _fyc = null;
}
function seedSettings_() {
  const sh = waSheet_(WA.SETTINGS);
  if (sh.getLastRow() > 1) return;
  const d = defaultSettings_();
  try {   // ชื่อผู้ปฏิบัติงานที่บันทึกบ่อยที่สุด = เจ้าหน้าที่คลังยา, ชื่อ/อำเภอจาก Items
    const T = readAll_(sh_(CONFIG.INVENTORY_SHEET_NAME), 'Inventory ID'), c = T.H.c('employee'), cnt = {};
    if (c) T.rows.forEach(function (r) { const n = str_(r[c - 1]); if (n) cnt[n] = (cnt[n] || 0) + 1; });
    const top = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; })[0];
    if (top) d.docSigners.officer.name = top.replace(/\s+/g, ' ');
    const cat = reasonCatalog_(txData_());   // เหตุผลรับ-จ่ายที่แอป AppSheet ใช้อยู่จริง
    const ins = cat.filter(function (x) { return x.io === 'in' && !x.sys; }).map(function (x) { return x.name; });
    const outs = cat.filter(function (x) { return x.io === 'out' && !x.sys; }).map(function (x) { return x.name; });
    if (ins.length) d.reasons.in = ins;
    if (outs.length) d.reasons.out = outs;
    const I = readAll_(sh_(CONFIG.ITEMS_SHEET_NAME), 'Item ID');
    if (I.rows.length) {
      const r = I.rows[0], g = function (k) { const x = I.H.c(k); return x ? str_(r[x - 1]) : ''; };
      if (g('Hospital Name')) d.org.name = g('Hospital Name');
      if (g('Hospital Amphor')) d.org.amphoe = g('Hospital Amphor');
      if (g('Hospital Province')) d.org.province = g('Hospital Province');
    }
  } catch (e) { }
  const rows = ['org', 'signers', 'committee', 'docSigners', 'reasons', 'supplier', 'doc', 'code', 'alert', 'minmax', 'funds', 'depts', 'label'].map(function (k) { return [k, JSON.stringify(d[k]), new Date()]; });
  sh.getRange(2, 1, rows.length, 3).setValues(vals_(rows));
  _settings = null;
}
function nextSeq_(type, dtMs) {
  const s = settings_();
  const d = new Date(dtMs || Date.now());
  const yBE = s.doc.reset === 'calendar' ? d.getFullYear() + 543 : ENG_fy(d.getTime());
  const key = 'seq:' + type + ':' + yBE;
  const n = (_seqPend && key in _seqPend ? _seqPend[key] : (Number(readSettingsRaw_()[key]) || 0)) + 1;
  if (_seqPend) _seqPend[key] = n;   // ในล็อก: จองไว้ก่อน ยืนยันเมื่อบันทึกสำเร็จ (withLock_)
  else putSetting_(key, String(n));
  const pre = s.doc['prefix' + type] || (type + '.');
  return pre + String(yBE).slice(-2) + '/' + String(n).padStart(4, '0');
}
function seqCommit_() {
  const p = _seqPend; if (!p) return;
  _seqPend = {};
  Object.keys(p).forEach(function (k) { putSetting_(k, String(p[k])); });
}

/* =====================================================================
 * Auth & users
 * ===================================================================== */
function cache_() { return CacheService.getScriptCache(); }
function usersTable_() {
  const sh = waSheet_(WA.USERS);
  const lr = sh.getLastRow();
  const rows = lr > 1 ? sh.getRange(2, 1, lr - 1, WA.USERS.head.length).getValues() : [];
  return rows.map(function (r, i) {
    return { username: str_(r[0]), hash: str_(r[1]), salt: str_(r[2]), name: str_(r[3]), pos: str_(r[4]), role: str_(r[5]) || 'staff', dept: str_(r[6]), active: str_(r[7]) !== 'N', _r: i + 2 };
  }).filter(function (u) { return u.username; });
}
function login(username, password, remember) {
  try {
    ensureSchema_();
    username = str_(username); password = String(password == null ? '' : password);
    if (!username || !password) throw err_('กรุณากรอกชื่อผู้ใช้และรหัสผ่าน');
    let user = null;
    if (username.toLowerCase() === String(CONFIG.ADMIN_USERNAME).toLowerCase()) {
      if (!adminPwOk_(password)) { Utilities.sleep(600); throw err_('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง'); }
      user = { username: CONFIG.ADMIN_USERNAME, name: settings_().adminName || 'ผู้ดูแลระบบ', pos: 'ผู้ดูแลระบบ', role: 'admin', dept: '', ps: pwStamp_(CONFIG.ADMIN_USERNAME) };
    } else {
      const u = usersTable_().filter(function (x) { return x.username.toLowerCase() === username.toLowerCase(); })[0];
      if (!u || !u.active || sha_(u.salt + password) !== u.hash) {
        Utilities.sleep(600);
        throw err_('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง');
      }
      user = { username: u.username, name: u.name || u.username, pos: u.pos, role: u.role, dept: u.dept, ps: 'u' + u.hash.slice(0, 10) };
      try { waSheet_(WA.USERS).getRange(u._r, 10).setValue(val_(new Date())); } catch (e) { }
    }
    const token = Utilities.getUuid().replace(/-/g, '');
    user.cg = CONFIG.SPREADSHEET_ID;   // ผูกกับชีตที่เชื่อมต่ออยู่ ถ้าเปลี่ยนชีตจะตรวจสิทธิ์ใหม่
    user.ug = userGen_();             // รุ่นของรายชื่อผู้ใช้ — แก้/ลบผู้ใช้แล้วตรวจสิทธิ์ใหม่ทันที
    cache_().put('dv9_s_' + token, JSON.stringify(user), 21600);
    if (remember) {   // จำการเข้าสู่ระบบ 30 วัน (เก็บเฉพาะชื่อผู้ใช้ ตรวจสิทธิ์ใหม่ทุกครั้งที่กู้คืน)
      const P = PropertiesService.getScriptProperties();
      P.setProperty('dv9_r_' + token, JSON.stringify({ u: user.username, exp: Date.now() + 30 * 864e5, ps: user.ps }));
      pruneRemember_(P);
    }
    log_(user.name, 'login', user.username);
    return { ok: true, data: { token: token, user: userPublic_(user) } };
  } catch (e) { return { ok: false, error: String(e.message || e), code: e.code || '' }; }
}
function userPublic_(u) {
  const perms = ROLE_PERMS[u.role] || ROLE_PERMS.staff;
  const o = { username: u.username, name: u.name, pos: u.pos, role: u.role, roleName: ROLE_NAMES[u.role] || u.role, dept: u.dept, perms: perms };
  if (u.username === CONFIG.ADMIN_USERNAME) o.adminPw = adminPwInfo_();
  return o;
}
function auth_(token) {
  if (!token) throw err_('กรุณาเข้าสู่ระบบ', 'AUTH');
  const c = cache_(), k = 'dv9_s_' + token;
  let v = c.get(k);
  if (!v) {
    const P = PropertiesService.getScriptProperties(), r = json_(P.getProperty('dv9_r_' + token), null);
    let u = r && r.exp > Date.now() ? userByName_(r.u) : null;
    if (u && r.ps && r.ps !== u.ps) u = null;   // เปลี่ยน/รีเซ็ตรหัสผ่านแล้ว
    if (!u) { if (r) P.deleteProperty('dv9_r_' + token); throw err_('หมดเวลาการใช้งาน กรุณาเข้าสู่ระบบใหม่', 'AUTH'); }
    u.cg = CONFIG.SPREADSHEET_ID; u.ug = userGen_();
    v = JSON.stringify(u);
  }
  let o = JSON.parse(v);
  const ug = userGen_();
  if ((o.cg && o.cg !== CONFIG.SPREADSHEET_ID) || (o.ug || 0) !== ug) {   // เปลี่ยนชีต / แก้ไขผู้ใช้ — ตรวจสิทธิ์กับรายชื่อปัจจุบัน
    const u = userByName_(o.username);
    if (!u) { c.remove(k); throw err_('บัญชีนี้ถูกเปลี่ยนแปลงหรือยกเลิก กรุณาเข้าสู่ระบบใหม่', 'AUTH'); }
    if (o.ps && o.ps !== u.ps) { c.remove(k); throw err_('รหัสผ่านของบัญชีนี้ถูกเปลี่ยน กรุณาเข้าสู่ระบบใหม่', 'AUTH'); }
    u.cg = CONFIG.SPREADSHEET_ID; u.ug = ug; o = u; v = JSON.stringify(u);
  }
  c.put(k, v, 21600);   // ต่ออายุทุกครั้งที่ใช้งาน
  return o;
}
function userGen_() { try { return Number(PropertiesService.getScriptProperties().getProperty('V9_UGEN')) || 0; } catch (e) { return 0; } }
function bumpUserGen_() { try { PropertiesService.getScriptProperties().setProperty('V9_UGEN', String(userGen_() + 1)); } catch (e) { } }
function userByName_(username) {
  if (String(username).toLowerCase() === String(CONFIG.ADMIN_USERNAME).toLowerCase()) return { username: CONFIG.ADMIN_USERNAME, name: settings_().adminName || 'ผู้ดูแลระบบ', pos: 'ผู้ดูแลระบบ', role: 'admin', dept: '', ps: pwStamp_(CONFIG.ADMIN_USERNAME) };
  const u = usersTable_().filter(function (x) { return x.username === username && x.active; })[0];
  return u ? { username: u.username, name: u.name || u.username, pos: u.pos, role: u.role, dept: u.dept, ps: 'u' + u.hash.slice(0, 10) } : null;
}
/* ---------- รหัสผ่าน Admin: ตั้งจากหน้าเว็บ (เก็บ salt + SHA-256 ใน Script Properties) ไม่ได้ตั้ง = ใช้ CONFIG.ADMIN_PASSWORD ---------- */
function adminPw_() { const o = json_(PropertiesService.getScriptProperties().getProperty(ADMIN_PW_KEY), null); return o && o.hash && o.salt ? o : null; }
function adminPwOk_(pw) { const o = adminPw_(); pw = String(pw == null ? '' : pw); return o ? sha_(o.salt + pw) === o.hash : pw === String(CONFIG.ADMIN_PASSWORD); }
function setAdminPw_(pw) { const salt = Utilities.getUuid().slice(0, 8); PropertiesService.getScriptProperties().setProperty(ADMIN_PW_KEY, JSON.stringify({ salt: salt, hash: sha_(salt + pw), at: Date.now() })); }
function adminPwInfo_() { const o = adminPw_(); return { custom: !!o, at: o ? o.at : 0, def: adminPwOk_(CONFIG.ADMIN_PASSWORD) }; }
/* ลายเซ็นรหัสผ่านที่ผูกกับการเข้าสู่ระบบ — เปลี่ยน/รีเซ็ตรหัสแล้วเครื่องอื่นที่ค้างอยู่ต้องเข้าใหม่ */
function pwStamp_(username) {
  if (String(username).toLowerCase() === String(CONFIG.ADMIN_USERNAME).toLowerCase()) { const o = adminPw_(); return o ? 'w' + o.hash.slice(0, 10) : 'c' + sha_('cfg:' + CONFIG.ADMIN_PASSWORD).slice(0, 10); }
  const u = usersTable_().filter(function (x) { return x.username === username; })[0];
  return u ? 'u' + u.hash.slice(0, 10) : '';
}
function dropRemember_(username, keepToken) {
  const P = PropertiesService.getScriptProperties(), all = P.getProperties(), un = String(username).toLowerCase();
  Object.keys(all).forEach(function (k) {
    if (k.indexOf('dv9_r_') !== 0 || k === 'dv9_r_' + keepToken) return;
    const r = json_(all[k], null);
    if (!r || String(r.u).toLowerCase() === un) P.deleteProperty(k);
  });
}
/* หลังเปลี่ยนรหัสผ่านของตัวเอง: เครื่องนี้ใช้งานต่อได้ เครื่องอื่นของบัญชีเดียวกันต้องเข้าสู่ระบบใหม่ */
function keepSession_(s, ps) {
  const P = PropertiesService.getScriptProperties();
  dropRemember_(s.username, _tok);
  bumpUserGen_();
  s.ps = ps; s.ug = userGen_(); s.cg = CONFIG.SPREADSHEET_ID;
  if (!_tok) return;
  cache_().put('dv9_s_' + _tok, JSON.stringify(s), 21600);
  const r = json_(P.getProperty('dv9_r_' + _tok), null);
  if (r) { r.ps = ps; P.setProperty('dv9_r_' + _tok, JSON.stringify(r)); }
}
function pruneRemember_(P) {
  const all = P.getProperties(), now = Date.now();
  Object.keys(all).forEach(function (k) { if (k.indexOf('dv9_r_') === 0) { const r = json_(all[k], null); if (!r || r.exp < now) P.deleteProperty(k); } });
}
function can_(sess, perm) {
  const p = ROLE_PERMS[sess.role] || ROLE_PERMS.staff;
  return p.indexOf('*') >= 0 || p.indexOf(perm) >= 0;
}

/* =====================================================================
 * API dispatcher — หน้าเว็บเรียกผ่าน google.script.run.api(token, action, payload)
 * ===================================================================== */
const API = {};
let _tok = null;   // token ของคำขอปัจจุบัน
function api(token, action, payload) {
  const fast = FAST_ACT.indexOf(action) >= 0, sync = fast && !!(payload && payload._sync);
  if (sync) { payload = Object.assign({}, payload); delete payload._sync; }
  if (fast) fastOn_();
  try {
    _tok = token || null;
    if (action === 'login') return loginBoot_(payload || {});
    if (action === 'logout') {
      if (token) { cache_().remove('dv9_s_' + token); PropertiesService.getScriptProperties().deleteProperty('dv9_r_' + token); }
      return { ok: true, data: true };
    }
    const def = API[action];
    if (!def) throw err_('ไม่รู้จักคำสั่ง: ' + action);
    const sess = auth_(token);
    if (def.perm && !can_(sess, def.perm)) throw err_('ไม่มีสิทธิ์ใช้งานส่วนนี้');
    _settings = null;
    const data = def.lock ? withLock_(function () { return def.run(payload || {}, sess); }) : def.run(payload || {}, sess);
    const out = { ok: true, data: data };
    if (def.notify) { try { if (sync) out.nt = notifyLater_(action, payload, data, sess) || undefined; else notifyAfter_(action, payload || {}, data, sess); } catch (x) { } }   // แจ้งเตือน (ไม่ให้กระทบงานหลัก)
    if (sync) { try { out.sync = syncData_(sess); } catch (x) { } }   // ส่งข้อมูลล่าสุดกลับในคำตอบเดียวกัน • พลาดก็ให้หน้าเว็บโหลดเอง
    return out;
  } catch (e) {
    return { ok: false, error: String(e && e.message || e), code: (e && e.code) || '' };
  } finally { if (fast) fastOff_(); }
}
/* เข้าสู่ระบบและรับข้อมูลทั้งหมดในคำขอเดียว */
function loginBoot_(p) {
  fastOn_();
  try {
    const r = login(p.u, p.p, !!p.r);
    if (r.ok) { try { _settings = null; r.data.boot = API.bootstrap.run({}, auth_(r.data.token)); } catch (e) { } }
    return r;
  } finally { fastOff_(); }
}
API.notifyRun = { run: function () { return { n: notifyFlush_(0) }; } };
API.me = { run: function (p, s) { return userPublic_(s); } };

/* =====================================================================
 * Data read
 * ===================================================================== */
const ITEM_COLS = {
  id: 'Item ID', name: 'Name', cat: 'category', unit: 'Unit', desc: 'Description', price: 'Price', image: 'Image', vendor: 'Vendor',
  minDose: 'minimum dose (mg/kg)', maxDose: 'maximum dose (mg/kg)', doseMl: 'Dose(mg/ml)', doseTab: 'Dose(mg/tab)',
  howto: 'How to use the drug', warning: 'Warning', ref: 'Reference',
  hcode: 'Hospital Code', hname: 'Hospital Name', hamp: 'Hospital Amphor', hprov: 'Hospital Province',
  min: 'Min Qty', max: 'Max Qty', loc: 'Location', active: 'Active', oldId: 'Old ID',
  doseUnit: 'Dose Unit', maxTime: 'Max Dose/Time (mg)', maxDay: 'Max Dose/Day (mg)', times: 'Times/Day', minAge: 'Min Age (yr)', ageTab: 'Dose by Age', doseBy: 'Dose Checked By'
};
function itemsData_() {
  const sh = sh_(CONFIG.ITEMS_SHEET_NAME);
  const T = readAll_(sh, 'Item ID'), H = T.H;
  const c = {}; Object.keys(ITEM_COLS).forEach(function (k) { c[k] = H.c(ITEM_COLS[k]); });
  const g = function (r, k) { return c[k] ? r[c[k] - 1] : ''; };
  const items = [];
  T.rows.forEach(function (r, i) {
    const id = str_(g(r, 'id')); if (!id) return;
    items.push({
      id: id, name: str_(g(r, 'name')), cat: str_(g(r, 'cat')), unit: str_(g(r, 'unit')), desc: str_(g(r, 'desc')), price: num_(g(r, 'price')),
      image: str_(g(r, 'image')), vendor: str_(g(r, 'vendor')),
      minDose: str_(g(r, 'minDose')), maxDose: str_(g(r, 'maxDose')), doseMl: str_(g(r, 'doseMl')), doseTab: str_(g(r, 'doseTab')),
      howto: str_(g(r, 'howto')), warning: str_(g(r, 'warning')), ref: str_(g(r, 'ref')),
      doseUnit: str_(g(r, 'doseUnit')), maxTime: str_(g(r, 'maxTime')), maxDay: str_(g(r, 'maxDay')), times: str_(g(r, 'times')), minAge: str_(g(r, 'minAge')), ageTab: str_(g(r, 'ageTab')), doseBy: str_(g(r, 'doseBy')),
      h: { code: str_(g(r, 'hcode')), name: str_(g(r, 'hname')), amp: str_(g(r, 'hamp')), prov: str_(g(r, 'hprov')) },
      min: numOrBlank_(g(r, 'min')), max: numOrBlank_(g(r, 'max')), loc: str_(g(r, 'loc')),
      active: ['n', 'no', 'false', 'ยกเลิก', 'ไม่ใช้'].indexOf(str_(g(r, 'active')).toLowerCase()) < 0,
      oldId: str_(g(r, 'oldId')), _r: i + 2
    });
  });
  return { items: items, H: H, sh: sh, rawCount: T.rows.length };
}
const TX_COLS = {
  id: 'Inventory ID', item: 'Item ID', dt: 'DateTime', amt: 'Amount', name: 'Name', cat: 'category', unit: 'Unit', price: 'price',
  exp: 'Exp.', user: 'employee', sig: 'signature', bname: 'Borrower name', rkey: 'receive-pay', reason: 'receive-pay-name', io: 'IN-OUT',
  lot: 'Lot No.', mfg: 'Mfg. Date', expTxt: 'Exp.Date', lotPic: 'Lot No. Pic', url: 'SetURL', pic: 'Pic_Signature',
  doc: 'Doc No', ft: 'From-To', rem: 'Remark', fund: 'Fund', src: 'Source', loan: 'Loan ID'
};
function txData_() {
  const sh = sh_(CONFIG.INVENTORY_SHEET_NAME);
  const T = readAll_(sh, 'Inventory ID'), H = T.H;
  const c = {}; Object.keys(TX_COLS).forEach(function (k) { c[k] = H.c(TX_COLS[k]); });
  const g = function (r, k) { return c[k] ? r[c[k] - 1] : ''; };
  const tx = [], reasons = {};
  T.rows.forEach(function (r, i) {
    const id = str_(g(r, 'id')), item = str_(g(r, 'item'));
    if (!id || !item) return;
    const io = str_(g(r, 'io')), amt = num_(g(r, 'amt'));
    const qty = /จ่าย/.test(io) ? -Math.abs(amt) : /รับ/.test(io) ? Math.abs(amt) : amt;
    const reason = str_(g(r, 'reason')), rkey = str_(g(r, 'rkey'));
    if (reason && rkey && !reasons[reason]) reasons[reason] = rkey;
    tx.push({
      id: id, item: item, dt: toMs_(g(r, 'dt')) || 0, qty: qty, price: num_(g(r, 'price')),
      name: str_(g(r, 'name')), unit: str_(g(r, 'unit')), cat: str_(g(r, 'cat')),
      exp: toMs_(g(r, 'exp')) || parseExpText_(g(r, 'expTxt')) || null,
      user: str_(g(r, 'user')), sig: str_(g(r, 'sig')), reason: reason, io: io,
      lot: str_(g(r, 'lot')), mfg: str_(g(r, 'mfg')), lotPic: str_(g(r, 'lotPic')), url: str_(g(r, 'url')) || str_(g(r, 'pic')),
      doc: str_(g(r, 'doc')), ft: str_(g(r, 'ft')) || str_(g(r, 'bname')), rem: str_(g(r, 'rem')), fund: str_(g(r, 'fund')), src: str_(g(r, 'src')), loan: str_(g(r, 'loan')),
      seq: i, _r: i + 2
    });
  });
  return { tx: tx, H: H, sh: sh, reasons: reasons, last: T.last };
}
function docsData_() {
  const sh = waSheet_(WA.DOCS);
  const lr = sh.getLastRow(), n = WA.DOCS.head.length;
  const rows = lr > 1 ? sh.getRange(2, 1, lr - 1, n).getValues() : [];
  return rows.filter(function (r) { return str_(r[0]); }).map(function (r) {
    const o = {}; WA.DOCS.head.forEach(function (h, j) { o[h] = r[j]; });
    return {
      no: str_(o.DocNo), type: str_(o.Type), status: str_(o.Status), dt: toMs_(o.DocDate), createdAt: toMs_(o.CreatedAt), createdBy: str_(o.CreatedBy),
      requester: str_(o.Requester), reqPos: str_(o.ReqPos), dept: str_(o.Dept), purpose: str_(o.Purpose), ft: str_(o.FromTo), fund: str_(o.Fund), ref: str_(o.RefNo), reason: str_(o.Reason),
      lines: json_(o.Lines, []), total: num_(o.TotalValue), approvedBy: str_(o.ApprovedBy), approvedAt: toMs_(o.ApprovedAt), approveNote: str_(o.ApproveNote),
      issuedBy: str_(o.IssuedBy), issuedAt: toMs_(o.IssuedAt), receiver: str_(o.Receiver), remark: str_(o.Remark), sigs: json_(o.Sigs, {}), files: json_(o.Files, []),
      txIds: json_(o.TxIds, []), extra: json_(o.Extra, {}), updatedAt: toMs_(o.UpdatedAt)
    };
  });
}
function docRowValues_(d) {
  const D = function (ms) { return ms ? new Date(ms) : ''; };
  const o = {
    DocNo: d.no, Type: d.type, Status: d.status, DocDate: D(d.dt), CreatedAt: D(d.createdAt), CreatedBy: d.createdBy || '',
    Requester: d.requester || '', ReqPos: d.reqPos || '', Dept: d.dept || '', Purpose: d.purpose || '', FromTo: d.ft || '', Fund: d.fund || '', RefNo: d.ref || '', Reason: d.reason || '',
    Lines: JSON.stringify(d.lines || []), TotalValue: d.total || 0, ApprovedBy: d.approvedBy || '', ApprovedAt: D(d.approvedAt), ApproveNote: d.approveNote || '',
    IssuedBy: d.issuedBy || '', IssuedAt: D(d.issuedAt), Receiver: d.receiver || '', Remark: d.remark || '', Sigs: JSON.stringify(d.sigs || {}),
    Files: JSON.stringify(d.files || []), TxIds: JSON.stringify(d.txIds || []), Extra: JSON.stringify(d.extra || {}), UpdatedAt: new Date()
  };
  if (o.Lines.length > 45000 || o.Extra.length > 45000) throw err_('เอกสารมีรายการมากเกินไป กรุณาแบ่งเป็นหลายใบ');
  return WA.DOCS.head.map(function (h) { return o[h]; });
}
function saveDoc_(d) {
  const sh = waSheet_(WA.DOCS);
  const r = findRow_(sh, 1, d.no);
  const vals = docRowValues_(d);
  _wrote = true;
  if (r) sh.getRange(r, 1, 1, vals.length).setValues(vals_([vals]));
  else putRow_(sh, vals);
}
function getDoc_(no) {
  const d = docsData_().filter(function (x) { return x.no === no; })[0];
  if (!d) throw err_('ไม่พบเอกสาร ' + no);
  return d;
}
function countsData_() {
  const sh = waSheet_(WA.COUNTS);
  const lr = sh.getLastRow(), n = WA.COUNTS.head.length;
  const rows = lr > 1 ? sh.getRange(2, 1, lr - 1, n).getValues() : [];
  const lines = {};
  const lsh = waSheet_(WA.CLINES), llr = lsh.getLastRow();
  if (llr > 1) lsh.getRange(2, 1, llr - 1, WA.CLINES.head.length).getValues().forEach(function (r) {
    const id = str_(r[0]); if (!id) return;
    (lines[id] = lines[id] || []).push({ item: str_(r[1]), lot: str_(r[2]), exp: toMs_(r[3]), sys: num_(r[4]), counted: r[5] === '' ? null : num_(r[5]), note: str_(r[6]), by: str_(r[7]), at: toMs_(r[8]) });
  });
  return rows.filter(function (r) { return str_(r[0]); }).map(function (r) {
    return { id: str_(r[0]), dt: toMs_(r[1]), title: str_(r[2]), status: str_(r[3]), scope: json_(r[4], []), committee: json_(r[5], []), createdBy: str_(r[6]), createdAt: toMs_(r[7]), postedBy: str_(r[8]), postedAt: toMs_(r[9]), txIds: json_(r[10], []), note: str_(r[11]), lines: lines[str_(r[0])] || [] };
  });
}
/* ตารางอ้างอิงของ AppSheet (ถ้ามี): ผู้ขาย และ เหตุผลรับ-จ่าย */
function findSheet_(names) {
  for (let i = 0; i < names.length; i++) { const s = ss_().getSheetByName(names[i]); if (s) return s; }
  const all = ss_().getSheets(), low = names.map(function (n) { return n.toLowerCase(); });
  for (let i = 0; i < all.length; i++) if (low.indexOf(all[i].getName().toLowerCase()) >= 0) return all[i];
  return null;
}
function vendorsData_() {
  const out = [];
  try {
    const s = findSheet_(['Vendors', 'Vendor', 'ผู้ขาย']); if (!s || s.getLastRow() < 2) return out;
    const H = hdr_(s), rows = s.getRange(2, 1, s.getLastRow() - 1, H.n).getValues();
    const nc = H.c('Name') || H.c('Vendor name') || H.c('Vendor Name') || H.c('ชื่อ') || 2;
    rows.forEach(function (r) { const id = str_(r[0]); if (id) out.push({ id: id, name: str_(r[nc - 1]) || id }); });
  } catch (e) { }
  return out;
}
/* แท็บ Borrower ของ AppSheet (หน่วยงานที่ยืม) — ใช้เติมคอลัมน์ Borrower ให้แอปแสดงผลได้ */
function borrowersData_() {
  const out = [];
  try {
    const s = findSheet_(['Borrower', 'Borrowers', 'ผู้ยืม']); if (!s || s.getLastRow() < 2) return out;
    const H = hdr_(s), rows = s.getRange(2, 1, s.getLastRow() - 1, H.n).getValues();
    const cN = H.c('Name') || 2, cA = H.c('Address') || 0, cT = H.c('Telephone') || 0;
    rows.forEach(function (r) { const id = str_(r[0]); if (id) out.push({ id: id, name: str_(r[cN - 1]), addr: cA ? str_(r[cA - 1]) : '', tel: cT ? str_(r[cT - 1]) : '' }); });
  } catch (e) { }
  return out;
}
function borrowerId_(ctx, party) {
  party = ENG_lk(party); if (!party) return '';
  const B = ctx.borrowers || (ctx.borrowers = borrowersData_());
  const b = B.filter(function (x) { return ENG_lk(x.addr) === party || ENG_lk(x.name) === party; })[0];
  return b ? b.id : '';
}
/* เพิ่มค่าใหม่ลงตารางอ้างอิงของ AppSheet (Unit / Description / category) เพื่อให้แอปเลือกค่าได้ */
function ensureMaster_(names, value) {
  value = str_(value); if (!value) return false;
  try {
    const s = findSheet_(names); if (!s) return false;
    const H = hdr_(s), lr = s.getLastRow();
    const col = H.n >= 2 ? 2 : 1;
    const rows = lr > 1 ? s.getRange(2, 1, lr - 1, Math.max(2, H.n)).getValues() : [];
    if (rows.some(function (r) { return ENG_lk(r[col - 1]) === ENG_lk(value); })) return false;
    let max = 0, numeric = true;
    rows.forEach(function (r) { const v = r[0]; if (v === '' || v == null) return; if (isFinite(Number(v))) max = Math.max(max, Number(v)); else numeric = false; });
    const row = new Array(Math.max(2, H.n)).fill('');
    row[0] = numeric ? max + 1 : Utilities.getUuid().replace(/-/g, '').slice(0, 8);
    row[col - 1] = value;
    appendRows_(s, 1, [row]);
    return true;
  } catch (e) { return false; }
}
function reasonSheet_() { return findSheet_(['receive-pay', 'Receive-Pay', 'ReceivePay', 'receive pay', 'เหตุผลรับจ่าย', 'เหตุผลรับ-จ่าย']); }
function reasonKeys_(learned) {
  const m = Object.assign({}, learned || {});
  try {
    const s = reasonSheet_();
    if (s && s.getLastRow() > 1) {
      const H = hdr_(s), rows = s.getRange(2, 1, s.getLastRow() - 1, H.n).getValues();
      const nc = H.c('receive-pay-name') || H.c('Name') || H.c('ชื่อ') || 2;
      rows.forEach(function (r) { const k = str_(r[0]), n = str_(r[nc - 1]); if (k && n && !m[n]) m[n] = k; });
    }
  } catch (e) { }
  const st = settings_().reasonKeys || {};
  Object.keys(st).forEach(function (n) { if (!m[n]) m[n] = st[n]; });
  return m;
}
/* รายชื่อเหตุผลรับ-จ่ายทั้งหมด (แท็บ receive-pay + ที่พบใน Inventory) พร้อมทิศทางรับ/จ่าย
 * ทิศทางดูจากการใช้งานจริงในแถว Inventory ก่อน ถ้ายังไม่เคยใช้จึงเดาจากชื่อ */
function reasonCatalog_(T) {
  const use = {};
  (T ? T.tx : []).forEach(function (t) { if (!t.reason) return; const o = use[t.reason] || (use[t.reason] = { i: 0, o: 0 }); if (t.qty > 0) o.i++; else if (t.qty < 0) o.o++; });
  const keys = reasonKeys_(T ? T.reasons : {});
  const sysNames = Object.keys(SYS_REASON).map(function (k) { return SYS_REASON[k]; }).concat(['ยอดยกมา']);
  const names = Object.keys(keys);
  Object.keys(use).forEach(function (n) { if (names.indexOf(n) < 0) names.push(n); });
  return names.map(function (n) {
    const u = use[n] || { i: 0, o: 0 };
    const io = u.i + u.o ? (u.i >= u.o ? 'in' : 'out') : /^\s*(รับ|ยืมจาก)|ยกมา|รับคืน/.test(n) ? 'in' : 'out';
    return { name: n, key: keys[n] || '', io: io, n: u.i + u.o, sys: sysNames.indexOf(n) >= 0 };
  }).sort(function (a, b) { return b.n - a.n || a.name.localeCompare(b.name); });
}
/* เหตุผลที่ระบบใช้เอง — ใช้ชื่อที่มีอยู่แล้วในแอป AppSheet ถ้ามี (เช่น "จ่ายยา(สถานบริการอื่นยืม)") */
function sysReason_(kind, ctx) {
  const cat = ctx.rcat || (ctx.rcat = reasonCatalog_(ctx.T));
  const pick = function (io, res, not) {
    for (let i = 0; i < res.length; i++) { const x = cat.filter(function (c) { return c.io === io && res[i].test(c.name) && !(not && not.test(c.name)); })[0]; if (x) return x.name; }
    return '';
  };
  const f = {
    lendOut: function () { return pick('out', [/ยืม/], /คืน/); },
    borrowIn: function () { return pick('in', [/ยืม/], /คืน/); },
    lendBack: function () { return pick('in', [/คืน.*ยืม/, /คืน/]); },
    borrowBack: function () { return pick('out', [/คืน.*ยืม/, /คืนยา|คืน(?!.*(โรงพยาบาล|รพ))/]); },
    dispose: function () { return pick('out', [/จำหน่าย|หมดอายุ|ทำลาย|เสื่อม/]); },
    opening: function () { return pick('in', [/ยกมา/]); }
  }[kind];
  return (f && f()) || SYS_REASON[kind] || '';
}
/* คีย์ของเหตุผลรับ-จ่าย: ใช้คีย์เดิมของ AppSheet ถ้ามี ไม่มีก็สร้างใหม่และเพิ่มในตารางอ้างอิง */
function reasonKeyFor_(name, io, ctx) {
  name = str_(name); if (!name) return '';
  if (ctx.reasonKeys[name]) return ctx.reasonKeys[name];
  const key = Utilities.getUuid().replace(/-/g, '').slice(0, 8);
  ctx.reasonKeys[name] = key;
  try {
    const s = reasonSheet_();
    if (s) {
      const H = hdr_(s), row = new Array(H.n).fill('');
      row[0] = key; row[(H.c('receive-pay-name') || H.c('Name') || 2) - 1] = name;
      if (H.c('IN-OUT')) row[H.c('IN-OUT') - 1] = io;
      appendRows_(s, 1, [row]);
    }
    const st = settings_().reasonKeys || {}; st[name] = key; putSetting_('reasonKeys', st);
  } catch (e) { }
  return key;
}

/* ข้อมูลทั้งหมดสำหรับหน้าเว็บ (บีบอัดรายการรับ-จ่ายเป็นอาร์เรย์) */
API.bootstrap = {
  run: function (p, s) {
    const part = !!(p && p._part);   // หลังบันทึก: เฉพาะส่วนที่อาจเปลี่ยน
    if (!part) { ensureSchema_(); _refAll = _fast; }
    const I = itemsData_(), T = txData_();
    const known = {}; I.items.forEach(function (it) { known[it.id] = 1; });
    const st = settings_();
    if (!part) rememberOrgName_(st.org && st.org.name);
    const app = part ? '' : appsheetApp_(T.tx);
    const tx = T.tx.map(function (t) {
      const orphan = !known[t.item];
      return [t.id, t.item, t.dt, t.qty, t.price, t.user, t.reason, t.lot, t.exp || 0, t.doc, t.ft, t.rem, t.fund, t.src, t.sig, t.lotPic, t.loan, t.seq, orphan ? t.name : '', orphan ? t.unit : '', orphan ? t.cat : '', t.mfg];
    });
    const items = I.items.map(function (it) { const o = Object.assign({}, it); delete o._r; return o; });
    const docs = docsData_();
    const isMgr = can_(s, 'issue') || can_(s, 'approve');
    const out = {
      at: Date.now(), user: userPublic_(s), settings: st, items: items, tx: tx,
      reasons: reasonKeys_(T.reasons), reasonCat: reasonCatalog_(T), vendors: vendorsData_(),
      docs: isMgr ? docs : docs.filter(function (d) { return d.type !== 'I' || d.createdBy === s.name || d.requester === s.name; }),
      counts: part && !touched_(WA.COUNTS.name) && !touched_(WA.CLINES.name) ? null : can_(s, 'count') ? countsData_() : [],
      fyc: fyPublic_()
    };
    if (!part) Object.assign(out, {
      appsheetApp: app, execUrl: execUrl_(), sheetUrl: can_(s, 'settings') ? ss_().getUrl() : '', dataUrl: can_(s, 'settings') ? dss_().getUrl() : '',
      cfg: siteCfg_(), aiOn: aiOn_(), aiFeat: aiFeat_(), cal: calPublic_()
    });
    if (out.counts === null) delete out.counts;   // หน้าเว็บใช้ของเดิมต่อ
    if (!part && can_(s, 'settings')) fyEnsureTick_();
    if (!part && can_(s, 'settings')) { try { baseFolder_(); const P = PropertiesService.getScriptProperties(), nk = 'IMGDIRS_NEW_' + CONFIG.SPREADSHEET_ID, nv = P.getProperty(nk); if (nv) { out.imgDirsNew = JSON.parse(nv); P.deleteProperty(nk); } } catch (e) { } }
    if (!Array.isArray(out.settings.people)) out.settings = Object.assign({}, st, { people: derivePeople_(docs) });   // ยังไม่เคยบันทึกทะเบียนบุคลากร — รวบรวมจากข้อมูลเดิม
    try { out.lists = lists_(I, T, docs, out.docs); out.settings = Object.assign({}, out.settings, { funds: listNames_(out.lists.fund), depts: listNames_(out.lists.dept) }); } catch (e) { out.lists = null; }   // 9.8 รายการให้เลือก
    if (s.role === 'admin') { try { out.tz = tzInfo_(); } catch (e) { } }   // 9.9.3
    if (part && !touched_(WA.USERS.name)) return out;
    if (!part && can_(s, 'settings')) out.up = upBrief_();   // 🔄 ตัวอัปเดตรุ่น
    if (can_(s, 'settings')) out.conn = { id: CONFIG.SPREADSHEET_ID, name: ss_().getName(), custom: CONFIG.SPREADSHEET_ID !== CONFIG_DEF.SPREADSHEET_ID };
    if (can_(s, 'settings')) out.users = usersTable_().map(function (u) { return { username: u.username, name: u.name, pos: u.pos, role: u.role, dept: u.dept, active: u.active }; });
    else out.users = usersTable_().map(function (u) { return { name: u.name, pos: u.pos }; });
    return out;
  }
};
function execUrl_() { try { return ScriptApp.getService().getUrl() || ''; } catch (e) { return ''; } }
function appsheetApp_(tx) {
  if (CONFIG.APPSHEET_APP_NAME) return CONFIG.APPSHEET_APP_NAME;
  const s = settings_();
  if (s.appsheetApp) return s.appsheetApp;
  for (let i = tx.length - 1; i >= 0; i--) {
    const m = /appName=([^&]+)/.exec(tx[i].url || '');
    if (m) { const a = decodeURIComponent(m[1]); try { putSetting_('appsheetApp', a); } catch (e) { } return a; }
  }
  return '';
}

/* =====================================================================
 * Items (ทะเบียนยา)
 * ===================================================================== */
function qrUrl_(id) { return 'https://zxing.org/w/chart?cht=qr&chs=350x350&chld=L&choe=UTF-8&chl=' + encodeURIComponent(id); }
function barUrl_(id) { return 'https://barcode.tec-it.com/barcode.ashx?data=' + encodeURIComponent(id) + '&code=Code128&dpi=96&datasepator='; }
function allIds_(I, T) {
  const ids = [];
  I.items.forEach(function (x) { ids.push(x.id); String(x.oldId || '').split(/\s*,\s*/).forEach(function (o) { if (o) ids.push(o); }); });
  (T ? T.tx : txData_().tx).forEach(function (t) { ids.push(t.item); });
  return ids;
}
API.nextId = { perm: 'item.edit', run: function (p) { return ENG_nextInternal(allIds_(itemsData_()), settings_().code.prefix); } };
// TP.dev4: status changes never rewrite the Items row, its formulas, or the ledger.
API.setItemActive = {
  perm: 'item.edit',
  run: function (p, s) {
    const id = str_(p.id), old = p.expected;
    if (!id || !old || typeof old.active !== 'boolean' || typeof p.active !== 'boolean' ||
        p.active === old.active || typeof old.balance !== 'number' || !Number.isInteger(old.moves))
      throw err_('โปรดตรวจรายการและยืนยันการเปลี่ยนสถานะอีกครั้ง');
    return withLock_(function () {
      const I = itemsData_(), found = I.items.filter(function (i) { return i.id === id; });
      const it = found[0], key = I.H.c('Item ID'), col = I.H.c('Active');
      if (found.length !== 1 || !it.name || it._r < 2 || !key || !col || I.H.c('Active',1) || I.H.c('Item ID',1))
        throw err_('ตรวจสอบรหัสหรือคอลัมน์สถานะไม่ได้ จึงยังไม่เปลี่ยนสถานะ');
      if (it.active !== old.active || ['name','desc','unit','oldId'].some(function(k){return str_(old[k]) !== str_(it[k]);}))
        throw err_('ข้อมูลหรือสถานะเปลี่ยนแล้ว กรุณาโหลดทะเบียนใหม่');
      const tx = txData_().tx.filter(function(t){ return t.item === id; });
      if (tx.length !== old.moves || ENG_ledger(tx,{}).closeQ !== old.balance)
        throw err_('ประวัติหรือยอดคงเหลือเปลี่ยนแล้ว กรุณารีเฟรชและตรวจสอบอีกครั้ง');
      const cell = I.sh.getRange(it._r,col);
      if (cell.getFormula() || str_(I.sh.getRange(it._r,key).getValue()) !== id)
        throw err_('ตำแหน่งรายการเปลี่ยนหรือสถานะคำนวณด้วยสูตร จึงไม่เขียนทับ');
      cell.setValue(val_(p.active ? 'Y' : 'N'));
      SpreadsheetApp.flush();
      log_(s.name, p.active ? 'item.reactivate' : 'item.deactivate',
        { id:id, name:it.name, from:it.active, to:p.active, balance:old.balance });
      return {id:id,active:p.active};
    });
  }
};
// Validate new postings only. Returns, stock corrections and historical reports keep their original paths.
function requireActiveLines_(ctx, lines) {
  lines.forEach(function (l) {
    if (l.q > 0 && ctx.M[l.item] && ctx.M[l.item].active === false)
      throw err_('รหัส ' + l.item + ' ยกเลิกใช้แล้ว กรุณาตรวจสอบรายการก่อนบันทึก');
  });
}

API.saveItem = {
  perm: 'item.edit',
  run: function (p, s) {
    const it = p.item || {};
    const res = withLock_(function () {
      const I = itemsData_(), H = I.H, sh = I.sh;
      let id = str_(it.id);
      const isNew = !!p.isNew;
      if (isNew && !id) id = ENG_nextInternal(allIds_(I), settings_().code.prefix);
      if (!id) throw err_('กรุณาระบุรหัสยา (บาร์โค้ด)');
      if (/[\/\\?#%]/.test(id)) throw err_('รหัสยาห้ามมีอักขระ / \\ ? # %');
      if (!str_(it.name)) throw err_('กรุณากรอกชื่อยา');
      if ((p.isNew || it.unit !== undefined) && !str_(it.unit)) throw err_('กรุณาเลือกหน่วยนับ');
      const exist = I.items.filter(function (x) { return x.id === id; })[0];
      if (isNew && exist) throw err_('รหัส ' + id + ' มีอยู่แล้ว (' + exist.name + ')');
      if (isNew) {
        const old = I.items.filter(function (x) { return x.oldId && x.oldId.split(/\s*,\s*/).indexOf(id) >= 0; })[0];
        if (old) throw err_('รหัส ' + id + ' เป็นรหัสเดิมของ ' + old.name);
      }
      if (!isNew && !exist) throw err_('ไม่พบรายการ ' + id);
      if (!isNew && typeof p.expectedActive === 'boolean' && exist.active !== p.expectedActive)
        throw err_('สถานะรายการยาเปลี่ยนแล้ว กรุณาโหลดทะเบียนใหม่');
      const row = exist ? sh.getRange(exist._r, 1, 1, H.n).getValues()[0] : new Array(H.n).fill('');
      const set = function (k, v) { const c = H.c(ITEM_COLS[k] || k); if (c) row[c - 1] = v; };
      const put = function (k, f) { if (isNew || it[k] !== undefined) set(k, f(it[k])); };   // แก้ไข: ช่องที่ไม่ได้ส่งมา คงค่าเดิมในชีต
      set('id', id); set('name', str_(it.name)); ['cat', 'unit', 'desc', 'vendor', 'loc'].forEach(function (k) { put(k, str_); }); put('price', num_); put('min', numOrBlank_); put('max', numOrBlank_);
      ['minDose', 'maxDose', 'doseMl', 'doseTab'].forEach(function (k) { if (it[k] !== undefined) set(k, numOrBlank_(it[k])); });
      ['howto', 'warning'].forEach(function (k) { if (it[k] !== undefined) set(k, str_(it[k])); });
      set('active', it.active === false ? 'N' : 'Y');
      if (isNew) {
        set('Barcode', barUrl_(id)); set('QR CODE', qrUrl_(id));
        const h = (I.items[0] || {}).h || {}, o = settings_().org;
        set('hcode', h.code || ''); set('hname', h.name || o.name); set('hamp', h.amp || o.amphoe); set('hprov', h.prov || o.province);
        if (!str_(it.vendor)) {   // ผู้ขาย (คีย์อ้างอิงของ AppSheet) ใช้ค่าที่พบบ่อยที่สุด
          const cnt = {}; I.items.forEach(function (x) { if (x.vendor) cnt[x.vendor] = (cnt[x.vendor] || 0) + 1; });
          const top = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; })[0];
          if (top) set('vendor', top);
        }
      }
      if (p.image && p.image.b64) set('image', saveFile_(p.image.b64, p.image.mime || 'image/jpeg', 'Items_Images', id + '.Image.' + hhmmss_() + '.jpg'));
      else if (p.removeImage) set('image', '');
      if (exist) {
        const rng = sh.getRange(exist._r, 1, 1, H.n), f = rng.getFormulas()[0];
        if (f.some(function (x) { return x; })) f.forEach(function (x, j) { if (!x) sh.getRange(exist._r, j + 1).setValue(val_(row[j])); });
        else rng.setValues(vals_([row]));
      } else appendRows_(sh, H.c('Item ID'), [row]);
      ensureMaster_(['Unit', 'Units', 'หน่วยนับ'], it.unit);
      ensureMaster_(['Description', 'ขนาดบรรจุ'], it.desc);
      if (str_(it.cat) && !I.items.some(function (x) { return x.cat === str_(it.cat); })) { ensureMaster_(['category'], it.cat); ensureMaster_(['Categories'], it.cat); }
      return { id: id, isNew: isNew };
    });
    log_(s.name, res.isNew ? 'item.add' : 'item.edit', { id: res.id, name: it.name });
    if (res.isNew && p.opening && num_(p.opening.q) > 0) {
      API.saveReceive.run({ dt: p.opening.dt || Date.now(), reason: sysReason_('opening', { T: txData_() }), ft: 'ยอดยกมา', remark: 'ยอดยกมา', updatePrice: false,
        lines: [{ item: res.id, q: num_(p.opening.q), p: num_(p.opening.p != null ? p.opening.p : it.price), lot: str_(p.opening.lot), exp: p.opening.exp || null }] }, s);
    }
    return res;
  }
};
// TP.dev3 — read the current reference columns under the same lock as deleteRow.
// Include incomplete Inventory rows (no Inventory ID), not just posted stock.
function checkItemRemoval_(p) {
  const id = str_(p.id);
  if (!id) throw err_('กรุณาระบุรหัสยา');
  const I = itemsData_(), hits = I.items.filter(function (x) { return x.id === id; });
  const it = hits[0];
  if (hits.length !== 1 || !it || !it.name || !p.expected ||
      ['name','desc','unit','oldId'].some(function (k) { return str_(it[k]) !== str_(p.expected[k]); })) {
    throw err_('ไม่พบรายการ รหัสซ้ำ หรือข้อมูลเปลี่ยนแล้ว กรุณาโหลดข้อมูลใหม่และตรวจสอบอีกครั้ง');
  }
  const ids = [id].concat(str_(it.oldId).split(/\s*,\s*/).filter(Boolean));
  const linked = function (key) { return ids.indexOf(str_(key)) !== -1; };
  function column(sh, key) {
    if (!sh) throw err_('ไม่พบชีตอ้างอิง จึงไม่ลบรายการ');
    const h = hdr_(sh), c = h.c(key);
    if (!c || h.c(key,1)) throw err_('ตรวจสอบคอลัมน์อ้างอิงไม่ได้ จึงไม่ลบรายการ');
    const n = sh.getLastRow() - 1;
    return n > 0 ? sh.getRange(2, c, n, 1).getValues() : [];
  }
  if (column(dss_().getSheetByName(WA.DOCS.name), 'Lines').some(function (r) {
    if (!str_(r[0])) return false;
    const lines = json_(r[0], null);
    if (!Array.isArray(lines)) throw err_('ตรวจสอบเอกสารไม่สำเร็จ จึงไม่ลบรายการ');
    return lines.some(function (line) { return line && linked(line.item); });
  })) throw err_('มีเอกสารอ้างอิงรายการนี้ จึงลบไม่ได้');
  if (column(dss_().getSheetByName(WA.CLINES.name), 'Item ID').some(function (r) { return linked(r[0]); }))
    throw err_('มีประวัติตรวจนับ จึงลบไม่ได้');
  if (column(sh_(CONFIG.INVENTORY_SHEET_NAME), TX_COLS.item).some(function (r) { return linked(r[0]); }))
    throw err_('มีประวัติรับหรือจ่ายแล้ว ลบไม่ได้แม้ยอดคงเหลือเป็นศูนย์');
  const idCol = I.H.c('Item ID');
  if (!idCol || I.H.c('Item ID',1) || it._r < 2 || str_(I.sh.getRange(it._r,idCol).getValue()) !== id)
    throw err_('ตำแหน่งรายการเปลี่ยนแล้ว กรุณาโหลดข้อมูลใหม่');
  return { sh: I.sh, it: it };
}
API.deleteItem = {
  perm: 'item.edit',
  run: function (p, s) {
    return withLock_(function () {
      const r = checkItemRemoval_(p);
      r.sh.deleteRow(r.it._r);
      log_(s.name, 'item.delete', r.it);
      return true;
    });
  }
};
/* เปลี่ยนรหัสยา (เช่น เปลี่ยนรหัส 8 หลักของ AppSheet เป็นบาร์โค้ดจริง) — แก้ทุกแท็บที่อ้างถึง */
API.changeItemId = {
  perm: 'item.edit',
  run: function (p, s) {
    const oldId = str_(p.oldId), newId = str_(p.newId);
    if (!oldId || !newId) throw err_('กรุณาระบุรหัสเดิมและรหัสใหม่');
    if (oldId === newId) throw err_('รหัสใหม่ต้องไม่ซ้ำรหัสเดิม');
    if (/[\/\\?#%]/.test(newId)) throw err_('รหัสยาห้ามมีอักขระ / \\ ? # %');
    const n = withLock_(function () {
      const I = itemsData_(), H = I.H;
      const it = I.items.filter(function (x) { return x.id === oldId; })[0];
      if (!it) throw err_('ไม่พบรหัสเดิม ' + oldId);
      if (I.items.some(function (x) { return x.id === newId; })) throw err_('รหัส ' + newId + ' มีอยู่แล้ว');
      I.sh.getRange(it._r, H.c('Item ID')).setValue(val_(newId));
      if (H.c('QR CODE')) I.sh.getRange(it._r, H.c('QR CODE')).setValue(val_(qrUrl_(newId)));
      if (H.c('Barcode')) I.sh.getRange(it._r, H.c('Barcode')).setValue(val_(barUrl_(newId)));
      if (H.c('Old ID')) {
        const olds = it.oldId ? it.oldId.split(/\s*,\s*/) : [];
        if (olds.indexOf(oldId) < 0) olds.push(oldId);
        I.sh.getRange(it._r, H.c('Old ID')).setValue(val_(olds.filter(function (x) { return x && x !== newId; }).join(', ')));
      }
      const T = txData_(); const col = T.H.c('Item ID'); let cnt = 0;
      if (T.tx.length) {
        const rng = T.sh.getRange(2, col, T.last - 1, 1), v = rng.getValues();
        v.forEach(function (r) { if (str_(r[0]) === oldId) { r[0] = newId; cnt++; } });
        if (cnt) rng.setValues(vals_(v));
      }
      const dsh = waSheet_(WA.DOCS), dlr = dsh.getLastRow();
      if (dlr > 1) {
        const li = WA.DOCS.head.indexOf('Lines') + 1;
        const rng = dsh.getRange(2, li, dlr - 1, 1), v = rng.getValues(); let ch = false;
        v.forEach(function (r) {
          const L = json_(r[0], null); if (!L) return;
          let hit = false; L.forEach(function (x) { if (x.item === oldId) { x.item = newId; hit = true; } });
          if (hit) { r[0] = JSON.stringify(L); ch = true; }
        });
        if (ch) rng.setValues(vals_(v));
      }
      const csh = waSheet_(WA.CLINES), clr = csh.getLastRow();
      if (clr > 1) {
        const rng = csh.getRange(2, 2, clr - 1, 1), v = rng.getValues(); let ch = false;
        v.forEach(function (r) { if (str_(r[0]) === oldId) { r[0] = newId; ch = true; } });
        if (ch) rng.setValues(vals_(v));
      }
      return cnt;
    });
    log_(s.name, 'item.changeId', { oldId: oldId, newId: newId, tx: n });
    return { tx: n };
  }
};

/* =====================================================================
 * Files / images (โฟลเดอร์เดียวกับแอป AppSheet เพื่อให้แอปเห็นรูปด้วย)
 * ===================================================================== */
/* 9.6.1 โฟลเดอร์รูปอยู่ "ข้างไฟล์ชีต Items" เสมอ (ระดับเดียวกับไฟล์ชีต = แบบที่ AppSheet ใช้)
 * ตรวจทุกครั้งที่ใช้ (จำผลไว้ 6 ชม.) ถ้ายังไม่มี Items_Images / Inventory_Images → สร้างให้อัตโนมัติ
 * เช่น สำเนาไฟล์ชีตไปติดตั้งที่ใหม่ ซึ่งยังไม่มีโฟลเดอร์รูป • รูปเดิมที่อยู่โฟลเดอร์อื่นยังแสดงได้ (ค้นตามชื่อไฟล์) */
const IMG_DIRS = ['Items_Images', 'Inventory_Images'];
function findAppFolder_(ssId) {
  let parent = null;
  try { const it = DriveApp.getFileById(ssId).getParents(); parent = it.hasNext() ? it.next() : null; } catch (e) { }
  return { folder: parent || DriveApp.getRootFolder(), how: parent ? 'โฟลเดอร์เดียวกับไฟล์ชีต' : 'My Drive (ไม่พบโฟลเดอร์ของไฟล์ชีต)' };
}
function parseFolderId_(s) { s = str_(s); const m = /folders\/([\w-]{15,})/.exec(s) || /[?&]id=([\w-]{15,})/.exec(s) || /^([\w-]{15,})$/.exec(s); return m ? m[1] : ''; }
function hasImgDirs_(f) { try { return f.getFoldersByName('Items_Images').hasNext() || f.getFoldersByName('Inventory_Images').hasNext(); } catch (e) { return false; } }
/* คืนรายชื่อโฟลเดอร์ที่เพิ่งสร้าง ([] = มีครบอยู่แล้ว) • กันสร้างซ้ำเมื่อหลายเครื่องเปิดพร้อมกัน (ล็อก + ตรวจซ้ำ) */
function ensureImgDirs_(f, force) {
  const c = cache_(), k = ck_('dirs_' + f.getId());
  if (!force && c.get(k)) return [];
  const miss = function () { return IMG_DIRS.filter(function (n) { return !f.getFoldersByName(n).hasNext(); }); };
  let made = [];
  if (miss().length) {
    const lock = _inLock ? null : LockService.getScriptLock();
    if (lock) lock.waitLock(20000);
    try { made = miss(); made.forEach(function (n) { f.createFolder(n); }); }
    finally { if (lock) lock.releaseLock(); }
    IMG_DIRS.forEach(function (n) { c.remove(ck_('f2_' + n)); });
    if (made.length) { try { PropertiesService.getScriptProperties().setProperty('IMGDIRS_NEW_' + CONFIG.SPREADSHEET_ID, JSON.stringify({ at: Date.now(), dirs: made, folder: f.getName() })); } catch (e) { } }
  }
  c.put(k, '1', 21600);
  return made;
}
function baseFolder_() {
  const c = cache_(), k = ck_('base2'), id = c.get(k);
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { } }
  const f = CONFIG.APP_FOLDER_ID ? DriveApp.getFolderById(parseFolderId_(CONFIG.APP_FOLDER_ID) || CONFIG.APP_FOLDER_ID) : findAppFolder_(CONFIG.SPREADSHEET_ID).folder;
  try { ensureImgDirs_(f); } catch (e) { }   // ไม่มีสิทธิ์สร้างในโฟลเดอร์นั้น → ใช้งานส่วนอื่นได้ปกติ (บันทึกรูปจะแจ้งข้อผิดพลาดเอง)
  c.put(k, f.getId(), 21600);
  return f;
}
function ck_(k) { return 'dv9_' + String(CONFIG.SPREADSHEET_ID).slice(-8) + '_' + k; }   // แคชแยกตามชีตที่เชื่อมต่อ
function subFolder_(name, create) {
  const c = cache_(), k = ck_('f2_' + name), id = c.get(k);
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { } }
  const base = baseFolder_(), it = base.getFoldersByName(name);
  let f = it.hasNext() ? it.next() : null;
  if (!f && create !== false) f = base.createFolder(name);
  if (f) c.put(k, f.getId(), 21600);
  return f;
}
/* 9.8.2 ไฟล์สำรอง (V9_Backup) อยู่ในโฟลเดอร์เดียวกับไฟล์ชีตเสมอ — สำรอง / กู้คืน / ล้างข้อมูล / จัดระเบียบแถว
 * • ไม่ตามโฟลเดอร์รูปที่ตั้งไว้ที่อื่น (APP_FOLDER_ID) • ไม่เขียนลง My Drive เมื่อหาโฟลเดอร์ของชีตไม่พบ
 * • หาโฟลเดอร์ใหม่ทุกครั้ง ไม่ใช้แคช (ย้ายไฟล์ชีตไปโฟลเดอร์อื่น ไฟล์สำรองครั้งต่อไปตามไปทันที) */
const BACKUP_DIR = 'V9_Backup';
function sheetFolder_() {
  let it = null;
  try { it = DriveApp.getFileById(CONFIG.SPREADSHEET_ID).getParents(); } catch (e) { }
  if (!it || !it.hasNext()) throw err_('ไม่พบโฟลเดอร์ของไฟล์ชีต — ระบบเก็บไฟล์สำรองไว้ในโฟลเดอร์เดียวกับไฟล์ชีตเท่านั้น (ไม่เก็บลง My Drive) ย้ายไฟล์ชีตเข้าโฟลเดอร์ของหน่วยงานแล้วลองใหม่', 'NOFOLDER');
  return it.next();
}
function backupFolder_(create) {
  const base = sheetFolder_(), find = function () { const it = base.getFoldersByName(BACKUP_DIR); const current = it.hasNext() ? it.next() : null; if (it.hasNext()) throw err_('พบ V9_Backup มากกว่าหนึ่งโฟลเดอร์ข้างไฟล์ Items โปรดตรวจสอบก่อนสำรอง'); return current; };
  let f = find();
  if (f || create === false) return f;
  const lock = _inLock ? null : LockService.getScriptLock();   // กันสร้าง V9_Backup ซ้ำเมื่อสำรองพร้อมกัน
  if (lock) lock.waitLock(20000);
  try { f = find() || backupGuard_(base).createFolder(BACKUP_DIR); } finally { if (lock) lock.releaseLock(); }
  return f;
}
function saveFile_(b64, mime, folder, fileName) {
  const data = String(b64).replace(/^data:[^,]+,/, '');
  const blob = Utilities.newBlob(Utilities.base64Decode(data), mime, fileName);
  subFolder_(folder).createFile(blob);
  return folder + '/' + fileName;
}
function fileByPath_(path) {
  path = str_(path); if (!path) return null;
  let m = /[?&]id=([\w-]{20,})/.exec(path) || /\/d\/([\w-]{20,})/.exec(path);
  if (/^https?:/i.test(path)) {
    if (m) { try { return DriveApp.getFileById(m[1]); } catch (e) { return null; } }
    m = /[?&]fileName=([^&]+)/.exec(path);
    if (!m) return null;
    path = decodeURIComponent(m[1]);
  }
  const c = cache_(), k = ck_('p_' + Utilities.base64EncodeWebSafe(path).slice(0, 200)), id = c.get(k);
  if (id) { try { return DriveApp.getFileById(id); } catch (e) { } }
  if (id === '!') return null;                       // เพิ่งค้นไม่พบ (จำไว้ 2 ชม. ไม่ค้นซ้ำทุกครั้ง)
  const parts = path.split('/'), name = parts[parts.length - 1];
  let folder = parts.length > 1 ? subFolder_(parts[0], false) : baseFolder_();
  for (let i = 1; folder && i < parts.length - 1; i++) { const it = folder.getFoldersByName(parts[i]); folder = it.hasNext() ? it.next() : null; }
  let f = null;
  if (folder) { const it = folder.getFilesByName(name); if (it.hasNext()) f = it.next(); }
  if (!f) f = findFileByName_(name, parts.length > 1 ? parts[parts.length - 2] : '');   // 9.6: รูปอยู่ในโฟลเดอร์แอปเดิม / ชีตถูกย้ายหรือสำเนา
  if (!f) { c.put(k, '!', 7200); return null; }
  c.put(k, f.getId(), 21600);
  return f;
}
/* ค้นไฟล์รูปตามชื่อทั้งไดรฟ์ของบัญชีที่ Deploy (ชื่อไฟล์ของ AppSheet มีรหัสยา + เวลา จึงแทบไม่ซ้ำ) — เลือกไฟล์ที่อยู่ในโฟลเดอร์ชื่อตรงกันก่อน */
function findFileByName_(name, dirName) {
  if (!name || name.length < 6) return null;
  try {
    const it = DriveApp.getFilesByName(name);
    let first = null, n = 0;
    while (it.hasNext() && n++ < 12) {
      const f = it.next(); if (f.isTrashed && f.isTrashed()) continue;
      if (!first) first = f;
      if (dirName) { const ps = f.getParents(); if (ps.hasNext() && ps.next().getName() === dirName) return f; }
    }
    return first;
  } catch (e) { return null; }
}
API.images = {
  run: function (p) {
    const out = {}, c = cache_(), big = p.size === 'full';
    (p.paths || []).slice(0, 24).forEach(function (path) {
      const ck = ck_('i_' + (big ? 'F' : 'T') + Utilities.base64EncodeWebSafe(path).slice(0, 200));
      const hit = c.get(ck); if (hit) { out[path] = hit; return; }
      try {
        const f = fileByPath_(path); if (!f) { out[path] = ''; return; }
        let b = null;
        if (!big) { try { b = f.getThumbnail(); } catch (e) { b = null; } }
        if (!b) { if (f.getSize() > 3500000) { out[path] = ''; return; } b = f.getBlob(); }
        const url = 'data:' + (b.getContentType() || 'image/jpeg') + ';base64,' + Utilities.base64Encode(b.getBytes());
        out[path] = url;
        if (url.length < 95000) c.put(ck, url, 21600);
      } catch (e) { out[path] = ''; }
    });
    return out;
  }
};
/* =====================================================================
 * แกนกลางการรับ-จ่าย (เขียนลงแท็บ Inventory แบบเดียวกับแอป AppSheet)
 * ===================================================================== */
function ctx_() {
  const I = itemsData_(), T = txData_();
  const M = {}; I.items.forEach(function (x) { M[x.id] = x; });
  const G = {}; T.tx.forEach(function (t) { (G[t.item] = G[t.item] || []).push(t); });
  const used = {}; T.tx.forEach(function (t) { used[t.id] = 1; });
  return { I: I, T: T, M: M, G: G, used: used, app: appsheetApp_(T.tx), reasonKeys: reasonKeys_(T.reasons), bal: {}, rows: [], seq: T.tx.length, st: settings_(), preId: null };
}
function sigUrl_(app, path) {
  if (!path) return '';
  if (/^https?:/i.test(path)) return path;
  if (!app) return '';
  return 'https://www.appsheet.com/template/gettablefileurl?appName=' + app + '&tableName=Inventory&fileName=' + encodeURIComponent(path);
}
function balOf_(ctx, id) { if (ctx.bal[id] == null) ctx.bal[id] = ENG_ledger(ctx.G[id] || [], {}).closeQ; return ctx.bal[id]; }
function nextId_(ctx) { if (ctx.preId) { const x = ctx.preId; ctx.preId = null; return x; } return newInvId_(ctx.used); }
/* สร้างแถว Inventory 1 แถว + เก็บไว้ใน ctx เพื่อให้รายการถัดไปในคำสั่งเดียวกันเห็นยอดล่าสุด */
function pushTx_(ctx, o) {
  fyGuard_(o.dt);   // 9.3 ปีงบประมาณที่ปิดยอดแล้ว บันทึกย้อนหลังไม่ได้
  const it = ctx.M[o.item], H = ctx.T.H;
  const id = nextId_(ctx);
  const total = ENG_r(balOf_(ctx, it.id) + o.qty, 4);
  ctx.bal[it.id] = total;
  const io = o.qty >= 0 ? 'รับ' : 'จ่าย';
  const rkey = reasonKeyFor_(o.reason, io, ctx);
  const r = new Array(H.n).fill('');
  const set = function (k, v) { const c = H.c(k); if (c) r[c - 1] = v; };
  const dt = new Date(o.dt), exp = o.exp ? new Date(o.exp) : null, org = ctx.st.org;
  set('Inventory ID', id); set('Item ID', it.id); set('DateTime', dt); set('Amount', ENG_r(o.qty, 4));
  set('Name', it.name); set('category', it.cat); set('Unit', it.unit); set('price', ENG_r(o.price, 4));
  set('Exp.', exp || ''); set('employee', o.user || ''); set('signature', o.sig || '');
  set('Borrower name', o.party || ''); set('Borrower', o.party ? borrowerId_(ctx, o.party) : '');
  set('receive-pay', rkey); set('receive-pay-name', o.reason);
  if (exp) [1, 2, 3].forEach(function (n) { set('ก่อน Exp.' + n + ' เดือน', new Date(exp.getTime() - n * 30 * 864e5)); });
  set('Key In', new Date(dt.getFullYear(), dt.getMonth(), dt.getDate()));
  set('Month KeyIn', dt.getMonth() + 1); set('MONTH KeyIn', TH_MONTH[dt.getMonth()]);
  set('IN-OUT', io);
  const url = sigUrl_(ctx.app, o.sig); set('Pic_Signature', url); set('SetURL', url);
  set('วันหมดอายุคงเหลือ', exp ? ENG_expDays(exp.getTime(), Date.now()) : '');
  set('Hospital Code', it.h.code || ''); set('Hospital Name', it.h.name || org.name); set('Hospital Amphor', it.h.amp || org.amphoe); set('Hospital Province', it.h.prov || org.province);
  set('Lot No. Pic', o.lotPic || ''); set('Lot No.', o.lot || ''); set('Mfg. Date', o.mfg || ''); set('Exp.Date', exp ? fmt_(exp, 'dd/MM/yyyy') : '');
  set('Total Stock', total); set('Total Price', ENG_r(total * o.price, 2));
  set('Doc No', o.doc || ''); set('From-To', o.ft || ''); set('Remark', o.rem || ''); set('Fund', o.fund || ''); set('Source', 'WEB'); set('Loan ID', o.loan || '');
  if (o.docPic) set('Doc Pic', o.docPic);   // 9.8
  ctx.rows.push(r);
  const t = { id: id, item: it.id, dt: Number(o.dt), qty: o.qty, price: o.price, lot: o.lot || '', exp: o.exp ? Number(o.exp) : null, mfg: o.mfg || '', seq: ++ctx.seq, doc: o.doc || '', reason: o.reason };
  (ctx.G[it.id] = ctx.G[it.id] || []).push(t);
  ctx.T.tx.push(t);
  return id;
}
function writeCtx_(ctx) {
  if (!ctx.rows.length) return;
  appendRows_(ctx.T.sh, ctx.T.H.c('Inventory ID'), ctx.rows);
  ctx.rows = [];
}
function mergeLines_(lines, key) {
  const m = {}, out = [];
  lines.forEach(function (l) { const k = l.item + '|' + (l.lot == null ? '*' : ENG_lk(l.lot)); if (!m[k]) { m[k] = Object.assign({}, l); out.push(m[k]); } else m[k][key] = ENG_r(m[k][key] + l[key], 4); });
  return out;
}
/* รับเข้า: lines [{item,q,p,lot,exp,mfg,pic}] */
function receiveCore_(ctx, o, s) {
  const ids = [], out = []; let total = 0;
  o.lines.forEach(function (l) {
    const it = ctx.M[l.item]; if (!it) throw err_('ไม่พบยารหัส ' + l.item + ' ในทะเบียน');
    if (!(l.q > 0)) throw err_('จำนวนรับต้องมากกว่า 0 (' + it.name + ')');
    const exp = l.exp ? Number(l.exp) : null;
    const pre = ctx.preId || newInvId_(ctx.used); ctx.preId = pre;
    const lotPic = l.pic ? saveFile_(l.pic, 'image/jpeg', 'Inventory_Images', pre + '.Lot No. Pic.' + hhmmss_() + '.jpg') : (l.lotPic || '');
    const rem = [o.rem, str_(l.note)].filter(function (x) { return x; }).join(' • ');
    const id = pushTx_(ctx, { item: it.id, dt: o.dt, qty: ENG_r(l.q, 4), price: ENG_r(l.p, 4), lot: str_(l.lot), exp: exp, mfg: str_(l.mfg), lotPic: lotPic, user: s.name, sig: o.sig, reason: o.reason, doc: o.doc, ft: o.ft, rem: rem, fund: o.fund, loan: o.loan, party: o.party, docPic: o.docPic || '' });
    ids.push(id); total += l.q * l.p;
    const ol = { item: it.id, name: it.name, unit: it.unit, q: ENG_r(l.q, 4), p: ENG_r(l.p, 4), lot: str_(l.lot), exp: exp, mfg: str_(l.mfg), tx: id };
    if (l.note) ol.note = str_(l.note);
    if (lotPic) ol.pic = lotPic;
    out.push(ol);
  });
  return { ids: ids, lines: out, total: ENG_r(total, 2) };
}
/* จ่ายออก: lines [{item,q,lot?}] — ล็อตที่ระบุก่อน แล้วตามด้วยหมดอายุก่อน-จ่ายก่อน (FEFO) */
function issueCore_(ctx, o, s) {
  const allowNeg = ctx.st.doc.allowNegative || o.allowShort;
  const ids = [], out = []; let total = 0;
  const lines = mergeLines_(o.lines.filter(function (l) { return l.q > 0; }), 'q');
  if (!lines.length) throw err_('ไม่มีรายการที่จะจ่าย');
  lines.forEach(function (l) {
    const it = ctx.M[l.item]; if (!it) throw err_('ไม่พบยารหัส ' + l.item);
    const led = ENG_ledger(ctx.G[it.id] || [], {});
    if (o.blockEmpty) blockEmpty_(it, led, o.dt);   // 9.4 ห้ามจ่ายยาที่คงเหลือ 0 / มีแต่ Lot หมดอายุ
    let lots = led.lots, expQ = 0;
    if (o.skipExpired) {   // 9.2 ไม่ตัดจ่ายจาก Lot ที่หมดอายุแล้ว (ต้องจำหน่ายตามระเบียบ)
      const d0 = ENG_day0(o.dt || Date.now());
      lots = led.lots.filter(function (x) { const bad = x.q > 1e-9 && x.exp && x.exp < d0; if (bad) expQ += x.q; return !bad; });
    }
    const a = ENG_alloc(lots, l.q, l.lot == null ? null : l.lot, !!o.strict);
    if (a.short > 0) {
      if (!allowNeg || expQ > 0) throw err_(it.name + (l.lot ? ' ล็อต ' + l.lot : '') + ' คงเหลือไม่พอ (คงเหลือ ' + ENG_r(l.q - a.short, 4) + ' ' + it.unit + ' ต้องการ ' + l.q + ')' + (expQ > 0 ? ' • มี Lot หมดอายุแล้ว ' + ENG_r(expQ, 4) + ' ' + it.unit + ' ที่จ่ายไม่ได้ — ให้จำหน่ายยาหมดอายุ' : ''));
      a.parts.push({ q: a.short, p: led.lastPrice || it.price || 0, lot: l.lot || '', exp: null, mfg: '' });
    }
    let val = 0;
    a.parts.forEach(function (pt) {
      const id = pushTx_(ctx, { item: it.id, dt: o.dt, qty: -pt.q, price: pt.p, lot: pt.lot, exp: pt.exp, mfg: pt.mfg, user: s.name, sig: o.sig, reason: o.reason, doc: o.doc, ft: o.ft, rem: o.rem, fund: '', loan: o.loan, party: o.party });
      ids.push(id); val += pt.q * pt.p;
    });
    total += val;
    out.push({ item: it.id, name: it.name, unit: it.unit, q: l.q, val: ENG_r(val, 2), parts: a.parts.map(function (x) { return { q: x.q, p: x.p, lot: x.lot, exp: x.exp }; }) });
  });
  return { ids: ids, lines: out, total: ENG_r(total, 2) };
}
function sigFile_(b64, ctx, tag) {
  if (!b64) return '';
  const pre = ctx.preId || newInvId_(ctx.used); ctx.preId = pre;
  return saveFile_(b64, 'image/png', 'Inventory_Images', pre + '.' + (tag || 'signature') + '.' + hhmmss_() + '.png');
}
function docFile_(b64, no, tag, mime) { return b64 ? saveFile_(b64, mime || 'image/png', 'V9_Files', safeName_(no) + '.' + tag + '.' + hhmmss_() + (mime === 'image/jpeg' ? '.jpg' : '.png')) : ''; }
function safeName_(s) { return String(s).replace(/[\/\\?#%:*"<>|]/g, '-'); }
function cleanLines_(lines) {
  return (lines || []).map(function (l) {
    return { item: str_(l.item), q: ENG_r(num_(l.q), 4), p: ENG_r(num_(l.p), 4), lot: l.lot == null ? undefined : str_(l.lot), exp: l.exp ? Number(l.exp) : null, mfg: str_(l.mfg), pic: l.pic || null, note: str_(l.note).slice(0, 300), nl: l.nl == null || l.nl === '' ? undefined : Number(l.nl) };
  }).filter(function (l) { return l.item && l.q; });
}

/* =====================================================================
 * รับยาเข้าคลัง
 * ===================================================================== */
API.saveReceive = {
  perm: 'receive',
  run: function (p, s) {
    const lines = cleanLines_(p.lines);
    if (!lines.length) throw err_('กรุณาเพิ่มรายการยาที่รับเข้าอย่างน้อย 1 รายการ');
    lines.forEach(function (l) { if (l.q <= 0) throw err_('จำนวนรับต้องมากกว่า 0'); if (l.p < 0) throw err_('ราคาต่อหน่วยต้องไม่ติดลบ'); });
    const res = withLock_(function () {
      const ctx = ctx_();
      lines.forEach(function (l) { if (!ctx.M[l.item]) throw err_('ไม่พบยารหัส ' + l.item + ' ในทะเบียน'); });
      requireActiveLines_(ctx,lines);
      const dt = Number(p.dt) || Date.now();
      const reason = str_(p.reason) || ctx.st.reasons.in[0];
      rememberReason_('in', reason);
      const no = nextSeq_('R', dt);
      const sig = sigFile_(p.sig, ctx);
      const files = docFilesIn_(p.files, 6, function (f, i) { return docFile_(f.b64, no, 'แนบ' + (i + 1), 'image/jpeg'); });   // 9.8 รูปใหม่ หรือรูปเดิมที่เคยแนบ
      const R = receiveCore_(ctx, { dt: dt, reason: reason, ft: str_(p.ft), fund: str_(p.fund), doc: no, rem: str_(p.remark), sig: sig, lines: lines, docPic: files[0] || '' }, s);
      writeCtx_(ctx);
      if (p.nno) R.lines.forEach(function (ol, i) { if (lines[i].nl != null) ol.nl = lines[i].nl; });   // 9.3 บรรทัดของใบส่งของที่รับ
      if (p.updatePrice) {
        const pc = ctx.I.H.c('Price');
        if (pc) lines.forEach(function (l) { const it = ctx.M[l.item]; if (l.p > 0 && it.price !== l.p) { ctx.I.sh.getRange(it._r, pc).setValue(val_(l.p)); it.price = l.p; } });
      }
      const doc = {
        no: no, type: 'R', status: 'รับแล้ว', dt: dt, createdAt: Date.now(), createdBy: s.name, ft: str_(p.ft), fund: str_(p.fund), ref: str_(p.ref), reason: reason, remark: str_(p.remark),
        lines: R.lines, total: R.total, sigs: sig ? { officer: sig } : {}, files: files, txIds: R.ids, issuedBy: s.name, issuedAt: Date.now(), extra: p.qno ? { qno: str_(p.qno) } : {}
      };
      if (p.nno) doc.extra.nno = str_(p.nno);
      saveDoc_(doc);
      if (p.qno) qReceived_(str_(p.qno), R.lines, no, 1);
      if (p.nno) noteReceived_(str_(p.nno), R.lines, no, 1);
      return { no: no, total: doc.total };
    });
    log_(s.name, 'receive', res);
    return res;
  }
};
/* ปรับยอดรับของตามใบเบิก (sign = 1 รับเพิ่ม, -1 ยกเลิกใบรับ) */
function qReceived_(qno, lines, rno, sign) {
  try {
    const q = getDoc_(qno); if (q.type !== 'Q') return;
    const add = {}; lines.forEach(function (l) { add[l.item] = (add[l.item] || 0) + l.q * sign; });
    q.lines.forEach(function (l) { if (add[l.item]) l.rcv = Math.max(0, ENG_r((l.rcv || 0) + add[l.item], 4)); });
    q.extra = q.extra || {}; q.extra.recv = (q.extra.recv || []).filter(function (x) { return x !== rno; });
    if (sign > 0) q.extra.recv.push(rno);
    if (q.status !== 'ยกเลิก') {
      const any = q.lines.some(function (l) { return (l.rcv || 0) > 0; }), all = q.lines.every(function (l) { return (l.rcv || 0) >= l.q - 1e-9; });
      q.status = all ? 'รับครบแล้ว' : any ? 'รับบางส่วน' : 'ส่งเบิกแล้ว';
    }
    saveDoc_(q);
  } catch (e) { }
}

/* =====================================================================
 * ใบเบิกพัสดุ (เบิกยาจากโรงพยาบาลแม่ข่าย/ผู้ขาย ตามแผนเบิกยา)
 * ===================================================================== */
API.saveQ = {
  perm: 'plan',
  run: function (p, s) {
    const lines = cleanLines_(p.lines).filter(function (l) { return l.q > 0; });
    if (!lines.length) throw err_('กรุณาเลือกรายการยาที่จะเบิก');
    const res = withLock_(function () {
      const I = itemsData_(), M = {}; I.items.forEach(function (x) { M[x.id] = x; });
      const dt = Number(p.dt) || Date.now(), no = nextSeq_('Q', dt);
      let total = 0;
      const L = lines.map(function (l) {
        const it = M[l.item]; if (!it) throw err_('ไม่พบยารหัส ' + l.item);
        total += l.q * l.p;
        return { item: it.id, name: it.name, unit: it.unit, q: l.q, p: l.p, bal: num_((p.bal || {})[it.id]), rcv: 0 };
      });
      const doc = { no: no, type: 'Q', status: 'ส่งเบิกแล้ว', dt: dt, createdAt: Date.now(), createdBy: s.name, requester: str_(p.requester) || s.name, reqPos: p.reqPos != null ? str_(p.reqPos) : (!str_(p.requester) || str_(p.requester) === s.name ? s.pos || '' : ''), ft: str_(p.ft) || settings_().supplier, purpose: str_(p.purpose), remark: str_(p.remark), lines: L, total: ENG_r(total, 2), sigs: {}, txIds: [], extra: { recv: [] } };
      if (p.sig) doc.sigs.requester = docFile_(p.sig, no, 'requester');
      saveDoc_(doc);
      return { no: no, total: doc.total };
    });
    log_(s.name, 'q.create', res);
    return res;
  }
};

/* =====================================================================
 * ขอเบิก / อนุมัติ / จ่ายยา (ตัดจ่ายแบบหมดอายุก่อน-จ่ายก่อน)
 * ===================================================================== */
function issueDoc_(ctx, doc, issueLines, opt, s) {
  requireActiveLines_(ctx,issueLines);
  const dt = Number(opt.dt) || Date.now();
  const sig = sigFile_(opt.sigIssuer, ctx);
  const R = issueCore_(ctx, { skipExpired: (ctx.st.safety || {}).skipExpired !== false, blockEmpty: (ctx.st.safety || {}).blockEmpty !== false, dt: dt, reason: doc.reason || ctx.st.reasons.out[0], doc: doc.no, ft: (doc.requester || '') + (doc.dept ? ' (' + doc.dept + ')' : ''), rem: doc.purpose, sig: sig, lines: issueLines }, s);
  writeCtx_(ctx);
  const by = {}; R.lines.forEach(function (l) { const z = by[l.item] || (by[l.item] = { q: 0, val: 0, parts: [] }); z.q = ENG_r(z.q + l.q, 4); z.val = ENG_r(z.val + l.val, 2); z.parts = z.parts.concat(l.parts); });
  (doc.lines || []).forEach(function (l) { const z = by[l.item]; l.qIss = z ? z.q : 0; l.val = z ? z.val : 0; l.parts = z ? z.parts : []; });
  doc.total = R.total; doc.txIds = R.ids; doc.status = 'จ่ายแล้ว';
  doc.issuedBy = s.name; doc.issuedAt = dt; doc.receiver = str_(opt.receiver) || doc.requester;
  doc.sigs = doc.sigs || {};
  if (sig) doc.sigs.issuer = sig;
  if (opt.sigReceiver) doc.sigs.receiver = docFile_(opt.sigReceiver, doc.no, 'receiver');
  return doc;
}
API.saveRequest = {
  perm: 'req',
  run: function (p, s) {
    const direct = p.mode === 'direct';
    if (direct && !can_(s, 'issue')) throw err_('เฉพาะเจ้าหน้าที่คลังยาเท่านั้นที่จ่ายยาทันทีได้');
    const raw = cleanLines_(p.lines).filter(function (l) { return l.q > 0; });
    const lines = mergeLines_(raw.map(function (l) { return { item: l.item, q: l.q }; }), 'q');
    if (!lines.length) throw err_('กรุณาเพิ่มรายการยาที่ต้องการเบิก');
    /* 9.3 จ่ายทันทีระบุ Lot ได้ (เช่น จ่ายต่อจากใบรับ) — ไม่ระบุ = หมดอายุก่อน-จ่ายก่อน */
    const issueLines = direct ? mergeLines_(raw.map(function (l) { return l.lot ? { item: l.item, q: l.q, lot: l.lot } : { item: l.item, q: l.q }; }), 'q') : lines;
    const res = withLock_(function () {
      const ctx = ctx_(), st = ctx.st;
      lines.forEach(function (l) { if (!ctx.M[l.item]) throw err_('ไม่พบยารหัส ' + l.item); });
      requireActiveLines_(ctx,lines);
      const dt = Number(p.dt) || Date.now(), now = Date.now();
      const no = nextSeq_('I', dt);
      const sigs = {};
      if (p.sig) sigs.requester = docFile_(p.sig, no, 'requester');
      const needApprove = st.doc.requireApproval && !direct;
      const doc = {
        no: no, type: 'I', status: needApprove ? 'รออนุมัติ' : 'อนุมัติแล้ว', dt: dt, createdAt: now, createdBy: s.name,
        requester: str_(p.requester) || s.name, reqPos: p.reqPos != null ? str_(p.reqPos) : (!str_(p.requester) || str_(p.requester) === s.name ? s.pos || '' : ''), dept: str_(p.dept), purpose: str_(p.purpose), remark: str_(p.remark), reason: str_(p.reason) || st.reasons.out[0],
        lines: lines.map(function (l) { const it = ctx.M[l.item]; return { item: l.item, name: it.name, unit: it.unit, qReq: l.q, qApp: needApprove ? null : l.q, qIss: null }; }),
        total: 0, sigs: sigs, txIds: []
      };
      if (!needApprove) { doc.approvedBy = direct ? s.name : '-'; doc.approvedAt = now; doc.approveNote = direct ? 'จ่ายทันทีโดยเจ้าหน้าที่คลังยา' : 'ไม่ต้องขออนุมัติ (ตามการตั้งค่า)'; }
      if (direct) issueDoc_(ctx, doc, issueLines, { receiver: doc.requester, sigIssuer: p.sigIssuer, sigReceiver: p.sig, dt: dt }, s);
      saveDoc_(doc);
      rememberReason_('out', doc.reason);
      rememberPerson_(doc.requester, doc.reqPos, doc.dept);
      return { no: no, status: doc.status, total: doc.total };
    });
    log_(s.name, direct ? 'issue.direct' : 'request', res);
    return res;
  }
};
API.approveRequest = {
  perm: 'approve',
  run: function (p, s) {
    const res = withLock_(function () {
      const d = getDoc_(str_(p.no));
      if (d.type !== 'I') throw err_('เอกสารนี้ไม่ใช่ใบจ่ายยา');
      if (d.status !== 'รออนุมัติ') throw err_('เอกสารนี้อยู่ในสถานะ "' + d.status + '" แล้ว');
      const q = {}; (p.lines || []).forEach(function (l) { q[str_(l.item)] = num_(l.q); });
      if (p.approve) {
        d.status = 'อนุมัติแล้ว';
        d.lines.forEach(function (l) { l.qApp = q[l.item] != null ? Math.max(0, q[l.item]) : l.qReq; });
        if (!d.lines.some(function (l) { return l.qApp > 0; })) throw err_('จำนวนอนุมัติเป็น 0 ทุกรายการ ให้เลือก "ไม่อนุมัติ" แทน');
      } else d.status = 'ไม่อนุมัติ';
      d.approvedBy = s.name; d.approvedAt = Date.now(); d.approveNote = str_(p.note);
      if (p.sig) d.sigs.approver = docFile_(p.sig, d.no, 'approver');
      saveDoc_(d);
      return { no: d.no, status: d.status };
    });
    log_(s.name, 'approve', res);
    return res;
  }
};
API.issueRequest = {
  perm: 'issue',
  run: function (p, s) {
    const res = withLock_(function () {
      const d = getDoc_(str_(p.no));
      if (d.type !== 'I') throw err_('เอกสารนี้ไม่ใช่ใบจ่ายยา');
      if (d.status !== 'อนุมัติแล้ว') throw err_('จ่ายได้เฉพาะใบเบิกที่อนุมัติแล้ว (สถานะปัจจุบัน: ' + d.status + ')');
      const q = {}; (p.lines || []).forEach(function (l) { q[str_(l.item)] = num_(l.q); });
      const lines = d.lines.map(function (l) { return { item: l.item, q: ENG_r(q[l.item] != null ? q[l.item] : (l.qApp != null ? l.qApp : l.qReq), 4) }; });
      issueDoc_(ctx_(), d, lines, { receiver: p.receiver, sigIssuer: p.sigIssuer, sigReceiver: p.sigReceiver, dt: p.dt }, s);
      saveDoc_(d);
      rememberPerson_(d.receiver);
      return { no: d.no, total: d.total };
    });
    log_(s.name, 'issue', res);
    return res;
  }
};

/* =====================================================================
 * ยืม / ให้ยืม / คืน (ระเบียบฯ ข้อ 207–211: ยืมพัสดุสิ้นเปลืองต้องคืนเป็นพัสดุประเภท ชนิด ปริมาณเดียวกัน)
 * ===================================================================== */
API.saveLoan = {
  perm: 'loan',
  run: function (p, s) {
    const kind = p.kind === 'borrow' ? 'borrow' : 'lend';
    const lines = cleanLines_(p.lines).filter(function (l) { return l.q > 0; });
    if (!lines.length) throw err_('กรุณาเพิ่มรายการยา');
    if (!str_(p.party)) throw err_('กรุณาระบุหน่วยงาน' + (kind === 'lend' ? 'ผู้ยืม' : 'ที่ให้ยืม'));
    const res = withLock_(function () {
      const ctx = ctx_(), dt = Number(p.dt) || Date.now();
      requireActiveLines_(ctx,lines);
      const no = nextSeq_('L', dt);
      const sig = sigFile_(p.sig, ctx);
      const party = str_(p.party);
      let R;
      if (kind === 'lend') R = issueCore_(ctx, { skipExpired: (ctx.st.safety || {}).skipExpired !== false, blockEmpty: (ctx.st.safety || {}).blockEmpty !== false, dt: dt, reason: sysReason_('lendOut', ctx), doc: no, ft: party, party: party, rem: str_(p.purpose), sig: sig, loan: no, lines: lines.map(function (l) { return { item: l.item, q: l.q }; }) }, s);
      else R = receiveCore_(ctx, { dt: dt, reason: sysReason_('borrowIn', ctx), doc: no, ft: party, party: party, rem: str_(p.purpose), sig: sig, loan: no, fund: '', lines: lines }, s);
      writeCtx_(ctx);
      const L = R.lines.map(function (l) { const o = Object.assign({}, l); o.qRet = 0; delete o.tx; if (kind === 'borrow') o.val = ENG_r(l.q * l.p, 2); return o; });
      const doc = {
        no: no, type: 'L', status: 'ค้างคืน', dt: dt, createdAt: Date.now(), createdBy: s.name, requester: str_(p.contact), reqPos: str_(p.contactPos), ft: party, purpose: str_(p.purpose), remark: str_(p.remark),
        reason: sysReason_(kind === 'lend' ? 'lendOut' : 'borrowIn', ctx), lines: L, total: R.total, sigs: sig ? { officer: sig } : {}, txIds: R.ids,
        issuedBy: s.name, issuedAt: dt, extra: { kind: kind, party: party, due: p.due ? Number(p.due) : null, returns: [] }
      };
      if (p.sigParty) doc.sigs.party = docFile_(p.sigParty, no, 'party');
      saveDoc_(doc);
      rememberPerson_(doc.requester, doc.reqPos);
      return { no: no, total: doc.total };
    });
    log_(s.name, 'loan.' + kind, res);
    return res;
  }
};
API.returnLoan = {
  perm: 'loan',
  run: function (p, s) {
    const res = withLock_(function () {
      const d = getDoc_(str_(p.no));
      if (d.type !== 'L') throw err_('เอกสารนี้ไม่ใช่การยืม/ให้ยืม');
      if (d.status === 'ยกเลิก' || d.status === 'คืนครบแล้ว') throw err_('เอกสารนี้อยู่ในสถานะ "' + d.status + '"');
      const kind = d.extra.kind, ctx = ctx_(), dt = Number(p.dt) || Date.now();
      const want = {}; d.lines.forEach(function (l) { want[l.item] = ENG_r(l.q - (l.qRet || 0), 4); });
      const lines = cleanLines_(p.lines).filter(function (l) { return l.q > 0; });
      if (!lines.length) throw err_('กรุณาระบุจำนวนที่คืน');
      const sumBy = {}; lines.forEach(function (l) { sumBy[l.item] = (sumBy[l.item] || 0) + l.q; });
      Object.keys(sumBy).forEach(function (id) {
        if (want[id] == null) throw err_('รายการ ' + id + ' ไม่อยู่ในเอกสารนี้');
        if (sumBy[id] > want[id] + 1e-9) throw err_((ctx.M[id] || {}).name + ' คืนเกินจำนวนที่ค้าง (ค้าง ' + want[id] + ')');
      });
      const sig = sigFile_(p.sig, ctx), party = d.extra.party || d.ft;
      let R;
      if (kind === 'lend') R = receiveCore_(ctx, { dt: dt, reason: sysReason_('lendBack', ctx), doc: d.no, ft: party, party: party, rem: 'รับคืนตาม ' + d.no, sig: sig, loan: d.no, lines: lines }, s);
      else R = issueCore_(ctx, { dt: dt, reason: sysReason_('borrowBack', ctx), doc: d.no, ft: party, party: party, rem: 'คืนตาม ' + d.no, sig: sig, loan: d.no, lines: lines.map(function (l) { return { item: l.item, q: l.q }; }) }, s);
      writeCtx_(ctx);
      d.lines.forEach(function (l) { if (sumBy[l.item]) l.qRet = ENG_r((l.qRet || 0) + sumBy[l.item], 4); });
      d.extra.returns = d.extra.returns || [];
      d.extra.returns.push({ dt: dt, by: s.name, receiver: str_(p.receiver), lines: R.lines.map(function (l) { const o = Object.assign({}, l); delete o.tx; return o; }), tx: R.ids, sig: sig, sigParty: p.sigParty ? docFile_(p.sigParty, d.no, 'party-return') : '' });
      d.txIds = (d.txIds || []).concat(R.ids);
      d.status = d.lines.every(function (l) { return (l.qRet || 0) >= l.q - 1e-9; }) ? 'คืนครบแล้ว' : 'คืนบางส่วน';
      saveDoc_(d);
      rememberPerson_(p.receiver);
      return { no: d.no, status: d.status };
    });
    log_(s.name, 'loan.return', res);
    return res;
  }
};

/* =====================================================================
 * จำหน่ายยาหมดอายุ / เสื่อมสภาพ (ระเบียบฯ ข้อ 215 – ทำลาย/โอน/ขาย/แปรสภาพ) — ตัดจ่ายตามล็อตที่เลือก
 * ===================================================================== */
API.saveDispose = {
  perm: 'dispose',
  run: function (p, s) {
    const lines = (p.lines || []).map(function (l) { return { item: str_(l.item), q: ENG_r(num_(l.q), 4), lot: str_(l.lot) }; }).filter(function (l) { return l.item && l.q > 0; });
    if (!lines.length) throw err_('กรุณาเลือกล็อตยาที่จะจำหน่าย');
    const res = withLock_(function () {
      const ctx = ctx_(), dt = Number(p.dt) || Date.now(), no = nextSeq_('D', dt);
      const sig = sigFile_(p.sig, ctx);
      const reason = str_(p.reason) || sysReason_('dispose', ctx);
      const R = issueCore_(ctx, { dt: dt, reason: reason, doc: no, ft: str_(p.method) || 'ทำลาย', rem: str_(p.remark), sig: sig, strict: true, lines: lines }, s);
      writeCtx_(ctx);
      const doc = { no: no, type: 'D', status: 'จำหน่ายแล้ว', dt: dt, createdAt: Date.now(), createdBy: s.name, ft: str_(p.method) || 'ทำลาย', purpose: str_(p.cause), remark: str_(p.remark), reason: reason,
        lines: R.lines, total: R.total, sigs: sig ? { officer: sig } : {}, txIds: R.ids, issuedBy: s.name, issuedAt: dt, extra: { ref: str_(p.ref) } };
      saveDoc_(doc);
      return { no: no, total: doc.total };
    });
    log_(s.name, 'dispose', res);
    return res;
  }
};

/* =====================================================================
 * ยกเลิกเอกสาร / แก้ไข-ลบรายการ / คำนวณยอดคงเหลือ (Total Stock) ใหม่
 * ===================================================================== */
function guardRemoval_(T, ids, label) {
  if (settings_().doc.allowNegative) return;
  const set = {}; ids.forEach(function (x) { set[x] = 1; });
  const before = {}, after = {}, hit = {};
  T.tx.forEach(function (t) { (before[t.item] = before[t.item] || []).push(t); if (set[t.id]) hit[t.item] = 1; else (after[t.item] = after[t.item] || []).push(t); });
  Object.keys(hit).forEach(function (id) {
    const b = ENG_ledger(before[id] || [], {}), a = ENG_ledger(after[id] || [], {});
    if (a.closeQ < -1e-9 && b.closeQ >= -1e-9) throw err_((label || 'ทำรายการไม่ได้') + ': ' + ((before[id][0] || {}).name || id) + ' ถูกจ่ายออกไปแล้ว ยอดคงเหลือจะติดลบ');
  });
}
function recalcTotals_(itemIds) {
  const T = txData_(), H = T.H, cS = H.c('Total Stock'), cP = H.c('Total Price');
  if (!cS || T.last < 2) return 0;
  const comp = computedCols_(T.sh, H.n); if (comp[cS - 1]) return 0;
  const n = T.last - 1;
  const fS = T.sh.getRange(2, cS, n, 1).getFormulas();
  if (fS.some(function (r) { return !!r[0]; })) return 0;
  const rS = T.sh.getRange(2, cS, n, 1), vS = rS.getValues();
  const okP = cP && !comp[cP - 1] && !T.sh.getRange(2, cP, n, 1).getFormulas().some(function (r) { return !!r[0]; });
  const rP = okP ? T.sh.getRange(2, cP, n, 1) : null, vP = rP ? rP.getValues() : null;
  const want = {}; (itemIds || []).forEach(function (id) { want[id] = 1; });
  const G = {}; T.tx.forEach(function (t) { if (!itemIds || want[t.item]) (G[t.item] = G[t.item] || []).push(t); });
  let ch = 0;
  Object.keys(G).forEach(function (id) {
    let q = 0;
    G[id].slice().sort(ENG_cmp).forEach(function (t) {
      q = ENG_r(q + t.qty, 4); const i = t._r - 2;
      if (vS[i][0] === '' || num_(vS[i][0]) !== q) { vS[i][0] = q; ch++; }
      if (vP) { const v = ENG_r(q * t.price, 2); if (vP[i][0] === '' || num_(vP[i][0]) !== v) { vP[i][0] = v; ch++; } }
    });
  });
  if (ch) { rS.setValues(vals_(vS)); if (rP) rP.setValues(vals_(vP)); }
  return ch;
}
API.recalcStock = { perm: 'settings', run: function (p, s) { const n = withLock_(function () { return recalcTotals_(null); }); log_(s.name, 'recalc', n); return { changed: n }; } };
API.cancelDoc = {
  perm: 'req',
  run: function (p, s) {
    const res = withLock_(function () {
      const d = getDoc_(str_(p.no));
      if (d.status === 'ยกเลิก') throw err_('เอกสารนี้ถูกยกเลิกไปแล้ว');
      const hasTx = (d.txIds || []).length > 0;
      let removed = [];
      if (hasTx) {
        if (!can_(s, 'tx.edit')) throw err_('เอกสารที่บันทึกรับ/จ่ายแล้ว ยกเลิกได้เฉพาะเจ้าหน้าที่คลังยาหรือผู้ดูแลระบบ');
        const T = txData_();
        T.tx.forEach(function (t) { if (d.txIds.indexOf(t.id) >= 0) fyGuard_(t.dt); });
        guardRemoval_(T, d.txIds, 'ยกเลิกไม่ได้');
        const items = {}; T.tx.forEach(function (t) { if (d.txIds.indexOf(t.id) >= 0) items[t.item] = 1; });
        removed = deleteRowsByKeys_(T.sh, T.H.c('Inventory ID'), d.txIds);
        recalcTotals_(Object.keys(items));
      } else if (d.type === 'Q') {
        if (!(can_(s, 'plan') || d.createdBy === s.name)) throw err_('ไม่มีสิทธิ์ยกเลิกใบเบิกนี้');
      } else if (d.type === 'N') {
        if (!can_(s, 'receive')) throw err_('ไม่มีสิทธิ์ยกเลิกใบส่งของ');
        if ((d.lines || []).some(function (l) { return (l.recv || 0) > 0; })) throw err_('ใบส่งของนี้รับเข้าคลังแล้วบางรายการ — ใช้ "ปิดใบส่งของ" แทน หรือยกเลิกใบรับที่ผูกไว้ก่อน');
      } else if (!(can_(s, 'issue') || can_(s, 'approve') || d.createdBy === s.name)) {
        throw err_('ยกเลิกได้เฉพาะผู้ขอเบิก เจ้าหน้าที่คลังยา หรือผู้อนุมัติ');
      }
      if (d.type === 'R' && d.extra && d.extra.qno) qReceived_(d.extra.qno, d.lines, d.no, -1);
      if (d.type === 'R' && d.extra && d.extra.nno) noteReceived_(d.extra.nno, d.lines, d.no, -1);
      d.status = 'ยกเลิก';
      d.remark = (d.remark ? d.remark + ' • ' : '') + 'ยกเลิกโดย ' + s.name + (p.reason ? ': ' + str_(p.reason) : '');
      d.extra = d.extra || {}; d.extra.cancelledTx = d.txIds; d.txIds = [];
      saveDoc_(d);
      return { no: d.no, removed: removed.length };
    });
    log_(s.name, 'doc.cancel', res);
    return res;
  }
};
API.updateDocInfo = {
  perm: 'receive',
  run: function (p, s) {
    return withLock_(function () {
      const d = getDoc_(str_(p.no));
      if (d.type !== 'R' && d.type !== 'Q') throw err_('แก้ไขข้อมูลอ้างอิงได้เฉพาะใบรับ/ใบเบิก');
      ['ref', 'remark', 'ft', 'fund', 'purpose'].forEach(function (k) { if (p[k] != null) d[k] = str_(p[k]); });
      saveDoc_(d);
      if (d.type === 'R') {
        const T = txData_(), ids = {}; (d.txIds || []).forEach(function (x) { ids[x] = 1; });
        const cFt = T.H.c('From-To'), cRem = T.H.c('Remark'), cFund = T.H.c('Fund');
        T.tx.forEach(function (t) {
          if (!ids[t.id]) return;
          if (cFt) T.sh.getRange(t._r, cFt).setValue(val_(d.ft));
          if (cRem) T.sh.getRange(t._r, cRem).setValue(val_(d.remark));
          if (cFund) T.sh.getRange(t._r, cFund).setValue(val_(d.fund));
        });
      }
      log_(s.name, 'doc.edit', { no: d.no });
      return true;
    });
  }
};
/* แก้ไข / ลบ รายการรับ-จ่ายรายแถว (เช่น รายการที่บันทึกจากแอป AppSheet) */
API.editTx = {
  perm: 'tx.edit',
  run: function (p, s) {
    return withLock_(function () {
      const T = txData_(); const t = T.tx.filter(function (x) { return x.id === str_(p.id); })[0];
      if (!t) throw err_('ไม่พบรายการ');
      if (t.doc && s.role !== 'admin') throw err_('รายการนี้อยู่ในเอกสาร ' + t.doc + ' ให้แก้ไขหรือยกเลิกที่เอกสาร');
      fyGuard_(t.dt); if (p.dt) fyGuard_(Number(p.dt));
      const H = T.H, put = cellSetter_(T.sh, H), set = function (k, v) { put(t._r, k, v); };
      if (p.qty != null) {
        const q = ENG_r(num_(p.qty), 4);
        if (!q || (q > 0) !== (t.qty > 0)) throw err_('จำนวนต้องไม่เป็น 0 และห้ามเปลี่ยนรายการรับเป็นจ่าย (หรือกลับกัน)');
        if (q !== t.qty && !settings_().doc.allowNegative) {
          const after = T.tx.filter(function (x) { return x.item === t.item; }).map(function (x) { return x.id === t.id ? Object.assign({}, x, { qty: q }) : x; });
          if (ENG_ledger(after, {}).closeQ < -1e-9 && ENG_ledger(T.tx.filter(function (x) { return x.item === t.item; }), {}).closeQ >= -1e-9) throw err_('แก้แล้วยอดคงเหลือจะติดลบ');
        }
        set('Amount', q);
      }
      if (p.price != null) set('price', ENG_r(num_(p.price), 4));
      if (p.dt) {
        const d = new Date(Number(p.dt));
        set('DateTime', d); set('Key In', new Date(d.getFullYear(), d.getMonth(), d.getDate())); set('Month KeyIn', d.getMonth() + 1); set('MONTH KeyIn', TH_MONTH[d.getMonth()]);
      }
      if (p.lot != null) set('Lot No.', str_(p.lot));
      if (p.exp !== undefined) {
        const e = p.exp ? new Date(Number(p.exp)) : '';
        set('Exp.', e); set('Exp.Date', e ? fmt_(e, 'dd/MM/yyyy') : '');
        [1, 2, 3].forEach(function (n) { set('ก่อน Exp.' + n + ' เดือน', e ? new Date(e.getTime() - n * 30 * 864e5) : ''); });
        set('วันหมดอายุคงเหลือ', e ? ENG_expDays(e.getTime(), Date.now()) : '');
      }
      if (p.ft != null) set('From-To', str_(p.ft));
      if (p.rem != null) set('Remark', str_(p.rem));
      recalcTotals_([t.item]);
      log_(s.name, 'tx.edit', { id: t.id, before: { qty: t.qty, price: t.price, dt: t.dt, lot: t.lot, exp: t.exp, ft: t.ft, rem: t.rem }, after: p });
      return true;
    });
  }
};
API.deleteTx = {
  perm: 'tx.edit',
  run: function (p, s) {
    return withLock_(function () {
      const T = txData_(); const t = T.tx.filter(function (x) { return x.id === str_(p.id); })[0];
      if (!t) throw err_('ไม่พบรายการ');
      if (t.doc && s.role !== 'admin') throw err_('รายการนี้อยู่ในเอกสาร ' + t.doc + ' ให้ยกเลิกที่เอกสาร');
      fyGuard_(t.dt);
      if (t.qty > 0) guardRemoval_(T, [t.id], 'ลบไม่ได้');
      const removed = deleteRowsByKeys_(T.sh, T.H.c('Inventory ID'), [t.id]);
      recalcTotals_([t.item]);
      log_(s.name, 'tx.delete', removed[0]);
      return true;
    });
  }
};

/* =====================================================================
 * ตรวจนับยาคงเหลือ (รายล็อต) และปรับปรุงยอด
 * ===================================================================== */
API.saveCount = {
  perm: 'count',
  run: function (p, s) {
    const res = withLock_(function () {
      const sh = waSheet_(WA.COUNTS);
      let id = str_(p.id), r = id ? findRow_(sh, 1, id) : 0;
      let createdBy = s.name, createdAt = new Date();
      if (r) {
        const old = sh.getRange(r, 1, 1, WA.COUNTS.head.length).getValues()[0];
        if (str_(old[3]) === 'ปรับยอดแล้ว') throw err_('รอบนี้ปรับยอดแล้ว แก้ไขไม่ได้');
        createdBy = old[6] || s.name; createdAt = old[7] || createdAt;
      } else id = nextSeq_('C', Number(p.dt) || Date.now());
      const row = [id, new Date(Number(p.dt) || Date.now()), str_(p.title) || 'ตรวจนับยาคงเหลือ', 'ร่าง', JSON.stringify(p.scope || []), JSON.stringify(p.committee || []), createdBy, createdAt, '', '', '[]', str_(p.note)];
      if (r) sh.getRange(r, 1, 1, row.length).setValues(vals_([row])); else putRow_(sh, row);
      replaceCountLines_(id, (p.lines || []).map(function (l) {
        return [id, str_(l.item), str_(l.lot), l.exp ? new Date(Number(l.exp)) : '', num_(l.sys), l.counted === '' || l.counted == null ? '' : num_(l.counted), str_(l.note), str_(l.by) || s.name, l.at ? new Date(Number(l.at)) : new Date()];
      }));
      return { id: id };
    });
    log_(s.name, 'count.save', res);
    return res;
  }
};
function replaceCountLines_(id, rows) {
  const sh = waSheet_(WA.CLINES), lr = sh.getLastRow(), n = WA.CLINES.head.length;
  const keep = lr > 1 ? sh.getRange(2, 1, lr - 1, n).getValues().filter(function (r) { return str_(r[0]) && str_(r[0]) !== id; }) : [];
  const all = keep.concat(rows);
  if (lr > 1) sh.getRange(2, 1, lr - 1, n).clearContent();
  if (all.length) {
    if (all.length + 1 > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), all.length + 1 - sh.getMaxRows());
    sh.getRange(2, 1, all.length, n).setValues(vals_(all));
  }
}
API.deleteCount = {
  perm: 'count',
  run: function (p, s) {
    return withLock_(function () {
      const sh = waSheet_(WA.COUNTS), r = findRow_(sh, 1, str_(p.id));
      if (!r) throw err_('ไม่พบรอบตรวจนับ');
      if (str_(sh.getRange(r, 4).getValue()) === 'ปรับยอดแล้ว') throw err_('รอบนี้ปรับยอดแล้ว ลบไม่ได้');
      sh.deleteRow(r); replaceCountLines_(str_(p.id), []);
      log_(s.name, 'count.delete', p.id);
      return true;
    });
  }
};
API.postCount = {
  perm: 'count',
  run: function (p, s) {
    const res = withLock_(function () {
      const C = countsData_().filter(function (c) { return c.id === str_(p.id); })[0];
      if (!C) throw err_('ไม่พบรอบตรวจนับ');
      if (C.status === 'ปรับยอดแล้ว') throw err_('รอบนี้ปรับยอดแล้ว');
      const ctx = ctx_(), dt = Date.now(), ids = [];
      const lines = C.lines.map(function (l) {
        if (l.counted == null) return l;
        const it = ctx.M[l.item]; if (!it) return l;
        const led = ENG_ledger(ctx.G[it.id] || [], {}), lk = ENG_lk(l.lot);
        let sys = 0, price = 0, exp = l.exp;
        led.lots.forEach(function (x) { if (x.lk === lk) { sys += x.q; if (!price) price = x.p; if (!exp) exp = x.exp; } });
        sys = ENG_r(sys, 4);
        const diff = ENG_r(l.counted - sys, 4);
        l.sys = sys;
        if (Math.abs(diff) < 1e-9) return l;
        const base = { dt: dt, doc: C.id, ft: 'ปรับปรุงยอดจากการตรวจนับ', rem: C.title + (l.note ? ' • ' + l.note : '') };
        if (diff > 0) {
          const R = receiveCore_(ctx, Object.assign({}, base, { reason: SYS_REASON.countPlus, lines: [{ item: it.id, q: diff, p: price || led.lastPrice || it.price || 0, lot: l.lot, exp: exp }] }), s);
          Array.prototype.push.apply(ids, R.ids);
        } else {
          const R = issueCore_(ctx, Object.assign({}, base, { reason: SYS_REASON.countMinus, strict: true, allowShort: true, lines: [{ item: it.id, q: -diff, lot: l.lot }] }), s);
          Array.prototype.push.apply(ids, R.ids);
        }
        return l;
      });
      writeCtx_(ctx);
      const sh = waSheet_(WA.COUNTS), r = findRow_(sh, 1, C.id);
      sh.getRange(r, 4).setValue(val_('ปรับยอดแล้ว'));
      sh.getRange(r, 9, 1, 3).setValues(vals_([[s.name, new Date(), JSON.stringify(ids)]]));
      replaceCountLines_(C.id, lines.map(function (l) { return [C.id, l.item, l.lot, l.exp ? new Date(l.exp) : '', l.sys, l.counted == null ? '' : l.counted, l.note, l.by, l.at ? new Date(l.at) : new Date()]; }));
      return { id: C.id, rows: ids.length };
    });
    log_(s.name, 'count.post', res);
    return res;
  }
};

/* =====================================================================
 * ตั้งค่า / ผู้ใช้
 * ===================================================================== */
API.saveSettings = {
  perm: 'settings', lock: true,
  run: function (p, s) {
    const k = str_(p.key);
    if (SETTING_KEYS.indexOf(k) < 0 || k === 'lastBackup' || k === 'folderId') throw err_('ไม่รู้จักค่าที่ตั้ง: ' + k);
    if (k === 'sigDate') { p.value = str_(p.value); if (SIG_DATE_MODES.indexOf(p.value) < 0) throw err_('ค่าวันที่ใต้ลายเซ็นไม่ถูกต้อง'); }   // 9.8.3
    putSetting_(k, p.value);
    log_(s.name, 'settings', k);
    if (k === 'org') rememberOrgName_((p.value || {}).name);
    return settings_();
  }
};
API.saveLabel = { perm: 'label', lock: true, run: function (p, s) { putSetting_('label', p.value || {}); log_(s.name, 'label.save', { size: (p.value && p.value.size) || '' }); return true; } };
API.saveUser = {
  perm: 'settings',
  run: function (p, s) {
    return withLock_(function () {
      const un = str_(p.username);
      if (!/^[A-Za-z0-9._\-]{3,30}$/.test(un)) throw err_('ชื่อผู้ใช้ใช้ได้เฉพาะ a-z 0-9 . _ - ยาว 3-30 ตัว');
      if (un.toLowerCase() === String(CONFIG.ADMIN_USERNAME).toLowerCase()) throw err_('ชื่อนี้สงวนไว้สำหรับผู้ดูแลหลัก');
      if (!ROLE_PERMS[p.role]) throw err_('บทบาทไม่ถูกต้อง');
      const sh = waSheet_(WA.USERS), U = usersTable_();
      const ex = U.filter(function (u) { return u.username.toLowerCase() === un.toLowerCase(); })[0];
      if (p.isNew && ex) throw err_('มีชื่อผู้ใช้นี้แล้ว');
      const pw = String(p.password || '');
      if ((!ex || p.isNew) && pw.length < 4) throw err_('รหัสผ่านอย่างน้อย 4 ตัวอักษร');
      if (pw && pw.length < 4) throw err_('รหัสผ่านอย่างน้อย 4 ตัวอักษร');
      let salt = ex ? ex.salt : '', hash = ex ? ex.hash : '';
      if (pw) { salt = Utilities.getUuid().slice(0, 8); hash = sha_(salt + pw); }
      const row = [un, hash, salt, str_(p.name), str_(p.pos), p.role, str_(p.dept), p.active === false ? 'N' : 'Y'];
      if (ex) sh.getRange(ex._r, 1, 1, row.length).setValues(vals_([row]));
      else putRow_(sh, row.concat([new Date(), '']));
      if (ex && pw) dropRemember_(un);   // ผู้ดูแลตั้งรหัสใหม่ให้ (ลืมรหัส) → เครื่องที่ค้างอยู่ต้องเข้าใหม่
      if (ex) bumpUserGen_();
      log_(s.name, 'user.save', { username: un, role: p.role });
      return true;
    });
  }
};
API.deleteUser = {
  perm: 'settings',
  run: function (p, s) {
    return withLock_(function () {
      const u = usersTable_().filter(function (x) { return x.username === str_(p.username); })[0];
      if (!u) throw err_('ไม่พบผู้ใช้');
      waSheet_(WA.USERS).deleteRow(u._r);
      bumpUserGen_();
      log_(s.name, 'user.delete', u.username);
      return true;
    });
  }
};
API.changePassword = {
  run: function (p, s) {
    const old = String(p.old == null ? '' : p.old), pw = String(p.pw == null ? '' : p.pw);
    if (pw.length < 4) throw err_('รหัสผ่านใหม่อย่างน้อย 4 ตัวอักษร');
    if (/^\s|\s$/.test(pw)) throw err_('รหัสผ่านต้องไม่ขึ้นต้นหรือลงท้ายด้วยช่องว่าง');
    if (pw === old) throw err_('รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสผ่านเดิม');
    return withLock_(function () {
      const isAdmin = s.username === CONFIG.ADMIN_USERNAME;
      let ps;
      if (isAdmin) {   // ผู้ดูแลหลัก: เก็บใน Script Properties (ลืมรหัส → รัน resetAdminPassword ใน Code.gs)
        if (!adminPwOk_(old)) { Utilities.sleep(600); throw err_('รหัสผ่านเดิมไม่ถูกต้อง'); }
        setAdminPw_(pw);
        ps = pwStamp_(CONFIG.ADMIN_USERNAME);
      } else {
        const u = usersTable_().filter(function (x) { return x.username === s.username; })[0];
        if (!u) throw err_('ไม่พบผู้ใช้');
        if (sha_(u.salt + old) !== u.hash) { Utilities.sleep(600); throw err_('รหัสผ่านเดิมไม่ถูกต้อง'); }
        const salt = Utilities.getUuid().slice(0, 8), hash = sha_(salt + pw);
        waSheet_(WA.USERS).getRange(u._r, 2, 1, 2).setValues(vals_([[hash, salt]]));
        ps = 'u' + hash.slice(0, 10);
      }
      keepSession_(s, ps);
      log_(s.name, 'user.password', s.username);
      return { changed: true, adminPw: isAdmin ? adminPwInfo_() : null };
    });
  }
};

/* =====================================================================
 * สำรองข้อมูล / บันทึกการใช้งาน
 * ===================================================================== */
/* TP DEV1 — track only complete pairs produced by this script and source pair.
 * Keep historical/manual imports outside the automatic retention queue. */
function backupGuard_(folder) {
  const a = folder.getSharingAccess();
  if (a === DriveApp.Access.ANYONE || a === DriveApp.Access.ANYONE_WITH_LINK) {
    throw err_('หยุดสำรองเพื่อป้องกันข้อมูลรั่วไหล โฟลเดอร์ปลายทางเปิดให้บุคคลทั่วไปหรือทุกคนที่มีลิงก์เข้าถึงได้ โปรดจำกัดสิทธิ์ปลายทางก่อนสำรอง', 'BACKUP_PUBLIC');
  }
  return folder;
}
function backupDataId_() {
  const id = CONFIG.DATA_SPREADSHEET_ID || PropertiesService.getScriptProperties().getProperty('DATA_SS_' + CONFIG.SPREADSHEET_ID);
  if (!id || id === CONFIG.SPREADSHEET_ID) throw err_('ไม่พบไฟล์ข้อมูลเว็บแยกจาก Items โปรดตรวจการเชื่อมต่อก่อนสำรอง');
  const f = DriveApp.getFileById(id);
  if (f.isTrashed()) throw err_('ไฟล์ข้อมูลเว็บอยู่ในถังขยะ');
  return id;
}
function rememberBackupPair_(folder, pre, did, files) {
  const keep = Math.max(1, Math.floor(Number(CONFIG.BACKUP_KEEP) || 7));
  const props = PropertiesService.getScriptProperties();
  const k = ['TP_BK1', CONFIG.SPREADSHEET_ID, did, folder.getId(), pre].join('|');
  const history = JSON.parse(props.getProperty(k) || '[]');
  if (!Array.isArray(history)) throw err_('อ่านประวัติการเก็บสำรองไม่ได้');
  const ids = files.map(function (f) { return f.getId(); });
  history.unshift(ids);
  props.setProperty(k, JSON.stringify(history.slice(0, keep)));
  history.slice(keep).forEach(function (pair) {
    if (!Array.isArray(pair) || pair.length !== 2 || pair[0] === pair[1]) return;
    const old = pair.map(function (id) {
      if (!id || ids.indexOf(id) !== -1 || id === CONFIG.SPREADSHEET_ID || id === did) return null;
      return DriveApp.getFileById(id);
    });
    const valid = old.every(function (f, i) {
      if (!f || f.isTrashed() || f.getName().indexOf(pre + '_' + (i ? 'ข้อมูลเว็บ' : 'ชีต') + '_') !== 0) return false;
      const parents = f.getParents();
      return parents.hasNext() && parents.next().getId() === folder.getId() && !parents.hasNext();
    });
    if (valid) old.forEach(function (f) { f.setTrashed(true); });
  });
}
function backupNow_(who, pre) {
  pre = pre || 'สำรอง';
  try {
    return withLock_(function () {
      const did = backupDataId_(), main = DriveApp.getFileById(CONFIG.SPREADSHEET_ID);
      if (main.isTrashed()) throw err_('ไฟล์ Items อยู่ในถังขยะ');
      const web = DriveApp.getFileById(did), folder = backupGuard_(backupFolder_());
      const stamp = fmt_(new Date(), 'yyyyMMdd_HHmmssSSS') + '_' + Utilities.getUuid().slice(0, 8);
      SpreadsheetApp.flush();
      const sheet = main.makeCopy(pre + '_ชีต_' + main.getName() + '_' + stamp, folder);
      const data = web.makeCopy(pre + '_ข้อมูลเว็บ_' + web.getName() + '_' + stamp, folder);
      if (!sheet.getId() || !data.getId() || sheet.getId() === data.getId()) throw err_('ตรวจสอบชุดสำรองไม่ได้');
      const info = { at: Date.now(), by: who, name: sheet.getName(), url: sheet.getUrl(), dataUrl: data.getUrl() };
      putSetting_('lastBackup', info);
      try { rememberBackupPair_(folder, pre, did, [sheet, data]); }
      catch (e) {
        info.warning = 'สำรองครบแล้ว แต่จัดเก็บชุดเก่าไม่สำเร็จ โปรดตรวจโฟลเดอร์สำรอง';
        try { log_(who, 'backup.retention', info.warning); } catch (ignore) { }
      }
      return info;
    });
  } catch (e) {
    const msg = 'สำรองไม่สำเร็จ กรุณาตรวจไฟล์ทั้งสองก่อนดำเนินการต่อ • ' + String(e.message || e);
    try { backupDataId_(); log_(who, 'backup.fail', msg); } catch (ignore) { console.warn('backup.fail'); }
    throw err_(msg, e.code || 'BACKUP_FAILED');
  }
}
function nightlyBackup() {
  return withLock_(function () {
    try { backupDataId_(); } catch (e) { console.error('backup.fail'); throw e; }
    _settings = null;
    const last = settings_().lastBackup;
    if (last && last.url && last.dataUrl && Date.now() - last.at < 20 * 3600 * 1000) return;
    backupNow_('อัตโนมัติ');   // 9.9.2 ไม่ส่งลิงก์ไฟล์สำรองกลับ (ฟังก์ชันนี้เรียกจากหน้าเว็บได้)
  });
}
API.backupNow = { perm: 'settings', run: function (p, s) { const r = backupNow_(s.name); log_(s.name, 'backup', r.name); return r; } };
API.backupTrigger = {
  perm: 'settings',
  run: function (p, s) {
    ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'nightlyBackup') ScriptApp.deleteTrigger(t); });
    if (p.on) ScriptApp.newTrigger('nightlyBackup').timeBased().everyDays(1).atHour(2).create();
    return { on: !!p.on };
  }
};
API.backupInfo = {
  perm: 'settings',
  run: function () {
    let on = false;
    try { on = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'nightlyBackup'; }); } catch (e) { }
    let folder = '', folderUrl = '', folderErr = '';   // 9.8.2 ที่เก็บไฟล์สำรอง = <โฟลเดอร์ของไฟล์ชีต> / V9_Backup
    try { folder = sheetFolder_().getName() + ' / ' + BACKUP_DIR; const b = backupFolder_(false); if (b) folderUrl = b.getUrl(); backupGuard_(b || sheetFolder_()); } catch (e) { folderErr = String(e.message || e); }
    let dataUrl = '';
    try { dataUrl = DriveApp.getFileById(backupDataId_()).getUrl(); } catch (e) { folderErr = folderErr || String(e.message || e); }
    return { on: on, last: settings_().lastBackup || null, folder: folder, folderUrl: folderUrl, folderErr: folderErr, dataUrl: dataUrl };
  }
};
API.logs = {
  perm: 'settings',
  run: function (p) {
    const sh = waSheet_(WA.LOG), lr = sh.getLastRow();
    if (lr < 2) return [];
    const n = Math.min(lr - 1, Number(p.limit) || 300);
    return sh.getRange(lr - n + 1, 1, n, 4).getValues().reverse().map(function (r) { return [toMs_(r[0]), str_(r[1]), str_(r[2]), String(r[3]).slice(0, 400)]; });
  }
};

/* =====================================================================
 * Web app entry
 * ===================================================================== */
function doGet(e) {
  const t = HtmlService.createTemplateFromFile('Index');
  const params = (e && e.parameter) || {};
  t.BOOT = JSON.stringify({
    cfg: siteCfg_(),
    params: params,
    guard: !fromSheet_()   // 9.9.2 ต้องเป็น true บนเว็บจริง = หน้าเว็บผ่านตัวกันข้อ (2) ไม่ได้
  }).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\$/g, '\\u0024').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  const out = t.evaluate()
    .setTitle(CONFIG.APP_NAME + ' • ' + siteTitle_())
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  try { out.setFaviconUrl(CONFIG.LOGO_URL); } catch (x) { }
  return out;
}
/* เรียกครั้งแรกจากตัวแก้ไขสคริปต์ เพื่ออนุญาตสิทธิ์และเตรียมแท็บ V9_ */
function setup() {
  applyConn_();
  PropertiesService.getScriptProperties().deleteProperty('SCHEMA_' + CONFIG.SPREADSHEET_ID);
  PropertiesService.getScriptProperties().deleteProperty('FOLDER_' + CONFIG.SPREADSHEET_ID);
  ensureSchema_();
  cache_().remove(ck_('base2'));
  const f = baseFolder_(), made = ensureImgDirs_(f, true);
  if (made.length) Logger.log('สร้างโฟลเดอร์รูปภาพ ' + made.join(', ') + ' ในโฟลเดอร์ ' + f.getName() + ' แล้ว');
  Logger.log('พร้อมใช้งาน: ' + ss_().getName() + ' • ทะเบียนยา ' + itemsData_().items.length + ' รายการ • รับ-จ่าย ' + txData_().tx.length + ' แถว • โฟลเดอร์รูป: ' + f.getName());
  Logger.log('ไฟล์ข้อมูลระบบเว็บ: ' + dss_().getName() + ' → ' + dss_().getUrl());
  const left = ss_().getSheets().map(function (s) { return s.getName(); }).filter(function (n) { return /^V9_/.test(n); });
  if (left.length) Logger.log('พบแท็บจากการติดตั้งครั้งก่อนในไฟล์ของ AppSheet: ' + left.join(', ') + ' — ลบทิ้งได้ (ข้อมูลย้ายมาไฟล์ข้อมูลระบบแล้ว)');
  if (CONFIG.SPREADSHEET_ID !== CONFIG_DEF.SPREADSHEET_ID) Logger.log('ใช้ชีตที่ตั้งค่าจากหน้าเว็บ (ต่างจาก CONFIG) — คืนค่าเดิมได้ด้วยฟังก์ชัน resetConnection');
  try { ensureTick_(); } catch (e) { }
  Logger.log('สิทธิ์ที่ใช้: Google Sheets, Drive, อีเมล (MailApp), เชื่อมต่อภายนอก (Telegram / LINE), ปฏิทิน (CalendarApp), ตัวตั้งเวลา');
}

/* =====================================================================
 * 🔌 การเชื่อมต่อชีต — ตั้งค่าได้จากหน้าเว็บ (เก็บใน Script Properties ใช้แทนค่าใน CONFIG)
 * ===================================================================== */
const CONN_KEYS = ['SPREADSHEET_ID', 'ITEMS_SHEET_NAME', 'INVENTORY_SHEET_NAME', 'DATA_SPREADSHEET_ID', 'APP_FOLDER_ID', 'APPSHEET_APP_NAME', 'SITE_TITLE', 'SUBTITLE', 'LOGO_URL'];
const CONFIG_DEF = (function () { const o = {}; CONN_KEYS.forEach(function (k) { o[k] = CONFIG[k]; }); return o; })();
function prop_(k, def) { try { const v = PropertiesService.getScriptProperties().getProperty(k); return v ? json_(v, def) : def; } catch (e) { return def; } }
function setProp_(k, v) {
  const s = JSON.stringify(v);
  if (s.length > 8800) throw err_('ข้อมูลการตั้งค่ายาวเกินไป (เกิน 9 KB) กรุณาลดจำนวนกฎหรือข้อความ');
  PropertiesService.getScriptProperties().setProperty(k, s);
}
function connRaw_() { return prop_('V9_CONN', {}) || {}; }
/* หัวเว็บ (ชื่อหน่วยงาน / สังกัด / โลโก้) เก็บแยก — เปลี่ยนชีตหรือคืนค่าการเชื่อมต่อแล้วไม่หาย */
const SITE_KEYS = ['SITE_TITLE', 'SUBTITLE', 'LOGO_URL'];
function siteRaw_() { return prop_('V9_SITE', {}) || {}; }
function applyConn_() {
  const c = connRaw_(), site = siteRaw_();
  CONN_KEYS.forEach(function (k) {
    if (Object.prototype.hasOwnProperty.call(site, k)) CONFIG[k] = String(site[k]);   // หัวเว็บ: ค่าว่างได้ (เช่น ไม่แสดงสังกัด)
    else CONFIG[k] = c[k] != null && c[k] !== '' ? String(c[k]) : CONFIG_DEF[k];
  });
  _ss = null; _dss = null; _settings = null;
  Object.keys(_wa).forEach(function (k) { delete _wa[k]; });
}
/* ชื่อที่หัวเว็บและหน้าเข้าสู่ระบบ: ค่าที่ตั้งเอง ถ้ายังไม่ตั้งใช้ชื่อหน่วยงานในหัวรายงาน (จำไว้ใน Script Properties เพื่อให้หน้าเข้าสู่ระบบแสดงได้ทันทีโดยไม่ต้องเปิดชีต) */
function orgNameKey_() { return 'ORGNAME_' + CONFIG.SPREADSHEET_ID; }
function rememberOrgName_(name) {
  name = str_(name); if (!name) return;
  try { const P = PropertiesService.getScriptProperties(); if (P.getProperty(orgNameKey_()) !== name) P.setProperty(orgNameKey_(), name); } catch (e) { }
}
function siteTitle_() {
  if (CONFIG.SITE_TITLE !== CONFIG_DEF.SITE_TITLE) return CONFIG.SITE_TITLE;
  try { return PropertiesService.getScriptProperties().getProperty(orgNameKey_()) || CONFIG.SITE_TITLE; } catch (e) { return CONFIG.SITE_TITLE; }
}
/* 9.5 ธีมสีเริ่มต้นของหน่วยงาน (ผู้ใช้เลือกเองในเครื่องได้ทับค่านี้) */
const THEME_T = ['teal', 'indigo', 'ocean', 'rose'], THEME_M = ['light', 'dark', 'auto'];
function themeCfg_() {
  const v = prop_('V9_THEME', null) || {};
  return { t: THEME_T.indexOf(v.t) >= 0 ? v.t : 'teal', m: THEME_M.indexOf(v.m) >= 0 ? v.m : 'light' };
}
API.themeSave = {
  perm: 'settings', lock: true,
  run: function (p, s) {
    if (THEME_T.indexOf(p.t) < 0 || THEME_M.indexOf(p.m) < 0) throw err_('ธีมสีหรือโหมดไม่ถูกต้อง');
    setProp_('V9_THEME', { t: p.t, m: p.m });
    log_(s.name, 'theme.save', { t: p.t, m: p.m });
    return siteCfg_();
  }
};
function siteCfg_() {
  return { title: siteTitle_(), subtitle: CONFIG.SUBTITLE, logo: CONFIG.LOGO_URL, app: CONFIG.APP_NAME, version: VERSION, credit: DEV_CREDIT, admin: CONFIG.ADMIN_USERNAME, theme: themeCfg_(),
    titleSet: CONFIG.SITE_TITLE !== CONFIG_DEF.SITE_TITLE, def: { title: CONFIG_DEF.SITE_TITLE, subtitle: CONFIG_DEF.SUBTITLE, logo: CONFIG_DEF.LOGO_URL } };
}
API.siteSave = {
  perm: 'settings', lock: true,
  run: function (p, s) {
    const P = PropertiesService.getScriptProperties();
    const raw = connRaw_(); let moved = false;
    SITE_KEYS.forEach(function (k) { if (raw[k] != null) { delete raw[k]; moved = true; } });   // ย้ายค่าที่เคยตั้งในหน้าเชื่อมต่อ (9.1.0)
    if (moved) { if (Object.keys(raw).length) setProp_('V9_CONN', raw); else P.deleteProperty('V9_CONN'); }
    if (p.reset) P.deleteProperty('V9_SITE');
    else {
      const title = str_(p.title).replace(/\s+/g, ' '), sub = str_(p.subtitle).replace(/\s+/g, ' '), logo = str_(p.logo);
      if (!title) throw err_('กรุณาใส่ชื่อหน่วยงาน');
      if (title.length > 120 || sub.length > 160) throw err_('ข้อความยาวเกินไป');
      if (logo && !/^https:\/\/\S+$/i.test(logo)) throw err_('ลิงก์โลโก้ต้องขึ้นต้นด้วย https://');
      const o = { SITE_TITLE: title, SUBTITLE: sub };
      if (logo) o.LOGO_URL = logo.slice(0, 500);
      setProp_('V9_SITE', o);
    }
    applyConn_();
    log_(s.name, 'site.save', p.reset ? 'reset' : { title: CONFIG.SITE_TITLE, subtitle: CONFIG.SUBTITLE });
    return siteCfg_();
  }
};
function parseSsId_(s) { s = str_(s); const m = /\/d\/([\w-]{20,})/.exec(s) || /^([\w-]{20,})$/.exec(s); return m ? m[1] : ''; }
function fillConn_(p) {
  const c = {};
  CONN_KEYS.forEach(function (k) { c[k] = p && p[k] != null ? str_(p[k]) : CONFIG[k]; });
  if (!c.ITEMS_SHEET_NAME) c.ITEMS_SHEET_NAME = CONFIG_DEF.ITEMS_SHEET_NAME;
  if (!c.INVENTORY_SHEET_NAME) c.INVENTORY_SHEET_NAME = CONFIG_DEF.INVENTORY_SHEET_NAME;
  return c;
}
/* ทดสอบการเชื่อมต่อโดยไม่เปลี่ยนค่าที่ใช้อยู่: เปิดไฟล์ • แท็บ/คอลัมน์ที่จำเป็น • ชื่อแอป AppSheet • โฟลเดอร์รูป • ไฟล์ข้อมูลเว็บ */
function connTest_(c) {
  const t0 = Date.now(), checks = [], info = {};
  const add = function (st, label, detail) { checks.push({ st: st, label: label, detail: detail || '' }); };
  const done = function () { info.ms = Date.now() - t0; return { ok: !checks.some(function (x) { return x.st === 'bad'; }), checks: checks, info: info }; };
  const id = parseSsId_(c.SPREADSHEET_ID);
  if (!id) { add('bad', 'รหัสชีต (SPREADSHEET_ID)', 'รูปแบบไม่ถูกต้อง — วางรหัส หรือลิงก์ของไฟล์ Google Sheets'); return done(); }
  info.id = id; info.current = id === CONFIG.SPREADSHEET_ID;
  let ss;
  try { ss = retry_(function () { return SpreadsheetApp.openById(id); }, 2); }
  catch (e) { add('bad', 'เปิดไฟล์ชีต', 'เปิดไม่ได้: ' + (e.message || e) + ' — ตรวจรหัส และบัญชีที่ติดตั้งสคริปต์ต้องมีสิทธิ์แก้ไขไฟล์นี้'); return done(); }
  info.name = ss.getName(); info.url = ss.getUrl();
  const tabs = ss.getSheets().map(function (s) { return s.getName(); }); info.tabs = tabs;
  add('ok', 'เปิดไฟล์ชีต', ss.getName() + ' • ' + tabs.length + ' แท็บ');
  const tab = function (name, need, label) {
    const sh = ss.getSheetByName(name);
    if (!sh) {
      const near = tabs.filter(function (t) { return t.toLowerCase() === String(name).toLowerCase(); })[0];
      add('bad', label, 'ไม่พบแท็บ "' + name + '"' + (near ? ' (พบ "' + near + '" ตัวพิมพ์ต่างกัน)' : '') + ' • แท็บที่มี: ' + tabs.slice(0, 25).join(', '));
      return null;
    }
    const H = hdr_(sh), miss = need.filter(function (k) { return !H.c(k); });
    const n = Math.max(0, lastKeyRow_(sh, H.c(need[0])) - 1);
    add(miss.length ? 'bad' : 'ok', label, (miss.length ? 'ไม่พบคอลัมน์ ' + miss.join(', ') + ' • ' : '') + 'แท็บ "' + name + '" ' + n + ' แถว ' + H.n + ' คอลัมน์');
    return { sh: sh, H: H, n: n };
  };
  const I = tab(c.ITEMS_SHEET_NAME || 'Items', ['Item ID', 'Name', 'Unit', 'Price', 'category'], 'แท็บทะเบียนยา');
  const V = tab(c.INVENTORY_SHEET_NAME || 'Inventory', ['Inventory ID', 'Item ID', 'DateTime', 'Amount', 'IN-OUT'], 'แท็บรับ-จ่าย');
  if (I) info.items = I.n;
  if (V) info.tx = V.n;
  const opt = ['receive-pay', 'Borrower', 'Vendors'].filter(function (n) { return tabs.some(function (t) { return t.toLowerCase() === n.toLowerCase(); }); });
  if (opt.length) add('info', 'ตารางอ้างอิงของ AppSheet', opt.join(', '));
  let app = str_(c.APPSHEET_APP_NAME);
  if (!app && V && V.n) {
    const col = V.H.c('SetURL') || V.H.c('Pic_Signature');
    if (col) {
      const k = Math.min(V.n, 300), vals = V.sh.getRange(V.n + 2 - k, col, k, 1).getValues();
      for (let i = vals.length - 1; i >= 0 && !app; i--) { const m = /appName=([^&]+)/.exec(String(vals[i][0] || '')); if (m) app = decodeURIComponent(m[1]); }
    }
  }
  info.app = app;
  add(app ? 'ok' : 'warn', 'ชื่อแอป AppSheet', app || 'ไม่พบในคอลัมน์ SetURL — ลายเซ็นที่บันทึกจากเว็บจะยังไม่แสดงในแอปจนกว่าจะระบุชื่อแอป');
  try {
    let F, how;
    const fid = parseFolderId_(c.APP_FOLDER_ID);
    if (fid) { F = DriveApp.getFolderById(fid); how = 'กำหนดเอง'; } else { const r = findAppFolder_(id); F = r.folder; how = r.how; }
    const sub = ['Items_Images', 'Inventory_Images'].filter(function (n) { return F.getFoldersByName(n).hasNext(); });
    info.folder = { id: F.getId(), name: F.getName() };
    add(sub.length === 2 ? 'ok' : 'info', 'โฟลเดอร์รูปภาพ (ใช้ร่วมกับ AppSheet)', F.getName() + ' (' + how + ')' + (sub.length ? ' • พบ ' + sub.join(', ') : '') + (sub.length < 2 ? ' • ' + IMG_DIRS.filter(function (n) { return sub.indexOf(n) < 0; }).join(', ') + ' ยังไม่มี — ระบบสร้างให้อัตโนมัติเมื่อเชื่อมต่อ' : ''));
    const ic = I ? I.H.c('Image') : 0;
    if (ic && I.n && sub.indexOf('Items_Images') >= 0) {
      const vals = I.sh.getRange(2, ic, Math.min(I.n, 500), 1).getValues().map(function (r) { return str_(r[0]); }).filter(function (x) { return x && !/^https?:/i.test(x); });
      const sample = vals.slice(-6);
      let found = 0;
      sample.forEach(function (path) {
        const parts = path.split('/'); let f = F;
        for (let i = 0; f && i < parts.length - 1; i++) { const it = f.getFoldersByName(parts[i]); f = it.hasNext() ? it.next() : null; }
        if (f && f.getFilesByName(parts[parts.length - 1]).hasNext()) found++;
      });
      if (sample.length) add(found === sample.length ? 'ok' : 'warn', 'ตรวจรูปตัวอย่างจากทะเบียนยา', 'พบไฟล์ ' + found + '/' + sample.length + ' รูป (มีรูปในทะเบียน ' + vals.length + ' รายการ)' + (found < sample.length ? ' — ถ้าไม่พบ ให้ระบุโฟลเดอร์ของแอป AppSheet เอง' : ''));
    }
  } catch (e) { add('warn', 'โฟลเดอร์รูปภาพ', 'ตรวจไม่ได้: ' + (e.message || e)); }
  const did = parseSsId_(c.DATA_SPREADSHEET_ID) || PropertiesService.getScriptProperties().getProperty('DATA_SS_' + id);
  if (did) {
    try {
      const D = SpreadsheetApp.openById(did), u = D.getSheetByName(WA.USERS.name);
      info.data = { id: did, name: D.getName(), url: D.getUrl() };
      add('ok', 'ไฟล์ข้อมูลระบบเว็บ', D.getName() + (u ? ' • ผู้ใช้ ' + Math.max(0, u.getLastRow() - 1) + ' คน' : ' • ยังไม่มีข้อมูล'));
    } catch (e) { add(c.DATA_SPREADSHEET_ID ? 'bad' : 'warn', 'ไฟล์ข้อมูลระบบเว็บ', 'เปิดไม่ได้: ' + (e.message || e)); }
  } else add('info', 'ไฟล์ข้อมูลระบบเว็บ', 'ยังไม่มีสำหรับชีตนี้ — ระบบสร้างให้อัตโนมัติเมื่อกดบันทึก (ผู้ใช้/เอกสาร/ตั้งค่าแยกตามชีต)');
  return done();
}
function copyTab_(fromBook, def, keep) {
  const src = fromBook.getSheetByName(def.name);
  if (!src || src.getLastRow() < 2) return 0;
  const dst = waSheet_(def);
  if (dst.getLastRow() > 1) return 0;   // ไฟล์ปลายทางมีข้อมูลแล้ว — ไม่ทับ
  let rows = src.getRange(2, 1, src.getLastRow() - 1, def.head.length).getValues().filter(function (r) { return str_(r[0]); });
  if (keep) rows = rows.filter(keep);
  if (!rows.length) return 0;
  if (rows.length + 1 > dst.getMaxRows()) dst.insertRowsAfter(dst.getMaxRows(), rows.length + 1 - dst.getMaxRows());
  dst.getRange(2, 1, rows.length, def.head.length).setValues(vals_(rows));
  return rows.length;
}
function reasonsFromSheet_() {
  const cat = reasonCatalog_(txData_());
  const ins = cat.filter(function (x) { return x.io === 'in' && !x.sys; }).map(function (x) { return x.name; });
  const outs = cat.filter(function (x) { return x.io === 'out' && !x.sys; }).map(function (x) { return x.name; });
  return ins.length && outs.length ? { in: ins, out: outs } : null;
}
function connInfo_() {
  const cur = {}; CONN_KEYS.forEach(function (k) { cur[k] = CONFIG[k]; });
  const o = { cur: cur, def: CONFIG_DEF, custom: Object.keys(connRaw_()).length > 0, recent: prop_('V9_CONN_RECENT', []), name: '', url: '', dataName: '', dataUrl: '', cfg: siteCfg_() };
  try { o.name = ss_().getName(); o.url = ss_().getUrl(); } catch (e) { o.err = String(e.message || e); }
  try { o.dataName = dss_().getName(); o.dataUrl = dss_().getUrl(); } catch (e) { }
  return o;
}
function rememberConn_(id, name) {
  const R = (prop_('V9_CONN_RECENT', []) || []).filter(function (x) { return x.id !== id; });
  R.unshift({ id: id, name: name, at: Date.now() });
  try { setProp_('V9_CONN_RECENT', R.slice(0, 6)); } catch (e) { }
}
API.connGet = { perm: 'settings', run: function () { return connInfo_(); } };
API.connTest = { perm: 'settings', run: function (p) { return connTest_(fillConn_(p.conn || p)); } };
API.connSave = {
  perm: 'settings',
  run: function (p, s) {
    const c = fillConn_(p.conn || {});
    c.SPREADSHEET_ID = parseSsId_(c.SPREADSHEET_ID);
    if (c.DATA_SPREADSHEET_ID) { c.DATA_SPREADSHEET_ID = parseSsId_(c.DATA_SPREADSHEET_ID); if (!c.DATA_SPREADSHEET_ID) throw err_('รหัสไฟล์ข้อมูลระบบเว็บไม่ถูกต้อง'); }
    if (c.APP_FOLDER_ID) { c.APP_FOLDER_ID = parseFolderId_(c.APP_FOLDER_ID); if (!c.APP_FOLDER_ID) throw err_('รหัสโฟลเดอร์รูปภาพไม่ถูกต้อง'); }
    const T = connTest_(c);
    if (!T.ok) throw err_('ทดสอบการเชื่อมต่อไม่ผ่าน: ' + T.checks.filter(function (x) { return x.st === 'bad'; }).map(function (x) { return x.label + ' — ' + x.detail; }).join(' • '));
    const oldId = CONFIG.SPREADSHEET_ID;
    let oldName = '', oldD = null;
    try { oldName = ss_().getName(); } catch (e) { }
    try { oldD = dss_(); } catch (e) { }
    const save = {}, old = connRaw_();
    CONN_KEYS.forEach(function (k) {
      if (SITE_KEYS.indexOf(k) >= 0) { if (old[k]) save[k] = old[k]; return; }   // หัวเว็บตั้งที่แท็บหน่วยงาน
      if (c[k] && c[k] !== CONFIG_DEF[k]) save[k] = c[k];
    });
    const P = PropertiesService.getScriptProperties();
    const copied = { users: 0, settings: 0 };
    withLock_(function () {
      if (Object.keys(save).length) setProp_('V9_CONN', save); else P.deleteProperty('V9_CONN');
      applyConn_();
      P.deleteProperty('SCHEMA_' + CONFIG.SPREADSHEET_ID);
      const D = dss_();
      if (oldD && D.getId() !== oldD.getId()) {
        if (p.copyUsers !== false) copied.users = copyTab_(oldD, WA.USERS, null);
        if (p.copySettings) copied.settings = copyTab_(oldD, WA.SETTINGS, function (r) { const k = str_(r[0]); return k.indexOf('seq:') !== 0 && ['lastBackup', 'appsheetApp', 'folderId', 'reasonKeys', 'reasons'].indexOf(k) < 0; });
      }
      ensureSchema_();
      if (copied.settings) { try { const R = reasonsFromSheet_(); if (R) putSetting_('reasons', R); } catch (e) { } }
    });
    if (oldId !== CONFIG.SPREADSHEET_ID && oldName) rememberConn_(oldId, oldName);
    rememberConn_(CONFIG.SPREADSHEET_ID, T.info.name);
    log_(s.name, 'conn.save', { from: oldId, to: CONFIG.SPREADSHEET_ID, items: CONFIG.ITEMS_SHEET_NAME, inv: CONFIG.INVENTORY_SHEET_NAME, copied: copied });
    const out = connInfo_(); out.changed = oldId !== CONFIG.SPREADSHEET_ID; out.copied = copied; out.checks = T.checks;
    return out;
  }
};
API.connReset = {
  perm: 'settings',
  run: function (p, s) {
    const oldId = CONFIG.SPREADSHEET_ID;
    PropertiesService.getScriptProperties().deleteProperty('V9_CONN');
    applyConn_();
    withLock_(function () { ensureSchema_(); });
    log_(s.name, 'conn.reset', { from: oldId, to: CONFIG.SPREADSHEET_ID });
    const out = connInfo_(); out.changed = oldId !== CONFIG.SPREADSHEET_ID; return out;
  }
};
/* เรียกจากตัวแก้ไขสคริปต์ เมื่อตั้งค่าการเชื่อมต่อผิดจนเปิดเว็บไม่ได้ — กลับไปใช้ค่าใน CONFIG */
function resetConnection() {
  ownerOnly_();
  PropertiesService.getScriptProperties().deleteProperty('V9_CONN');
  applyConn_();
  Logger.log('คืนค่าการเชื่อมต่อเป็นค่าใน CONFIG แล้ว: ' + CONFIG.SPREADSHEET_ID);
}

/* =====================================================================
 * 🧹 ล้างข้อมูล — เริ่มต้นใช้งานใหม่ (เช่น คัดลอกระบบไปใช้กับ รพ.สต. แห่งใหม่)
 * สำรองไฟล์ชีตและไฟล์ข้อมูลเว็บก่อนลบทุกครั้ง • เก็บแถวหัวตาราง และสูตรของชีตไว้
 * ===================================================================== */
const RESET_WORD = 'ลบข้อมูล';
/* ลบแถวข้อมูลทั้งหมดใต้หัวตาราง: ถ้าแถว 2 มีสูตร (ARRAYFORMULA / สูตรรายแถว) เก็บแถวนั้นไว้และล้างเฉพาะค่า */
function clearRows_(sh, keyName) {
  const H = hdr_(sh), last = keyName ? lastKeyRow_(sh, H.c(keyName)) : sh.getLastRow();
  if (last < 2) return 0;
  const nc = Math.max(1, sh.getLastColumn()), f2 = sh.getRange(2, 1, 1, nc).getFormulas()[0];
  if (keyName) {
    const skip = computedCols_(sh, nc), from = function (c) { return skip[c] ? 0 : f2[c] ? 3 : 2; };   // สูตรรายแถวเก็บแถว 2 ไว้เป็นต้นแบบ
    for (let c = 0; c < nc;) { const a = from(c); let e = c; while (e < nc && from(e) === a) e++; if (a && last >= a) sh.getRange(a, c + 1, last - a + 1, e - c).clearContent(); c = e; }
    return last - 1;
  }
  if (f2.some(function (x) { return x; })) {
    let c = 0;
    while (c < nc) {
      if (f2[c]) { c++; continue; }
      let e = c; while (e < nc && !f2[e]) e++;
      sh.getRange(2, c + 1, 1, e - c).clearContent();
      c = e;
    }
    if (last > 2) sh.deleteRows(3, last - 2);
  } else {
    if (sh.getMaxRows() <= last) sh.insertRowsAfter(sh.getMaxRows(), 1);   // ชีตต้องเหลือแถวว่างอย่างน้อย 1 แถว
    sh.deleteRows(2, last - 1);
  }
  return last - 1;
}
function resetCounts_() {
  let n = 0;
  try { n = docsData_().length; } catch (e) { }
  const cnt = function (def) { try { return Math.max(0, waSheet_(def).getLastRow() - 1); } catch (e) { return 0; } };
  let items = 0, tx = 0;
  try { const sh = sh_(CONFIG.INVENTORY_SHEET_NAME), H = hdr_(sh); tx = Math.max(0, lastKeyRow_(sh, H.c('Inventory ID')) - 1); } catch (e) { }
  try { const sh = sh_(CONFIG.ITEMS_SHEET_NAME), H = hdr_(sh); items = Math.max(0, lastKeyRow_(sh, H.c('Item ID')) - 1); } catch (e) { }
  return { tx: tx, items: items, docs: n, counts: cnt(WA.COUNTS), users: cnt(WA.USERS), logs: cnt(WA.LOG), sheet: ss_().getName() };
}
API.resetInfo = { perm: 'settings', run: function () { const r = resetCounts_(); r.word = RESET_WORD; r.org = settings_().org || {}; return r; } };
API.resetData = {
  perm: 'settings',
  run: function (p, s) {
    if (s.role !== 'admin') throw err_('เฉพาะผู้ดูแลระบบ');
    if (str_(p.confirm) !== RESET_WORD) throw err_('พิมพ์คำว่า "' + RESET_WORD + '" เพื่อยืนยัน');
    const o = { tx: !!p.tx, items: !!p.items, users: !!p.users, logs: !!p.logs, hosp: !!p.hosp };
    if (!o.tx && !o.items && !o.users && !o.logs && !o.hosp) throw err_('ยังไม่ได้เลือกข้อมูลที่จะล้าง');
    if (o.items && !o.tx) throw err_('ลบทะเบียนยาได้เมื่อเลือกลบรายการรับ-จ่ายด้วย (ป้องกันรายการรับ-จ่ายที่ไม่มียาในทะเบียน)');
    const before = resetCounts_();
    const bk = backupNow_(s.name + ' • ก่อนล้างข้อมูล', 'สำรองก่อนล้างข้อมูล');   // สำรองก่อนเสมอ ถ้าสำรองไม่ได้จะไม่ลบ
    const out = withLock_(function () {
      const r = { backup: bk.name, backupUrl: bk.url, dataBackupUrl: bk.dataUrl || '' };
      if (o.tx) {
        r.tx = clearRows_(sh_(CONFIG.INVENTORY_SHEET_NAME), 'Inventory ID');
        r.docs = clearRows_(waSheet_(WA.DOCS), null);
        r.counts = clearRows_(waSheet_(WA.COUNTS), null);
        clearRows_(waSheet_(WA.CLINES), null);
        clearRows_(waSheet_(WA.YEAREND), null);   // 9.3 ยอดยกไปที่ปิดไว้ของข้อมูลเดิม
        const S = waSheet_(WA.SETTINGS), raw = readSettingsRaw_();   // เริ่มเลขที่เอกสารใหม่
        const seq = Object.keys(raw).filter(function (k) { return k.indexOf('seq:') === 0 || k === FY_KEY; });
        if (seq.length) deleteRowsByKeys_(S, 1, seq);
        r.seq = seq.length;
      }
      if (o.items) r.items = clearRows_(sh_(CONFIG.ITEMS_SHEET_NAME), 'Item ID');
      else if (o.hosp) {   // คงทะเบียนยาไว้ แต่เปลี่ยนชื่อหน่วยงานในคอลัมน์ Hospital ของทุกรายการ (ใช้เขียนลงแถว Inventory ใหม่)
        const sh = sh_(CONFIG.ITEMS_SHEET_NAME), H = hdr_(sh), last = lastKeyRow_(sh, H.c('Item ID')), org = settings_().org || {};
        const put = function (col, v) { const c = H.c(col); if (c && last > 1) sh.getRange(2, c, last - 1, 1).setValues(vals_(Array.from({ length: last - 1 }, function () { return [v]; }))); };
        put('Hospital Name', str_(org.name)); put('Hospital Amphor', str_(org.amphoe)); put('Hospital Province', str_(org.province));
        if (p.hcode != null) put('Hospital Code', str_(p.hcode));
        r.hosp = Math.max(0, last - 1);
      }
      if (o.users) { r.users = clearRows_(waSheet_(WA.USERS), null); bumpUserGen_(); }
      if (o.logs) r.logs = clearRows_(waSheet_(WA.LOG), null);
      return r;
    });
    try { const c = calCfg_(); if (c.on && c.calId && o.tx) calSync_(); } catch (e) { }   // ลบเหตุการณ์วันหมดอายุของข้อมูลเดิม
    log_(s.name, 'data.reset', { options: o, before: before, result: out });
    out.after = resetCounts_();
    return out;
  }
};

/* =====================================================================
 * ♻️ กู้คืนข้อมูลจากไฟล์สำรอง (โฟลเดอร์ V9_Backup หรือวางลิงก์ไฟล์สำรอง)
 * แทนที่ข้อมูลปัจจุบันด้วยข้อมูลในไฟล์สำรอง • สำรองข้อมูลปัจจุบันก่อนเสมอ • จับคู่คอลัมน์ตามชื่อหัวตาราง
 * ===================================================================== */
const RESTORE_WORD = 'กู้คืนข้อมูล';
const BK_KIND = { 'สำรอง': 'สำรองปกติ (อัตโนมัติ / ด้วยตนเอง)', 'สำรองก่อนล้างข้อมูล': 'ก่อนล้างข้อมูล', 'สำรองก่อนกู้คืน': 'ก่อนกู้คืนข้อมูล', 'สำรองก่อนจัดระเบียบแถว': 'ก่อนจัดระเบียบแถวว่าง' };
function stampMs_(st) { const m = /^(\d{4})(\d{2})(\d{2})_(\d{2})(\d{2})(?:(\d{2})(\d{3})_[0-9a-f]{8})?$/.exec(st); return m ? new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0), +(m[7] || 0)).getTime() : 0; }
API.backupList = {
  perm: 'settings',
  run: function () {
    /* 9.8.2 อ่านจาก V9_Backup ข้างไฟล์ชีต • รวมไฟล์สำรองเดิมที่เคยเก็บตามโฟลเดอร์รูป (ก่อน 9.8.2) ให้ยังกู้คืนได้ */
    const dirs = [], add = function (f) { if (f && !dirs.some(function (d) { return d.getId() === f.getId(); })) dirs.push(f); };
    let issue = '';
    try {
      const current = sheetFolder_().getFoldersByName(BACKUP_DIR);
      while (current.hasNext()) add(current.next());
    } catch (e) { issue = String(e.message || e); }
    try {
      if (CONFIG.APP_FOLDER_ID) {
        const legacy = DriveApp.getFolderById(parseFolderId_(CONFIG.APP_FOLDER_ID) || CONFIG.APP_FOLDER_ID).getFoldersByName(BACKUP_DIR);
        while (legacy.hasNext()) add(legacy.next());
      }
    } catch (e) { issue = issue || String(e.message || e); }
    if (!dirs.length && issue) throw err_(issue);
    const G = {};
    dirs.forEach(function (f) {
      const it = f.getFiles();
      while (it.hasNext()) {
        const x = it.next(), m = /^(สำรอง[^_]*)_(ชีต|ข้อมูลเว็บ)_(.*)_(\d{8}_\d{4}(?:\d{5}_[0-9a-f]{8})?)$/.exec(x.getName());   // 9.8.2 รวมชุด "ก่อนจัดระเบียบแถว"
        if (!m) continue;
        const k = f.getId() + '|' + m[1] + '|' + m[4], g = G[k] || (G[k] = { key: k, pre: m[1], kind: BK_KIND[m[1]] || m[1], stamp: m[4], at: stampMs_(m[4]), name: m[3] });
        const tag = m[2] === 'ชีต' ? 'sheet' : 'data';
        if (g[tag] && g[tag].id !== x.getId()) g.ambiguous = true;
        else g[tag] = { id: x.getId(), name: x.getName(), url: x.getUrl() };
      }
    });
    return Object.keys(G).map(function (k) { return G[k]; }).filter(function (g) { return g.sheet || g.data; }).sort(function (a, b) { return b.at - a.at || (a.pre < b.pre ? -1 : 1); }).slice(0, 60);
  }
};
function bkCount_(B, name, key) {
  const sh = B.getSheetByName(name); if (!sh) return null;
  const H = hdr_(sh); return Math.max(0, (key ? lastKeyRow_(sh, H.c(key)) : sh.getLastRow()) - 1);
}
function openBackup_(p) {
  const idOf = function (x) { return parseSsId_(x) || (/^[\w-]+$/.test(str_(x)) ? str_(x) : ''); };
  const sid = idOf(p.sheetId), did = idOf(p.dataId), o = {};
  if (sid) {
    if (sid === CONFIG.SPREADSHEET_ID) throw err_('ไฟล์นี้คือชีตที่ใช้งานอยู่ ไม่ใช่ไฟล์สำรอง');
    o.S = retry_(function () { return SpreadsheetApp.openById(sid); }, 2);
    if (!o.S.getSheetByName(CONFIG.INVENTORY_SHEET_NAME) || !o.S.getSheetByName(CONFIG.ITEMS_SHEET_NAME)) throw err_('ไฟล์สำรองชีตไม่มีแท็บ ' + CONFIG.ITEMS_SHEET_NAME + ' / ' + CONFIG.INVENTORY_SHEET_NAME);
  }
  if (did) {
    if (did === dss_().getId()) throw err_('ไฟล์นี้คือไฟล์ข้อมูลเว็บที่ใช้งานอยู่ ไม่ใช่ไฟล์สำรอง');
    o.D = retry_(function () { return SpreadsheetApp.openById(did); }, 2);
    if (!o.D.getSheetByName(WA.DOCS.name) && !o.D.getSheetByName(WA.USERS.name)) throw err_('ไฟล์สำรองข้อมูลเว็บไม่มีแท็บ V9_');
  }
  if (!o.S && !o.D) throw err_('ยังไม่ได้เลือกไฟล์สำรอง');
  return o;
}
API.backupPeek = {
  perm: 'settings',
  run: function (p) {
    const o = openBackup_(p), out = { now: resetCounts_() };
    if (o.S) {
      const sh = o.S.getSheetByName(CONFIG.INVENTORY_SHEET_NAME), H = hdr_(sh), last = lastKeyRow_(sh, H.c('Inventory ID')), cd = H.c('DateTime');
      let mn = null, mx = null; const from = bookTz_(o.S), wall = from !== bookTz_(ss_());
      if (cd && last > 1) sh.getRange(2, cd, last - 1, 1).getValues().forEach(function (r) { const t = toMs_(wall && isDate_(r[0]) ? wallDate_(r[0], from) : r[0]); if (t) { if (mn == null || t < mn) mn = t; if (mx == null || t > mx) mx = t; } });
      out.sheet = { name: o.S.getName(), tx: Math.max(0, last - 1), items: bkCount_(o.S, CONFIG.ITEMS_SHEET_NAME, 'Item ID'), from: mn, to: mx };
    }
    if (o.D) out.data = { name: o.D.getName(), docs: bkCount_(o.D, WA.DOCS.name), counts: bkCount_(o.D, WA.COUNTS.name), users: bkCount_(o.D, WA.USERS.name), logs: bkCount_(o.D, WA.LOG.name), settings: bkCount_(o.D, WA.SETTINGS.name) };
    return out;
  }
};
/* 9.9.3 🕒 ปรับเขตเวลาของชีตเป็นเวลาไทย (สำรองก่อน แล้วปิดยอดใหม่เฉพาะปีที่ยอดเปลี่ยน) */
API.tzFix = {
  perm: 'settings',
  run: function (p, s) {
    if (s.role !== 'admin') throw err_('เฉพาะผู้ดูแลระบบ');
    if (tzInfo_().ok) return { changed: false, fy: [], tz: tzInfo_() };
    const by = s.name + ' (ปรับเขตเวลา)', bk = backupNow_(by, 'สำรองก่อนปรับเขตเวลา');
    const r = withLock_(function () { return fixSheetTz_(ss_(), sh_(CONFIG.INVENTORY_SHEET_NAME)); });
    cache_().remove(ck_('base2')); _fyc = null;
    r.backup = bk.name; r.fy = fyRedo_(by, false); r.tz = tzInfo_();
    log_(s.name, 'tz.fix', r);
    return r;
  }
};
/* อ่านแถวจากแท็บในไฟล์สำรอง แล้วเรียงคอลัมน์ให้ตรงกับหัวตารางปลายทาง (ชื่อตรงกัน / ลำดับซ้ำ / คอลัมน์ไม่มีชื่อตามตำแหน่ง) */
function mapRows_(src, D, key, book) {
  const S = hdr_(src), last = key ? lastKeyRow_(src, S.c(key)) : src.getLastRow();
  if (last < 2) return [];
  const conv = book ? tzConv_(book, ss_(), S) : null, seen = {}; let vals = src.getRange(2, 1, last - 1, S.n).getValues();
  if (conv) vals = vals.map(conv);   // 9.9.3 ไฟล์สำรองที่ตั้งเขตเวลาต่างกัน วันที่ไม่เลื่อน
  const idx = D.names.slice(0, D.n).map(function (nm, j) {
    if (!nm) return S.names[j] === '' ? j + 1 : 0;
    const k = String(nm).trim().replace(/\s+/g, ' '); seen[k] = (seen[k] || 0) + 1;
    return S.c(nm, seen[k] - 1) || (seen[k] > 1 ? 0 : S.c(nm));
  });
  const kc = key ? D.c(key) : 1;
  return vals.map(function (r) { return idx.map(function (k) { const v = k ? r[k - 1] : ''; return v == null ? '' : v; }); }).filter(function (r) { return str_(r[kc - 1]); });
}
function replaceRows_(dst, key, rows) {
  clearRows_(dst, key);
  if (rows.length) appendRows_(dst, key ? hdr_(dst).c(key) : 1, rows);
  return rows.length;
}
function restoreTab_(B, def, keepFn) {
  const src = B.getSheetByName(def.name); if (!src) return null;
  const dst = waSheet_(def);
  let rows = mapRows_(src, hdr_(dst), null);
  if (keepFn) rows = rows.filter(keepFn);
  return replaceRows_(dst, null, rows);
}
API.restoreData = {
  perm: 'settings',
  run: function (p, s) {
    if (s.role !== 'admin') throw err_('เฉพาะผู้ดูแลระบบ');
    if (str_(p.confirm) !== RESTORE_WORD) throw err_('พิมพ์คำว่า "' + RESTORE_WORD + '" เพื่อยืนยัน');
    const o = { tx: !!p.tx, items: !!p.items, users: !!p.users, settings: !!p.settings, logs: !!p.logs };
    if (!o.tx && !o.items && !o.users && !o.settings && !o.logs) throw err_('ยังไม่ได้เลือกข้อมูลที่จะกู้คืน');
    const B = openBackup_(p);
    if ((o.tx || o.items) && !B.S) throw err_('กู้คืนรายการรับ-จ่าย / ทะเบียนยา ต้องเลือกไฟล์สำรองชีต');
    if ((o.users || o.settings || o.logs) && !B.D) throw err_('กู้คืนผู้ใช้ / การตั้งค่า / บันทึกการใช้งาน ต้องเลือกไฟล์สำรองข้อมูลเว็บ');
    const before = resetCounts_();
    const bk = backupNow_(s.name + ' • ก่อนกู้คืนข้อมูล', 'สำรองก่อนกู้คืน');   // สำรองข้อมูลปัจจุบันก่อนแทนที่
    const out = withLock_(function () {
      const r = { backup: bk.name, backupUrl: bk.url, dataBackupUrl: bk.dataUrl || '' };
      if (o.items) { const dst = sh_(CONFIG.ITEMS_SHEET_NAME); r.items = replaceRows_(dst, 'Item ID', mapRows_(B.S.getSheetByName(CONFIG.ITEMS_SHEET_NAME), hdr_(dst), 'Item ID', B.S)); }
      if (o.tx) {
        const dst = sh_(CONFIG.INVENTORY_SHEET_NAME);
        r.tx = replaceRows_(dst, 'Inventory ID', mapRows_(B.S.getSheetByName(CONFIG.INVENTORY_SHEET_NAME), hdr_(dst), 'Inventory ID', B.S));
        if (B.D) {   // เอกสาร / ตรวจนับ / เลขที่เอกสาร ต้องไปพร้อมกับรายการรับ-จ่าย
          r.docs = restoreTab_(B.D, WA.DOCS);
          r.counts = restoreTab_(B.D, WA.COUNTS);
          restoreTab_(B.D, WA.CLINES);
          if (B.D.getSheetByName(WA.YEAREND.name)) restoreTab_(B.D, WA.YEAREND);
          if (!o.settings) {
            const S = waSheet_(WA.SETTINGS), cur = Object.keys(readSettingsRaw_()).filter(function (k) { return k.indexOf('seq:') === 0; });
            if (cur.length) deleteRowsByKeys_(S, 1, cur);
            const src = B.D.getSheetByName(WA.SETTINGS.name);
            const seq = src ? mapRows_(src, hdr_(S), null).filter(function (r) { return str_(r[0]).indexOf('seq:') === 0; }) : [];
            if (seq.length) appendRows_(S, 1, seq);
            r.seq = seq.length;
          }
        } else r.note = 'ไม่ได้เลือกไฟล์สำรองข้อมูลเว็บ — เอกสารและเลขที่เอกสารยังเป็นชุดปัจจุบัน';
      }
      if (o.settings) {
        r.settings = restoreTab_(B.D, WA.SETTINGS, function (row) { return str_(row[0]) !== 'lastBackup'; });
        putSetting_('lastBackup', { at: Date.now(), by: bk.by, name: bk.name, url: bk.url, dataUrl: bk.dataUrl || '' });
      }
      if (o.users) { r.users = restoreTab_(B.D, WA.USERS); bumpUserGen_(); }
      if (o.logs) r.logs = restoreTab_(B.D, WA.LOG);
      _settings = null;
      return r;
    });
    if (o.tx && B.S && bookTz_(B.S) !== bookTz_(ss_())) { try { _fyc = null; cache_().remove(ck_('base2')); out.fy = fyRedo_(s.name + ' (ปิดยอดใหม่หลังกู้คืน)', true); } catch (e) { out.fyErr = String(e.message || e); } }   // ยอดปิดปีในชุดสำรองคิดจากเขตเวลาเดิม
    try { const c = calCfg_(); if (c.on && c.calId && o.tx) calSync_(); } catch (e) { }
    log_(s.name, 'data.restore', { options: o, sheet: B.S ? B.S.getName() : '', data: B.D ? B.D.getName() : '', before: before, result: out });
    out.after = resetCounts_();
    return out;
  }
};

/* =====================================================================
 * 🔔 การแจ้งเตือน — อีเมล • Telegram • LINE OA (Messaging API)
 * ตั้งค่า/คีย์เก็บใน Script Properties (ไม่อยู่ในชีต) • ตั้งเวลาแยกอิสระรายวัน/เดือน/ปี/ครั้งเดียว
 * ===================================================================== */
const CH_ = ['mail', 'tg', 'line'];
const NOTIFY_TOPICS = [['exp', '⏳ ยาใกล้หมดอายุ / หมดอายุ'], ['low', '📉 ต่ำกว่า Min / ยาหมด'], ['loan', '🔁 ยืม-ให้ยืม ค้างคืน'], ['pending', '📝 เอกสารรออนุมัติ / รอจ่าย / รอรับ'], ['summary', '📊 สรุปรับ-จ่ายรอบที่ผ่านมา'], ['value', '💰 มูลค่าคงคลัง'], ['idle', '💤 ยาไม่เคลื่อนไหว'], ['custom', '📌 ข้อความที่กำหนดเอง']];
const NOTIFY_EVENTS = [['req', '📝 มีใบขอเบิกใหม่'], ['approve', '✅ อนุมัติ / ไม่อนุมัติใบขอเบิก'], ['issue', '📤 จ่ายยาแล้ว'], ['recv', '📥 รับยาเข้าคลัง'], ['loan', '🔁 ยืม / ให้ยืม / คืน'], ['disp', '🗑️ จำหน่ายยา'], ['q', '📋 สร้างใบเบิกพัสดุ'], ['low', '⚠️ ยาลดลงต่ำกว่า Min หลังจ่าย'], ['fyclose', '📦 ปิดยอดสิ้นปีงบประมาณ (อัตโนมัติ 1 ต.ค.)']];
function notifyDef_() {
  return {
    mail: { on: false, to: '', name: '' },
    tg: { on: false, token: '', chat: '' },
    line: { on: false, token: '', to: '', mode: 'push' },
    link: true,
    rules: [
      { id: 'daily', on: true, name: 'สรุปเช้าวันทำการ', freq: 'day', hour: 8, dow: [1, 2, 3, 4, 5], dom: 1, month: 1, date: '', topics: ['exp', 'low', 'loan', 'pending'], text: '', ch: { mail: false, tg: true, line: true }, to: {}, opt: { expDays: 30, period: '' }, skipEmpty: true, max: 15 },
      { id: 'monthly', on: true, name: 'รายงานประจำเดือน', freq: 'month', hour: 8, dow: [], dom: 1, month: 1, date: '', topics: ['summary', 'value', 'exp', 'low'], text: '', ch: { mail: true, tg: true, line: false }, to: {}, opt: { expDays: 90, period: '' }, skipEmpty: false, max: 20 },
      { id: 'yearly', on: true, name: 'เตือนตรวจสอบพัสดุประจำปี', freq: 'year', hour: 9, dow: [], dom: 15, month: 9, date: '', topics: ['custom', 'exp'], text: 'ใกล้สิ้นปีงบประมาณ: เตรียมแต่งตั้งคณะกรรมการตรวจสอบพัสดุประจำปี และตรวจนับยาคงเหลือ ณ 30 กันยายน (ระเบียบกระทรวงการคลังฯ ข้อ 213)', ch: { mail: true, tg: true, line: true }, to: {}, opt: { expDays: 180, period: '' }, skipEmpty: false, max: 15 }
    ],
    events: { req: { tg: true, line: true }, approve: { tg: true, line: true }, issue: {}, recv: {}, loan: {}, disp: {}, q: {}, low: {}, fyclose: { mail: true, tg: true, line: true } }
  };
}
function notifyCfg_() {
  const d = notifyDef_(), c = prop_('V9_NOTIFY', null), rules = prop_('V9_NOTIFY_RULES', null);
  if (c) {
    CH_.forEach(function (k) { d[k] = Object.assign(d[k], c[k] || {}); });
    if (c.events) Object.keys(c.events).forEach(function (k) { d.events[k] = c.events[k] || {}; });
    d.link = c.link !== false;
  }
  if (Array.isArray(rules)) d.rules = rules;
  return d;
}
function chOn_(cfg, c) { const x = cfg[c] || {}; return !!x.on && (c === 'mail' ? !!x.to : !!x.token); }
function mask_(t) { t = String(t || ''); return t ? (t.length > 12 ? t.slice(0, 5) + '…' + t.slice(-4) : '••••') : ''; }
function splitList_(s) { return String(s || '').split(/[\s,;]+/).map(function (x) { return x.trim(); }).filter(function (x) { return x; }); }
function tokenOf_(o, old) { o = o || {}; if (o.clearToken) return ''; const n = str_(o.tokenNew).replace(/^Bearer\s+/i, ''); return n || old || ''; }
function cleanRule_(r) {
  r = r || {};
  const n = function (v, a, b, d) { const x = Math.floor(num_(v)); return isFinite(x) && v !== '' && v != null ? Math.max(a, Math.min(b, x)) : d; };
  return {
    id: str_(r.id).slice(0, 20) || Utilities.getUuid().slice(0, 8), on: !!r.on, name: str_(r.name).slice(0, 80) || 'การแจ้งเตือน',
    freq: ['day', 'month', 'year', 'once'].indexOf(r.freq) >= 0 ? r.freq : 'day', hour: n(r.hour, 0, 23, 8),
    dow: (Array.isArray(r.dow) ? r.dow : []).map(Number).filter(function (x) { return x >= 0 && x <= 6; }),
    dom: r.dom === 'last' ? 'last' : n(r.dom, 1, 31, 1), month: n(r.month, 1, 12, 1), date: /^\d{4}-\d{2}-\d{2}$/.test(str_(r.date)) ? str_(r.date) : '',
    topics: (Array.isArray(r.topics) ? r.topics : []).filter(function (k) { return NOTIFY_TOPICS.some(function (t) { return t[0] === k; }); }),
    text: str_(r.text).slice(0, 700),
    ch: { mail: !!(r.ch || {}).mail, tg: !!(r.ch || {}).tg, line: !!(r.ch || {}).line },
    to: { mail: str_((r.to || {}).mail).slice(0, 300), tg: str_((r.to || {}).tg).slice(0, 200), line: str_((r.to || {}).line).slice(0, 300) },
    opt: { expDays: n((r.opt || {}).expDays, 1, 3650, 90), period: str_((r.opt || {}).period).slice(0, 12) },
    skipEmpty: r.skipEmpty !== false, max: n(r.max, 3, 50, 15)
  };
}
/* รวมค่าที่ส่งมาจากหน้าเว็บกับค่าที่บันทึกไว้ (คีย์ลับ: ว่าง = ใช้ค่าเดิม) */
function mergeNotify_(p) {
  const cur = notifyCfg_(), c = (p && p.cfg) || {}, out = notifyDef_();
  const m = c.mail || {}, t = c.tg || {}, l = c.line || {};
  out.mail = { on: !!m.on, to: splitList_(m.to).join(', '), name: str_(m.name).slice(0, 60) };
  out.tg = { on: !!t.on, chat: splitList_(t.chat).join(', '), token: tokenOf_(t, cur.tg.token) };
  out.line = { on: !!l.on, to: splitList_(l.to).join(', '), mode: l.mode === 'broadcast' ? 'broadcast' : 'push', token: tokenOf_(l, cur.line.token) };
  out.link = c.link !== false;
  out.rules = (Array.isArray(c.rules) ? c.rules : cur.rules).slice(0, 20).map(cleanRule_);
  out.events = {};
  NOTIFY_EVENTS.forEach(function (e) { const x = (c.events || cur.events || {})[e[0]] || {}; out.events[e[0]] = { mail: !!x.mail, tg: !!x.tg, line: !!x.line }; });
  return out;
}
function publicNotify_(c) {
  const o = JSON.parse(JSON.stringify(c));
  o.tg.hasToken = !!c.tg.token; o.tg.mask = mask_(c.tg.token); o.tg.token = '';
  o.line.hasToken = !!c.line.token; o.line.mask = mask_(c.line.token); o.line.token = '';
  return o;
}
function mailQuota_() { try { return MailApp.getRemainingDailyQuota(); } catch (e) { return null; } }
function notifyLog_(name, res) {
  try {
    const L = prop_('V9_NOTIFY_LOG', []) || [];
    const r = {}; Object.keys(res || {}).forEach(function (k) { const x = res[k] || {}; r[k] = x.ok && !x.err ? 1 : (x.ok ? '⚠️ ' : '') + String(x.err || 'ผิดพลาด').slice(0, 120); });
    L.unshift({ t: Date.now(), n: String(name || '').slice(0, 60), r: r });
    setProp_('V9_NOTIFY_LOG', L.slice(0, 15));
  } catch (e) { }
}

/* ---------- ช่องทางส่ง ---------- */
function chunks_(text, n) {
  const out = []; let s = String(text || '');
  while (s.length > n) { let k = s.lastIndexOf('\n', n); if (k < n * 0.5) k = n; out.push(s.slice(0, k)); s = s.slice(k).replace(/^\n/, ''); }
  if (s) out.push(s);
  return out;
}
function sendMail_(cfg, to, subject, text, html) {
  const list = splitList_(to || cfg.mail.to).filter(function (x) { return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x); });
  if (!list.length) throw err_('ยังไม่ได้ระบุอีเมลผู้รับ');
  MailApp.sendEmail({ to: list.join(','), subject: subject, body: text, htmlBody: html || '', name: cfg.mail.name || CONFIG.APP_NAME });
  return list.length;
}
function tgCall_(token, method, payload) {
  if (!token) throw err_('ยังไม่ได้ใส่ Bot Token ของ Telegram');
  const r = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/' + method, { method: 'post', contentType: 'application/json', payload: JSON.stringify(payload || {}), muteHttpExceptions: true });
  const j = json_(r.getContentText(), null) || {};
  if (!j.ok) {
    const d = String(j.description || ('HTTP ' + r.getResponseCode()));
    const hint = /chat not found|chat_id is empty/i.test(d) ? ' — Chat ID ไม่ถูกต้อง หรือยังไม่ได้ทักบอท / เพิ่มบอทเข้ากลุ่ม' : /Unauthorized|^Not Found$/.test(d) ? ' — Bot Token ไม่ถูกต้อง' : /blocked/i.test(d) ? ' — ผู้รับบล็อกบอทไว้' : /webhook/i.test(d) ? ' — บอทนี้ตั้ง Webhook ไว้ ต้องลบ Webhook ก่อนจึงค้นหาห้องแชทได้' : '';
    throw err_('Telegram: ' + d + hint);
  }
  return j.result;
}
/* ส่งทีละปลายทาง: ปลายทางหนึ่งล้มเหลวไม่ทำให้ปลายทางอื่นไม่ได้รับ */
function eachDest_(ids, fn) {
  const out = { n: 0, errs: [] };
  ids.forEach(function (id) { try { fn(id); out.n++; } catch (e) { out.errs.push(id.slice(0, 12) + ': ' + (e.message || e)); } });
  if (!out.n && out.errs.length) throw err_(out.errs.join(' • '));
  return out;
}
function sendTg_(cfg, to, text) {
  const ids = splitList_(to || cfg.tg.chat);
  if (!ids.length) throw err_('ยังไม่ได้ระบุ Chat ID ของ Telegram');
  return eachDest_(ids, function (id) { chunks_(text, 3900).forEach(function (part) { tgCall_(cfg.tg.token, 'sendMessage', { chat_id: id, text: part, disable_web_page_preview: true }); }); });
}
function lineCall_(token, path, payload) {
  if (!token) throw err_('ยังไม่ได้ใส่ Channel access token ของ LINE OA');
  const o = { method: payload ? 'post' : 'get', headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true };
  if (payload) { o.contentType = 'application/json'; o.payload = JSON.stringify(payload); }
  const r = UrlFetchApp.fetch('https://api.line.me/v2/bot/' + path, o), code = r.getResponseCode(), j = json_(r.getContentText(), null) || {};
  if (code >= 300) {
    const det = j.details && j.details.length ? ' (' + j.details.map(function (d) { return d.message; }).join(', ') + ')' : '';
    const hint = code === 401 ? ' — Channel access token ไม่ถูกต้องหรือหมดอายุ' : code === 429 ? ' — เกินโควตาข้อความของเดือนนี้' : code === 400 ? ' — ตรวจ User ID / Group ID (ขึ้นต้นด้วย U หรือ C 33 ตัวอักษร) ผู้รับต้องเพิ่ม OA เป็นเพื่อน หรือเชิญ OA เข้ากลุ่มแล้ว' : '';
    throw err_('LINE: ' + (j.message || ('HTTP ' + code)) + det + hint);
  }
  return j;
}
function sendLine_(cfg, to, text) {
  const msgs = chunks_(text, 4900).slice(0, 5).map(function (t) { return { type: 'text', text: t }; });
  if (cfg.line.mode === 'broadcast' && !to) { lineCall_(cfg.line.token, 'message/broadcast', { messages: msgs }); return { n: 1, errs: [] }; }
  const ids = splitList_(to || cfg.line.to);
  if (!ids.length) throw err_('ยังไม่ได้ระบุ User ID / Group ID ของ LINE');
  return eachDest_(ids, function (id) { lineCall_(cfg.line.token, 'message/push', { to: id, messages: msgs }); });
}
function deliver_(cfg, chans, msg, to) {
  to = to || {};
  const res = {};
  chans.forEach(function (c) {
    try {
      if (c === 'mail') res.mail = { ok: true, n: sendMail_(cfg, to.mail, msg.subject, msg.text, msg.html) };
      else { const x = c === 'tg' ? sendTg_(cfg, to.tg, msg.text) : sendLine_(cfg, to.line, msg.text); res[c] = { ok: true, n: x.n }; if (x.errs.length) res[c].err = 'ส่งไม่ถึงบางปลายทาง: ' + x.errs.join(' • '); }
    } catch (e) { res[c] = { ok: false, err: String(e.message || e) }; }
  });
  return res;
}

/* ---------- เนื้อหาข้อความ ---------- */
const TH_MS_ = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
function thD_(ms, full) { if (!ms) return '-'; const d = new Date(ms); return d.getDate() + ' ' + (full ? TH_MONTH[d.getMonth()] : TH_MS_[d.getMonth()]) + ' ' + (full ? d.getFullYear() + 543 : String(d.getFullYear() + 543).slice(-2)); }
function grp_(s) { const p = String(s).split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ','); return p.join('.'); }
function fmtQ_(q) { const x = ENG_r(q, 2); return (x < 0 ? '-' : '') + grp_(String(Math.abs(x))); }
function fmtB_(v) { const x = ENG_r(v, 2); return (x < 0 ? '-' : '') + grp_(Math.abs(x).toFixed(2)); }
function escH_(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
/* ภาพรวมคลัง ณ ขณะนี้ (อ่านชีตครั้งเดียว ใช้ทั้งการแจ้งเตือนและปฏิทิน) */
function snap_() {
  const I = itemsData_(), T = txData_(), st = settings_(), now = Date.now();
  const G = {}; T.tx.forEach(function (t) { (G[t.item] = G[t.item] || []).push(t); });
  const items = I.items.map(function (it) { return Object.assign({}, it, ENG_stats(it, G[it.id] || [], st.minmax, now)); });
  let docs = []; try { docs = docsData_(); } catch (e) { }
  return { items: items, T: T, st: st, now: now, docs: docs };
}
function period_(key, now) {
  const d = new Date(now), y = d.getFullYear(), m = d.getMonth(), day0 = ENG_day0(now);
  if (key === 'today') return { from: day0, to: now, label: 'วันนี้ (' + thD_(now) + ')' };
  if (key === 'yesterday') return { from: day0 - 864e5, to: day0 - 1, label: 'เมื่อวาน (' + thD_(day0 - 864e5) + ')' };
  if (key === 'week') return { from: day0 - 7 * 864e5, to: day0 - 1, label: '7 วันที่ผ่านมา' };
  if (key === 'month') return { from: new Date(y, m, 1).getTime(), to: now, label: 'เดือน' + TH_MONTH[m] + ' ' + (y + 543) + ' (ถึงวันนี้)' };
  if (key === 'prevMonth') { const a = new Date(y, m - 1, 1); return { from: a.getTime(), to: new Date(y, m, 1).getTime() - 1, label: 'เดือน' + TH_MONTH[a.getMonth()] + ' ' + (a.getFullYear() + 543) }; }
  if (key === 'fy') { const f = ENG_fy(now), r = ENG_fyRange(f); return { from: r.from, to: now, label: 'ปีงบประมาณ ' + f + ' (ถึงวันนี้)' }; }
  if (key === 'prevFy') { const f = ENG_fy(now) - 1, r = ENG_fyRange(f); return { from: r.from, to: r.to, label: 'ปีงบประมาณ ' + f }; }
  return { from: day0 - 30 * 864e5, to: now, label: '30 วันที่ผ่านมา' };
}
const NB = {};   // ส่วนเนื้อหา: คืน { icon, title, sum, lines[] } หรือ null เมื่อไม่มีอะไรต้องแจ้ง
NB.exp = function (S, r) {
  const A = S.st.alert || {}, days = Number((r.opt || {}).expDays) || A.warnDays || 90, L = [];
  S.items.forEach(function (it) { it.l.lots.forEach(function (x) { if (!(x.q > 1e-9) || !x.exp) return; const d = ENG_expDays(x.exp, S.now); if (d <= days) L.push({ it: it, x: x, d: d }); }); });
  if (!L.length) return null;
  L.sort(function (a, b) { return a.x.exp - b.x.exp; });
  let v = 0; L.forEach(function (o) { v += o.x.q * o.x.p; });
  const nE = L.filter(function (o) { return o.d < 0; }).length;
  return { icon: '⏳', title: 'ยาหมดอายุภายใน ' + days + ' วัน', sum: L.length + ' Lot' + (nE ? ' (หมดอายุแล้ว ' + nE + ' Lot)' : '') + ' • มูลค่า ' + fmtB_(v) + ' บาท',
    lines: L.map(function (o) { return (o.d < 0 ? '⛔ ' : o.d <= (A.nearDays || 30) ? '🔴 ' : '🟠 ') + o.it.name + ' • Lot ' + (o.x.lot || '-') + ' • ' + thD_(o.x.exp) + (o.d < 0 ? ' (หมดแล้ว ' + (-o.d) + ' วัน)' : ' (อีก ' + o.d + ' วัน)') + ' • ' + fmtQ_(o.x.q) + ' ' + o.it.unit; }) };
};
NB.low = function (S) {
  const L = S.items.filter(function (it) { return it.active && (it.minQ > 0 || it.maxQ > 0) && it.bal <= it.minQ; }).sort(function (a, b) { return a.bal - b.bal || a.name.localeCompare(b.name); });
  if (!L.length) return null;
  const nOut = L.filter(function (it) { return it.bal <= 1e-9; }).length;
  return { icon: '📉', title: 'ยาต่ำกว่าจุดสั่งซื้อ (Min)', sum: L.length + ' รายการ' + (nOut ? ' • หมดคลัง ' + nOut + ' รายการ' : ''),
    lines: L.map(function (it) { return (it.bal <= 1e-9 ? '🔴 หมด: ' : '🟠 ') + it.name + ' • เหลือ ' + fmtQ_(it.bal) + ' ' + it.unit + ' (Min ' + fmtQ_(it.minQ) + ' ควรเบิก ' + fmtQ_(Math.max(0, Math.ceil(it.maxQ - Math.max(0, it.bal)))) + ')'; }) };
};
NB.loan = function (S) {
  const today = ENG_day0(S.now);
  const L = S.docs.filter(function (d) { return d.type === 'L' && (d.status === 'ค้างคืน' || d.status === 'คืนบางส่วน'); });
  if (!L.length) return null;
  L.sort(function (a, b) { return ((a.extra || {}).due || 9e15) - ((b.extra || {}).due || 9e15); });
  const nOver = L.filter(function (d) { return d.extra && d.extra.due && d.extra.due < today; }).length;
  return { icon: '🔁', title: 'ยืม / ให้ยืม ค้างคืน', sum: L.length + ' ฉบับ' + (nOver ? ' • เลยกำหนดคืน ' + nOver + ' ฉบับ' : ''),
    lines: L.map(function (d) {
      const X = d.extra || {}, left = (d.lines || []).filter(function (l) { return l.q - (l.qRet || 0) > 1e-9; }).map(function (l) { return l.name + ' ' + fmtQ_(l.q - (l.qRet || 0)) + ' ' + l.unit; }).join(', ');
      return (X.due && X.due < today ? '⛔ ' : '• ') + d.no + ' ' + (X.kind === 'lend' ? 'ให้ยืมแก่ ' : 'ยืมจาก ') + d.ft + (X.due ? ' • กำหนดคืน ' + thD_(X.due) : '') + (left ? ' • ค้าง ' + left : '');
    }) };
};
NB.pending = function (S) {
  const A = S.docs.filter(function (d) { return d.type === 'I' && d.status === 'รออนุมัติ'; });
  const B = S.docs.filter(function (d) { return d.type === 'I' && d.status === 'อนุมัติแล้ว'; });
  const Q = S.docs.filter(function (d) { return d.type === 'Q' && (d.status === 'ส่งเบิกแล้ว' || d.status === 'รับบางส่วน'); });
  if (!A.length && !B.length && !Q.length) return null;
  const ln = function (d) { return d.no + ' ' + (d.requester || '') + (d.dept ? ' (' + d.dept + ')' : '') + ' • ' + (d.lines || []).length + ' รายการ • ' + thD_(d.dt); };
  return { icon: '📝', title: 'เอกสารรอดำเนินการ', sum: [A.length ? 'รออนุมัติ ' + A.length : '', B.length ? 'รอจ่ายยา ' + B.length : '', Q.length ? 'ใบเบิกพัสดุรอรับยา ' + Q.length : ''].filter(function (x) { return x; }).join(' • '),
    lines: [].concat(A.map(function (d) { return '⏳ รออนุมัติ ' + ln(d); }), B.map(function (d) { return '📤 รอจ่าย ' + ln(d); }), Q.map(function (d) { return '📋 รอรับยา ' + d.no + ' จาก ' + (d.ft || '-') + ' • ' + thD_(d.dt); })) };
};
NB.summary = function (S, r) {
  const auto = { day: 'yesterday', month: 'prevMonth', year: 'prevFy' }[r.freq] || 'last30';
  const R = period_((r.opt || {}).period || auto, S.now);
  let inV = 0, outV = 0, nIn = 0, nOut = 0; const use = {};
  S.T.tx.forEach(function (t) {
    if (t.dt < R.from || t.dt > R.to) return;
    const v = Math.abs(t.qty * t.price);
    if (t.qty > 0) { inV += v; nIn++; }
    else if (t.qty < 0) { outV += v; nOut++; if (ENG_isUse(t)) { const u = use[t.item] || (use[t.item] = { q: 0, v: 0 }); u.q += -t.qty; u.v += v; } }
  });
  const M = {}; S.items.forEach(function (it) { M[it.id] = it; });
  const top = Object.keys(use).sort(function (a, b) { return use[b].v - use[a].v; }).slice(0, 5).map(function (id) { const it = M[id] || {}; return '• ' + (it.name || id) + ' ' + fmtQ_(use[id].q) + ' ' + (it.unit || '') + ' (' + fmtB_(use[id].v) + ' บาท)'; });
  return { icon: '📊', title: 'สรุปรับ-จ่าย ' + R.label, sum: 'รับ ' + nIn + ' รายการ ' + fmtB_(inV) + ' บาท • จ่าย ' + nOut + ' รายการ ' + fmtB_(outV) + ' บาท', lines: top.length ? ['ใช้มากที่สุด:'].concat(top) : [], always: true };
};
NB.value = function (S) {
  let v = 0, n = 0; const C = {};
  S.items.forEach(function (it) { if (it.bal > 1e-9) { n++; v += it.val; const k = it.cat || 'ไม่ระบุประเภท'; C[k] = (C[k] || 0) + it.val; } });
  return { icon: '💰', title: 'มูลค่าคงคลัง ณ ' + thD_(S.now), sum: fmtB_(v) + ' บาท • มียา ' + n + ' รายการ', lines: Object.keys(C).sort(function (a, b) { return C[b] - C[a]; }).map(function (c) { return '• ' + c + ' ' + fmtB_(C[c]) + ' บาท'; }), always: true };
};
NB.idle = function (S) {
  const days = (S.st.alert || {}).idleDays || 180, lim = S.now - days * 864e5;
  const L = S.items.filter(function (it) { const last = it.l.lastOut || it.l.firstDt; return it.bal > 1e-9 && last && last < lim; }).sort(function (a, b) { return b.val - a.val; });
  if (!L.length) return null;
  let v = 0; L.forEach(function (it) { v += it.val; });
  return { icon: '💤', title: 'ยาไม่มีการจ่ายเกิน ' + days + ' วัน', sum: L.length + ' รายการ • มูลค่า ' + fmtB_(v) + ' บาท', lines: L.map(function (it) { return '• ' + it.name + ' ' + fmtQ_(it.bal) + ' ' + it.unit + ' • จ่ายล่าสุด ' + thD_(it.l.lastOut || it.l.firstDt); }) };
};
NB.custom = function (S, r) { const t = str_(r.text); return t ? { icon: '📌', title: 'ข้อความเตือน', sum: '', lines: t.split('\n'), always: true, plain: true } : null; };
function msgHtml_(title, blocks, max, url, foot) {
  const org = (settings_().org || {}).name || CONFIG.SITE_TITLE;
  let h = '<div style="font-family:Sarabun,Tahoma,Arial,sans-serif;font-size:15px;color:#1f2d2a;max-width:720px">' +
    '<div style="background:#0f766e;color:#fff;padding:12px 16px;border-radius:10px 10px 0 0"><b>💊 ' + escH_(CONFIG.APP_NAME) + '</b><br><span style="font-size:13px">' + escH_(org) + '</span></div>' +
    '<div style="border:1px solid #d6e4e1;border-top:0;padding:12px 16px;border-radius:0 0 10px 10px"><div style="font-size:17px;font-weight:bold">' + escH_(title) + '</div>';
  blocks.forEach(function (b) {
    const L = b.lines || [];
    h += '<div style="margin-top:14px;font-weight:bold">' + escH_(b.icon + ' ' + b.title) + '</div>' + (b.sum ? '<div style="color:#55635f;font-size:13px">' + escH_(b.sum) + '</div>' : '');
    if (L.length) h += (b.plain ? '<div style="margin-top:4px">' + L.map(escH_).join('<br>') + '</div>' : '<ul style="margin:6px 0 0;padding-left:20px">' + L.slice(0, max).map(function (x) { return '<li>' + escH_(x) + '</li>'; }).join('') + (L.length > max ? '<li>… และอีก ' + (L.length - max) + ' รายการ</li>' : '') + '</ul>');
  });
  if (!blocks.length) h += '<div style="margin-top:12px">✅ ไม่มีรายการที่ต้องแจ้งในรอบนี้</div>';
  if (url) h += '<div style="margin-top:18px"><a href="' + escH_(url) + '" style="background:#0f766e;color:#fff;padding:8px 14px;border-radius:8px;text-decoration:none">เปิดระบบคลังยา</a></div>';
  h += '<div style="margin-top:14px;color:#8a9a96;font-size:12px">' + escH_(foot || ('ส่งอัตโนมัติจาก ' + CONFIG.APP_NAME + ' • ตั้งค่าได้ที่ ⚙️ ตั้งค่า → การแจ้งเตือน')) + '</div></div></div>';
  return h;
}
function ruleMsg_(r, S, cfg) {
  const max = r.max || 15;
  const blocks = (r.topics || []).map(function (k) {
    try { return NB[k] ? NB[k](S, r) : null; } catch (e) { return { icon: '⚠️', title: k, sum: 'สร้างข้อมูลไม่สำเร็จ: ' + (e.message || e), lines: [] }; }
  }).filter(function (b) { return b; });
  const org = (S.st.org || {}).name || CONFIG.SITE_TITLE, url = cfg.link !== false ? execUrl_() : '';
  const title = '🔔 ' + (r.name || 'การแจ้งเตือน') + ' • ' + thD_(S.now, true);
  const parts = ['💊 ' + CONFIG.APP_NAME + ' • ' + org, title];
  blocks.forEach(function (b) {
    const L = b.lines || [];
    parts.push('', b.icon + ' ' + b.title + (b.sum ? '\n' + b.sum : ''));
    L.slice(0, max).forEach(function (x) { parts.push(x); });
    if (L.length > max) parts.push('… และอีก ' + (L.length - max) + ' รายการ');
  });
  if (!blocks.length) parts.push('', '✅ ไม่มีรายการที่ต้องแจ้งในรอบนี้');
  if (url) parts.push('', '🔗 ' + url);
  return { empty: !blocks.length, subject: '[' + CONFIG.APP_NAME + '] ' + (r.name || 'การแจ้งเตือน') + ' • ' + thD_(S.now), text: parts.join('\n'), html: msgHtml_(title, blocks, max, url) };
}
function sendRule_(cfg, r, S, force) {
  const chans = CH_.filter(function (c) { return (r.ch || {})[c] && chOn_(cfg, c); });
  if (!chans.length) return { skipped: 'กฎนี้ยังไม่ได้เลือกช่องทางที่เปิดใช้งาน' };
  const m = ruleMsg_(r, S, cfg);
  if (m.empty && r.skipEmpty !== false && !force) return { skipped: 'ไม่มีรายการที่ต้องแจ้ง (ตั้งไว้ว่าไม่ส่งถ้าไม่มีรายการ)' };
  const res = deliver_(cfg, chans, m, r.to || {});
  notifyLog_(r.name, res);
  return { res: res, text: m.text };
}

/* ---------- แจ้งทันทีเมื่อมีเหตุการณ์ ---------- */
function eventMsg_(kind, d, s, action, cfg) {
  const q = function (l) { return l.qIss != null ? l.qIss : l.qApp != null ? l.qApp : l.qReq != null ? l.qReq : l.q; };
  const L = (d.lines || []).map(function (l) { return '• ' + l.name + ' ' + fmtQ_(q(l)) + ' ' + (l.unit || ''); });
  const X = d.extra || {};
  let head = '';
  if (kind === 'req') head = '📝 ใบขอเบิกใหม่ ' + d.no + ' (' + d.status + ')\nผู้ขอเบิก: ' + (d.requester || '-') + (d.dept ? ' • ' + d.dept : '') + (d.purpose ? '\nเพื่อ: ' + d.purpose : '');
  else if (kind === 'approve') head = (d.status === 'ไม่อนุมัติ' ? '❌ ไม่อนุมัติใบขอเบิก ' : '✅ อนุมัติใบขอเบิก ') + d.no + '\nผู้ขอเบิก: ' + (d.requester || '-') + ' • ผู้อนุมัติ: ' + (d.approvedBy || s.name) + (d.approveNote ? '\nหมายเหตุ: ' + d.approveNote : '') + (d.status === 'อนุมัติแล้ว' ? '\nรอเจ้าหน้าที่คลังยาจ่ายยา' : '');
  else if (kind === 'issue') head = '📤 จ่ายยาแล้ว ' + d.no + '\nผู้รับ: ' + (d.receiver || d.requester || '-') + (d.dept ? ' • ' + d.dept : '') + '\nมูลค่า ' + fmtB_(d.total) + ' บาท';
  else if (kind === 'recv') head = '📥 รับยาเข้าคลัง ' + d.no + '\nรับจาก: ' + (d.ft || '-') + ' • ' + (d.lines || []).length + ' รายการ • ' + fmtB_(d.total) + ' บาท';
  else if (kind === 'loan') head = action === 'returnLoan' ? '↩️ บันทึกการคืน ' + d.no + ' (' + d.status + ') • ' + d.ft : (X.kind === 'lend' ? '🔁 ให้ยืมยาแก่ ' : '🔁 ยืมยาจาก ') + d.ft + ' • ' + d.no + (X.due ? '\nกำหนดคืน ' + thD_(X.due, true) : '');
  else if (kind === 'disp') head = '🗑️ จำหน่ายยา ' + d.no + ' (' + (d.ft || '-') + ')' + (d.purpose ? ' • ' + d.purpose : '') + '\nมูลค่า ' + fmtB_(d.total) + ' บาท';
  else if (kind === 'q') head = '📋 ใบเบิกพัสดุ ' + d.no + '\nเบิกจาก: ' + (d.ft || '-') + ' • ' + (d.lines || []).length + ' รายการ • ประมาณ ' + fmtB_(d.total) + ' บาท';
  const url = cfg.link !== false ? execUrl_() : '';
  const body = L.slice(0, 15).concat(L.length > 15 ? ['… และอีก ' + (L.length - 15) + ' รายการ'] : []);
  const text = '💊 ' + CONFIG.APP_NAME + '\n' + head + (body.length ? '\n' + body.join('\n') : '') + '\nโดย ' + s.name + ' • ' + fmt_(new Date(s.at || Date.now()), 'dd/MM/yyyy HH:mm') + (url ? '\n🔗 ' + url : '');
  const first = head.split('\n')[0];
  return { subject: '[' + CONFIG.APP_NAME + '] ' + first.replace(/^\S+\s/, ''), text: text, html: msgHtml_(first, [{ icon: '', title: head.split('\n').slice(1).join(' • '), sum: '', lines: body, plain: true }], 50, url, 'โดย ' + s.name + ' • ' + fmt_(new Date(), 'dd/MM/yyyy HH:mm')) };
}
function lowMsg_(d, cfg) {
  const S = snap_(), M = {}; S.items.forEach(function (it) { M[it.id] = it; });
  const L = [];
  (d.lines || []).forEach(function (l) {
    const it = M[l.item]; if (!it || !(it.minQ > 0) || L.indexOf(it) >= 0) return;
    const q = l.qIss != null ? l.qIss : l.q; if (!(q > 0)) return;
    if (it.bal <= it.minQ && it.bal + q > it.minQ) L.push(it);
  });
  if (!L.length) return null;
  const lines = L.map(function (it) { return (it.bal <= 1e-9 ? '🔴 หมด: ' : '🟠 ') + it.name + ' เหลือ ' + fmtQ_(it.bal) + ' ' + it.unit + ' (Min ' + fmtQ_(it.minQ) + ' ควรเบิก ' + fmtQ_(Math.max(0, Math.ceil(it.maxQ - Math.max(0, it.bal)))) + ')'; });
  const url = cfg.link !== false ? execUrl_() : '';
  const t = '⚠️ ยาลดลงต่ำกว่า Min หลัง ' + d.no;
  return { subject: '[' + CONFIG.APP_NAME + '] ' + t, text: '💊 ' + CONFIG.APP_NAME + '\n' + t + '\n' + lines.join('\n') + (url ? '\n🔗 ' + url : ''), html: msgHtml_(t, [{ icon: '📉', title: 'ควรวางแผนเบิกยา', sum: '', lines: lines }], 50, url) };
}
function notifyAfter_(action, p, res, s) {
  const no = res && res.no; if (!no) return;
  const cfg = notifyCfg_();
  if (!CH_.some(function (c) { return chOn_(cfg, c); })) return;
  const chOf = function (k) { const e = cfg.events[k] || {}; return CH_.filter(function (c) { return e[c] && chOn_(cfg, c); }); };
  let kind = { saveReceive: 'recv', approveRequest: 'approve', issueRequest: 'issue', saveLoan: 'loan', returnLoan: 'loan', saveDispose: 'disp', saveQ: 'q' }[action];
  if (action === 'saveRequest') kind = res.status === 'จ่ายแล้ว' ? 'issue' : 'req';
  if (!kind) return;
  const reduces = action === 'issueRequest' || action === 'saveDispose' || (action === 'saveRequest' && res.status === 'จ่ายแล้ว') || (action === 'saveLoan' && p.kind !== 'borrow');
  const ch = chOf(kind), chLow = reduces ? chOf('low') : [];
  if (!ch.length && !chLow.length) return;
  const d = getDoc_(no);
  if (ch.length) { const m = eventMsg_(kind, d, s, action, cfg); notifyLog_(m.subject.replace(/^\[[^\]]*\]\s*/, ''), deliver_(cfg, ch, m)); }
  if (chLow.length) { const m = lowMsg_(d, cfg); if (m) notifyLog_('ต่ำกว่า Min • ' + d.no, deliver_(cfg, chLow, m)); }
}
['saveReceive', 'saveRequest', 'approveRequest', 'issueRequest', 'saveLoan', 'returnLoan', 'saveDispose', 'saveQ'].forEach(function (k) { if (API[k]) API[k].notify = true; });

/* ---------- ตั้งเวลา: ตัวตั้งเวลารายชั่วโมงตัวเดียว (v9Tick) ตรวจทุกกฎ + ซิงก์ปฏิทิน ---------- */
function ruleDue_(r, d) {
  if (!r || !r.on) return null;
  const h = d.getHours(), hr = Number(r.hour || 0);
  if (h < hr || h > hr + 3) return null;   // ส่งในชั่วโมงที่กำหนด (เผื่อตัวตั้งเวลาเลื่อนได้ 3 ชั่วโมง)
  const y = d.getFullYear(), m = d.getMonth() + 1, day = d.getDate(), ymd = fmt_(d, 'yyyy-MM-dd');
  if (r.freq === 'day') { const dd = r.dow && r.dow.length ? r.dow : [0, 1, 2, 3, 4, 5, 6]; return dd.indexOf(d.getDay()) >= 0 ? ymd : null; }
  if (r.freq === 'month') { const last = new Date(y, m, 0).getDate(), want = r.dom === 'last' ? last : Math.min(Number(r.dom) || 1, last); return day === want ? fmt_(d, 'yyyy-MM') : null; }
  if (r.freq === 'year') { const last = new Date(y, Number(r.month), 0).getDate(), want = r.dom === 'last' ? last : Math.min(Number(r.dom) || 1, last); return m === Number(r.month) && day === want ? String(y) : null; }
  if (r.freq === 'once') return r.date === ymd ? 'once:' + ymd : null;
  return null;
}
function notifyTick_(d) {
  const cfg = notifyCfg_();
  if (!CH_.some(function (c) { return chOn_(cfg, c); })) return 0;
  const run = prop_('V9_NOTIFY_RUN', {}) || {};
  let S = null, n = 0;
  (cfg.rules || []).forEach(function (r) {
    const key = ruleDue_(r, d);
    if (!key || run[r.id] === key) return;
    run[r.id] = key;
    try { setProp_('V9_NOTIFY_RUN', run); } catch (e) { }
    try { S = S || snap_(); const x = sendRule_(cfg, r, S, false); if (x.res) n++; } catch (e) { notifyLog_(r.name, { sys: { ok: false, err: String(e.message || e) } }); }
  });
  return n;
}
function tickInfo_() {
  try { return ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'v9Tick'; }); } catch (e) { return null; }
}
function tickNeeded_() {
  const cfg = notifyCfg_(), cal = calCfg_();
  return (CH_.some(function (c) { return chOn_(cfg, c); }) && (cfg.rules || []).some(function (r) { return r.on; })) || !!(cal.on && cal.calId) || fyCfg_().auto;
}
function ensureTick_() {
  const need = tickNeeded_(), ts = ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'v9Tick'; });
  if (need && !ts.length) ScriptApp.newTrigger('v9Tick').timeBased().everyHours(1).create();
  if (!need) ts.forEach(function (t) { ScriptApp.deleteTrigger(t); });
  else ts.slice(1).forEach(function (t) { ScriptApp.deleteTrigger(t); });
  return need;
}
/* ตัวตั้งเวลารายชั่วโมง (สร้างให้อัตโนมัติเมื่อเปิดการแจ้งเตือน/ปฏิทิน) */
function v9Tick() {
  const d = new Date();
  try { notifyFlush_(120000); } catch (e) { }
  try { notifyTick_(d); } catch (e) { log_('ระบบอัตโนมัติ', 'notify-error', String(e.message || e)); }
  try { calTick_(d); } catch (e) { log_('ระบบอัตโนมัติ', 'calendar-error', String(e.message || e)); }
  try { fyTick_(d); } catch (e) { log_('ระบบอัตโนมัติ', 'fyclose-error', String(e.message || e)); }
}

/* ---------- API การแจ้งเตือน (ผู้ดูแลระบบ) ---------- */
function notifyState_() {
  return { cfg: publicNotify_(notifyCfg_()), topics: NOTIFY_TOPICS, events: NOTIFY_EVENTS, lineSeen: prop_('V9_LINE_SEEN', []) || [], log: prop_('V9_NOTIFY_LOG', []) || [], tick: tickInfo_(), webhook: execUrl_(), mailQuota: mailQuota_() };
}
API.notifyGet = { perm: 'settings', run: function () { return notifyState_(); } };
API.notifySave = {
  perm: 'settings', lock: true,
  run: function (p, s) {
    const c = mergeNotify_(p), rules = c.rules;
    const base = { mail: c.mail, tg: c.tg, line: c.line, link: c.link, events: c.events };
    setProp_('V9_NOTIFY_RULES', rules);
    setProp_('V9_NOTIFY', base);
    const run = prop_('V9_NOTIFY_RUN', {}) || {}, keep = {};
    rules.forEach(function (r) { if (run[r.id]) keep[r.id] = run[r.id]; });
    try { setProp_('V9_NOTIFY_RUN', keep); } catch (e) { }
    let tickErr = '';
    try { ensureTick_(); } catch (e) { tickErr = String(e.message || e); }
    log_(s.name, 'notify.save', { mail: c.mail.on, tg: c.tg.on, line: c.line.on, rules: rules.length });
    const out = notifyState_(); out.tickErr = tickErr; return out;
  }
};
API.notifyTest = {
  perm: 'settings',
  run: function (p, s) {
    const cfg = mergeNotify_(p), ch = p.ch, out = [];
    const add = function (st, label, detail) { out.push({ st: st, label: label, detail: detail || '' }); };
    const stamp = fmt_(new Date(), 'dd/MM/yyyy HH:mm');
    const msg = '✅ ทดสอบการแจ้งเตือนจาก ' + CONFIG.APP_NAME + '\n' + ((settings_().org || {}).name || CONFIG.SITE_TITLE) + '\nโดย ' + s.name + ' • ' + stamp;
    if (ch === 'mail') {
      const q = mailQuota_();
      add(q == null ? 'warn' : q > 0 ? 'ok' : 'bad', 'โควตาอีเมลวันนี้', q == null ? 'ตรวจไม่ได้ (อาจต้องอนุญาตสิทธิ์ส่งอีเมล — เรียก setup ในตัวแก้ไขสคริปต์ 1 ครั้ง)' : 'ส่งได้อีก ' + q + ' ฉบับ');
      try { const n = sendMail_(cfg, '', '[' + CONFIG.APP_NAME + '] ทดสอบการแจ้งเตือนทางอีเมล', msg, msgHtml_('✅ ทดสอบการแจ้งเตือนทางอีเมล', [{ icon: '', title: 'ส่งสำเร็จ', sum: '', lines: ['โดย ' + s.name + ' • ' + stamp], plain: true }], 10, execUrl_())); add('ok', 'ส่งอีเมลทดสอบ', 'ส่งถึง ' + n + ' ที่อยู่ — ตรวจกล่องจดหมาย (และโฟลเดอร์สแปม)'); }
      catch (e) { add('bad', 'ส่งอีเมลทดสอบ', e.message); }
    } else if (ch === 'tg') {
      let me = null;
      try { me = tgCall_(cfg.tg.token, 'getMe', {}); add('ok', 'Bot Token', '@' + me.username + ' (' + me.first_name + ')'); } catch (e) { add('bad', 'Bot Token', e.message); }
      if (me) {
        const ids = splitList_(cfg.tg.chat);
        if (!ids.length) add('warn', 'Chat ID', 'ยังไม่ได้ระบุ — กด 🔎 ค้นหาห้องแชท');
        ids.forEach(function (id) { try { tgCall_(cfg.tg.token, 'sendMessage', { chat_id: id, text: msg }); add('ok', 'ส่งถึง ' + id, 'สำเร็จ'); } catch (e) { add('bad', 'ส่งถึง ' + id, e.message); } });
      }
    } else if (ch === 'line') {
      let info = null;
      try { info = lineCall_(cfg.line.token, 'info'); add('ok', 'Channel access token', (info.displayName || 'LINE OA') + (info.basicId ? ' (' + info.basicId + ')' : '')); } catch (e) { add('bad', 'Channel access token', e.message); }
      if (info) {
        try { const q = lineCall_(cfg.line.token, 'message/quota'), u = lineCall_(cfg.line.token, 'message/quota/consumption'); add('info', 'โควตาข้อความเดือนนี้', q.type === 'limited' ? 'ใช้ไป ' + (u.totalUsage || 0) + ' / ' + q.value + ' ข้อความ' : 'ไม่จำกัด (ใช้ไป ' + (u.totalUsage || 0) + ')'); } catch (e) { }
        if (cfg.line.mode === 'broadcast') {
          if (p.broadcast) { try { lineCall_(cfg.line.token, 'message/broadcast', { messages: [{ type: 'text', text: msg }] }); add('ok', 'ส่งแบบ Broadcast', 'ส่งถึงเพื่อนทุกคนของ OA แล้ว'); } catch (e) { add('bad', 'ส่งแบบ Broadcast', e.message); } }
          else add('info', 'โหมด Broadcast', 'ข้ามการส่งทดสอบ (จะส่งถึงเพื่อนทุกคนของ OA)');
        } else {
          const ids = splitList_(cfg.line.to);
          if (!ids.length) add('warn', 'User ID / Group ID', 'ยังไม่ได้ระบุ — ดูวิธีหา ID ด้านล่าง');
          ids.forEach(function (id) { try { lineCall_(cfg.line.token, 'message/push', { to: id, messages: [{ type: 'text', text: msg }] }); add('ok', 'ส่งถึง ' + id.slice(0, 6) + '…' + id.slice(-4), 'สำเร็จ'); } catch (e) { add('bad', 'ส่งถึง ' + id.slice(0, 6) + '…', e.message); } });
        }
      }
    } else throw err_('ไม่รู้จักช่องทาง');
    log_(s.name, 'notify.test', { ch: ch, ok: !out.some(function (x) { return x.st === 'bad'; }) });
    return { ok: !out.some(function (x) { return x.st === 'bad'; }), checks: out };
  }
};
API.tgChats = {
  perm: 'settings',
  run: function (p) {
    const cfg = mergeNotify_(p), R = tgCall_(cfg.tg.token, 'getUpdates', { limit: 100, allowed_updates: ['message', 'channel_post', 'my_chat_member', 'edited_message'] }) || [];
    const m = {};
    R.forEach(function (u) {
      const c = (u.message || u.edited_message || u.channel_post || u.my_chat_member || {}).chat; if (!c) return;
      m[c.id] = { id: String(c.id), type: c.type, title: c.title || [c.first_name, c.last_name].filter(function (x) { return x; }).join(' ') || c.username || '' };
    });
    return Object.keys(m).map(function (k) { return m[k]; });
  }
};
API.notifyPreview = {
  perm: 'settings',
  run: function (p) { const r = cleanRule_(p.rule), m = ruleMsg_(r, snap_(), mergeNotify_(p)); return { text: m.text, empty: m.empty, chars: m.text.length }; }
};
API.notifySendNow = {
  perm: 'settings',
  run: function (p, s) {
    const r = cleanRule_(p.rule), cfg = mergeNotify_(p);
    const x = sendRule_(cfg, r, snap_(), true);
    log_(s.name, 'notify.send', { rule: r.name, res: x.res || x.skipped });
    return x;
  }
};

/* =====================================================================
 * 📅 ปฏิทิน Google — วันหมดอายุของทุก Lot ที่ยังเหลือในคลัง + กำหนดคืนยายืม
 * ใช้ปฏิทินที่มีอยู่ หรือสร้างปฏิทินใหม่ • ซิงก์อัตโนมัติวันละครั้ง (แก้เฉพาะเหตุการณ์ที่ระบบสร้าง)
 * ===================================================================== */
const CAL_TAG = 'DV9SYNC';
function calDef_() { return { on: false, calId: '', calName: '', hour: 6, before: [90, 30], remind: [7, 1], horizon: 730, loans: true, lastSync: null, lastDay: '' }; }
function calCfg_() { return Object.assign(calDef_(), prop_('V9_CAL', {}) || {}); }
function calOf_(id) {
  if (!id) throw err_('ยังไม่ได้เลือกปฏิทิน');
  let c = null;
  try { c = id === 'primary' ? CalendarApp.getDefaultCalendar() : CalendarApp.getCalendarById(id); } catch (e) { throw err_('เปิดปฏิทินไม่ได้: ' + (e.message || e) + ' (ถ้าเพิ่งอัปเดตโค้ด ให้เรียก setup ในตัวแก้ไขสคริปต์เพื่ออนุญาตสิทธิ์ปฏิทิน)'); }
  if (!c) throw err_('ไม่พบปฏิทินนี้ หรือบัญชีที่ติดตั้งสคริปต์ไม่มีสิทธิ์แก้ไข');
  return c;
}
function calClean_(p) {
  const c = calCfg_(), x = p || {};
  const ints = function (a, lo, hi, max) { return (Array.isArray(a) ? a : String(a || '').split(/[\s,]+/)).map(function (v) { return Math.floor(Number(v)); }).filter(function (v) { return isFinite(v) && v >= lo && v <= hi; }).filter(function (v, i, arr) { return arr.indexOf(v) === i; }).sort(function (a2, b) { return b - a2; }).slice(0, max); };
  c.on = !!x.on; c.calId = str_(x.calId); c.calName = str_(x.calName).slice(0, 100);
  c.hour = Math.max(0, Math.min(23, Math.floor(num_(x.hour)) || 0));
  c.before = ints(x.before, 1, 730, 4); c.remind = ints(x.remind, 1, 28, 3);
  c.horizon = Math.max(30, Math.min(1825, Math.floor(num_(x.horizon)) || 730));
  c.loans = x.loans !== false;
  return c;
}
API.calGet = {
  perm: 'settings',
  run: function () {
    let cals = [], err = '';
    try {
      const def = CalendarApp.getDefaultCalendar(), did = def.getId();
      cals = CalendarApp.getAllOwnedCalendars().map(function (c) { return { id: c.getId(), name: c.getName(), primary: c.getId() === did }; });
    } catch (e) { err = String(e.message || e); }
    return { cfg: calCfg_(), cals: cals, err: err, tick: tickInfo_() };
  }
};
API.calCreate = {
  perm: 'settings',
  run: function (p, s) {
    const name = str_(p.name) || ('คลังยา • ' + ((settings_().org || {}).name || CONFIG.SITE_TITLE));
    const c = CalendarApp.createCalendar(name, { summary: 'วันหมดอายุยาและเวชภัณฑ์ และกำหนดคืนยายืม — สร้างโดย ' + CONFIG.APP_NAME, timeZone: tz_(), color: CalendarApp.Color.RED });
    const cfg = calCfg_(); cfg.calId = c.getId(); cfg.calName = c.getName(); setProp_('V9_CAL', cfg);
    log_(s.name, 'calendar.create', name);
    return { id: c.getId(), name: c.getName(), cfg: cfg };
  }
};
API.calTest = {
  perm: 'settings',
  run: function (p) {
    const c = calOf_(str_(p.calId) || calCfg_().calId);
    const t = new Date(); t.setDate(t.getDate() + 1); t.setHours(0, 0, 0, 0);
    const ev = c.createAllDayEvent('🧪 ทดสอบการเชื่อมต่อ ' + CONFIG.APP_NAME, t, { description: 'ทดสอบการเชื่อมต่อ (ลบอัตโนมัติ)' });
    ev.deleteEvent();
    let mine = 0;
    try { const now = new Date(); mine = c.getEvents(now, new Date(now.getTime() + 1500 * 864e5), { search: CAL_TAG }).length; } catch (e) { }
    return { ok: true, id: c.getId(), name: c.getName(), tz: c.getTimeZone(), events: mine };
  }
};
API.calSave = {
  perm: 'settings', lock: true,
  run: function (p, s) {
    const c = calClean_(p.cfg);
    if (c.on && !c.calId) throw err_('กรุณาเลือกหรือสร้างปฏิทินก่อนเปิดใช้งาน');
    if (c.calId) { const cal = calOf_(c.calId); c.calName = cal.getName(); }
    setProp_('V9_CAL', c);
    let tickErr = ''; try { ensureTick_(); } catch (e) { tickErr = String(e.message || e); }
    log_(s.name, 'calendar.save', { on: c.on, cal: c.calName });
    return { cfg: c, tick: tickInfo_(), tickErr: tickErr };
  }
};
function calSync_() {
  const cfg = calCfg_(), c = calOf_(cfg.calId), t0 = Date.now();
  const S = snap_(), today = ENG_day0(S.now), H = (Number(cfg.horizon) || 730) * 864e5;
  const ymd = function (ms) { return fmt_(new Date(ms), 'yyyy-MM-dd'); };
  const W = {};
  const put = function (key, date, kind, line, x) { const w = W[key] || (W[key] = { date: date, kind: kind, lines: [], x: x || {} }); w.lines.push(line); };
  S.items.forEach(function (it) {
    it.l.lots.forEach(function (x) {
      if (!(x.q > 1e-9) || !x.exp) return;
      const d0 = ENG_day0(x.exp); if (d0 > today + H) return;
      const line = it.name + ' • Lot ' + (x.lot || '-') + ' • ' + fmtQ_(x.q) + ' ' + it.unit + ' (' + fmtB_(x.q * x.p) + ' บาท)' + (it.loc ? ' • ที่เก็บ ' + it.loc : '');
      if (d0 >= today) put('exp|' + ymd(d0), d0, 'exp', line);
      (cfg.before || []).forEach(function (n) { const b = d0 - n * 864e5; if (b >= today) put('pre' + n + '|' + ymd(b), b, 'pre', line + ' • หมดอายุ ' + thD_(d0), { n: n }); });
    });
  });
  if (cfg.loans) S.docs.forEach(function (d) {
    if (d.type !== 'L' || !(d.status === 'ค้างคืน' || d.status === 'คืนบางส่วน')) return;
    const X = d.extra || {}; if (!X.due) return;
    const d0 = ENG_day0(X.due); if (d0 < today) return;
    (d.lines || []).forEach(function (l) { const left = ENG_r(l.q - (l.qRet || 0), 4); if (left > 1e-9) put('loan|' + d.no, d0, 'loan', l.name + ' ' + fmtQ_(left) + ' ' + l.unit, { no: d.no, kind: X.kind, party: d.ft }); });
  });
  const url = execUrl_();
  const titleOf = function (w) {
    if (w.kind === 'exp') return '⛔ ยาหมดอายุ ' + w.lines.length + ' รายการ';
    if (w.kind === 'pre') return '⏳ อีก ' + w.x.n + ' วัน ยาหมดอายุ ' + w.lines.length + ' รายการ';
    return '🔁 กำหนดคืนยา ' + w.x.no + ' (' + (w.x.kind === 'lend' ? 'ให้ยืมแก่ ' : 'ยืมจาก ') + w.x.party + ')';
  };
  const descOf = function (w) { return w.lines.join('\n') + '\n\n— ' + CONFIG.APP_NAME + ' • ' + ((S.st.org || {}).name || '') + ' (ซิงก์อัตโนมัติ: แก้ไขในปฏิทินจะถูกเขียนทับ)' + (url ? '\n' + url : '') + '\n[' + CAL_TAG + ']'; };
  const evs = c.getEvents(new Date(today - 2 * 864e5), new Date(today + H + 800 * 864e5), { search: CAL_TAG });
  const have = {}; let deleted = 0, created = 0, updated = 0, kept = 0, partial = false;
  evs.forEach(function (ev) {
    let k = ''; try { k = ev.getTag('dv9k') || ''; } catch (e) { }
    if (!k) return;
    if (have[k] || !W[k]) { try { ev.deleteEvent(); deleted++; } catch (e) { } return; }
    have[k] = ev;
  });
  Object.keys(W).sort().forEach(function (k) {
    if (Date.now() - t0 > 270000) { partial = true; return; }
    const w = W[k], title = titleOf(w), desc = descOf(w), h = sha_(title + '\n' + desc).slice(0, 16), ev = have[k];
    if (ev) {
      if (ev.getTag('dv9h') === h) { kept++; return; }
      ev.setTitle(title); ev.setDescription(desc); ev.setTag('dv9h', h); updated++; return;
    }
    const e = c.createAllDayEvent(title, new Date(w.date), { description: desc });
    e.setTag('dv9k', k); e.setTag('dv9h', h);
    try {
      e.removeAllReminders();
      (w.kind === 'pre' ? [1] : (cfg.remind || [])).forEach(function (n) { e.addPopupReminder(Math.min(40320, n * 1440 - 540)); });   // n วันก่อน เวลา 09:00
    } catch (x) { }
    created++;
  });
  const info = { at: Date.now(), created: created, updated: updated, deleted: deleted, kept: kept, total: Object.keys(W).length, partial: partial, ms: Date.now() - t0 };
  const c2 = calCfg_(); c2.lastSync = info; try { setProp_('V9_CAL', c2); } catch (e) { }
  return info;
}
function calTick_(d) {
  const cfg = calCfg_();
  if (!cfg.on || !cfg.calId || d.getHours() < Number(cfg.hour || 0)) return;
  const day = fmt_(d, 'yyyy-MM-dd'); if (cfg.lastDay === day) return;
  cfg.lastDay = day; setProp_('V9_CAL', cfg);
  calSync_();
}
API.calSync = { perm: 'settings', run: function (p, s) { const r = calSync_(); log_(s.name, 'calendar.sync', r); return r; } };
API.calClear = {
  perm: 'settings',
  run: function (p, s) {
    const cfg = calCfg_(), c = calOf_(cfg.calId), now = Date.now();
    let n = 0;
    c.getEvents(new Date(now - 400 * 864e5), new Date(now + 2600 * 864e5), { search: CAL_TAG }).forEach(function (ev) { let k = ''; try { k = ev.getTag('dv9k'); } catch (e) { } if (k) { ev.deleteEvent(); n++; } });
    cfg.lastSync = null; setProp_('V9_CAL', cfg);
    log_(s.name, 'calendar.clear', n);
    return { deleted: n };
  }
};

/* =====================================================================
 * Webhook (LINE OA): ตั้ง Webhook URL ของ OA เป็น URL ของเว็บแอปนี้ เพื่อให้ระบบรู้ User ID / Group ID
 * พิมพ์ "id" ในห้องแชท OA จะตอบรหัสห้องกลับ
 * ===================================================================== */
function lineHook_(events) {
  const seen = prop_('V9_LINE_SEEN', []) || [];
  let n = 0, cfg = null;
  events.forEach(function (ev) {
    const src = ev.source || {}, id = src.groupId || src.roomId || src.userId || '';
    if (!/^[UCR][0-9a-f]{32}$/.test(id)) return;
    const type = src.groupId ? 'group' : src.roomId ? 'room' : 'user', txt = String((ev.message && ev.message.text) || '').trim();
    for (let i = seen.length - 1; i >= 0; i--) if (seen[i].id === id) seen.splice(i, 1);
    seen.unshift({ id: id, type: type, at: Date.now(), ev: String(ev.type || '').slice(0, 20), text: txt.slice(0, 40) });
    n++;
    if (ev.replyToken && /^(id|ไอดี|chat ?id|group ?id|user ?id|รหัสห้อง)$/i.test(txt)) {
      cfg = cfg || notifyCfg_();
      if (cfg.line.token) { try { lineCall_(cfg.line.token, 'message/reply', { replyToken: ev.replyToken, messages: [{ type: 'text', text: (type === 'user' ? 'User ID' : 'Group ID') + ' ของห้องนี้:\n' + id + '\n\nนำไปใส่ที่ ' + CONFIG.APP_NAME + ' → ⚙️ ตั้งค่า → 🔔 การแจ้งเตือน → LINE OA' }] }); } catch (e) { } }
    }
  });
  if (n) { try { setProp_('V9_LINE_SEEN', seen.slice(0, 12)); } catch (e) { } }
  return n;
}
function doPost(e) {
  let out = { ok: true };
  try {
    const body = json_(e && e.postData && e.postData.contents, null);
    if (body && Array.isArray(body.events)) out.n = lineHook_(body.events);
  } catch (x) { out = { ok: false }; }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

/* ใช้ค่าการเชื่อมต่อที่ตั้งจากหน้าเว็บ (ทุกครั้งที่สคริปต์เริ่มทำงาน) */
try { applyConn_(); } catch (e) { }

/* =====================================================================
 * 9.2 — เหตุผลรับ-จ่ายเพิ่มจากฟอร์ม • ทะเบียนบุคลากร • ข้อมูลขนาดยา • Gemini อ่านใบส่งของ
 * ===================================================================== */
function normKey_(s) { return str_(s).replace(/\s+/g, '').toLowerCase(); }
function cleanName_(s) { return str_(s).replace(/\s+/g, ' ').trim(); }

/* ---------- เหตุผลรับ-จ่าย: เพิ่มจากในฟอร์ม แล้วใช้ได้ครั้งต่อไป ---------- */
function rememberReason_(io, name) {
  name = cleanName_(name);
  if (!name || (io !== 'in' && io !== 'out')) return false;
  const R = JSON.parse(JSON.stringify(settings_().reasons || {}));
  if ((R.in || []).concat(R.out || []).some(function (x) { return normKey_(x) === normKey_(name); })) return false;
  (R[io] = R[io] || []).push(name);
  putSetting_('reasons', R);
  try { reasonKeyFor_(name, io === 'in' ? 'รับ' : 'จ่าย', { reasonKeys: reasonKeys_({}) }); } catch (e) { }   // เพิ่มในแท็บ receive-pay ให้แอป AppSheet เห็นด้วย
  return true;
}
API.addReason = {
  run: function (p, s) {
    if (!['receive', 'issue', 'loan', 'dispose', 'settings'].some(function (k) { return can_(s, k); })) throw err_('เฉพาะเจ้าหน้าที่คลังยาหรือผู้ดูแลระบบที่เพิ่มเหตุผลได้');
    const name = cleanName_(p.name), io = p.io === 'in' ? 'in' : 'out';
    if (!name) throw err_('กรุณาพิมพ์เหตุผล');
    if (name.length > 80) throw err_('เหตุผลยาวเกิน 80 ตัวอักษร');
    const added = withLock_(function () { return rememberReason_(io, name); });
    if (added) log_(s.name, 'reason.add', { io: io, name: name });
    return { added: added, name: name, reasons: settings_().reasons };
  }
};

/* ---------- ทะเบียนบุคลากร (ชื่อ • ตำแหน่ง • หน่วยงาน) ---------- */
function derivePeople_(docs) {
  const st = settings_(), out = [], seen = {};
  const add = function (name, pos, dept) {
    name = cleanName_(name); if (!name || name === '-') return;
    const k = normKey_(name), x = seen[k];
    if (x) { if (!x.pos && pos) x.pos = cleanName_(pos); if (!x.dept && dept) x.dept = cleanName_(dept); return; }
    out.push(seen[k] = { name: name, pos: cleanName_(pos), dept: cleanName_(dept) });
  };
  (st.committee || []).forEach(function (c) { add(c.name, c.pos); });
  (st.signers || []).forEach(function (c) { add(c.name, String(c.pos || '').split('\n')[0]); });
  const ds = st.docSigners || {}; Object.keys(ds).forEach(function (k) { add((ds[k] || {}).name, (ds[k] || {}).pos); });
  try { usersTable_().forEach(function (u) { if (u.active) add(u.name, u.pos, u.dept); }); } catch (e) { }
  (docs || []).forEach(function (d) { if (d.type === 'I' || d.type === 'Q' || d.type === 'L') add(d.requester, d.reqPos, d.dept); if (d.receiver) add(d.receiver); });
  return out.sort(function (a, b) { return a.name.localeCompare(b.name, 'th'); });
}
function peopleList_() {
  const p = settings_().people;
  return Array.isArray(p) ? p.map(function (x) { return Object.assign({}, x); }) : derivePeople_(docsData_());
}
function rememberPerson_(name, pos, dept) {
  try {
    name = cleanName_(name); if (!name || name === '-') return false;
    const L = peopleList_(), k = normKey_(name);
    const x = L.filter(function (o) { return normKey_(o.name) === k; })[0];
    if (x) {
      let ch = false;
      if (!x.pos && str_(pos)) { x.pos = cleanName_(pos); ch = true; }
      if (!x.dept && str_(dept)) { x.dept = cleanName_(dept); ch = true; }
      if (x.hidden) { delete x.hidden; ch = true; }
      if (ch || !Array.isArray(settings_().people)) putSetting_('people', L);
      return false;
    }
    L.push({ name: name, pos: cleanName_(pos), dept: cleanName_(dept) });
    putSetting_('people', L);
    return true;
  } catch (e) { return false; }
}
API.addPerson = {
  perm: 'req',
  run: function (p, s) {
    const name = cleanName_(p.name);
    if (!name) throw err_('กรุณาใส่ชื่อ-สกุล');
    if (name.length > 100) throw err_('ชื่อยาวเกินไป');
    const res = withLock_(function () {
      const L = peopleList_(), k = normKey_(name);
      let x = L.filter(function (o) { return normKey_(o.name) === k; })[0], added = false;
      if (x) { if (p.pos != null && str_(p.pos)) x.pos = cleanName_(p.pos); if (p.dept != null && str_(p.dept)) x.dept = cleanName_(p.dept); delete x.hidden; }
      else { x = { name: name, pos: cleanName_(p.pos), dept: cleanName_(p.dept) }; L.push(x); added = true; }
      putSetting_('people', L);
      return { added: added, person: x, people: L };
    });
    if (res.added) log_(s.name, 'person.add', res.person);
    return res;
  }
};
API.savePeople = {
  perm: 'settings', lock: true,
  run: function (p, s) {
    const seen = {}, L = [];
    (Array.isArray(p.list) ? p.list : []).forEach(function (o) {
      const name = cleanName_(o && o.name); if (!name) return;
      const k = normKey_(name); if (seen[k]) return; seen[k] = 1;
      const x = { name: name, pos: cleanName_(o.pos), dept: cleanName_(o.dept) };
      if (o.hidden) x.hidden = true;
      L.push(x);
    });
    if (JSON.stringify(L).length > 45000) throw err_('ทะเบียนบุคลากรยาวเกินไป');
    putSetting_('people', L);
    log_(s.name, 'people.save', L.length + ' คน');
    return L;
  }
};

/* ---------- ข้อมูลขนาดยา (ชีต Items คอลัมน์ M–R + คอลัมน์ที่เพิ่มต่อท้าย) ---------- */
const DOSE_NUM = { minDose: 'ขนาดต่ำสุด', maxDose: 'ขนาดสูงสุด', doseMl: 'ความแรง mg/ml', doseTab: 'ความแรง mg/เม็ด', maxTime: 'ขนาดสูงสุดต่อครั้ง', maxDay: 'ขนาดสูงสุดต่อวัน', times: 'จำนวนครั้งต่อวัน', minAge: 'อายุขั้นต่ำ' };
function cleanAgeTab_(rows) {
  return (Array.isArray(rows) ? rows : []).map(function (r) {
    const a = Number(r && r.a), b = r && r.b !== '' && r.b != null ? Number(r.b) : '';
    return { a: isFinite(a) && a >= 0 ? a : 0, b: b === '' || !isFinite(b) ? '' : b, t: str_(r && r.t).slice(0, 120) };
  }).filter(function (r) { return r.t; }).slice(0, 12);
}
API.saveDose = {
  perm: 'item.edit',
  run: function (p, s) {
    const id = str_(p.id);
    const res = withLock_(function () {
      const sh = sh_(CONFIG.ITEMS_SHEET_NAME);
      ensureCols_(sh, ITEM_EXTRA);
      const I = itemsData_(), H = I.H;
      const it = I.items.filter(function (x) { return x.id === id; })[0];
      if (!it) throw err_('ไม่พบรายการ ' + id);
      const v = {};
      Object.keys(DOSE_NUM).forEach(function (k) {
        const x = p[k];
        if (x === '' || x == null) { v[k] = ''; return; }
        const n = Number(x);
        if (!isFinite(n) || n < 0) throw err_(DOSE_NUM[k] + ' ต้องเป็นตัวเลขที่ไม่ติดลบ');
        v[k] = n;
      });
      if (v.minDose !== '' && v.maxDose !== '' && v.minDose > v.maxDose) throw err_('ขนาดต่ำสุดมากกว่าขนาดสูงสุด');
      if (v.times !== '' && (v.times < 1 || v.times > 24 || Math.round(v.times) !== v.times)) throw err_('จำนวนครั้งต่อวัน ต้องเป็นจำนวนเต็ม 1–24');
      if (v.doseMl === 0) v.doseMl = '';
      if (v.doseTab === 0) v.doseTab = '';
      v.doseUnit = p.doseUnit === 'ml/kg' ? 'ml/kg' : (v.minDose !== '' || v.maxDose !== '' ? 'mg/kg' : '');
      const age = cleanAgeTab_(p.ageTab);
      v.ageTab = age.length ? JSON.stringify(age) : '';
      v.howto = str_(p.howto); v.warning = str_(p.warning);
      const changed = {};
      Object.keys(v).forEach(function (k) { if (String(it[k] == null ? '' : it[k]) !== String(v[k])) changed[k] = [it[k], v[k]]; });
      if (!Object.keys(changed).length) return { id: id, changed: 0 };
      v.doseBy = s.name + ' • ' + fmt_(new Date(), 'dd/MM/yyyy HH:mm');
      Object.keys(v).forEach(function (k) {
        if (k !== 'doseBy' && !changed[k]) return;
        const c = H.c(ITEM_COLS[k]); if (c) sh.getRange(it._r, c).setValue(val_(v[k]));
      });
      return { id: id, name: it.name, changed: Object.keys(changed).length, diff: changed, doseBy: v.doseBy };
    });
    if (res.changed) log_(s.name, 'dose.save', { id: res.id, name: res.name, diff: res.diff });
    return res;
  }
};

/* ---------- Gemini อ่านใบส่งของ (งานคลัง ไม่ใช่การรักษา — ห้ามส่งข้อมูลผู้ป่วย) ---------- */
const AI_PROP = 'V9_AI';
const AI_BASE = 'https://generativelanguage.googleapis.com/v1beta/';
const AI_DEF_MODEL = 'gemini-2.5-flash';
/* 9.4 DeepSeek (OpenAI-compatible Chat Completions • โมเดลอ่านรูป deepseek-flash) */
const DS_BASE = 'https://api.deepseek.com/';
const DS_DEF_MODEL = 'deepseek-flash';
const AI_PROV = { gemini: 'Google Gemini', deepseek: 'DeepSeek' };
/* โครงสร้างที่เก็บ (Script Properties • ไม่ส่ง key กลับไปหน้าเว็บ):
 * { key, model, tested, at, by, ds: { key, model, tested }, primary: 'gemini'|'deepseek', fallback: true } */
function aiCfg_() { try { return json_(PropertiesService.getScriptProperties().getProperty(AI_PROP), {}) || {}; } catch (e) { return {}; } }
function aiPut_(c) { PropertiesService.getScriptProperties().setProperty(AI_PROP, JSON.stringify(c)); }
function aiKey_(c, prov) { return prov === 'deepseek' ? ((c.ds || {}).key || '') : (c.key || ''); }
function aiOn_() { return aiFeat_().invoice; }   // ปุ่ม 🤖 อ่านใบส่งของ (เปิดใช้ + มี key + เปิดฟังก์ชันนี้)
/* 9.7 🤖 AI ช่วยงานทุกเมนู — ผู้ดูแลเปิด/ปิดทั้งระบบ (on) และรายฟังก์ชัน (feat) ได้ เมื่อมี API key
 * ไม่ใช้คำนวณ/แนะนำขนาดยาให้ผู้ป่วย (ระบบปฏิเสธก่อนส่ง) • ไม่ส่งข้อมูลผู้ป่วย ชื่อบุคคล หรือ key */
const AI_FEATS = {
  invoice: ['📥 อ่านใบส่งของ', 'หน้ารับยา / ใบส่งของรอตรวจรับ: ถ่ายรูปใบส่งของ → กรอกรายการ Lot วันหมดอายุ ราคา'],
  chat: ['💬 ผู้ช่วยถาม-ตอบ', 'ปุ่ม 🤖 ทุกหน้า: สรุปสถานการณ์คลัง แนะนำสิ่งที่ควรทำ ตอบวิธีใช้งาน / ขั้นตอนตามระเบียบพัสดุ'],
  lines: ['📝 ใส่รายการจากข้อความ / รูป', 'เบิก-จ่าย • ยืม / ให้ยืม • ตรวจนับ: วางข้อความ (เช่น จาก LINE) หรือถ่ายรูปใบขอเบิก / ใบนับ → เลือกยาและจำนวนให้'],
  item: ['📦 อ่านรูปกล่องยา', 'ฟอร์มยาใหม่: ถ่ายรูปกล่อง → ชื่อยา ขนาดบรรจุ หน่วย ประเภท บาร์โค้ด (ไม่กรอกข้อมูลขนาดยา)'],
  find: ['🔎 ถามข้อมูลทะเบียนรับ-จ่าย', 'พิมพ์คำถาม เช่น "เดือนที่แล้วจ่ายพาราไปเท่าไร" → ระบบกรองทะเบียนและรวมยอดให้ (ตัวเลขคำนวณจากระบบ ไม่ใช่ AI)'],
  draft: ['✍️ ร่างข้อความ', 'ข้อสังเกตของผู้ตรวจสอบพัสดุประจำปี • สาเหตุการจำหน่าย • วัตถุประสงค์การเบิก / การยืม']
};
function aiFeat_(c) {
  c = c || aiCfg_();
  const on = c.on !== false && aiOrder_(c).length > 0, f = c.feat || {}, o = {};
  Object.keys(AI_FEATS).forEach(function (k) { o[k] = on && f[k] !== false; });
  return o;
}
function aiOrder_(c) {
  const has = { gemini: !!c.key, deepseek: !!(c.ds && c.ds.key) };
  const first = c.primary === 'deepseek' && has.deepseek ? 'deepseek' : has.gemini ? 'gemini' : has.deepseek ? 'deepseek' : '';
  const other = first === 'gemini' ? 'deepseek' : 'gemini';
  return [first].concat(c.fallback !== false && has[other] ? [other] : []).filter(function (x) { return x; });
}
function aiErr_(code, m, prov) {
  m = String(m || '').slice(0, 220);
  const P = AI_PROV[prov || 'gemini'];
  if (prov === 'deepseek') {
    if (code === 401 || /authentication|invalid api key/i.test(m)) return 'DeepSeek: API key ไม่ถูกต้อง — คัดลอก key จาก platform.deepseek.com ใหม่อีกครั้ง';
    if (code === 402 || /insufficient balance/i.test(m)) return 'DeepSeek: ยอดเงินในบัญชีไม่พอ — เติมเงินที่ platform.deepseek.com → Top up';
    if (code === 400 && /image|vision|multimodal|content type/i.test(m)) return 'DeepSeek: โมเดลที่ตั้งไว้อ่านรูปไม่ได้ — ใช้โมเดล deepseek-flash แล้วกด 🔌 ทดสอบ';
  } else if (/API key not valid|API_KEY_INVALID/i.test(m)) return 'API key ไม่ถูกต้อง — คัดลอก key จาก Google AI Studio ใหม่อีกครั้ง';
  if (code === 403) return P + ': key นี้ไม่มีสิทธิ์ใช้งาน (403): ' + m;
  if (code === 404) return P + ': ไม่พบโมเดลที่ตั้งไว้ (404) — กด 🔌 ทดสอบ เพื่อเลือกโมเดลใหม่อัตโนมัติ';
  if (code === 422 || code === 400) return P + ': คำขอไม่ถูกต้อง (' + code + '): ' + m;
  if (code === 429) return P + ': ใช้งานเกินโควตา (429) — รอสักครู่แล้วลองใหม่' + (prov === 'deepseek' ? '' : ' หรือเปิดการชำระเงินใน Google AI Studio');
  if (code >= 500) return P + ' ขัดข้องชั่วคราว (' + code + ') — ลองใหม่อีกครั้ง';
  return P + ' ตอบกลับผิดพลาด (' + code + '): ' + m;
}
function aiRetryable_(e) { return !!e; }   // เจ้าหลักล้มเหลวด้วยเหตุใดก็ตาม → ลองเจ้าสำรอง
function aiFetch_(path, body, key) {
  const o = { method: body ? 'post' : 'get', muteHttpExceptions: true, headers: { 'x-goog-api-key': key } };
  if (body) { o.contentType = 'application/json'; o.payload = JSON.stringify(body); }
  const r = UrlFetchApp.fetch(AI_BASE + path, o), code = r.getResponseCode(), txt = r.getContentText();
  const j = json_(txt, null);
  if (code !== 200) throw err_(aiErr_(code, (j && j.error && j.error.message) || txt, 'gemini'), 'AIHTTP');
  return j || {};
}
function dsFetch_(path, body, key) {
  const o = { method: body ? 'post' : 'get', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + key } };
  if (body) { o.contentType = 'application/json'; o.payload = JSON.stringify(body); }
  const r = UrlFetchApp.fetch(DS_BASE + path, o), code = r.getResponseCode(), txt = r.getContentText();
  const j = json_(txt, null);
  if (code !== 200) { const e = err_(aiErr_(code, (j && j.error && (j.error.message || j.error)) || txt, 'deepseek'), 'AIHTTP'); e.http = code; throw e; }
  return j || {};
}
function aiPickModel_(models, cur) {
  const ok = (models || []).filter(function (m) { return (m.supportedGenerationMethods || []).indexOf('generateContent') >= 0; }).map(function (m) { return String(m.name || '').replace(/^models\//, ''); });
  const ver = function (n) { const x = /gemini-(\d+(?:\.\d+)?)/.exec(n); return x ? Number(x[1]) : 0; };
  const stable = ok.filter(function (n) { return /^gemini-\d+(\.\d+)?-flash$/.test(n); }).sort(function (a, b) { return ver(b) - ver(a); });
  if (cur && ok.indexOf(cur) >= 0 && (!stable.length || ver(cur) >= ver(stable[0]))) return cur;
  return stable[0] || ok.filter(function (n) { return /flash/.test(n) && !/lite|image|tts|live|audio/.test(n); })[0] || cur || AI_DEF_MODEL;
}
/* DeepSeek: ใช้ deepseek-flash (อ่านรูปได้) ถ้ามีในรายการ ไม่เช่นนั้นใช้ชื่อที่มี vision/flash */
function dsPickModel_(models, cur) {
  const ids = (models || []).map(function (m) { return String(m.id || ''); }).filter(function (x) { return x; });
  if (cur && ids.indexOf(cur) >= 0 && /flash|vision|vl/i.test(cur)) return cur;
  return ids.filter(function (n) { return n === DS_DEF_MODEL; })[0] || ids.filter(function (n) { return /vision|vl/i.test(n); })[0] || ids.filter(function (n) { return /flash/i.test(n); })[0] || cur || DS_DEF_MODEL;
}
function aiText_(j) {
  const c = (j.candidates || [])[0];
  if (!c) throw err_('AI ไม่ตอบกลับ' + (j.promptFeedback && j.promptFeedback.blockReason ? ' (' + j.promptFeedback.blockReason + ')' : ''));
  return ((c.content || {}).parts || []).map(function (x) { return x.text || ''; }).join('').trim();
}
function dsText_(j) {
  const c = (j.choices || [])[0];
  if (!c || !c.message) throw err_('DeepSeek ไม่ตอบกลับ');
  return String(c.message.content || '').trim();
}
function aiInfo_() {
  const c = aiCfg_(), d = c.ds || {};
  return {
    hasKey: !!c.key, tail: c.key ? String(c.key).slice(-4) : '', model: c.model || AI_DEF_MODEL, at: c.at || 0, by: c.by || '', tested: c.tested || 0,
    ds: { hasKey: !!d.key, tail: d.key ? String(d.key).slice(-4) : '', model: d.model || DS_DEF_MODEL, tested: d.tested || 0 },
    primary: c.primary === 'deepseek' ? 'deepseek' : 'gemini', fallback: c.fallback !== false, order: aiOrder_(c),
    on: c.on !== false, feat: Object.keys(AI_FEATS).reduce(function (o, k) { o[k] = (c.feat || {})[k] !== false; return o; }, {}), feats: AI_FEATS, active: aiFeat_(c)
  };
}
API.aiGet = { perm: 'settings', run: function () { return aiInfo_(); } };
API.aiSave = {
  perm: 'settings', lock: true,
  run: function (p, s) {
    const c = aiCfg_(), prov = p.prov === 'deepseek' ? 'deepseek' : 'gemini';
    const box = prov === 'deepseek' ? (c.ds = c.ds || {}) : c;
    let what = [];
    if (p.clear) { delete box.key; delete box.tested; what.push('ลบ key ' + AI_PROV[prov]); }
    else if (str_(p.key)) {
      const k = str_(p.key);
      if (prov === 'deepseek' ? !/^sk-[A-Za-z0-9_\-]{16,120}$/.test(k) : !/^[A-Za-z0-9_\-]{20,80}$/.test(k)) throw err_(prov === 'deepseek' ? 'รูปแบบ DeepSeek API key ไม่ถูกต้อง (ขึ้นต้นด้วย sk- คัดลอกจาก platform.deepseek.com → API keys)' : 'รูปแบบ API key ไม่ถูกต้อง (คัดลอกจาก Google AI Studio → Get API key)');
      box.key = k; delete box.tested; what.push('ตั้ง key ' + AI_PROV[prov]);
    }
    if (p.model != null) { box.model = str_(p.model) || (prov === 'deepseek' ? DS_DEF_MODEL : AI_DEF_MODEL); what.push('โมเดล ' + box.model); }
    if (p.primary != null) { c.primary = p.primary === 'deepseek' ? 'deepseek' : 'gemini'; what.push('เจ้าหลัก ' + AI_PROV[c.primary]); }
    if (p.fallback != null) { c.fallback = !!p.fallback; what.push('สำรอง ' + (c.fallback ? 'เปิด' : 'ปิด')); }
    if (p.on != null) { c.on = !!p.on; what.push('AI ' + (c.on ? 'เปิดใช้' : 'ปิดทั้งระบบ')); }
    if (p.feat && typeof p.feat === 'object') { c.feat = c.feat || {}; Object.keys(p.feat).forEach(function (k) { if (AI_FEATS[k]) { c.feat[k] = !!p.feat[k]; what.push(AI_FEATS[k][0] + ' ' + (c.feat[k] ? 'เปิด' : 'ปิด')); } }); }
    c.at = Date.now(); c.by = s.name;
    aiPut_(c);
    log_(s.name, 'ai.settings', what.join(' • ') || 'บันทึก');
    return aiInfo_();
  }
};
API.aiTest = {
  perm: 'settings',
  run: function (p, s) {
    const c = aiCfg_();
    if (p.prov === 'deepseek') {
      const d = c.ds || {};
      if (!d.key) throw err_('ยังไม่ได้บันทึก DeepSeek API key');
      const L = dsFetch_('models', null, d.key), models = L.data || [];
      const model = dsPickModel_(models, d.model);
      const j = dsFetch_('chat/completions', { model: model, messages: [{ role: 'user', content: 'ตอบคำว่า OK เท่านั้น' }], temperature: 0, max_tokens: 20, stream: false }, d.key);
      const reply = dsText_(j);
      d.model = model; d.tested = Date.now(); c.ds = d; aiPut_(c);
      return { ok: true, prov: 'deepseek', model: model, reply: reply.slice(0, 60), models: models.length, vision: model === DS_DEF_MODEL || /vision|vl|flash/i.test(model) };
    }
    if (!c.key) throw err_('ยังไม่ได้บันทึก API key');
    const L = aiFetch_('models?pageSize=200', null, c.key);
    const model = aiPickModel_(L.models || [], c.model);
    const j = aiFetch_('models/' + model + ':generateContent', { contents: [{ role: 'user', parts: [{ text: 'ตอบคำว่า OK เท่านั้น' }] }], generationConfig: { temperature: 0, maxOutputTokens: 20 } }, c.key);
    const reply = aiText_(j);
    c.model = model; c.tested = Date.now();
    aiPut_(c);
    return { ok: true, prov: 'gemini', model: model, reply: reply.slice(0, 60), models: (L.models || []).length };
  }
};
function aiDate_(s, endOfMonth) {
  s = str_(s); if (!s) return null;
  let m = /^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?/.exec(s);
  if (!m) { const d = ENG_looseDate(s); return d || null; }
  let y = Number(m[1]); if (y > 2400) y -= 543;
  const mo = Number(m[2]) - 1, d = m[3] ? Number(m[3]) : (endOfMonth ? new Date(y, mo + 1, 0).getDate() : 1);
  if (y < 1990 || y > 2100 || mo < 0 || mo > 11) return null;
  return new Date(y, mo, d).getTime();
}
/* ส่งรูป + คำสั่งให้ AI แต่ละเจ้า → ข้อความ JSON */
function aiAsk_(prov, c, imgs, prompt) {
  if (prov === 'deepseek') {
    const d = c.ds || {}, model = d.model || DS_DEF_MODEL;
    const body = {
      model: model, temperature: 0, stream: false, response_format: { type: 'json_object' },
      messages: [{ role: 'user', content: imgs.map(function (x) { return { type: 'image_url', image_url: { url: 'data:' + x.mime + ';base64,' + x.b64 } }; }).concat([{ type: 'text', text: prompt }]) }]
    };
    let j;
    try { j = dsFetch_('chat/completions', body, d.key); }
    catch (e) { if (e.http === 400 && /response_format|json/i.test(e.message)) { delete body.response_format; j = dsFetch_('chat/completions', body, d.key); } else throw e; }
    return { text: dsText_(j), model: model };
  }
  const model = c.model || AI_DEF_MODEL;
  const j = aiFetch_('models/' + model + ':generateContent', {
    contents: [{ role: 'user', parts: imgs.map(function (x) { return { inline_data: { mime_type: x.mime, data: x.b64 } }; }).concat([{ text: prompt }]) }],
    generationConfig: { temperature: 0, responseMimeType: 'application/json' }
  }, c.key);
  return { text: aiText_(j), model: model };
}
API.aiReadInvoice = {
  perm: 'receive',
  run: function (p, s) {
    const c = aiCfg_(), order = aiOrder_(c);
    if (!order.length) throw err_('ยังไม่ได้ตั้งค่า API key ของ AI (Gemini หรือ DeepSeek) — ผู้ดูแลระบบตั้งได้ที่ ⚙️ ตั้งค่า → 🤖 AI');
    if (!aiFeat_(c).invoice) throw err_('ผู้ดูแลระบบปิดการใช้ AI อ่านใบส่งของไว้ (⚙️ ตั้งค่า → 🤖 AI)');
    /* 9.3 ใบส่งของหลายหน้า: images [{b64,mime}] (สูงสุด 6 หน้า) — รุ่นเดิมส่ง b64/mime รูปเดียว */
    const imgs = (Array.isArray(p.images) && p.images.length ? p.images : [{ b64: p.b64, mime: p.mime }]).slice(0, 6).map(function (x) {
      x = x || {}; const b = String(x.b64 || '').replace(/^data:[^,]+,/, '');
      return { b64: b, mime: /^image\/(jpeg|png|webp)$/.test(x.mime) ? x.mime : 'image/jpeg' };
    }).filter(function (x) { return x.b64.length >= 200; });
    if (!imgs.length) throw err_('ไม่พบรูปใบส่งของ');
    if (imgs.reduce(function (a, x) { return a + x.b64.length; }, 0) > 18e6) throw err_('รูปรวมกันใหญ่เกินไป — ลดจำนวนหน้าหรือถ่ายใหม่');
    const I = itemsData_().items.filter(function (it) { return it.active; });
    const byId = {}, byName = {};
    I.forEach(function (it) { byId[it.id] = it; byName[normKey_(it.name)] = it; String(it.oldId || '').split(/\s*,\s*/).forEach(function (o) { if (o) byId[o] = byId[o] || it; }); });
    const cat = I.slice(0, 1500).map(function (it) { return it.id + ' | ' + it.name.slice(0, 70) + ' | ' + it.unit + (it.desc ? ' | ' + it.desc.slice(0, 30) : ''); }).join('\n');
    const prompt = [
      'อ่าน "ใบส่งของ / ใบเบิก / ใบกำกับสินค้า" ของยาและเวชภัณฑ์จากรูป แล้วตอบเป็น JSON อย่างเดียว (output json only) ตามโครงสร้างนี้:',
      imgs.length > 1 ? '- รูปทั้ง ' + imgs.length + ' รูป คือหน้าที่ 1–' + imgs.length + ' ของเอกสารฉบับเดียวกัน (เรียงตามลำดับ) ให้รวมทุกหน้าเป็นผลลัพธ์เดียว ไม่นับบรรทัดซ้ำ ไม่นับบรรทัดยอดรวม/ยกมา/ยกไปท้ายหน้า' : '',
      '{"docNo":"","date":"YYYY-MM-DD","supplier":"","lines":[{"text":"ชื่อตามเอกสาร","code":"บาร์โค้ด/รหัสสินค้าถ้ามี","itemId":"","qty":0,"unit":"","price":0,"total":0,"lot":"","exp":"YYYY-MM-DD","mfg":"YYYY-MM-DD"}]}',
      'กติกา:',
      '- itemId = รหัสจาก "รายการยาในคลัง" ด้านล่างที่ตรงกับรายการนั้นที่สุด ถ้าไม่แน่ใจให้ใส่ "" ห้ามเดา',
      '- ปี พ.ศ. ให้แปลงเป็น ค.ศ. (ลบ 543) • วันหมดอายุที่มีแค่เดือน/ปี เช่น 03/2027 ให้ใช้วันสุดท้ายของเดือน',
      '- price = ราคาต่อหน่วย, total = ราคารวมของบรรทัด, qty = จำนวนตามหน่วยในเอกสาร',
      '- ถ้ารายการเดียวมีหลาย Lot ให้แยกเป็นหลายบรรทัด • อ่านไม่ออกให้เว้นว่าง ห้ามแต่งข้อมูล',
      'รายการยาในคลัง (itemId | ชื่อ | หน่วย | ขนาดบรรจุ):', cat
    ].filter(function (x) { return x; }).join('\n');
    let got = null, used = '', firstErr = null;
    for (let k = 0; k < order.length && !got; k++) {
      try { got = aiAsk_(order[k], c, imgs, prompt); used = order[k]; }
      catch (e) { if (!firstErr) firstErr = e; if (!(k + 1 < order.length && aiRetryable_(e))) throw firstErr === e ? e : err_(firstErr.message + ' • ' + AI_PROV[order[k]] + ': ' + e.message); }
    }
    const txt = got.text.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
    const o = json_(txt, null) || json_((/\{[\s\S]*\}/.exec(txt) || [''])[0], null);
    if (!o || typeof o !== 'object') throw err_('AI อ่านใบส่งของไม่สำเร็จ — ลองถ่ายใหม่ให้ตรงและชัดขึ้น');
    const lines = (Array.isArray(o.lines) ? o.lines : []).slice(0, 150).map(function (l) {
      l = l || {};
      let it = byId[str_(l.itemId)] || byId[str_(l.code)] || byName[normKey_(l.text)] || null;
      const qty = Number(l.qty), price = Number(l.price), total = Number(l.total);
      return {
        text: str_(l.text).slice(0, 120), code: str_(l.code).slice(0, 40), itemId: it ? it.id : '', match: it ? (str_(l.itemId) === it.id ? 'ai' : 'code') : '',
        qty: isFinite(qty) && qty > 0 ? qty : '', unit: str_(l.unit).slice(0, 20),
        price: isFinite(price) && price >= 0 ? price : (isFinite(total) && isFinite(qty) && qty > 0 ? ENG_r(total / qty, 4) : ''),
        lot: str_(l.lot).slice(0, 40), exp: aiDate_(l.exp, true), mfg: aiDate_(l.mfg, false)
      };
    }).filter(function (l) { return l.text || l.itemId; });
    const fb = used !== order[0];
    log_(s.name, 'ai.invoice', { prov: used, model: got.model, fallback: fb, pages: imgs.length, lines: lines.length, matched: lines.filter(function (l) { return l.itemId; }).length });
    return { docNo: str_(o.docNo).slice(0, 60), date: aiDate_(o.date, false), supplier: str_(o.supplier).slice(0, 120), lines: lines, model: got.model, prov: used, provName: AI_PROV[used], fallback: fb ? (firstErr && firstErr.message) || true : false, pages: imgs.length };
  }
};


/* =====================================================================
 * 9.7 🤖 งาน AI ทุกเมนู (ยกเว้นคำนวณขนาดยาให้ผู้ป่วย)
 * ===================================================================== */
const AI_SYS = [
  'คุณคือผู้ช่วยงานคลังยาและเวชภัณฑ์ (งานพัสดุ) ของหน่วยบริการสาธารณสุข ในระบบ "คลังยาอัจฉริยะเวอร์ชั่น 9" ตอบเป็นภาษาไทย กระชับ เป็นข้อ ๆ เมื่อเหมาะสม',
  'ใช้เฉพาะข้อมูลที่ให้มา ถ้าข้อมูลไม่พอให้บอกตรง ๆ ว่าไม่ทราบ ห้ามแต่งตัวเลข ชื่อยา หรือข้อระเบียบ',
  'ข้อห้ามเด็ดขาด: (1) ห้ามคำนวณ แนะนำ หรือยืนยันขนาดยา / วิธีใช้ยา / ความถี่ในการให้ยาสำหรับผู้ป่วย — ให้ตอบว่า "ใช้เมนู 🧮 คำนวณขนาดยา และให้ผู้ประกอบวิชาชีพตรวจสอบ" (2) ห้ามขอหรือประมวลผลข้อมูลผู้ป่วย (3) ห้ามวินิจฉัยโรคหรือแนะนำการรักษา',
  'งานพัสดุอ้างอิงระเบียบกระทรวงการคลังว่าด้วยการจัดซื้อจัดจ้างและการบริหารพัสดุภาครัฐ พ.ศ. 2560 หมวด 9 (ข้อ 203 การเก็บ/ลงบัญชี • 204–205 การเบิกจ่าย • 210 ยืมวัสดุระหว่างหน่วยงาน คืนเป็นพัสดุประเภท ชนิด ปริมาณเดียวกัน • 211 ทวงคืนภายใน 7 วันนับแต่ครบกำหนด • 213 ตรวจสอบพัสดุประจำปี เริ่มวันทำการแรกของปีงบประมาณ รายงานภายใน 30 วันทำการ ส่งสำเนา สตง. และหน่วยงานต้นสังกัด • 214 พัสดุชำรุด/สูญไป • 215 การจำหน่าย • 217 จำหน่ายเป็นสูญ • 218 ลงจ่ายออกจากบัญชีและแจ้ง สตง. ภายใน 30 วัน) — ถ้าไม่แน่ใจรายละเอียดให้แนะนำตรวจสอบกับเจ้าหน้าที่พัสดุ / ระเบียบฉบับล่าสุด'
].join('\n');
const AI_DOSE_MSG = 'AI ไม่ช่วยคำนวณหรือแนะนำขนาดยาสำหรับผู้ป่วย — ใช้เมนู 🧮 คำนวณขนาดยา (สูตรตายตัวจากข้อมูลในทะเบียน) และให้ผู้ประกอบวิชาชีพตรวจสอบทุกครั้ง';
/* คำถามเรื่องขนาดยา / การให้ยาผู้ป่วย → ปฏิเสธก่อนส่งให้ AI */
function aiDoseQ_(q) {
  q = String(q || '');
  const dose = /(ขนาดยา|ขนาดการใช้|โดส|dose|dosage|mg\s*\/\s*kg|มก\.?\s*\/\s*กก|ต่อ\s*กิโล|ปริมาณยาที่|ปริมาณการใช้ยา)/i.test(q);
  const pt = /(ผู้ป่วย|คนไข้|เด็ก|ทารก|ผู้ใหญ่|คนชรา|น้ำหนัก|อายุ|กิน|ทาน|ฉีด|ให้ยา|หยอด|\d+\s*(กก|กิโล|kg|ปี|เดือน|ขวบ|ml|มล|mg|มก|ซีซี|cc))/i.test(q);
  const direct = /(กี่\s*(ml|มล|ซีซี|cc|เม็ด|ช้อน|หยด|แคปซูล)|ควร(กิน|ทาน|ใช้|ฉีด)ยา|(กิน|ทาน)(ยา)?[^?]{0,20}(กี่|เท่าไร|เท่าไหร่)|วันละกี่ครั้ง)/i.test(q);
  return (dose && pt) || direct;
}
/* ลบข้อมูลบุคคลที่อาจพิมพ์มา (เลขประจำตัวประชาชนแบบมีขีด / เบอร์โทร) */
function aiScrub_(t) { return String(t || '').replace(/\b\d-\d{4}-\d{5}-\d{2}-\d\b/g, '[ลบเลขประจำตัว]').replace(/\b0\d{1,2}[- ]?\d{3}[- ]?\d{4}\b/g, '[ลบเบอร์โทร]'); }
function aiNeed_(k) {
  const c = aiCfg_(), f = aiFeat_(c);
  if (!aiOrder_(c).length) throw err_('ยังไม่ได้ตั้งค่า API key ของ AI — ผู้ดูแลระบบตั้งได้ที่ ⚙️ ตั้งค่า → 🤖 AI');
  if (!f[k]) throw err_('ผู้ดูแลระบบปิดการใช้ AI "' + AI_FEATS[k][0] + '" ไว้ (⚙️ ตั้งค่า → 🤖 AI)');
  return c;
}
function aiImgs_(list, max) {
  return (Array.isArray(list) ? list : []).slice(0, max || 3).map(function (x) {
    x = x || {}; const b = String(x.b64 || '').replace(/^data:[^,]+,/, '');
    return { b64: b, mime: /^image\/(jpeg|png|webp)$/.test(x.mime) ? x.mime : 'image/jpeg' };
  }).filter(function (x) { return x.b64.length >= 200; });
}
/* เรียก AI ตามลำดับเจ้าหลัก → สำรอง • json=true ขอคำตอบเป็น JSON */
function aiAsk2_(prov, c, imgs, sys, prompt, json, maxTok) {
  if (prov === 'deepseek') {
    const d = c.ds || {}, model = d.model || DS_DEF_MODEL;
    const content = imgs.length ? imgs.map(function (x) { return { type: 'image_url', image_url: { url: 'data:' + x.mime + ';base64,' + x.b64 } }; }).concat([{ type: 'text', text: prompt }]) : prompt;
    const body = { model: model, temperature: json ? 0 : 0.3, stream: false, max_tokens: maxTok || 1500, messages: [{ role: 'system', content: sys }, { role: 'user', content: content }] };
    if (json) body.response_format = { type: 'json_object' };
    let j;
    try { j = dsFetch_('chat/completions', body, d.key); }
    catch (e) { if (json && e.http === 400 && /response_format|json/i.test(e.message)) { delete body.response_format; j = dsFetch_('chat/completions', body, d.key); } else throw e; }
    return { text: dsText_(j), model: model };
  }
  const model = c.model || AI_DEF_MODEL;
  const gc = { temperature: json ? 0 : 0.3, maxOutputTokens: maxTok || 1500 };
  if (json) gc.responseMimeType = 'application/json';
  const j = aiFetch_('models/' + model + ':generateContent', {
    systemInstruction: { parts: [{ text: sys }] },
    contents: [{ role: 'user', parts: imgs.map(function (x) { return { inline_data: { mime_type: x.mime, data: x.b64 } }; }).concat([{ text: prompt }]) }],
    generationConfig: gc
  }, c.key);
  return { text: aiText_(j), model: model };
}
function aiRun_(c, imgs, sys, prompt, json, maxTok) {
  const order = aiOrder_(c);
  let got = null, used = '', firstErr = null;
  for (let k = 0; k < order.length && !got; k++) {
    try { got = aiAsk2_(order[k], c, imgs, sys, prompt, json, maxTok); used = order[k]; }
    catch (e) { if (!firstErr) firstErr = e; if (!(k + 1 < order.length && aiRetryable_(e))) throw firstErr === e ? e : err_(firstErr.message + ' • ' + AI_PROV[order[k]] + ': ' + e.message); }
  }
  return { text: got.text, prov: used, provName: AI_PROV[used], model: got.model, fallback: used !== order[0] ? (firstErr && firstErr.message) || true : false };
}
function aiJson_(txt) {
  txt = String(txt || '').replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  return json_(txt, null) || json_((/\{[\s\S]*\}/.exec(txt) || [''])[0], null);
}
function aiMeta_(r) { return { prov: r.prov, provName: r.provName, model: r.model, fallback: r.fallback }; }
function aiCatalog_(n) {
  return itemsData_().items.filter(function (it) { return it.active; }).slice(0, n || 1500).map(function (it) { return it.id + ' | ' + it.name.slice(0, 70) + ' | ' + it.unit + (it.desc ? ' | ' + it.desc.slice(0, 30) : ''); }).join('\n');
}
function aiMatch_() {
  const I = itemsData_().items.filter(function (it) { return it.active; }), byId = {}, byName = {};
  I.forEach(function (it) { byId[it.id] = it; byName[normKey_(it.name)] = it; String(it.oldId || '').split(/\s*,\s*/).forEach(function (o) { if (o) byId[o] = byId[o] || it; }); });
  return function (id, code, text) { return byId[str_(id)] || byId[str_(code)] || byName[normKey_(text)] || null; };
}

/* 💬 ผู้ช่วยถาม-ตอบ / สรุป — ctx = ข้อมูลสรุปจากหน้าเว็บ (ยา จำนวน Lot วันหมดอายุ สถิติ) + คู่มือ */
API.aiChat = {
  perm: 'view',
  run: function (p, s) {
    const c = aiNeed_('chat'), q = aiScrub_(str_(p.q)).slice(0, 1500);
    if (!q) throw err_('กรุณาพิมพ์คำถาม');
    if (aiDoseQ_(q)) { log_(s.name, 'ai.chat', { blocked: 'dose' }); return { text: AI_DOSE_MSG, blocked: true }; }
    const hist = (Array.isArray(p.hist) ? p.hist : []).slice(-4).map(function (h) { return 'ผู้ใช้: ' + aiScrub_(str_(h && h.q)).slice(0, 500) + '\nผู้ช่วย: ' + str_(h && h.a).slice(0, 800); }).join('\n\n');
    const prompt = ['หน้าที่ผู้ใช้เปิดอยู่: ' + str_(p.page).slice(0, 80) + ' • วันที่วันนี้: ' + fmt_(new Date(), 'yyyy-MM-dd') + ' • บทบาทผู้ใช้: ' + (ROLE_NAMES[s.role] || s.role),
      '=== ข้อมูลคลังยาและคู่มือ (ใช้ตอบคำถาม) ===', aiScrub_(str_(p.ctx)).slice(0, 24000),
      hist ? '=== บทสนทนาก่อนหน้า ===\n' + hist : '', '=== คำถาม ===', q,
      'ตอบให้ตรงคำถาม ใช้ตัวเลขจากข้อมูลข้างต้นเท่านั้น ถ้าเป็นคำถามวิธีใช้ ให้บอกเมนู/ปุ่มตามคู่มือ'].filter(function (x) { return x; }).join('\n');
    const r = aiRun_(c, [], AI_SYS, prompt, false, 1500);
    log_(s.name, 'ai.chat', { prov: r.prov, model: r.model, page: str_(p.page).slice(0, 30) });
    return Object.assign({ text: r.text.slice(0, 6000) }, aiMeta_(r));
  }
};
/* 📝 ใส่รายการจากข้อความ / รูป (ใบขอเบิก ข้อความ LINE ใบนับ) */
const AI_LINES_PERM = { req: 'req', loan: 'loan', count: 'count', disp: 'dispose', plan: 'plan' };
API.aiLines = {
  run: function (p, s) {
    const mode = AI_LINES_PERM[p.mode] ? p.mode : 'req';
    if (!can_(s, AI_LINES_PERM[mode])) throw err_('ไม่มีสิทธิ์ใช้งานส่วนนี้', 'PERM');
    const c = aiNeed_('lines'), text = aiScrub_(str_(p.text)).slice(0, 4000), imgs = aiImgs_(p.images, 3);
    if (!text && !imgs.length) throw err_('วางข้อความ หรือถ่ายรูปรายการก่อน');
    const what = { req: 'ใบขอเบิก / ข้อความขอเบิกยา', loan: 'รายการยาที่ขอยืม / ให้ยืม', count: 'ใบตรวจนับยาคงเหลือ (จำนวนที่นับได้ แยก Lot ถ้ามี)', disp: 'รายการยาที่จะจำหน่าย', plan: 'รายการที่จะเบิก' }[mode];
    const prompt = ['แยก "' + what + '" จาก' + (imgs.length ? 'รูป' + (text ? 'และข้อความ' : '') : 'ข้อความ') + ' แล้วตอบเป็น JSON อย่างเดียว (output json only):',
      '{"lines":[{"text":"ชื่อตามต้นฉบับ","itemId":"","qty":0,"unit":"","lot":"","exp":"YYYY-MM-DD"}],"note":""}',
      '- itemId = รหัสจาก "รายการยาในคลัง" ที่ตรงที่สุด ถ้าไม่แน่ใจใส่ "" ห้ามเดา • qty = จำนวนเป็นตัวเลข (เช่น "2 กล่อง" = 2) • ชื่อย่อ/ชื่อการค้าให้จับคู่ชื่อสามัญที่ตรง • ไม่สนใจข้อมูลบุคคล',
      text ? 'ข้อความ:\n' + text : '', 'รายการยาในคลัง (itemId | ชื่อ | หน่วย | ขนาดบรรจุ):', aiCatalog_()].filter(function (x) { return x; }).join('\n');
    const r = aiRun_(c, imgs, AI_SYS, prompt, true, 3000), o = aiJson_(r.text);
    if (!o) throw err_('AI แยกรายการไม่สำเร็จ — ลองพิมพ์ให้ชัดขึ้น หรือถ่ายรูปใหม่');
    const M = aiMatch_();
    const lines = (Array.isArray(o.lines) ? o.lines : []).slice(0, 100).map(function (l) {
      l = l || {}; const it = M(l.itemId, l.code, l.text), q = Number(l.qty);
      return { text: str_(l.text).slice(0, 120), itemId: it ? it.id : '', qty: isFinite(q) && q > 0 ? q : '', unit: str_(l.unit).slice(0, 20), lot: str_(l.lot).slice(0, 40), exp: aiDate_(l.exp, true) };
    }).filter(function (l) { return l.text || l.itemId; });
    log_(s.name, 'ai.lines', { mode: mode, prov: r.prov, lines: lines.length, matched: lines.filter(function (l) { return l.itemId; }).length });
    return Object.assign({ lines: lines, note: str_(o.note).slice(0, 300) }, aiMeta_(r));
  }
};
/* 📦 อ่านรูปกล่องยา → ข้อมูลยาใหม่ (ไม่กรอกข้อมูลขนาดยา / วิธีใช้) */
API.aiItem = {
  perm: 'item.edit',
  run: function (p, s) {
    const c = aiNeed_('item'), imgs = aiImgs_(p.images, 3);
    if (!imgs.length) throw err_('ถ่ายรูปกล่อง / ฉลากยาก่อน');
    const I = itemsData_().items, cats = {}, units = {};
    I.forEach(function (it) { if (it.cat) cats[it.cat] = 1; if (it.unit) units[it.unit] = 1; });
    const catL = Object.keys(cats), unitL = Object.keys(units);
    const prompt = ['อ่านรูปกล่อง / ฉลากยาหรือเวชภัณฑ์ แล้วตอบเป็น JSON อย่างเดียว (output json only):',
      '{"name":"","desc":"","unit":"","cat":"","barcode":"","maker":""}',
      '- name = ชื่อสามัญ + ความแรง + รูปแบบ ตัวพิมพ์ใหญ่แบบทะเบียนยา เช่น "PARACETAMOL 500 MG" (เวชภัณฑ์ใช้ชื่อตามฉลาก)',
      '- desc = ขนาดบรรจุ เช่น "10x10 Tab." "60 ml" • unit = หน่วยนับที่จ่าย เลือกจากรายการหน่วยถ้ามีที่ตรง • cat = เลือกจากรายการประเภทเท่านั้น ถ้าไม่แน่ใจใส่ ""',
      '- barcode = ตัวเลขใต้บาร์โค้ดบนกล่อง (8–14 หลัก) ถ้าไม่เห็นใส่ "" • maker = ผู้ผลิต',
      '- ห้ามใส่ขนาดยา วิธีใช้ หรือข้อบ่งใช้ • อ่านไม่ออกให้เว้นว่าง ห้ามเดา',
      'รายการประเภท: ' + catL.join(' | '), 'รายการหน่วย: ' + unitL.join(' | ')].join('\n');
    const r = aiRun_(c, imgs, AI_SYS, prompt, true, 800), o = aiJson_(r.text);
    if (!o) throw err_('AI อ่านรูปกล่องยาไม่สำเร็จ — ถ่ายใหม่ให้เห็นชื่อยาชัด');
    const bc = str_(o.barcode).replace(/\D/g, '');
    const out = { name: str_(o.name).slice(0, 120), desc: str_(o.desc).slice(0, 60), unit: str_(o.unit).slice(0, 20), cat: catL.indexOf(str_(o.cat)) >= 0 ? str_(o.cat) : '', barcode: bc.length >= 8 && bc.length <= 14 ? bc : '', maker: str_(o.maker).slice(0, 80) };
    const dup = out.barcode ? I.filter(function (it) { return it.id === out.barcode || String(it.oldId || '').split(/\s*,\s*/).indexOf(out.barcode) >= 0; })[0] : null;
    if (dup) out.dup = { id: dup.id, name: dup.name };
    log_(s.name, 'ai.item', { prov: r.prov, found: !!out.name });
    return Object.assign(out, aiMeta_(r));
  }
};
/* 🔎 ถามข้อมูลทะเบียน → ตัวกรอง (ระบบคำนวณยอดเอง ไม่ให้ AI บวกเลข) */
API.aiFind = {
  perm: 'view',
  run: function (p, s) {
    const c = aiNeed_('find'), q = aiScrub_(str_(p.q)).slice(0, 600);
    if (!q) throw err_('กรุณาพิมพ์คำถาม');
    if (aiDoseQ_(q)) return { blocked: true, text: AI_DOSE_MSG };
    const T = txData_(), fy = ENG_fy(Date.now()), R = ENG_fyRange(fy), reasons = {};
    T.tx.forEach(function (t) { if (t.reason) reasons[t.reason] = 1; });
    const cats = {}; itemsData_().items.forEach(function (it) { if (it.cat) cats[it.cat] = 1; });
    const prompt = ['แปลงคำถามเกี่ยวกับ "ทะเบียนรับ-จ่ายยา" เป็นตัวกรอง ตอบ JSON อย่างเดียว (output json only):',
      '{"from":"YYYY-MM-DD","to":"YYYY-MM-DD","type":"all|in|out","itemIds":[],"cat":"","reason":"","text":"","explain":""}',
      '- วันนี้ ' + fmt_(new Date(), 'yyyy-MM-dd') + ' • ปีงบประมาณปัจจุบัน พ.ศ. ' + fy + ' = ' + fmt_(new Date(R.from), 'yyyy-MM-dd') + ' ถึง ' + fmt_(new Date(R.to), 'yyyy-MM-dd') + ' (ปีงบ = 1 ต.ค. – 30 ก.ย.) • ไม่ระบุช่วง = ปีงบปัจจุบัน',
      '- type: รับเข้า = in, จ่ายออก / ใช้ไป = out • itemIds = รหัสจากรายการยา (หลายตัวได้) ถ้าไม่ได้ถามเจาะจงยาใส่ []',
      '- cat = ประเภท (เลือกจากรายการ) • reason = เหตุผล (เลือกจากรายการ) • text = คำค้นอื่น เช่น เลขที่เอกสาร Lot ชื่อหน่วยงาน • explain = สรุปสั้น ๆ ว่ากรองอะไร',
      'คำถาม: ' + q, 'ประเภท: ' + Object.keys(cats).join(' | '), 'เหตุผล: ' + Object.keys(reasons).join(' | '), 'รายการยา (itemId | ชื่อ | หน่วย):', aiCatalog_(1200)].join('\n');
    const r = aiRun_(c, [], AI_SYS, prompt, true, 700), o = aiJson_(r.text);
    if (!o) throw err_('AI แปลงคำถามไม่สำเร็จ — ลองพิมพ์ใหม่');
    const M = aiMatch_(), d = function (x) { const v = aiDate_(x, false); return v ? fmt_(new Date(v), 'yyyy-MM-dd') : ''; };
    const out = { from: d(o.from), to: d(o.to), type: ['in', 'out'].indexOf(o.type) >= 0 ? o.type : 'all', itemIds: (Array.isArray(o.itemIds) ? o.itemIds : []).map(function (x) { const it = M(x, x, x); return it ? it.id : ''; }).filter(function (x) { return x; }).slice(0, 30),
      cat: cats[str_(o.cat)] ? str_(o.cat) : '', reason: reasons[str_(o.reason)] ? str_(o.reason) : '', text: str_(o.text).slice(0, 60), explain: str_(o.explain).slice(0, 200) };
    log_(s.name, 'ai.find', { prov: r.prov, items: out.itemIds.length });
    return Object.assign(out, aiMeta_(r));
  }
};
/* ✍️ ร่างข้อความ — kind: audit (ข้อสังเกตผู้ตรวจสอบพัสดุประจำปี) • disp (สาเหตุ/เหตุผลการจำหน่าย) • purpose (วัตถุประสงค์การเบิก/ยืม) */
const AI_DRAFT = {
  audit: ['report', 'ร่าง "ข้อสังเกตและข้อเสนอแนะของผู้ตรวจสอบพัสดุประจำปี" สำหรับแนบรายงานตามระเบียบฯ ข้อ 213 จากข้อมูลสรุปที่ให้ 3–6 ข้อ ภาษาราชการ สุภาพ กระชับ ไม่เกิน 900 ตัวอักษร ไม่ใส่หัวเรื่อง ไม่ใส่ชื่อบุคคล'],
  disp: ['dispose', 'ร่าง "สาเหตุและเหตุผลการขอจำหน่ายพัสดุ" 1 ย่อหน้า ภาษาราชการ อ้างอิงระเบียบฯ ข้อ 214–215 ตามข้อมูลที่ให้ ไม่เกิน 500 ตัวอักษร ไม่ใส่ชื่อบุคคล'],
  purpose: ['req', 'ร่าง "วัตถุประสงค์ / เหตุผลการเบิกหรือการยืม" 1 ประโยคสั้น ภาษาราชการ ไม่เกิน 150 ตัวอักษร']
};
API.aiDraft = {
  run: function (p, s) {
    const k = AI_DRAFT[p.kind] ? p.kind : '';
    if (!k) throw err_('ไม่รู้จักชนิดข้อความ');
    if (!can_(s, AI_DRAFT[k][0])) throw err_('ไม่มีสิทธิ์ใช้งานส่วนนี้', 'PERM');
    const c = aiNeed_('draft'), data = aiScrub_(str_(p.data)).slice(0, 8000);
    const r = aiRun_(c, [], AI_SYS, AI_DRAFT[k][1] + '\nตอบเฉพาะข้อความที่ร่าง ไม่ต้องอธิบายเพิ่ม\n=== ข้อมูล ===\n' + data, false, 900);
    log_(s.name, 'ai.draft', { kind: k, prov: r.prov });
    return Object.assign({ text: r.text.replace(/^["“]|["”]$/g, '').trim().slice(0, k === 'audit' ? 1500 : 800) }, aiMeta_(r));
  }
};

/* =====================================================================
 * 9.3 — 🧹 จัดระเบียบแถวว่าง • 📦 ปิดยอดสิ้นปีงบประมาณ + ล็อกปี • 🧾 ใบส่งของรอตรวจรับ • 📅 ปฏิทิน
 * ===================================================================== */

/* ---------- 🧹 จัดระเบียบแถวว่างในแท็บ Items / Inventory ----------
 * แถวว่าง = ไม่มีรหัส และไม่มีค่าที่พิมพ์ไว้ (มีแต่สูตรรายแถวได้) • ไม่แตะแถวที่มี ARRAYFORMULA/QUERY
 * แถวที่ไม่มีรหัสแต่มีข้อมูลอื่น จะไม่ลบ (แจ้งให้ตรวจเอง) • สำรองไฟล์ก่อนทุกครั้ง */
const ROW_TABS = { items: function () { return [CONFIG.ITEMS_SHEET_NAME, 'Item ID', 'ทะเบียนยา (Items)']; }, inv: function () { return [CONFIG.INVENTORY_SHEET_NAME, 'Inventory ID', 'รายการรับ-จ่าย (Inventory)']; } };
const ROW_SPARE = 20;   // แถวว่างที่เหลือไว้ท้ายตาราง
function blankScan_(tab) {
  const d = ROW_TABS[tab](), sh = sh_(d[0]), H = hdr_(sh), key = H.c(d[1]);
  if (!key) throw err_('ไม่พบคอลัมน์ ' + d[1] + ' ในแท็บ ' + d[0]);
  const maxR = sh.getMaxRows(), nc = H.n;
  const out = { tab: tab, name: d[0], label: d[2], maxRows: maxR, rows: 0, mid: [], noKey: [], last: 1, trail: 0, sh: sh };
  if (maxR < 2) return out;
  const rg = sh.getRange(2, 1, maxR - 1, nc), v = rg.getValues(), f = rg.getFormulas(), comp = computedCols_(sh, nc);
  const ARR = /ARRAYFORMULA|QUERY\(|FILTER\(|BYROW|MAP\(|IMPORTRANGE/i;
  const kind = new Array(v.length);   // 'd' ข้อมูล • 'k' ไม่มีรหัสแต่มีข้อมูล • 'a' แถวสูตรอาร์เรย์ • '' ว่าง
  for (let i = 0; i < v.length; i++) {
    if (str_(v[i][key - 1])) { kind[i] = 'd'; out.rows++; continue; }
    let k = '';
    for (let c = 0; c < nc; c++) {
      if (f[i][c]) { if (ARR.test(f[i][c])) { k = 'a'; break; } continue; }
      if (comp[c]) continue;
      const x = v[i][c]; if (x !== '' && x != null && !(typeof x === 'boolean' && !x)) { k = 'k'; }
    }
    kind[i] = k;
  }
  for (let i = v.length - 1; i >= 0; i--) if (kind[i]) { out.last = i + 2; break; }
  for (let i = 0; i < out.last - 1; i++) { if (!kind[i]) out.mid.push(i + 2); else if (kind[i] === 'k') out.noKey.push(i + 2); }
  out.trail = Math.max(0, maxR - out.last - ROW_SPARE);
  return out;
}
function blankPublic_(x) { return { tab: x.tab, name: x.name, label: x.label, rows: x.rows, maxRows: x.maxRows, mid: x.mid.length, midRows: x.mid.slice(0, 12), noKey: x.noKey.length, noKeyRows: x.noKey.slice(0, 12), last: x.last, trail: x.trail }; }
API.rowsInfo = { perm: 'settings', run: function () { return Object.keys(ROW_TABS).map(function (t) { return blankPublic_(blankScan_(t)); }); } };
API.rowsClean = {
  perm: 'settings',
  run: function (p, s) {
    const tabs = (p.tabs || []).filter(function (t) { return ROW_TABS[t]; });
    if (!tabs.length) throw err_('ยังไม่ได้เลือกแท็บที่จะจัดระเบียบ');
    const before = tabs.map(function (t) { return blankScan_(t); });
    if (!before.some(function (x) { return x.mid.length || x.trail; })) return { backup: '', tabs: before.map(function (x) { return { tab: x.tab, label: x.label, mid: 0, trail: 0 }; }) };
    const bk = backupNow_(s.name + ' • ก่อนจัดระเบียบแถว', 'สำรองก่อนจัดระเบียบแถว');
    const res = withLock_(function () {
      return tabs.map(function (t) {
        const x = blankScan_(t), sh = x.sh;   // ตรวจใหม่ในล็อก (ข้อมูลอาจเปลี่ยนระหว่างสำรอง)
        if (x.trail) sh.deleteRows(x.last + ROW_SPARE + 1, x.trail);
        const m = x.mid;
        for (let i = m.length - 1; i >= 0;) { let j = i; while (j > 0 && m[j - 1] === m[j] - 1) j--; sh.deleteRows(m[j], m[i] - m[j] + 1); i = j - 1; }
        return { tab: t, label: x.label, mid: m.length, trail: x.trail, rows: x.rows };
      });
    });
    const out = { backup: bk.name, backupUrl: bk.url, tabs: res };
    log_(s.name, 'rows.clean', out);
    return out;
  }
};

/* ---------- 📦 ปิดยอดสิ้นปีงบประมาณ + ล็อกปีที่ปิดแล้ว ----------
 * ปิดยอดอัตโนมัติวันที่ 1 ต.ค. (ตัวตั้งเวลารายชั่วโมง v9Tick) หรือผู้ดูแลกดปิดเอง
 * บันทึกยอดยกไป ณ 30 ก.ย. ทุกยา/ทุก Lot (รวมยาคงเหลือ 0) ลงแท็บ V9_YearEnd ของไฟล์ข้อมูลเว็บ
 * ไม่เขียนแถว "ยกไป/ยกมา" ลงแท็บ Inventory (แอป AppSheet จะนับยอดซ้ำ) — ยอดยกมาปีใหม่คำนวณจากบัญชีต่อเนื่อง */
const FY_KEY = 'fyClose';
let _fyc = null;
function fyCfg_() {
  if (_fyc) return _fyc;
  const c = json_(readSettingsRaw_()[FY_KEY], null) || {};
  return (_fyc = { auto: c.auto !== false, closed: c.closed || {}, unlock: c.unlock || null });
}
function fyPut_(c) { putSetting_(FY_KEY, { auto: c.auto, closed: c.closed, unlock: c.unlock }); }
function fyLock_() {
  const c = fyCfg_(), fys = Object.keys(c.closed).map(Number).filter(function (x) { return x > 0; });
  if (!fys.length) return { fy: 0, to: 0, open: false };
  const fy = Math.max.apply(null, fys);
  return { fy: fy, to: ENG_fyRange(fy).to, open: !!(c.unlock && c.unlock.until > Date.now()), unlock: c.unlock };
}
function fyGuard_(ms) {
  if (!ms) return;
  const L = fyLock_();
  if (L.to && Number(ms) <= L.to && !L.open) throw err_('ปีงบประมาณ ' + L.fy + ' ปิดยอดแล้ว — บันทึก/แก้ไข/ยกเลิกรายการที่ลงวันที่ถึง 30 ก.ย. ' + L.fy + ' ไม่ได้ (ผู้ดูแลระบบเปิดแก้ไขชั่วคราวได้ที่ 📦 ปิดยอดสิ้นปีงบ)', 'FYLOCK');
}
function fyPublic_() {
  const c = fyCfg_(), L = fyLock_(), now = Date.now(), cur = ENG_fy(now), prev = cur - 1;
  const closed = {}; Object.keys(c.closed).forEach(function (k) { const x = c.closed[k]; closed[k] = { at: x.at, by: x.by, items: x.items, zero: x.zero, pos: x.pos, lots: x.lots, value: x.value, pdf: x.pdf || '', auto: !!x.auto, n: x.n || 0, re: x.re || 0 }; });
  return { auto: c.auto, closed: closed, lock: { fy: L.fy, to: L.to }, unlock: L.open ? c.unlock : null, cur: cur, prev: prev, pending: !c.closed[prev] };
}
/* ยอดยกไป ณ สิ้นปีงบ fy ของทุกยา (แยก Lot/วันหมดอายุ/ราคา) */
function fySnap_(fy) {
  const end = ENG_fyRange(fy).to, from = ENG_fyRange(fy).from, I = itemsData_(), T = txData_();
  const G = {}, any = {}, orphan = {};
  T.tx.forEach(function (t) { if (t.dt <= end) (G[t.item] = G[t.item] || []).push(t); if (t.dt >= from && t.dt <= end) any[t.item] = 1; });
  const M = {}; I.items.forEach(function (it) { M[it.id] = it; });
  T.tx.forEach(function (t) { if (!M[t.item] && !orphan[t.item]) orphan[t.item] = { id: t.item, name: t.name || t.item, unit: t.unit, cat: t.cat, active: false }; });
  const seen = {};   // รหัสซ้ำในทะเบียนยา: คิดยอดยกไปครั้งเดียว
  const list = I.items.filter(function (it) { return seen[it.id] ? false : (seen[it.id] = 1); }).concat(Object.keys(orphan).map(function (k) { return orphan[k]; }));
  const rows = [], sum = { items: 0, zero: 0, pos: 0, lots: 0, value: 0, neg: 0, hasTx: false };
  list.forEach(function (it) {
    const led = ENG_ledger(G[it.id] || [], { to: end });
    if (!it.active && Math.abs(led.closeQ) < 1e-9 && !any[it.id]) return;   // ยกเลิกใช้ ไม่มียาและไม่มีความเคลื่อนไหวในปี
    if ((G[it.id] || []).length) sum.hasTx = true;
    const m = {}, order = []; let neg = 0, negV = 0;
    led.lots.forEach(function (l) {
      if (l.q < -1e-9) { neg += l.q; negV += l.q * l.p; return; }
      if (!(l.q > 1e-9)) return;
      const k = l.lk + '|' + (l.exp || '') + '|' + ENG_r(l.p, 4);
      if (!m[k]) { m[k] = { lot: l.lot, exp: l.exp || null, p: l.p, q: 0 }; order.push(k); }
      m[k].q = ENG_r(m[k].q + l.q, 4);
    });
    const L = order.map(function (k) { return m[k]; }).sort(function (a, b) { return (a.exp || 9e15) - (b.exp || 9e15); });
    if (Math.abs(neg) > 1e-9) L.push({ lot: '(ยอดติดลบ)', exp: null, p: neg ? Math.abs(negV / neg) : 0, q: ENG_r(neg, 4) });
    if (!L.length) L.push({ lot: '', exp: null, p: led.lastPrice || it.price || 0, q: 0 });
    sum.items++;
    if (led.closeQ > 1e-9) sum.pos++; else sum.zero++;
    if (led.closeQ < -1e-9) sum.neg++;
    L.forEach(function (x) {
      const v = ENG_r(x.q * x.p, 2);
      if (x.q > 1e-9) sum.lots++;
      sum.value = ENG_r(sum.value + v, 2);
      rows.push({ id: it.id, name: it.name, unit: it.unit || '', cat: it.cat || '', lot: x.lot || '', exp: x.exp, q: x.q, p: ENG_r(x.p, 4), v: v });
    });
  });
  rows.sort(function (a, b) { return ENG_catNo(a.cat) - ENG_catNo(b.cat) || String(a.cat).localeCompare(String(b.cat)) || String(a.name).localeCompare(String(b.name)) || (a.exp || 9e15) - (b.exp || 9e15); });
  sum.sig = sha_(rows.map(function (r) { return r.id + '|' + r.lot + '|' + (r.exp || '') + '|' + r.q + '|' + r.p; }).join('\n')).slice(0, 20);
  return { fy: fy, end: end, rows: rows, sum: sum };
}
function fyRows_(fy) {
  const sh = waSheet_(WA.YEAREND), lr = sh.getLastRow();
  if (lr < 2) return [];
  return sh.getRange(2, 1, lr - 1, WA.YEAREND.head.length).getValues().filter(function (r) { return str_(r[0]) === String(fy); }).map(function (r) {
    return { id: str_(r[1]), name: str_(r[2]), unit: str_(r[3]), cat: str_(r[4]), lot: str_(r[5]), exp: toMs_(r[6]), q: num_(r[7]), p: num_(r[8]), v: num_(r[9]) };
  });
}
function fyHtml_(Z, st, by, at) {
  const org = st.org || {}, ds = st.docSigners || {}, fy = Z.fy, S = Z.sum;
  let cat = '', i = 0;
  const body = Z.rows.map(function (r) {
    let h = '';
    if (r.cat !== cat) { cat = r.cat; h += '<tr class="c"><td colspan="9">' + escH_(cat || 'ไม่ระบุหมวด') + '</td></tr>'; }
    return h + '<tr><td class="n">' + (++i) + '</td><td>' + escH_(r.id) + '</td><td>' + escH_(r.name) + '</td><td>' + escH_(r.unit) + '</td><td>' + escH_(r.lot || '-') + '</td><td>' + (r.exp ? thD_(r.exp) : '-') + '</td><td class="n">' + fmtQ_(r.q) + '</td><td class="n">' + fmtB_(r.p) + '</td><td class="n">' + fmtB_(r.v) + '</td></tr>';
  }).join('');
  const sig = function (o, t) { return '<td><br><br>ลงชื่อ ......................................... ' + t + '<br>( ' + escH_((o && o.name) || '.........................................') + ' )<br>' + escH_((o && o.pos) || '') + '</td>'; };
  return '<html><head><meta charset="utf-8"><style>body{font-family:"Sarabun","TH Sarabun New",Tahoma,sans-serif;font-size:11pt;margin:18px}h2,h3{text-align:center;margin:2px}table.g{width:100%;border-collapse:collapse;margin-top:10px}table.g th,table.g td{border:1px solid #555;padding:3px 5px;font-size:10pt}table.g th{background:#e8efed}td.n{text-align:right;white-space:nowrap}tr.c td{background:#f3f6f5;font-weight:bold}.s{margin-top:8px}table.sg{width:100%;margin-top:26px}table.sg td{text-align:center;vertical-align:top;font-size:10.5pt}</style></head><body>' +
    '<h2>รายงานยอดคงเหลือยกไป ณ วันที่ 30 กันยายน ' + fy + '</h2><h3>(ปิดยอดปีงบประมาณ ' + fy + ' — ยอดยกมาปีงบประมาณ ' + (fy + 1) + ')</h3><h3>' + escH_(org.name || '') + (org.amphoe ? ' อำเภอ' + escH_(org.amphoe) : '') + (org.province ? ' จังหวัด' + escH_(org.province) : '') + '</h3>' +
    '<div class="s">รายการทั้งหมด ' + S.items + ' รายการ • มียาคงเหลือ ' + S.pos + ' • คงเหลือ 0 ' + S.zero + (S.neg ? ' • ติดลบ ' + S.neg : '') + ' • ' + S.lots + ' Lot • มูลค่ารวม <b>' + fmtB_(S.value) + '</b> บาท</div>' +
    '<table class="g"><thead><tr><th>ที่</th><th>รหัส</th><th>รายการ</th><th>หน่วย</th><th>Lot</th><th>วันหมดอายุ</th><th>คงเหลือ</th><th>ราคา/หน่วย</th><th>มูลค่า (บาท)</th></tr></thead><tbody>' + body +
    '<tr class="c"><td colspan="8" style="text-align:right">รวมมูลค่า</td><td class="n">' + fmtB_(S.value) + '</td></tr></tbody></table>' +
    '<table class="sg"><tr>' + sig(ds.officer, 'ผู้จัดทำ') + sig(ds.director, '') + '</tr></table>' +
    '<div class="s" style="font-size:9pt;color:#555">ปิดยอดโดย ' + escH_(by) + ' เมื่อ ' + fmt_(new Date(at), 'dd/MM/') + (new Date(at).getFullYear() + 543) + fmt_(new Date(at), ' HH:mm') + ' น. • ' + escH_(CONFIG.APP_NAME) + ' รุ่น ' + VERSION + '</div></body></html>';
}
function fyClose_(fy, by, auto) {
  fy = Number(fy);
  if (!(fy > 2400) || fy >= ENG_fy(Date.now())) throw err_('ปิดยอดได้เฉพาะปีงบประมาณที่สิ้นสุดแล้ว');
  return withLock_(function () {
    const Z = fySnap_(fy), at = Date.now(), c = fyCfg_(), old = c.closed[String(fy)] || null;
    const sh = waSheet_(WA.YEAREND);
    deleteRowsByKeys_(sh, 1, [String(fy)]);
    if (Z.rows.length) {
      const start = lastKeyRow_(sh, 1) + 1, maxR = sh.getMaxRows();
      if (start + Z.rows.length - 1 > maxR) sh.insertRowsAfter(maxR, start + Z.rows.length - 1 - maxR);
      sh.getRange(start, 1, Z.rows.length, WA.YEAREND.head.length).setValues(vals_(Z.rows.map(function (r) { return [fy, r.id, r.name, r.unit, r.cat, r.lot, r.exp ? new Date(r.exp) : '', r.q, r.p, r.v, new Date(at), by]; })));
    }
    let pdf = '', pdfId = '', pdfErr = '';
    try {
      const name = 'ยอดยกไป_ปีงบ' + fy + '_' + fmt_(new Date(at), 'yyyyMMdd_HHmm');
      const blob = Utilities.newBlob(fyHtml_(Z, settings_(), by, at), 'text/html', name + '.html').getAs('application/pdf').setName(name + '.pdf');
      const f = subFolder_('V9_YearEnd').createFile(blob); pdf = f.getUrl(); pdfId = f.getId();
      if (old && old.pdfId) { try { DriveApp.getFileById(old.pdfId).setTrashed(true); } catch (e) { } }
    } catch (e) { pdfErr = String(e.message || e); }
    const S = Z.sum;
    c.closed[String(fy)] = { at: at, by: by, auto: !!auto, items: S.items, zero: S.zero, pos: S.pos, neg: S.neg, lots: S.lots, value: S.value, n: Z.rows.length, sig: S.sig, pdf: pdf, pdfId: pdfId, re: old ? (old.re || 0) + 1 : 0 };
    fyPut_(c);
    const info = { fy: fy, rows: Z.rows.length, items: S.items, zero: S.zero, pos: S.pos, lots: S.lots, value: S.value, pdf: pdf, pdfErr: pdfErr, again: !!old };
    log_(by, 'fy.close', info);
    try { fyNotify_(info, by); } catch (e) { }
    return info;
  });
}
function fyNotify_(x, by) {
  const cfg = notifyCfg_(), e = cfg.events.fyclose || {};
  const ch = CH_.filter(function (c) { return e[c] && chOn_(cfg, c); });
  if (!ch.length) return;
  const url = cfg.link !== false ? execUrl_() : '';
  const t = '📦 ' + (x.again ? 'ปิดยอดใหม่ ' : 'ปิดยอด') + 'ปีงบประมาณ ' + x.fy + ' แล้ว';
  const L = ['ยอดยกไป ณ 30 ก.ย. ' + x.fy + ': ' + x.items + ' รายการ (มียา ' + x.pos + ' • คงเหลือ 0 ' + x.zero + ')', x.lots + ' Lot • มูลค่ารวม ' + fmtB_(x.value) + ' บาท', 'ล็อกการบันทึกย้อนหลังในปีงบ ' + x.fy + ' แล้ว'].concat(x.pdf ? ['📄 รายงาน PDF: ' + x.pdf] : []);
  const foot = 'โดย ' + by + ' • ' + fmt_(new Date(), 'dd/MM/yyyy HH:mm');
  const m = { subject: '[' + CONFIG.APP_NAME + '] ' + t.replace(/^\S+\s/, ''), text: '💊 ' + CONFIG.APP_NAME + '\n' + t + '\n' + L.join('\n') + '\n' + foot + (url ? '\n🔗 ' + url : ''), html: msgHtml_(t, [{ icon: '📦', title: 'ยอดยกไป', sum: '', lines: L, plain: true }], 20, url, foot) };
  notifyLog_(t, deliver_(cfg, ch, m));
}
/* หลังหมดเวลาเปิดแก้ไข / กดล็อกอีกครั้ง: ปิดยอดใหม่เฉพาะปีที่ยอดเปลี่ยน แล้วล็อก */
function fyRelock_(by) {
  const c = fyCfg_(), redo = [];
  c.unlock = null; fyPut_(c);
  Object.keys(fyCfg_().closed).forEach(function (k) {
    const old = fyCfg_().closed[k];
    if (fySnap_(Number(k)).sum.sig !== old.sig) { fyClose_(Number(k), by + ' (ปิดยอดใหม่หลังแก้ไข)', false); redo.push(Number(k)); }
  });
  log_(by, 'fy.relock', { redo: redo });
  return { redo: redo };
}
function fyTick_(d) {
  const c = fyCfg_();
  if (c.unlock && c.unlock.until && Date.now() > c.unlock.until) fyRelock_('ระบบอัตโนมัติ');
  if (!fyCfg_().auto) return;
  const prev = ENG_fy(d.getTime()) - 1;
  if (fyCfg_().closed[String(prev)]) return;
  if (!txData_().tx.some(function (t) { return t.dt && t.dt <= ENG_fyRange(prev).to; })) return;   // ติดตั้งใหม่ ยังไม่มีข้อมูลของปีที่แล้ว
  fyClose_(prev, 'ระบบอัตโนมัติ', true);
}
function fyEnsureTick_() {
  try {
    const P = PropertiesService.getScriptProperties();
    if (P.getProperty('V9_FYTICK') === VERSION) return;
    ensureTick_(); P.setProperty('V9_FYTICK', VERSION);
  } catch (e) { }
}
API.fyGet = {
  perm: 'report',
  run: function (p) {
    const fy = Number(p.fy), c = fyCfg_(), x = c.closed[String(fy)];
    if (!x) throw err_('ปีงบประมาณ ' + fy + ' ยังไม่ได้ปิดยอด');
    const rows = fyRows_(fy), now = fySnap_(fy);
    const tot = function (L) { const m = {}; L.forEach(function (r) { const o = m[r.id] || (m[r.id] = { id: r.id, name: r.name, unit: r.unit, q: 0 }); o.q = ENG_r(o.q + r.q, 4); }); return m; };
    const a = tot(rows), b = tot(now.rows), diffs = [];
    Object.keys(a).concat(Object.keys(b).filter(function (k) { return !a[k]; })).forEach(function (k) {
      const qa = a[k] ? a[k].q : 0, qb = b[k] ? b[k].q : 0;
      if (Math.abs(qa - qb) > 1e-9) diffs.push({ id: k, name: (a[k] || b[k]).name, unit: (a[k] || b[k]).unit, snap: qa, now: qb });
    });
    return { fy: fy, info: fyPublic_().closed[String(fy)], rows: rows.map(function (r) { return [r.id, r.name, r.unit, r.cat, r.lot, r.exp || 0, r.q, r.p, r.v]; }), diffs: diffs.slice(0, 300), nDiff: diffs.length };
  }
};
API.fyClose = { perm: 'settings', run: function (p, s) { return fyClose_(Number(p.fy), s.name, false); } };
API.fySave = {
  perm: 'settings', lock: true,
  run: function (p, s) {
    const c = fyCfg_(); c.auto = !!p.auto; fyPut_(c);
    let tickErr = ''; try { ensureTick_(); } catch (e) { tickErr = String(e.message || e); }
    log_(s.name, 'fy.settings', { auto: c.auto });
    return { fyc: fyPublic_(), tick: tickInfo_(), tickErr: tickErr };
  }
};
API.fyUnlock = {
  perm: 'settings', lock: true,
  run: function (p, s) {
    if (s.role !== 'admin') throw err_('เฉพาะผู้ดูแลระบบ');
    const L = fyLock_(); if (!L.fy) throw err_('ยังไม่มีปีงบประมาณที่ปิดยอด');
    const h = [1, 4, 24, 72, 168].indexOf(Number(p.hours)) >= 0 ? Number(p.hours) : 24, why = str_(p.reason).slice(0, 300);
    if (why.length < 4) throw err_('กรุณาระบุเหตุผลที่ต้องแก้ไขข้อมูลปีที่ปิดยอดแล้ว');
    const c = fyCfg_(); c.unlock = { at: Date.now(), by: s.name, reason: why, until: Date.now() + h * 3600e3, hours: h }; fyPut_(c);
    log_(s.name, 'fy.unlock', c.unlock);
    return fyPublic_();
  }
};
API.fyRelock = { perm: 'settings', lock: true, run: function (p, s) { const r = fyRelock_(s.name); r.fyc = fyPublic_(); return r; } };

/* ---------- 🧾 ใบส่งของรอตรวจรับ (เอกสารประเภท N) ----------
 * อ่านใบส่งของ (AI หลายหน้า หรือกรอกเอง) เก็บไว้ก่อน → ตรวจรับของจริงทีละรายการ / รับไม่ครบกลับมาทำต่อได้ */
function noteStatus_(d) {
  if (d.status === 'ยกเลิก') return d.status;
  const L = d.lines || [];
  const done = function (l) { return (l.recv || 0) >= l.q - 1e-9 || !!l.closed; };
  const any = L.some(function (l) { return (l.recv || 0) > 0; }), all = L.length > 0 && L.every(done);
  if (all) return L.some(function (l) { return l.closed && (l.recv || 0) < l.q - 1e-9; }) ? 'ปิดแล้ว' : 'รับครบแล้ว';
  return any ? 'รับบางส่วน' : 'รอตรวจรับ';
}
function noteLines_(lines, M, old) {
  old = old || [];
  const L = (lines || []).slice(0, 120).map(function (l, i) {
    const it = M[str_(l.item)] || null, o = old[i] || null, q = ENG_r(num_(l.q), 4);
    if (!(q > 0)) throw err_('จำนวนในใบส่งของต้องมากกว่า 0 (บรรทัดที่ ' + (i + 1) + ')');
    const x = { item: it ? it.id : '', name: it ? it.name : str_(l.text || l.name).slice(0, 120), unit: it ? it.unit : str_(l.unit).slice(0, 20), text: str_(l.text).slice(0, 120), code: str_(l.code).slice(0, 40),
      q: q, p: ENG_r(Math.max(0, num_(l.p)), 4), lot: str_(l.lot).slice(0, 40), exp: l.exp ? Number(l.exp) : null, mfg: str_(l.mfg).slice(0, 20), recv: 0, closed: false, note: str_(l.note).slice(0, 200) };
    if (o && (o.recv || 0) > 0) {
      if (o.item && x.item !== o.item) throw err_('บรรทัดที่ ' + (i + 1) + ' รับเข้าคลังแล้ว เปลี่ยนรายการยาไม่ได้');
      x.recv = o.recv; x.rnos = o.rnos || [];
    }
    if (o && o.closed) x.closed = true;
    return x;
  });
  old.forEach(function (o, i) { if (i >= L.length && (o.recv || 0) > 0) throw err_('ลบบรรทัดที่รับเข้าคลังแล้วไม่ได้'); });
  if (!L.length) throw err_('ไม่มีรายการในใบส่งของ');
  return L;
}
API.saveNote = {
  perm: 'receive',
  run: function (p, s) {
    const res = withLock_(function () {
      const I = itemsData_(), M = {}; I.items.forEach(function (x) { M[x.id] = x; });
      const dt = Number(p.dt) || Date.now();
      let d;
      if (!p.no) noteLines_(p.lines, M, null);   // ตรวจก่อนออกเลขที่ (ไม่ให้เลขที่ข้าม)
      if (p.no) {
        d = getDoc_(str_(p.no));
        if (d.type !== 'N' || d.status === 'ยกเลิก') throw err_('แก้ไขใบส่งของนี้ไม่ได้');
        d.lines = noteLines_(p.lines, M, d.lines);
        if (Number(p.dt)) d.dt = dt;   // ไม่ส่งวันที่มา = คงวันที่เดิม
      } else {
        d = { no: nextSeq_('N', dt), type: 'N', status: 'รอตรวจรับ', dt: dt, createdAt: Date.now(), createdBy: s.name, lines: noteLines_(p.lines, M, null), sigs: {}, files: [], txIds: [], extra: { recv: [] } };
      }
      ['ft', 'ref', 'remark', 'fund', 'reason'].forEach(function (k) { if (p[k] != null) d[k] = str_(p[k]).slice(0, 200); });
      if (p.ai) d.extra.ai = str_(p.ai).slice(0, 40);
      const nf = docFilesIn_(p.files, Math.max(0, 8 - (d.files || []).length), function (f, i) { return docFile_(f.b64, d.no, 'ใบส่งของ' + ((d.files || []).length + i + 1), 'image/jpeg'); });   // 9.8 รูปใหม่ หรือรูปเดิม
      d.files = (d.files || []).concat(nf.filter(function (x) { return (d.files || []).indexOf(x) < 0; }));
      d.total = ENG_r(d.lines.reduce(function (a, l) { return a + l.q * l.p; }, 0), 2);
      d.status = noteStatus_(d);
      saveDoc_(d);
      return { no: d.no, status: d.status, total: d.total, lines: d.lines.length };
    });
    log_(s.name, p.no ? 'note.edit' : 'note.create', res);
    return res;
  }
};
/* ทำเครื่องหมาย "ขาดส่ง / ไม่รับ" (ปิดบรรทัด) หรือเปิดใหม่ • i = 'rest' ปิดทุกบรรทัดที่ยังรับไม่ครบ */
API.noteLine = {
  perm: 'receive',
  run: function (p, s) {
    return withLock_(function () {
      const d = getDoc_(str_(p.no));
      if (d.type !== 'N' || d.status === 'ยกเลิก') throw err_('ไม่ใช่ใบส่งของที่แก้ไขได้');
      const idx = p.i === 'rest' ? d.lines.map(function (l, i) { return i; }).filter(function (i) { return (d.lines[i].recv || 0) < d.lines[i].q - 1e-9 && !d.lines[i].closed; }) : [Number(p.i)];
      idx.forEach(function (i) { const l = d.lines[i]; if (!l) throw err_('ไม่พบบรรทัด'); l.closed = !!p.closed; if (p.note != null) l.note = str_(p.note).slice(0, 200); });
      d.status = noteStatus_(d);
      saveDoc_(d);
      log_(s.name, 'note.line', { no: d.no, i: p.i, closed: !!p.closed });
      return { no: d.no, status: d.status };
    });
  }
};
/* ปรับยอดรับของใบส่งของ (sign = 1 รับเพิ่ม, -1 ยกเลิกใบรับ) — จับคู่ด้วยเลขบรรทัด nl */
function noteReceived_(nno, lines, rno, sign) {
  try {
    const d = getDoc_(nno); if (d.type !== 'N') return;
    (lines || []).forEach(function (l) {
      if (l.nl == null) return;
      const x = d.lines[Number(l.nl)]; if (!x) return;
      x.recv = Math.max(0, ENG_r((x.recv || 0) + sign * l.q, 4));
      x.rnos = (x.rnos || []).filter(function (r) { return r !== rno; });
      if (sign > 0) { x.rnos.push(rno); if (!x.item) { x.item = l.item; x.name = l.name || x.name; x.unit = l.unit || x.unit; } }
    });
    d.extra = d.extra || {}; d.extra.recv = (d.extra.recv || []).filter(function (x) { return x !== rno; });
    if (sign > 0) d.extra.recv.push(rno);
    d.status = noteStatus_(d);
    saveDoc_(d);
  } catch (e) { }
}

/* ---------- 📅 ข้อมูลปฏิทินสำหรับหน้าตรวจวันหมดอายุ ---------- */
function calPublic_() {
  try {
    const c = calCfg_();
    if (!c.on || !c.calId) return { on: false };
    return { on: true, id: c.calId, name: c.calName || '', hour: c.hour, before: c.before || [], last: c.lastSync ? c.lastSync.at : 0, partial: !!(c.lastSync && c.lastSync.partial), total: c.lastSync ? c.lastSync.total : 0 };
  } catch (e) { return { on: false }; }
}

/* =====================================================================
 * 9.4 — ⛔ ห้ามจ่ายยาที่คงเหลือ 0 หรือมีแต่ Lot หมดอายุ • ✏️ แก้วันหมดอายุของ Lot ที่บันทึกผิด
 * ===================================================================== */
function blockEmpty_(it, led, dt) {
  const d0 = ENG_day0(dt || Date.now());
  let ok = 0, ex = 0; const exl = [];
  led.lots.forEach(function (x) { if (!(x.q > 1e-9)) return; if (x.exp && x.exp < d0) { ex += x.q; exl.push((x.lot || '-') + ' หมดอายุ ' + fmt_(new Date(x.exp), 'dd/MM/') + (new Date(x.exp).getFullYear() + 543)); } else ok += x.q; });
  if (ok > 1e-9) return;
  if (ex > 1e-9) throw err_('⛔ ' + it.name + ' มีเฉพาะยาที่หมดอายุแล้ว ' + ENG_r(ex, 4) + ' ' + it.unit + ' (Lot ' + exl.slice(0, 3).join(', ') + ') — จ่ายไม่ได้: ตรวจของจริง ถ้าหมดอายุจริงให้จำหน่ายออกจากบัญชี ถ้าวันหมดอายุบันทึกผิดให้แก้วันหมดอายุของ Lot', 'EMPTY');
  throw err_('⛔ ' + it.name + ' คงเหลือในระบบ ' + ENG_r(led.closeQ, 4) + ' ' + it.unit + ' — จ่ายไม่ได้: ตรวจของจริง ถ้ามียาแต่ยังไม่ได้บันทึกรับ ให้บันทึกรับเข้า/ตรวจนับปรับยอดก่อน', 'EMPTY');
}
/* แก้วันหมดอายุของ Lot (ทุกแถวรับ-จ่ายของยาและ Lot นั้นที่มีวันหมดอายุเดิมเท่ากัน) + เอกสารรับที่เกี่ยวข้อง */
API.fixLotExp = {
  perm: 'tx.edit',
  run: function (p, s) {
    const id = str_(p.item), lk = ENG_lk(p.lot), oldD = p.exp ? ENG_day0(Number(p.exp)) : null, nv = Number(p.newExp) || 0, why = str_(p.reason).slice(0, 300);
    if (!nv) throw err_('กรุณาระบุวันหมดอายุที่ถูกต้อง');
    if (why.length < 3) throw err_('กรุณาระบุเหตุผล/หลักฐาน (เช่น ตรวจฉลากจริงแล้ว)');
    const res = withLock_(function () {
      const T = txData_(), H = T.H;
      const hit = T.tx.filter(function (t) { return t.item === id && ENG_lk(t.lot) === lk && (oldD == null ? !t.exp : t.exp && ENG_day0(t.exp) === oldD); });
      if (!hit.length) throw err_('ไม่พบรายการของ Lot นี้ (อาจถูกแก้ไขไปแล้ว — กด 🔄 รีเฟรช)');
      const L = fyLock_(), inLocked = L.to && !L.open ? hit.filter(function (t) { return t.dt && t.dt <= L.to; }).length : 0;
      if (inLocked) throw err_('Lot นี้มี ' + inLocked + ' รายการในปีงบประมาณ ' + L.fy + ' ที่ปิดยอดแล้ว จึงแก้วันหมดอายุไม่ได้ — ผู้ดูแลระบบเปิดแก้ไขชั่วคราวได้ที่ 📦 ปิดยอดสิ้นปีงบ (เมื่อล็อกกลับ ระบบจะปิดยอดปีนั้นใหม่ให้)', 'FYLOCK');
      const e = new Date(nv); e.setHours(0, 0, 0, 0);
      const put = cellSetter_(T.sh, H);
      hit.forEach(function (t) {
        const set = function (k, v) { put(t._r, k, v); };
        set('Exp.', e); set('Exp.Date', fmt_(e, 'dd/MM/yyyy'));
        [1, 2, 3].forEach(function (n) { set('ก่อน Exp.' + n + ' เดือน', new Date(e.getTime() - n * 30 * 864e5)); });
        set('วันหมดอายุคงเหลือ', ENG_expDays(e.getTime(), Date.now()));
      });
      let docs = 0;
      docsData_().forEach(function (d) {
        if (d.type !== 'R' && d.type !== 'N') return;
        let ch = false;
        (d.lines || []).forEach(function (l) { if (l.item === id && ENG_lk(l.lot) === lk && (oldD == null ? !l.exp : l.exp && ENG_day0(l.exp) === oldD)) { l.exp = e.getTime(); ch = true; } });
        if (ch) { saveDoc_(d); docs++; }
      });
      return { rows: hit.length, docs: docs, item: id, lot: str_(p.lot), from: oldD, to: e.getTime() };
    });
    log_(s.name, 'lot.exp.fix', Object.assign({ reason: why }, res));
    return res;
  }
};
/* =====================================================================
 * 9.8 — 📋 รายการให้เลือก: ผู้ขาย / รับจาก • หมวด • แหล่งงบประมาณ • เหตุผลรับ-จ่าย
 * เลือก • เพิ่ม • แก้ไข • ลบ • ดึงค่าเก่ามาเป็นรายการ — เขียนลงแท็บอ้างอิงของแอป AppSheet (แอปเห็นหลังกด Sync)
 * • ผู้ขาย และ รับจาก ใช้แท็บ Vendors ร่วมกัน (ทะเบียนยาเก็บเป็นรหัส ID • ใบรับเก็บเป็นชื่อ)
 * • หมวด ใช้แท็บ category และ Categories (มีแท็บไหนเขียนแท็บนั้น) • ทะเบียนยาเก็บเป็นชื่อ
 * • แหล่งงบประมาณ ใช้แท็บ Fund (สร้างให้ครั้งแรกจากรายการเดิมในตั้งค่า)
 * • ลบ: ยังไม่มีรายการใดใช้ = ลบแถวออกจากแท็บ • ใช้แล้ว = ซ่อนจากรายการให้เลือก (ประวัติเดิมไม่กระทบ)
 * • แก้ชื่อ: ผู้ขายเปลี่ยนตามทั้งทะเบียนยา (อ้างด้วยรหัส) • หมวดแก้ในทะเบียนยาให้ด้วย
 *   • ทะเบียนรับ-จ่ายและเอกสารเดิมคงชื่อเดิม (ไม่แก้บัญชีย้อนหลัง)
 * ===================================================================== */
const FUND_TABS = ['Fund', 'Funds', 'แหล่งงบประมาณ'];
const VENDOR_TABS = ['Vendors', 'Vendor', 'ผู้ขาย'];
const CAT_TABS = [['category'], ['Categories']];
const LIST_TITLE = { vendor: 'ผู้ขาย / แหล่งที่มา', cat: 'หมวด', fund: 'แหล่งงบประมาณ', rin: 'เหตุผลการรับ', rout: 'เหตุผลการจ่าย',
  desc: 'ขนาดบรรจุ', unit: 'หน่วยนับ', loc: 'ที่เก็บ', price: 'ราคาต่อหน่วย', dept: 'หน่วยงาน / งาน', pos: 'ตำแหน่ง', purpose: 'เพื่อใช้ในงาน', party: 'หน่วยงานที่ยืม / ให้ยืม' };
function listId_() { return Utilities.getUuid().replace(/-/g, '').slice(0, 8); }
function listNames_(arr) { return (arr || []).filter(function (x) { return !x.hide; }).map(function (x) { return x.name; }); }
function listHide_() { const h = settings_().listHide || {}, o = { vendor: [], cat: [], fund: [] }; Object.keys(h).forEach(function (k) { if (Array.isArray(h[k])) o[k] = h[k].slice(); }); return o; }
function putHide_(kind, key, on) {
  const h = listHide_(), a = h[kind] || (h[kind] = []), k = normKey_(key);
  const i = a.map(normKey_).indexOf(k);
  if (on && i < 0) a.push(str_(key));
  if (!on && i >= 0) a.splice(i, 1);
  putSetting_('listHide', h);
}
function isHidden_(h, kind, key) { const k = normKey_(key); return (h[kind] || []).some(function (x) { return normKey_(x) === k; }); }
/* แท็บชื่อ/คอลัมน์ชื่อของแต่ละรายการ */
function nameCol_(H, names) { for (let i = 0; i < names.length; i++) { const c = H.c(names[i]); if (c) return c; } return H.n >= 2 ? 2 : 1; }
function tabRows_(s, names) {
  if (!s || s.getLastRow() < 2) return [];
  const H = hdr_(s), nc = nameCol_(H, names), rows = s.getRange(2, 1, s.getLastRow() - 1, Math.max(H.n, nc)).getValues();
  const out = [];
  rows.forEach(function (r, i) { const name = cleanName_(r[nc - 1]); if (name || str_(r[0])) out.push({ id: str_(r[0]), name: name, _r: i + 2, _c: nc }); });
  return out;
}
function vendorSheet_(create) {
  let s = findSheet_(VENDOR_TABS);
  if (!s && create) { s = ss_().insertSheet('Vendors'); s.getRange(1, 1, 1, 2).setValues(vals_([['ID', 'Name']])); }
  return s;
}
function fundSheet_(create) {
  let s = findSheet_(FUND_TABS);
  if (!s && create) {
    s = ss_().insertSheet('Fund');
    s.getRange(1, 1, 1, 2).setValues(vals_([['Fund ID', 'Fund']]));
    const seed = [], seen = {};
    (settings_().funds || []).forEach(function (f) { f = cleanName_(f); if (f && !seen[normKey_(f)]) { seen[normKey_(f)] = 1; seed.push([listId_(), f]); } });
    if (seed.length) appendRows_(s, 1, seed);
  }
  return s;
}
function catSheets_() { return CAT_TABS.map(function (n) { return findSheet_(n); }).filter(function (s) { return s; }); }
const VENDOR_NC = ['Name', 'Vendor name', 'Vendor Name', 'ชื่อ'], FUND_NC = ['Fund', 'Name', 'ชื่อ'], CAT_NC = ['category', 'Category name', 'Category', 'ชื่อ'];

/* จำนวนที่ใช้แล้วของแต่ละค่า (ใช้ตัดสินว่า "ลบได้" หรือ "ซ่อน") */
function listUse_(I, T, docs) {
  const U = { vid: {}, vname: {}, cat: {}, fund: {}, reason: {} };
  const inc = function (o, k) { k = normKey_(k); if (k) o[k] = (o[k] || 0) + 1; };
  I.items.forEach(function (it) { if (it.vendor) U.vid[it.vendor] = (U.vid[it.vendor] || 0) + 1; inc(U.cat, it.cat); });
  T.tx.forEach(function (t) {
    if (t.qty > 0 && !t.loan) inc(U.vname, t.ft);
    inc(U.fund, t.fund); inc(U.reason, t.reason);
  });
  (docs || []).forEach(function (d) {
    if (d.status === 'ยกเลิก') return;
    if (d.type === 'N' || d.type === 'Q') inc(U.vname, d.ft);   // ใบรับ (R) นับจากทะเบียนแล้ว
    if (d.type === 'N') inc(U.fund, d.fund);
  });
  return U;
}
/* รายการทั้งหมด (รวมที่ซ่อน) พร้อมจำนวนที่ใช้ */
function lists_(I, T, docs, own) {
  I = I || itemsData_(); T = T || txData_(); docs = docs || docsData_();
  const U = listUse_(I, T, docs), h = listHide_();
  const vs = vendorSheet_(false), vendor = tabRows_(vs, VENDOR_NC).filter(function (v) { return v.id; }).map(function (v) {
    return { id: v.id, name: v.name || v.id, n: (U.vid[v.id] || 0) + (U.vname[normKey_(v.name)] || 0), hide: isHidden_(h, 'vendor', v.id) };
  });
  const cm = {}, cat = [];
  const addCat = function (name, inTab) {
    name = cleanName_(name); if (!name) return;
    const k = normKey_(name);
    if (cm[k]) { if (inTab) cm[k].tab = true; return; }
    cat.push(cm[k] = { name: name, n: U.cat[k] || 0, hide: isHidden_(h, 'cat', name), tab: !!inTab });
  };
  catSheets_().forEach(function (s) { tabRows_(s, CAT_NC).forEach(function (r) { addCat(r.name, true); }); });
  I.items.forEach(function (it) { addCat(it.cat, false); });
  cat.sort(function (a, b) { return ENG_catNo(a.name) - ENG_catNo(b.name) || a.name.localeCompare(b.name); });
  const fs = fundSheet_(false);
  let fund;
  if (fs) fund = tabRows_(fs, FUND_NC).filter(function (r) { return r.name; }).map(function (r) { return { id: r.id, name: r.name, n: U.fund[normKey_(r.name)] || 0, hide: isHidden_(h, 'fund', r.name) }; });
  else fund = (settings_().funds || []).map(function (f) { return { id: '', name: f, n: U.fund[normKey_(f)] || 0, hide: isHidden_(h, 'fund', f) }; });
  const more = {}; LIST_MORE.forEach(function (k) { more[k] = moreList_(k, I, own || [], h); });
  return Object.assign(more, { vendor: vendor, cat: cat, fund: fund, tabs: { vendor: vs ? vs.getName() : '', fund: fs ? fs.getName() : '', cat: catSheets_().map(function (s) { return s.getName(); }) } });
}
/* เอกสารที่ผู้ใช้คนนี้เห็นได้ (กติกาเดียวกับ bootstrap) */
function ownDocs_(docs, s) { return can_(s, 'issue') || can_(s, 'approve') ? docs : docs.filter(function (d) { return d.type !== 'I' || d.createdBy === s.name || d.requester === s.name; }); }
function listsOut_(extra, s) {
  const I = itemsData_(), T = txData_(), docs = docsData_();
  const st = settings_();
  return Object.assign({ lists: lists_(I, T, docs, ownDocs_(docs, s)), vendors: vendorsData_(), reasons: st.reasons, reasonCat: reasonCatalog_(T) }, extra || {});
}
function listKind_(k) { k = str_(k); if (!Object.prototype.hasOwnProperty.call(LIST_TITLE, k)) throw err_('ไม่รู้จักรายการ: ' + k); return k; }
function canAddList_(s, kind) {
  if (can_(s, 'settings')) return true;
  if (kind === 'cat') return can_(s, 'item.edit');
  if (kind === 'vendor') return can_(s, 'item.edit') || can_(s, 'receive');
  if (kind === 'fund') return can_(s, 'receive');
  if (LIST_ITEM.indexOf(kind) >= 0 || kind === 'price') return can_(s, 'item.edit');
  return ['receive', 'issue', 'loan', 'dispose'].some(function (p) { return can_(s, p); });
}
function cleanListName_(v) {
  const n = cleanName_(v);
  if (!n) throw err_('กรุณาพิมพ์ชื่อ');
  if (n.length > 120) throw err_('ชื่อยาวเกิน 120 ตัวอักษร');
  if (/^[=+@]/.test(n)) throw err_('ชื่อห้ามขึ้นต้นด้วย = + @');
  return n;
}
/* ---------------------------------------------------------------------
 * WEB.8 — รายการให้เลือกเพิ่ม 8 ชุด: ขนาดบรรจุ • หน่วยนับ • ที่เก็บ • ราคาต่อหน่วย • หน่วยงาน/งาน • ตำแหน่ง • เพื่อใช้ในงาน • หน่วยงานที่ยืม
 * • รายการที่แสดง = ที่บันทึกไว้ + ค่าที่เคยใช้จริง (ลบค่าที่ใช้แล้ว = ซ่อน)
 * • ขนาดบรรจุ / หน่วยนับ เก็บในแท็บ Description / Unit • ชุดอื่นเก็บในไฟล์ข้อมูลระบบเว็บ (ไม่เพิ่มคอลัมน์ในชีต)
 * • แก้ชื่อ ขนาดบรรจุ / หน่วยนับ / ที่เก็บ = แก้ในทะเบียนยาให้ด้วย • ชุดอื่นแก้เฉพาะรายการ (ราคายาและเอกสารเดิมไม่เปลี่ยน)
 * --------------------------------------------------------------------- */
const LIST_MORE = ['desc', 'unit', 'loc', 'price', 'dept', 'pos', 'purpose', 'party'];
const LIST_TAB = { unit: { tabs: ['Unit', 'Units', 'หน่วยนับ'], head: ['Unit ID', 'Unit'] }, desc: { tabs: ['Description', 'ขนาดบรรจุ'], head: ['Description ID', 'Description'] } };
const LIST_ITEM = ['desc', 'unit', 'loc'];
function isMore_(kind) { return LIST_MORE.indexOf(kind) >= 0; }
function moreName_(kind, v) {
  if (kind !== 'price') return cleanListName_(v);
  const n = Number(str_(v).replace(/บาท|[,\s฿]/g, ''));
  if (!isFinite(n) || n <= 0 || n > 9999999) throw err_('ราคาต้องเป็นตัวเลขที่มากกว่า 0');
  return String(ENG_r(n, 4));
}
function moreTab_(kind, create) {
  const t = LIST_TAB[kind]; let s = findSheet_(t.tabs);
  if (!s && create) { s = ss_().insertSheet(t.tabs[0]); s.getRange(1, 1, 1, 2).setValues([t.head]); hideRef_(s); }
  return s;
}
function moreRows_(kind) {
  const s = moreTab_(kind, false); if (!s || s.getLastRow() < 2) return [];
  const c = hdr_(s).n >= 2 ? 2 : 1;
  return s.getRange(2, c, s.getLastRow() - 1, 1).getValues().map(function (r, i) { return { name: isDate_(r[0]) ? '' : cleanName_(r[0]), _r: i + 2, _c: c }; }).filter(function (r) { return r.name; });
}
function moreWeb_(kind) {
  const st = settings_(), a = kind === 'dept' ? st.depts : (st.pickLists || {})[kind];
  return (Array.isArray(a) ? a : []).map(cleanName_).filter(function (x) { return x; });
}
function putMoreWeb_(kind, arr) {
  if (kind === 'dept') return putSetting_('depts', arr);
  const P = Object.assign({}, settings_().pickLists || {}); P[kind] = arr; putSetting_('pickLists', P);
}
function moreSaved_(kind) { return LIST_TAB[kind] ? moreRows_(kind).map(function (r) { return r.name; }) : moreWeb_(kind); }
/* ค่าที่ใช้จริง: { คีย์: { name, n } } */
function moreUse_(kind, I, docs) {
  const m = {}, add = function (v) { v = cleanName_(v); const k = normKey_(v); if (k && v.length <= 120) (m[k] = m[k] || { name: v, n: 0 }).n++; };
  if (kind === 'price') I.items.forEach(function (it) { if (it.price > 0) add(String(ENG_r(it.price, 4))); });
  else if (LIST_ITEM.indexOf(kind) >= 0) I.items.forEach(function (it) { add(it[kind]); });
  else {
    (docs || []).forEach(function (d) {
      if (d.status === 'ยกเลิก') return;
      if (kind === 'party') { if (d.type === 'L') add(d.ft); }
      else if (kind === 'purpose') { if (d.type !== 'D') add(d.purpose); }
      else add(kind === 'pos' ? d.reqPos : d.dept);
    });
    const pp = settings_().people;
    if (kind === 'pos' && Array.isArray(pp)) pp.forEach(function (x) { if (!x.hidden) add(x.pos); });
  }
  return m;
}
function moreList_(kind, I, docs, h) {
  const U = moreUse_(kind, I, docs), seen = {}, out = [];
  const push = function (name) { const k = normKey_(name); if (!k || seen[k]) return; seen[k] = 1; out.push({ name: name, n: U[k] ? U[k].n : 0, hide: isHidden_(h, kind, name) }); };
  moreSaved_(kind).forEach(push);
  Object.keys(U).forEach(function (k) { push(U[k].name); });
  return out.sort(kind === 'price' ? function (a, b) { return Number(a.name) - Number(b.name); } : function (a, b) { return a.name.localeCompare(b.name, 'th'); });
}
function moreAdd_(kind, name) {
  const k = normKey_(name), have = moreSaved_(kind).filter(function (x) { return normKey_(x) === k; })[0], hid = isHidden_(listHide_(), kind, name);
  if (hid) putHide_(kind, name, false);
  if (have) return { added: hid, name: have, shown: hid };
  if (LIST_TAB[kind]) { moreTab_(kind, true); if (!ensureMaster_(LIST_TAB[kind].tabs, name)) throw err_('บันทึกลงแท็บ ' + LIST_TAB[kind].tabs[0] + ' ไม่สำเร็จ กรุณาลองใหม่'); }
  else putMoreWeb_(kind, moreWeb_(kind).concat([name]));
  return { added: true, name: name };
}
/* แก้ค่าในทะเบียนยา เขียนเฉพาะช่องที่ตรงกัน (ช่องอื่นในคอลัมน์ไม่ถูกแตะ) */
function moreItems_(kind, key, name) {
  const I = itemsData_(), cc = I.H.c(ITEM_COLS[kind]), kk = normKey_(key); let n = 0;
  if (!cc || !I.rawCount) return 0;
  const rng = I.sh.getRange(2, cc, I.rawCount, 1), v = rng.getValues(), f = rng.getFormulas();
  v.forEach(function (r, i) { if (!f[i][0] && normKey_(r[0]) === kk) { I.sh.getRange(i + 2, cc).setValue(val_(name)); n++; } });
  if (n) _wrote = true;
  return n;
}
function moreEdit_(kind, key, name, s) {
  const kk = normKey_(key), k = normKey_(name), same = kk === k, used = moreUse_(kind, itemsData_(), docsData_())[kk];
  let mode = 'renamed', hit = 0, n = 0;
  if (LIST_TAB[kind]) {
    const sh = moreTab_(kind, false), rows = moreRows_(kind), mine = rows.filter(function (r) { return normKey_(r.name) === kk; }), dup = !same && rows.some(function (r) { return normKey_(r.name) === k; });
    hit = mine.length;
    if (!hit && !used) throw err_('ไม่พบ "' + key + '"');
    if (dup) mode = 'merged'; else if (hit) sh.getRange(mine[0]._r, mine[0]._c).setValue(val_(name));
    mine.slice(dup ? 0 : 1).reverse().forEach(function (r) { sh.deleteRow(r._r); });
    if (hit) _wrote = true;
    if (!hit && !dup) { moreTab_(kind, true); ensureMaster_(LIST_TAB[kind].tabs, name); }
  } else {
    const a = moreWeb_(kind), at = a.map(normKey_).indexOf(kk), b = a.filter(function (x) { return normKey_(x) !== kk; });
    hit = a.length - b.length;
    if (!hit && !used) throw err_('ไม่พบ "' + key + '"');
    if (!same && b.some(function (x) { return normKey_(x) === k; })) mode = 'merged'; else b.splice(at < 0 ? b.length : at, 0, name);
    putMoreWeb_(kind, b);
  }
  if (LIST_ITEM.indexOf(kind) >= 0) n = moreItems_(kind, key, name);
  if (!same) { putHide_(kind, key, LIST_ITEM.indexOf(kind) < 0 && !!used); putHide_(kind, name, false); }
  log_(s.name, 'list.edit', { kind: kind, from: key, to: name, mode: mode, items: n });
  return { mode: mode, items: n, name: name };
}
function moreDel_(kind, key, I, docs) {
  const kk = normKey_(key), u = moreUse_(kind, I, docs)[kk];
  if (u) { putHide_(kind, key, true); return { mode: 'hidden', uses: u.n }; }
  if (LIST_TAB[kind]) { const sh = moreTab_(kind, false); moreRows_(kind).filter(function (r) { return normKey_(r.name) === kk; }).reverse().forEach(function (r) { sh.deleteRow(r._r); _wrote = true; }); }
  else putMoreWeb_(kind, moreWeb_(kind).filter(function (x) { return normKey_(x) !== kk; }));
  putHide_(kind, key, false);
  return { mode: 'deleted', uses: 0 };
}
/* เติมหน่วยนับ (และขนาดบรรจุ) ให้ยาที่ยังว่าง ทีละหลายรายการ — ไม่ทับค่าที่มีอยู่แล้ว */
API.itemUnits = {
  perm: 'item.edit', lock: true,
  run: function (p, s) {
    const I = itemsData_(), cu = I.H.c(ITEM_COLS.unit), M = {}; let n = 0;
    if (!cu) throw err_('ไม่พบคอลัมน์ Unit ในแท็บ Items');
    I.items.forEach(function (it) { M[it.id] = it; });
    const rows = (p.rows || []).slice(0, 500).map(function (r) { return { it: M[str_(r.id)], unit: cleanName_(r.unit) }; }).filter(function (r) { return r.it && r.unit; });
    rows.forEach(function (r) { cleanListName_(r.unit); });
    const seen = {}, done = [];
    rows.forEach(function (r) {
      if (r.it.unit || seen[r.it.id]) return;
      seen[r.it.id] = 1; I.sh.getRange(r.it._r, cu).setValue(val_(r.unit)); _wrote = true; n++; done.push(r.it.id);
    });
    const um = {}; rows.forEach(function (r) { um[r.unit] = 1; });
    Object.keys(um).forEach(function (u) { const have = moreSaved_('unit').some(function (x) { return normKey_(x) === normKey_(u); }); if (!have) moreAdd_('unit', u); });
    if (n) log_(s.name, 'item.units', { n: n, ids: done.slice(0, 50) });
    return { n: n, skip: (p.rows || []).length - n };
  }
};
/* เพิ่ม 1 ค่า (ภายในล็อก) — คืน { added, name, id } • มีอยู่แล้วแต่ซ่อน = แสดงกลับ */
function listAddOne_(kind, name, io) {
  name = moreName_(kind, name);
  if (isMore_(kind)) return moreAdd_(kind, name);
  const k = normKey_(name);
  if (kind === 'rin' || kind === 'rout') return { added: rememberReason_(kind === 'rin' ? 'in' : 'out', name), name: name };
  if (kind === 'vendor') {
    const s = vendorSheet_(true), rows = tabRows_(s, VENDOR_NC), ex = rows.filter(function (r) { return normKey_(r.name) === k; })[0];
    if (ex) { if (isHidden_(listHide_(), 'vendor', ex.id)) { putHide_('vendor', ex.id, false); return { added: true, name: ex.name, id: ex.id, shown: true }; } return { added: false, name: ex.name, id: ex.id }; }
    const H = hdr_(s), nc = nameCol_(H, VENDOR_NC), row = new Array(Math.max(H.n, nc, 2)).fill(''), id = listId_();
    row[0] = id; row[nc - 1] = name;
    appendRows_(s, 1, [row]);
    return { added: true, name: name, id: id };
  }
  if (kind === 'fund') {
    const s = fundSheet_(true), rows = tabRows_(s, FUND_NC), ex = rows.filter(function (r) { return normKey_(r.name) === k; })[0];
    if (ex) { if (isHidden_(listHide_(), 'fund', ex.name)) { putHide_('fund', ex.name, false); return { added: true, name: ex.name, shown: true }; } return { added: false, name: ex.name }; }
    const H = hdr_(s), nc = nameCol_(H, FUND_NC), row = new Array(Math.max(H.n, nc, 2)).fill('');
    row[0] = listId_(); row[nc - 1] = name;
    appendRows_(s, 1, [row]);
    return { added: true, name: name };
  }
  // หมวด
  const tabs = catSheets_();
  const exists = tabs.some(function (s) { return tabRows_(s, CAT_NC).some(function (r) { return normKey_(r.name) === k; }); });
  if (isHidden_(listHide_(), 'cat', name)) { putHide_('cat', name, false); if (exists) return { added: true, name: name, shown: true }; }
  if (exists) return { added: false, name: name };
  if (!tabs.length) { const s = ss_().insertSheet('category'); s.getRange(1, 1, 1, 2).setValues(vals_([['Category ID', 'category']])); }
  ensureMaster_(['category'], name); ensureMaster_(['Categories'], name);
  return { added: true, name: name };
}
API.listAdd = {
  lock: true,
  run: function (p, s) {
    const kind = listKind_(p.kind);
    if (!canAddList_(s, kind)) throw err_('ไม่มีสิทธิ์เพิ่ม' + LIST_TITLE[kind]);
    const r = listAddOne_(kind, p.name);
    if (r.added) log_(s.name, 'list.add', { kind: kind, name: r.name });
    return listsOut_(r, s);
  }
};
API.listAddMany = {
  perm: 'settings', lock: true,
  run: function (p, s) {
    const kind = listKind_(p.kind);
    const names = (p.names || []).slice(0, 300);
    let n = 0;
    names.forEach(function (x) { try { if (listAddOne_(kind, x).added) n++; } catch (e) { } });
    log_(s.name, 'list.addMany', { kind: kind, n: n });
    return listsOut_({ n: n }, s);
  }
};
/* แก้ชื่อ: key = รหัส (ผู้ขาย) หรือชื่อเดิม • ชื่อใหม่ซ้ำกับที่มีอยู่ = รวมเข้าด้วยกัน (หมวด / แหล่งงบ / เหตุผล) */
API.listEdit = {
  perm: 'settings', lock: true,
  run: function (p, s) {
    const kind = listKind_(p.kind), key = str_(p.key), name = moreName_(kind, p.name), k = normKey_(name);
    if (!key) throw err_('ไม่พบรายการที่จะแก้');
    if (isMore_(kind)) return listsOut_(moreEdit_(kind, key, name, s), s);
    let mode = 'renamed';
    if (kind === 'vendor') {
      const sh = vendorSheet_(false), rows = tabRows_(sh, VENDOR_NC), row = rows.filter(function (r) { return r.id === key; })[0];
      if (!row) throw err_('ไม่พบผู้ขายรหัส ' + key + ' ในแท็บ ' + (sh ? sh.getName() : 'Vendors'));
      const dup = rows.filter(function (r) { return r.id !== key && normKey_(r.name) === k; })[0];
      if (dup) throw err_('มีชื่อ "' + dup.name + '" อยู่แล้ว (รหัส ' + dup.id + ') — ถ้าซ้ำกัน ให้ลบหรือซ่อนรายการนี้แทน');
      sh.getRange(row._r, row._c).setValue(val_(name)); _wrote = true;
    } else if (kind === 'fund') {
      const sh = fundSheet_(true), rows = tabRows_(sh, FUND_NC), row = rows.filter(function (r) { return normKey_(r.name) === normKey_(key); })[0];
      if (!row) throw err_('ไม่พบ "' + key + '" ในแท็บ ' + sh.getName());
      const dup = rows.filter(function (r) { return r._r !== row._r && normKey_(r.name) === k; })[0];
      if (dup) { sh.deleteRow(row._r); mode = 'merged'; }
      else { sh.getRange(row._r, row._c).setValue(val_(name)); }
      _wrote = true;
      if (isHidden_(listHide_(), 'fund', key)) { putHide_('fund', key, false); if (!dup) putHide_('fund', name, true); }
    } else if (kind === 'cat') {
      const tabs = catSheets_();
      let hit = 0;
      tabs.forEach(function (sh) {
        const rows = tabRows_(sh, CAT_NC), row = rows.filter(function (r) { return normKey_(r.name) === normKey_(key); })[0];
        if (!row) return;
        hit++;
        const dup = rows.filter(function (r) { return r._r !== row._r && normKey_(r.name) === k; })[0];
        if (dup) { sh.deleteRow(row._r); mode = 'merged'; } else sh.getRange(row._r, row._c).setValue(val_(name));
        _wrote = true;
      });
      const I = itemsData_(), cc = I.H.c('category');
      let n = 0;
      if (cc && I.items.length) {
        const rng = I.sh.getRange(2, cc, I.rawCount, 1), v = rng.getValues(), f = rng.getFormulas();
        v.forEach(function (r, i) { if (!f[i][0] && normKey_(r[0]) === normKey_(key)) { r[0] = name; n++; } });
        if (n) {
          if (f.some(function (x) { return x[0]; })) v.forEach(function (r, i) { if (!f[i][0] && normKey_(r[0]) === k) I.sh.getRange(i + 2, cc).setValue(val_(name)); });
          else rng.setValues(vals_(v));
          _wrote = true;
        }
      }
      if (!hit && !n) throw err_('ไม่พบหมวด "' + key + '"');
      if (!hit && !tabs.some(function (sh) { return tabRows_(sh, CAT_NC).some(function (r) { return normKey_(r.name) === k; }); })) { ensureMaster_(['category'], name); ensureMaster_(['Categories'], name); }
      if (isHidden_(listHide_(), 'cat', key)) putHide_('cat', key, false);
      log_(s.name, 'list.edit', { kind: kind, from: key, to: name, mode: mode, items: n });
      return listsOut_({ mode: mode, items: n, name: name }, s);
    } else {
      const io = kind === 'rin' ? 'in' : 'out';
      const R = JSON.parse(JSON.stringify(settings_().reasons || {})), L = R[io] || [];
      const i = L.map(normKey_).indexOf(normKey_(key));
      if (i < 0) throw err_('ไม่พบเหตุผล "' + key + '"');
      const j = L.map(normKey_).indexOf(k);
      if (j >= 0 && j !== i) { L.splice(i, 1); mode = 'merged'; } else L[i] = name;
      R[io] = L; putSetting_('reasons', R);
      if (mode !== 'merged') renameReasonTab_(key, name, io);
    }
    log_(s.name, 'list.edit', { kind: kind, from: key, to: name, mode: mode });
    return listsOut_({ mode: mode, name: name }, s);
  }
};
/* เหตุผลที่ยังไม่มีแถวใดใช้: แก้ชื่อในแท็บ receive-pay เลย (คีย์เดิม) • ใช้แล้ว: เพิ่มแถวใหม่ให้ชื่อใหม่ (ประวัติเดิมคงชื่อเดิม) */
function renameReasonTab_(oldName, name, io) {
  try {
    const T = txData_(), used = T.tx.some(function (t) { return normKey_(t.reason) === normKey_(oldName); });
    const s = reasonSheet_();
    if (!used && s && s.getLastRow() > 1) {
      const H = hdr_(s), nc = H.c('receive-pay-name') || H.c('Name') || H.c('ชื่อ') || 2;
      const v = s.getRange(2, nc, s.getLastRow() - 1, 1).getValues();
      for (let i = 0; i < v.length; i++) if (normKey_(v[i][0]) === normKey_(oldName)) {
        s.getRange(i + 2, nc).setValue(val_(name)); _wrote = true;
        const st = settings_().reasonKeys || {}; if (st[oldName]) { st[name] = st[oldName]; delete st[oldName]; putSetting_('reasonKeys', st); }
        return;
      }
    }
    reasonKeyFor_(name, io === 'in' ? 'รับ' : 'จ่าย', { reasonKeys: reasonKeys_({}) });
  } catch (e) { }
}
/* ลบ: ยังไม่มีรายการใดใช้ → ลบแถวออกจากแท็บของ AppSheet • ใช้แล้ว → ซ่อนจากรายการให้เลือก */
API.listDel = {
  perm: 'settings', lock: true,
  run: function (p, s) {
    const kind = listKind_(p.kind), key = str_(p.key);
    if (!key) throw err_('ไม่พบรายการที่จะลบ');
    const I = itemsData_(), T = txData_(), docs = docsData_(), U = listUse_(I, T, docs);
    let mode = 'deleted', uses = 0;
    if (isMore_(kind)) { const r = moreDel_(kind, key, I, docs); mode = r.mode; uses = r.uses; }
    else if (kind === 'vendor') {
      const sh = vendorSheet_(false), row = tabRows_(sh, VENDOR_NC).filter(function (r) { return r.id === key; })[0];
      if (!row) throw err_('ไม่พบผู้ขายรหัส ' + key);
      uses = (U.vid[key] || 0) + (U.vname[normKey_(row.name)] || 0);
      if (uses) { putHide_('vendor', key, true); mode = 'hidden'; } else { sh.deleteRow(row._r); _wrote = true; putHide_('vendor', key, false); }
    } else if (kind === 'fund') {
      uses = U.fund[normKey_(key)] || 0;
      const sh = fundSheet_(false), row = sh ? tabRows_(sh, FUND_NC).filter(function (r) { return normKey_(r.name) === normKey_(key); })[0] : null;
      if (uses || !row) { putHide_('fund', key, true); mode = 'hidden'; } else { sh.deleteRow(row._r); _wrote = true; putHide_('fund', key, false); }
    } else if (kind === 'cat') {
      uses = U.cat[normKey_(key)] || 0;
      if (uses) { putHide_('cat', key, true); mode = 'hidden'; }
      else {
        catSheets_().forEach(function (sh) { const row = tabRows_(sh, CAT_NC).filter(function (r) { return normKey_(r.name) === normKey_(key); })[0]; if (row) { sh.deleteRow(row._r); _wrote = true; } });
        putHide_('cat', key, false);
      }
    } else {
      const io = kind === 'rin' ? 'in' : 'out';
      const R = JSON.parse(JSON.stringify(settings_().reasons || {})), L = R[io] || [];
      const i = L.map(normKey_).indexOf(normKey_(key));
      if (i < 0) throw err_('ไม่พบเหตุผล "' + key + '"');
      if (L.length < 2) throw err_('ต้องมี' + LIST_TITLE[kind] + 'อย่างน้อย 1 รายการ');
      L.splice(i, 1); R[io] = L; putSetting_('reasons', R);
      uses = U.reason[normKey_(key)] || 0;
      mode = 'hidden';
      if (!uses) {
        const sh = reasonSheet_();
        if (sh && sh.getLastRow() > 1) {
          const H = hdr_(sh), nc = H.c('receive-pay-name') || H.c('Name') || 2, v = sh.getRange(2, nc, sh.getLastRow() - 1, 1).getValues();
          for (let r = v.length - 1; r >= 0; r--) if (normKey_(v[r][0]) === normKey_(key)) { sh.deleteRow(r + 2); _wrote = true; mode = 'deleted'; }
        }
      }
    }
    log_(s.name, 'list.del', { kind: kind, key: key, mode: mode, uses: uses });
    return listsOut_({ mode: mode, uses: uses }, s);
  }
};
API.listShow = {
  perm: 'settings', lock: true,
  run: function (p, s) {
    const kind = listKind_(p.kind);
    if (['vendor', 'cat', 'fund'].concat(LIST_MORE).indexOf(kind) < 0) throw err_('รายการนี้ไม่มีการซ่อน');
    putHide_(kind, str_(p.key), false);
    log_(s.name, 'list.show', { kind: kind, key: str_(p.key) });
    return listsOut_({}, s);
  }
};
/* เหตุผล: เลื่อนเป็นรายการแรก (ค่าเริ่มต้นในฟอร์ม) */
API.listDefault = {
  perm: 'settings', lock: true,
  run: function (p, s) {
    const kind = listKind_(p.kind); if (kind !== 'rin' && kind !== 'rout') throw err_('ตั้งค่าเริ่มต้นได้เฉพาะเหตุผลรับ-จ่าย');
    const io = kind === 'rin' ? 'in' : 'out', R = JSON.parse(JSON.stringify(settings_().reasons || {})), L = R[io] || [];
    const i = L.map(normKey_).indexOf(normKey_(p.key)); if (i < 0) throw err_('ไม่พบเหตุผล "' + str_(p.key) + '"');
    L.unshift(L.splice(i, 1)[0]); R[io] = L; putSetting_('reasons', R);
    log_(s.name, 'list.default', { kind: kind, key: str_(p.key) });
    return listsOut_({}, s);
  }
};
/* ดึงค่าเก่า: ค่าที่เคยพิมพ์ไว้ในทะเบียนยา / ทะเบียนรับ-จ่าย / เอกสาร ที่ยังไม่อยู่ในรายการ */
API.listHarvest = {
  perm: 'settings',
  run: function (p) {
    const kind = listKind_(p.kind); if (isMore_(kind)) return [];   // ชุดใหม่รวมค่าเดิมให้เอง
    const I = itemsData_(), T = txData_(), docs = docsData_(), L = lists_(I, T, docs), st = settings_();
    const have = {}, cand = {}, order = [];
    const mark = function (n) { const k = normKey_(n); if (k) have[k] = 1; };
    const add = function (n, src) {
      n = cleanName_(n); const k = normKey_(n);
      if (!k || have[k] || n.length > 120 || /^[=+@]/.test(n)) return;
      if (!cand[k]) { cand[k] = { name: n, n: 0, src: {} }; order.push(k); }
      cand[k].n++; cand[k].src[src] = 1;
    };
    if (kind === 'vendor') {
      L.vendor.forEach(function (v) { mark(v.name); });
      ['ยอดยกมา', '-', 'ยกมา'].forEach(mark);
      T.tx.forEach(function (t) { if (t.qty > 0 && !t.loan && !/ยอดยกมา|ปรับปรุงยอด/.test(t.reason)) add(t.ft, 'ทะเบียนรับ-จ่าย'); });
      docs.forEach(function (d) { if (d.status !== 'ยกเลิก' && (d.type === 'R' || d.type === 'N' || d.type === 'Q')) add(d.ft, 'เอกสาร'); });
      add(st.supplier, 'ตั้งค่า');
    } else if (kind === 'cat') {
      L.cat.forEach(function (c) { if (c.tab) mark(c.name); });
      I.items.forEach(function (it) { add(it.cat, 'ทะเบียนยา'); });
      T.tx.forEach(function (t) { add(t.cat, 'ทะเบียนรับ-จ่าย'); });
    } else if (kind === 'fund') {
      L.fund.forEach(function (f) { if (f.id || !L.tabs.fund) mark(f.name); });
      (st.funds || []).forEach(function (f) { if (!L.tabs.fund) mark(f); });
      T.tx.forEach(function (t) { add(t.fund, 'ทะเบียนรับ-จ่าย'); });
      docs.forEach(function (d) { add(d.fund, 'เอกสาร'); });
      if (L.tabs.fund) (st.funds || []).forEach(function (f) { add(f, 'ตั้งค่าเดิม'); });
    } else {
      const io = kind === 'rin' ? 'in' : 'out';
      ((st.reasons || {})[io] || []).forEach(mark);
      reasonCatalog_(T).forEach(function (c) { if (c.io === io && !c.sys) { add(c.name, c.n ? 'ทะเบียนรับ-จ่าย' : 'แท็บ receive-pay'); if (c.n) cand[normKey_(c.name)] && (cand[normKey_(c.name)].n = c.n); } });
    }
    return order.map(function (k) { const c = cand[k]; return { name: c.name, n: c.n, src: Object.keys(c.src).join(' • ') }; })
      .sort(function (a, b) { return b.n - a.n || a.name.localeCompare(b.name); }).slice(0, 300);
  }
};
API.lists = { run: function (p, s) { return listsOut_({}, s); } };
/* 9.8 รูปแนบของเอกสาร: { b64 } = รูปใหม่ • { path } = รูปเดิมที่เคยแนบในเอกสารอื่น (ต้องเป็นไฟล์แนบของเอกสารในระบบเท่านั้น) */
function docFilesIn_(files, max, saveNew) {
  const out = []; let allow = null, i = 0;
  (files || []).forEach(function (f) {
    if (!f || out.length >= max) return;
    if (f.path) {
      if (!allow) { allow = {}; docsData_().forEach(function (d) { (d.files || []).forEach(function (x) { allow[x] = 1; }); }); }
      const p = str_(f.path);
      if (!allow[p]) throw err_('ไม่พบรูปเดิมที่เลือกในเอกสารของระบบ — เลือกรูปใหม่อีกครั้ง');
      if (out.indexOf(p) < 0) out.push(p);
      return;
    }
    if (f.b64) { const x = saveNew(f, i++); if (x) out.push(x); }
  });
  return out;
}

/* =====================================================================
 * 🔄 อัปเดตรุ่นจาก GitHub — งานจริงอยู่ในไฟล์ Update (ไฟล์ที่ไม่มี Update ใช้งานอื่นได้ตามปกติ)
 * ===================================================================== */
function upNeed_() { if (typeof UP_status_ !== 'function') throw err_('ไฟล์ของหน่วยงานนี้ยังไม่มีตัวอัปเดต (ไฟล์ Update)'); }
function upBrief_() { try { upNeed_(); const s = UP_status_(); return { ver: VERSION, ch: s.ch, skip: s.skip, err: s.err && s.err.off ? s.err : null }; } catch (e) { return null; } }
API.upStatus = { perm: 'settings', run: function () { upNeed_(); return UP_status_(); } };
API.upCheck = { perm: 'settings', run: function () { upNeed_(); return UP_check_(); } };
API.upStep = { perm: 'settings', run: function (p, s) { upNeed_(); return UP_step_(s.name, !!p.first); } };
API.upBack = { perm: 'settings', run: function (p, s) { upNeed_(); return UP_back_(s.name, p.to === 'prev' ? 'prev' : 'base'); } };
