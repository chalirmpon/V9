/* คลังยาอัจฉริยะ V9 — service worker ของหน้าเปิดระบบ (sw 1.1.0)
 * งานเดียว: ตอบ site.webmanifest?api=…&t=… เป็น manifest ของหน่วยงานนั้น เพื่อให้ติดตั้งแยกแอปต่อหน่วยงานได้
 * คำขออื่นทั้งหมดผ่านไปที่เครือข่ายตามปกติ • ไม่เก็บแคช ไม่มีข้อมูลหรือลิงก์ของหน่วยงานใด
 * พัฒนาโดย นายเฉลิมพล ศรีนวลแสง นวก.สธ.ชพ. */
'use strict';
/* <SITEMF> ส่วนนี้ต้องเหมือนกันทุกตัวอักษรใน index.html และ sw.js (ชุดทดสอบตรวจให้) */
var V9MF = (function () {
  function normApi(u, dev) {
    u = String(u || '').trim().replace(/[?#].*$/, '');
    var m = /^https:\/\/script\.google\.com\/(macros|a\/macros\/[A-Za-z0-9.-]+)\/s\/([A-Za-z0-9_-]{20,})\/exec$/.exec(u);
    if (m) return 'https://script.google.com/' + m[1] + '/s/' + m[2] + '/exec';
    if (dev && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/[\w\/-]*exec$/.test(u)) return u;
    return '';
  }
  /* รหัสหน่วยงาน 8 หลักจากลิงก์ Web app (FNV-1a) ใช้เป็น id ของแอปและช่องเก็บข้อมูลในเครื่อง */
  function key(api) {
    var s = String(api || ''), h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return ('0000000' + h.toString(16)).slice(-8);
  }
  /* ชื่อหน่วยงานจากระบบ เช่น "โรงพยาบาลส่งเสริมสุขภาพตำบลตัวอย่าง" → เต็ม "รพ.สต.ตัวอย่าง" • สั้น "ตัวอย่าง" */
  function org(t) {
    t = String(t == null ? '' : t).replace(/[\u0000-\u001f<>"]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!t) return null;
    var full = t.replace(/^โรงพยาบาลส่งเสริมสุขภาพตำบล\s*/, 'รพ.สต.').slice(0, 60);
    var s = t.replace(/^(โรงพยาบาลส่งเสริมสุขภาพตำบล|รพ\.\s*สต\.?|สถานีอนามัย|ศูนย์สุขภาพชุมชน|โรงพยาบาล|รพ\.)\s*/, '')
      .replace(/\s+(อ\.|อำเภอ|จ\.|จังหวัด|ต\.|ตำบล)\s*\S.*$/, '').trim();
    return { full: full, short: (s || full).slice(0, 20) };
  }
  /* manifest ของหน่วยงาน: id และ start_url แยกตามลิงก์ Web app → ติดตั้งแยกแอปต่อหน่วยงาน */
  function manifest(root, api, title, dev) {
    var m = {
      name: 'คลังยาอัจฉริยะ V9', short_name: 'คลังยา V9',
      description: 'คลังยาอัจฉริยะ V9 — รับ-จ่ายยา สแกนบาร์โค้ดด้วยกล้องสด รายงานตามระเบียบพัสดุ',
      lang: 'th', id: root, start_url: root, scope: root, display: 'standalone', orientation: 'any',
      background_color: '#eef5f3', theme_color: '#0b463d',
      icons: [
        { src: root + 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: root + 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: root + 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
      ]
    };
    api = normApi(api, dev);
    if (!api) return m;
    m.id = root + '?site=' + key(api);
    m.start_url = root + '?api=' + encodeURIComponent(api);
    var o = org(title);
    if (o) {
      m.name = 'คลังยาอัจฉริยะ V9 ' + o.full;
      m.short_name = o.short + ' คลังยา';
      m.description = 'คลังยาอัจฉริยะ V9 ของ ' + o.full + ' — รับ-จ่ายยา สแกนบาร์โค้ดด้วยกล้องสด รายงานตามระเบียบพัสดุ';
    }
    return m;
  }
  return { normApi: normApi, key: key, org: org, manifest: manifest };
})();
/* </SITEMF> */
var ROOT = new URL('./', self.location.href).href;
var MF = new URL('site.webmanifest', ROOT).pathname;
var DEV = /^(localhost|127\.0\.0\.1)$/.test(self.location.hostname);
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  var u;
  try { u = new URL(e.request.url); } catch (x) { return; }
  if (u.origin !== self.location.origin || u.pathname !== MF) return;
  var m = V9MF.manifest(ROOT, u.searchParams.get('api'), u.searchParams.get('t'), DEV);
  e.respondWith(new Response(JSON.stringify(m), {
    headers: { 'Content-Type': 'application/manifest+json; charset=utf-8', 'Cache-Control': 'no-cache' }
  }));
});
