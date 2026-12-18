/**
 * SIGAP - Antarmuka web (SPA tanpa framework)
 * Tim Lagek Teko
 */
'use strict';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const e = escapeHTML;
const number = value => Number(value).toLocaleString('id-ID');
const shortDate = value => new Date(`${value}T12:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
const today = () => new Date().toLocaleDateString('en-CA');
const icons = {
  shield: '<path d="m12 3 7 3v6c0 5-7 9-7 9s-7-4-7-9V6z"/><path d="m9 12 2 2 4-5"/>',
  home: '<path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-7h6v7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  chart: '<path d="M4 4v16h16M7 14l4-5 4 3 5-7"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 3"/>',
  pin: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  camera: '<path d="M3 7h5l2-3h4l2 3h5v13H3z"/><circle cx="12" cy="13" r="4"/>',
  grid: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>',
  users: '<circle cx="9" cy="7" r="3"/><path d="M3 21v-4a6 6 0 0 1 12 0v4M16 4a3 3 0 0 1 0 6M21 21v-4a5 5 0 0 0-4-5"/>',
  settings: '<path d="m10 3-.7 3-2 .9L4.5 6l-2 3.5L5 11v2l-2.5 1.5 2 3.5 2.8-.9 2 .9.7 3h4l.7-3 2-.9 2.8.9 2-3.5L19 13v-2l2.5-1.5-2-3.5-2.8.9-2-.9L14 3z"/><circle cx="12" cy="12" r="3"/>',
  logout: '<path d="M10 4H4v16h6M8 12h13m-5-5 5 5-5 5"/>',
  bell: '<path d="M5 17h14l-2-4V9a5 5 0 0 0-10 0v4zM10 21h4"/>',
  down: '<path d="m7 10 5 5 5-5"/>',
  left: '<path d="m15 6-6 6 6 6"/>',
  right: '<path d="m9 6 6 6-6 6"/>',
  arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
  calendar: '<rect x="4" y="5" width="16" height="16" rx="1"/><path d="M8 3v5M16 3v5M4 11h16"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',
  inbox: '<path d="M4 4h16v16H4zM4 14h5l1 3h4l1-3h5M8 8h8"/>',
  locate: '<circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
  copy: '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 8V3H3v13h5"/>',
  file: '<path d="M5 3h9l5 5v13H5zM14 3v6h5M8 13h8M8 17h6"/>'
};
function icon(name, className = '') { return `<svg class="icon ${className}" viewBox="0 0 24 24" aria-hidden="true">${icons[name] || icons.file}</svg>`; }
function iconBox(name, teal = false) { return `<span class="icon-box${teal ? ' teal' : ''}">${icon(name)}</span>`; }
function badge(status) { return `<span class="badge ${e(status.replace(/\s/g, '-'))}">${e(status)}</span>`; }
function button(text, action, cls = 'secondary', attributes = '') { return `<button type="button" class="btn ${cls}" data-action="${action}" ${attributes}>${text}</button>`; }
function options(items, selected = '', placeholder = '') { return `${placeholder ? `<option value="">${e(placeholder)}</option>` : ''}${items.map(item => `<option value="${e(item)}" ${item === selected ? 'selected' : ''}>${e(item)}</option>`).join('')}`; }
function selectField(label, name, items, selected = '', placeholder = '') { return `<div class="field"><label for="${name}">${label}</label><select id="${name}" name="${name}">${options(items, selected, placeholder)}</select></div>`; }
function brand(admin = false) { return `<a class="brand" href="${admin ? '#/admin' : '#/'}" aria-label="SIGAP ${admin ? 'Dashboard' : 'Beranda'}"><span class="brand-mark">${icon('shield')}</span><span class="brand-text"><strong>SIGAP</strong><small>PUBLIC ACCOUNTABILITY</small></span></a>`; }

const API = 'api/index.php';
let csrfToken = '';
let auth = { loggedIn: false };
let loadError = '';
const emptyStore = () => ({ reports: [], cases: [], suggestions: [], feedback: [], recurrences: [], users: [], officers: [], profile: { name: '', email: '', phone: '', unit: '', region: '', photo: null }, notificationsRead: true, notifications: [], preferences: { newReport: true, deadline: true, completed: true }, demoReset: false });
let store = emptyStore();
let publicStats = { totalReports: 0, totalCases: 0, verifiedCases: 0, completionRate: 0, byCaseStatus: {}, categories: [], recurrences: [], processMetrics: {} };
async function loadPublicStats() { try { publicStats = await api('public/stats'); } catch {} }
async function api(route, { method = 'GET', body, params = {} } = {}) {
  const query = new URLSearchParams({ r: route, ...params });
  let response, text;
  try {
    response = await fetch(`${API}?${query}`, {
      method, credentials: 'same-origin', cache: 'no-store',
      headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined
    });
    text = await response.text();
  } catch { throw Object.assign(new Error('Tidak dapat terhubung ke server. Periksa koneksi internet Anda lalu coba lagi.'), { status: 0 }); }
  let data;
  try { data = JSON.parse(text); }
  catch { throw Object.assign(new Error('Server memberi respons yang tidak terbaca. Muat ulang halaman; jika berulang, periksa konfigurasi api/config.php.'), { status: response.status }); }
  if (!response.ok || data.ok === false) throw Object.assign(new Error(data.error || 'Permintaan belum berhasil. Coba lagi.'), { status: response.status });
  return data;
}
async function loadAdmin() {
  const data = await api('admin/bootstrap');
  csrfToken = data.csrf;
  store = { ...emptyStore(), ...data };
}
async function refreshAdmin() {
  try { await loadAdmin(); loadError = ''; }
  catch (err) { if (err.status === 401) { auth = { loggedIn: false }; csrfToken = ''; store = emptyStore(); } else loadError = err.message; }
}
let route = '/';
let routeQuery = new URLSearchParams();
let reportFilters = { category: '', status: '', region: '', month: '', query: '', page: 1 };
let officerFilters = { query: '', division: '', status: '', page: 1 };
let mapFilters = { region: 'Tebet', category: '', status: '' };
let settingsTab = 'Profil';
let chartRange = '1M';
let calendarOffset = 0;
let uploadPhotos = [];
let geoLocation = null;
let toastTimer;
let returnFocus;
let routeVersion = 0;
let uploadPending = 0;
let keyboardNavigation = false;
const publicLinks = [['/', 'Beranda', 'home'], ['/lapor', 'Lapor', 'plus'], ['/lacak', 'Lacak Tiket', 'search'], ['/transparansi', 'Transparansi', 'chart']];
const adminLinks = [['/admin', 'Dashboard', 'grid'], ['/admin/triage', 'Triage & Pengelompokan', 'inbox'], ['/admin/kasus', 'Kasus Utama', 'list'], ['/admin/laporan', 'Kelola Laporan', 'file'], ['/admin/peta', 'Peta Pengaduan', 'pin'], ['/admin/petugas', 'Kelola Petugas', 'users'], ['/admin/akses', 'Manajemen Akses', 'shield'], ['/admin/verifikasi', 'Verifikasi', 'check'], ['/admin/tugas', 'Tugas Saya', 'clock'], ['/admin/pengaturan', 'Pengaturan', 'settings']];
const CASE_STATUS_LABELS = ['Diterima', 'Ditelaah', 'Ditugaskan', 'Dalam tindakan', 'Menunggu verifikasi', 'Terverifikasi selesai', 'Dibuka kembali'];
const app = $('#app');
const dialog = $('#dialog');
function notify(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 4500);
}
function showDialog(title, content, footer = '', drawer = false, eyebrow = '') {
  returnFocus = document.activeElement;
  if (dialog.open) dialog.close();
  dialog.className = drawer ? 'drawer' : '';
  dialog.innerHTML = `<header class="dialog-header"><div>${eyebrow ? `<p class="eyebrow">${eyebrow}</p>` : ''}<h2 id="dialog-title">${title}</h2></div><button class="icon-btn" data-action="close-dialog" aria-label="Tutup dialog">${icon('close')}</button></header><div class="dialog-body">${content}</div>${footer ? `<footer class="dialog-actions">${footer}</footer>` : ''}`;
  dialog.showModal();
}
dialog.addEventListener('close', () => { if (returnFocus?.isConnected) returnFocus.focus(); });
dialog.addEventListener('click', event => { if (event.target === dialog) { const r = dialog.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close(); } });
function demoBar() { return `<div class="demo-bar">${icon('info')}<span>SIGAP · Sistem laporan, kasus utama, bukti tindakan, dan verifikasi. Data dashboard diambil dari basis data aplikasi.</span></div>`; }
function publicShell(content) {
  return `${demoBar()}<header class="public-header"><div class="wrap public-header-inner">${brand()}<nav class="public-nav" aria-label="Navigasi utama">${publicLinks.map(([url, label]) => `<a href="#${url}" ${route === url ? 'class="active" aria-current="page"' : ''}>${label}</a>`).join('')}</nav><a class="btn" href="#/lapor">${icon('plus')}Lapor Sekarang</a></div></header><main id="main" tabindex="-1" class="public-main">${content}</main><footer class="public-footer"><div class="wrap footer-inner"><span class="footer-name">SIGAP / LAYANAN PUBLIK</span><div class="footer-links"><button class="link-button" data-action="help">Pusat bantuan</button><a href="#/privasi">Kebijakan privasi</a><a href="#/login">Akses admin</a><span>© 2026 SIGAP</span></div></div></footer><nav class="bottom-nav" aria-label="Navigasi seluler">${publicLinks.map(([url, label, ico]) => `<a href="#${url}" ${route === url ? 'class="active" aria-current="page"' : ''}>${icon(ico)}<span>${label === 'Lacak Tiket' ? 'Lacak' : label}</span></a>`).join('')}</nav>`;
}
function roleLabel(role = store.profile.role) {
  return ({ admin: 'Administrator', triage: 'Admin Triage', officer: 'Petugas Pelaksana', verifier: 'Verifikator' })[role] || 'Pengguna';
}
function visibleAdminLinks() {
  const role = store.profile.role || 'admin';
  if (role === 'officer') return adminLinks.filter(([url]) => ['/admin/tugas', '/admin/pengaturan'].includes(url));
  if (role === 'verifier') return adminLinks.filter(([url]) => ['/admin/verifikasi', '/admin/kasus', '/admin/pengaturan'].includes(url));
  if (role === 'triage') return adminLinks.filter(([url]) => ['/admin', '/admin/triage', '/admin/kasus', '/admin/laporan', '/admin/peta', '/admin/pengaturan'].includes(url));
  return adminLinks.filter(([url]) => ['/admin', '/admin/triage', '/admin/kasus', '/admin/laporan', '/admin/peta', '/admin/petugas', '/admin/akses', '/admin/verifikasi', '/admin/pengaturan'].includes(url));
}
function adminShell(content) {
  const links = visibleAdminLinks();
  const title = links.find(([url]) => route === url)?.[1] || 'Ruang Kerja';
  return `<div class="admin-shell"><aside class="sidebar" aria-label="Ruang kerja SIGAP">${brand(true)}<button class="icon-btn close-sidebar" data-action="menu" aria-label="Tutup menu">${icon('close')}</button><p class="sidebar-label">RUANG KERJA</p><nav>${links.map(([url, label, ico]) => `<a href="#${url}" class="sidebar-link ${route === url ? 'active' : ''}" ${route === url ? 'aria-current="page"' : ''}>${icon(ico)}${label}</a>`).join('')}</nav><div class="sidebar-bottom"><a href="#/" class="sidebar-link">${icon('home')}Portal warga</a><button class="link-button sidebar-link full" data-action="logout">${icon('logout')}Keluar</button></div></aside><header class="admin-header"><button class="icon-btn admin-mobile-menu" aria-label="Buka menu admin" aria-expanded="false" data-action="menu">${icon('menu')}</button><div class="breadcrumbs"><span class="muted">SIGAP</span><span>/</span><strong>${e(title)}</strong></div><form id="global-search" class="admin-search search-field">${icon('search')}<input aria-label="Cari di SIGAP" name="query" class="input" placeholder="Cari di SIGAP…" maxlength="120"></form><div class="notification-wrap"><button class="icon-btn" data-action="notifications" aria-label="Notifikasi" aria-expanded="false">${icon('bell')}${!store.notificationsRead ? '<span class="notification-dot"></span>' : ''}</button><div id="notifications" hidden></div></div><button class="account-button" data-action="account" aria-label="Pengaturan profil ${e(store.profile.name)}"><img src="${profileImage()}" alt=""><span><strong>${e(store.profile.name)}</strong><small>${roleLabel()}</small></span>${icon('down')}</button></header>${demoBar()}<main class="admin-main" id="main" tabindex="-1">${content}</main></div>`;
}
function profileImage() { return e(store.profile.photo || 'assets/avatar.webp'); }
function heading(num, title, subtitle, action = '') { return `<div class="page-heading between"><div><p class="eyebrow">${num}</p><h1>${title}</h1><p>${subtitle}</p></div>${action}</div>`; }
function trackForm(id = 'track-form', value = '') { return `<form id="${id}" class="track-form"><label for="${id}-input" class="sr-only">ID tiket</label><input id="${id}-input" class="input" name="ticket" placeholder="Contoh: LPG-401" value="${e(value)}" required maxlength="30" autocomplete="off"><button class="btn" type="submit">Cari Tiket ${icon('arrow')}</button><p class="error" aria-live="polite"></p></form>`; }
function homePage() {
  const metrics = [['list', number(publicStats.totalReports), 'Laporan masuk'], ['grid', number(publicStats.totalCases), 'Kasus utama'], ['check', number(publicStats.verifiedCases), 'Terverifikasi selesai'], ['chart', `${number(publicStats.completionRate)}%`, 'Rasio verifikasi']];
  return `<div class="page"><section class="hero"><img class="hero-photo" src="assets/jakarta.webp" alt="Jalan perkotaan dan gedung di Jakarta" fetchpriority="high"><div class="wrap hero-inner"><p class="eyebrow">PORTAL WARGA / SIGAP</p><h1>Laporan Anda,<br>perubahan nyata.</h1><p>Laporkan masalah fasilitas publik dan pantau tindak lanjutnya.<br>Bersama, kita jaga kota tetap nyaman.</p><a class="btn teal" href="#/lapor">${icon('plus')}Lapor Sekarang</a><span class="hero-location">${icon('pin')}Jakarta Selatan, Indonesia</span></div></section><div class="wrap"><section class="card track-card" aria-label="Lacak laporan"><div class="row">${iconBox('search')}<div><h2>Lacak laporan Anda</h2><p>Tidak perlu login. Cukup masukkan ID tiket.</p></div></div>${trackForm()}</section><section class="impact"><div class="between"><div><p class="eyebrow">TRANSPARANSI PUBLIK</p><h2>Dampak yang bisa dilihat</h2><p>Ringkasan berdasarkan data kasus yang tercatat pada SIGAP.</p></div><span class="badge no-dot">Data sistem</span></div><div class="metrics">${metrics.map(([ico, value, label], i) => `<div class="card metric">${iconBox(ico, i === 1)}<div class="metric-line"><strong>${value}</strong><span>${label}</span></div></div>`).join('')}</div></section></div></div>`;
}
function mapMarkup(mode = 'location', reports = []) {
  const blocks = Array.from({ length: 11 }, (_, row) => Array.from({ length: 17 }, (_, col) => `<rect x="${col * 44}" y="${row * 32}" width="32" height="22" fill="${(row + col) % 5 === 0 ? '#d0e6d3' : '#e6eee8'}"/>`).join('')).join('');
  const markers = mode === 'location' ? `<span class="map-marker" style="left:52%;top:55%">${icon('pin')}</span><span class="map-label" style="left:58%;top:52%">Tebet</span>` : mode === 'hotspot' ? `<span class="map-label" style="left:44%;top:21%">Tebet</span><span class="map-label" style="left:18%;top:68%">Pancoran</span><span class="map-label" style="left:70%;top:17%">Setiabudi</span>${[[35, 50, '#c28a19'], [55, 55, '#c6515b'], [72, 35, '#148879'], [76, 72, '#c28a19']].map(([x, y, color]) => `<span class="hotspot" style="left:${x}%;top:${y}%;color:${color}"></span>`).join('')}` : reports.map(r => `<button class="map-marker ${e(r.status)}" style="left:${Number(r.x) || 50}%;top:${Number(r.y) || 50}%" data-action="map-detail" data-id="${e(r.id)}" aria-label="${e(r.id)} ${e(r.title)} ${e(r.status)}">${icon('pin')}</button>`).join('');
  return `<div class="map ${mode === 'reports' ? 'large' : ''}" data-zoom="1"><div class="map-scene"><svg class="map-base" viewBox="0 0 740 350" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="740" height="350" fill="#fff"/><g transform="rotate(-14 370 175)">${blocks}</g><path d="M430-40c-90 100 15 140-95 200s-15 140-120 240" stroke="#b5dbe6" stroke-width="53" fill="none"/><path d="m-50 232 290-64 172 34 380-152M185-40l80 160 20 270" stroke="white" stroke-width="17" fill="none"/><path d="m-50 232 290-64 172 34 380-152M185-40l80 160 20 270" stroke="#e6d2a8" stroke-width="5" fill="none"/></svg>${markers}</div><div class="map-controls"><button class="icon-btn" type="button" data-action="zoom-in" aria-label="Perbesar peta">${icon('plus')}</button><button class="icon-btn" type="button" data-action="zoom-out" aria-label="Perkecil peta">${icon('minus')}</button></div><span class="map-caption">Peta ilustrasi dari desain · bukan navigasi</span></div>`;
}
function reportPage() {
  return `<div class="wrap page">${heading('01 / PORTAL WARGA', 'Buat laporan baru', 'Lengkapi informasi berikut agar laporan Anda dapat ditindaklanjuti dengan cepat.')}<div class="form-layout"><form id="report-form" class="report-form"><section class="card form-body"><h2>Informasi laporan</h2><div class="form-fields"><div class="upload-section field"><span class="label">Foto bukti <span class="muted">(opsional)</span></span><label class="dropzone" for="report-photos">${icon('camera')}<strong>Klik atau seret foto ke sini</strong><small>JPG atau PNG · maks. 5 MB per file · hingga 3 foto</small><input id="report-photos" class="upload-input" type="file" accept="image/jpeg,image/png" multiple></label><div id="photo-previews" class="photo-previews"></div><span class="error" id="photo-error" role="status"></span></div><div class="form-rest"><fieldset class="category-field"><legend class="label">Kategori laporan</legend><div class="chip-group">${SIGAP.categories.map((cat, i) => `<label class="chip"><input type="radio" name="category" value="${e(cat)}" ${i === 0 ? 'checked' : ''}>${e(cat)}</label>`).join('')}</div></fieldset><div class="field"><label for="report-title">Judul laporan</label><input id="report-title" name="title" placeholder="Contoh: Lubang di Jalan Tebet Raya" minlength="8" maxlength="120" required></div><div class="field"><label for="report-description">Deskripsi</label><textarea id="report-description" name="description" placeholder="Jelaskan kondisi, titik lokasi, dan dampaknya bagi warga…" minlength="20" maxlength="2000" rows="4" required></textarea><small>Minimal 20 karakter. Sertakan informasi yang membantu petugas.</small></div><div class="switch-row"><div><strong>Lapor Anonim</strong><small>Nama Anda tidak akan ditampilkan pada laporan publik.</small></div><label class="switch"><input type="checkbox" name="anonymous" aria-label="Lapor anonim"><span class="switch-track"></span></label></div><p class="notice">Laporan akan disimpan pada sistem SIGAP untuk ditelaah admin triage. Jangan sertakan data pribadi yang tidak diperlukan.</p><p id="report-error" class="error" role="alert"></p><div class="form-actions"><button type="submit" class="btn">Kirim Laporan ${icon('arrow')}</button></div></div></div></section><aside class="form-location stack"><section class="card"><div class="card-head"><h2>Lokasi kejadian</h2><p>Sematkan lokasi agar petugas mudah menemukan titiknya.</p></div>${mapMarkup()}<div class="location-fields"><div class="field"><label for="report-address">Alamat kejadian</label><input id="report-address" name="address" placeholder="Nama jalan, nomor, atau patokan" minlength="5" maxlength="200" required></div>${selectField('Wilayah', 'region', SIGAP.regions, 'Tebet')}<button type="button" class="btn ghost full" data-action="geolocate">${icon('locate')}Gunakan lokasi saya</button><p id="location-status" class="muted" role="status">Titik peta adalah ilustrasi. Isi alamat kejadian yang sebenarnya.</p></div></section><section class="card tip">${iconBox('list')}<div><h3>Sebelum mengirim</h3><p>Pastikan lokasi dan foto sesuai. Hindari menyertakan data pribadi di deskripsi atau foto laporan.</p></div></section></aside></form></div></div>`;
}
function timeline(report) {
  const history = report.history?.length ? report.history : [{ title: 'Diterima', date: shortDate(report.date), note: 'Laporan tersedia dalam data demo.' }, { title: report.status, date: shortDate(report.date), note: 'Rincian waktu penanganan tidak disertakan dalam desain referensi.' }];
  return `<ol class="timeline">${history.map(item => `<li><span class="timeline-dot">${icon('check')}</span><strong>${e(item.title)}</strong><time>${e(item.date)}</time><p>${e(item.note)}</p></li>`).join('')}</ol>`;
}
function evidence(report) {
  const ev = report.evidence || {};
  const pair = [['before', 'Sebelum'], ['after', 'Sesudah']].filter(([key]) => ev[key]);
  if (pair.length) return `<div class="comparison">${pair.map(([key, label]) => `<figure><img src="${e(ev[key].url)}" alt="Kondisi ${label.toLowerCase()} penanganan" loading="lazy"><span class="photo-tag">${label}</span><figcaption>${e(ev[key].date)}</figcaption></figure>`).join('')}</div>${report.id === 'LPG-401' ? `<div class="completion">${iconBox('check', true)}<div><strong>Diselesaikan oleh Tim Jalan & Trotoar</strong><br><small>Suku Dinas Bina Marga · Jakarta Selatan</small></div></div>` : ''}`;
  const photos = (report.photos || []).filter(Boolean);
  if (photos.length) return `<div class="comparison">${photos.map((src, i) => `<figure><img src="${e(src)}" alt="Foto bukti ${i + 1}" loading="lazy"><figcaption>Foto dari pelapor</figcaption></figure>`).join('')}</div><p class="muted evidence-note">Dokumentasi penyelesaian belum tersedia.</p>`;
  return `<div class="empty">${iconBox('camera')}<h3>Belum ada dokumentasi</h3><p>Foto penanganan belum tersedia untuk laporan ini.</p></div>`;
}
let trackState = { id: '', status: 'idle', report: null, error: '' };
async function loadTrack() {
  const id = (routeQuery.get('id') || '').trim().toUpperCase();
  if (!id || trackState.id === id) return;
  trackState = { id, status: 'loading', report: null, error: '' };
  const version = routeVersion;
  try { trackState = { id, status: 'ok', report: (await api('public/track', { params: { id } })).report, error: '' }; }
  catch (err) { trackState = { id, status: err.status === 404 ? 'missing' : err.status === 422 ? 'missing' : 'error', report: null, error: err.message }; }
  if (version === routeVersion && route === '/lacak') { const main = $('.ticket-result'); if (main) main.outerHTML = ticketResult(); }
}
function ticketResult() {
  const id = (routeQuery.get('id') || '').trim().toUpperCase();
  if (!id) return `<div class="ticket-result"><section class="card empty">${iconBox('search')}<h2>Masukkan ID tiket</h2><p>ID tiket tampil setelah Anda mengirim laporan. Contoh format: LPG-401.</p></section></div>`;
  if (trackState.status === 'loading' || trackState.id !== id) return `<div class="ticket-result">${loadingMarkup()}</div>`;
  if (trackState.status === 'error') return `<div class="ticket-result"><section class="card empty">${iconBox('info')}<h2>Tiket belum dapat dimuat</h2><p>${e(trackState.error)}</p><button type="button" class="btn secondary" data-action="retry-track">Coba lagi</button></section></div>`;
  if (trackState.status === 'missing') return `<div class="ticket-result"><section class="card empty">${iconBox('search')}<h2>Tiket tidak ditemukan</h2><p>Tidak ada laporan dengan ID <strong>${e(id)}</strong>. Periksa kembali ID tiket Anda.</p></section></div>`;
  const report = trackState.report;
  return `<div class="ticket-result"><section class="card ticket-summary">${iconBox('list')}<div class="grow"><h2>#${e(report.id)} / ${e(report.title)}</h2><p>${e(report.category)} · ${e(report.region)}, Jakarta Selatan · ${shortDate(report.date)}</p></div><div class="ticket-badges">${badge(report.status)}${report.id === 'LPG-401' ? `<span class="badge sla">${icon('check')}SLA terpenuhi</span>` : ''}</div></section><div class="ticket-grid"><section class="card"><h2>Riwayat penanganan</h2>${report.caseHistory?.length ? timeline({ ...report, history: report.caseHistory }) : timeline(report)}${report.caseCode ? `<p class="muted evidence-note">Terhubung ke kasus utama <strong>${e(report.caseCode)}</strong> · ${e(report.caseStatus || '')}</p>` : '<p class="muted evidence-note">Laporan sedang menunggu penelaahan untuk pengelompokan kasus.</p>'}</section><section class="card"><h2>Bukti tindakan</h2><p class="muted evidence-note">Lampiran foto dan dokumen penanganan hanya dapat dilihat oleh petugas berwenang dan verifikator. Halaman publik menampilkan status verifikasi, bukan berkas mentah.</p>${report.caseStatus ? `<div class="notice ${report.caseStatus === 'Terverifikasi selesai' ? 'success' : ''}"><strong>${e(report.caseStatus)}</strong><br>Status kasus utama ${e(report.caseCode || '')}.</div>` : '<div class="notice">Laporan belum terhubung ke kasus utama.</div>'}</section></div><section class="card citizen-feedback"><h2>Masukan atau minta peninjauan</h2><p class="muted">Sampaikan informasi tambahan atau ajukan peninjauan ulang. Masukan akan ditinjau petugas dan tidak otomatis mengubah status laporan/kasus. Hindari menulis data pribadi.</p><form id="public-feedback-form" data-ticket="${e(report.id)}"><div class="form-two-columns"><div class="field"><label for="feedback-type">Jenis masukan</label><select id="feedback-type" name="type"><option value="feedback">Masukan tambahan</option><option value="review_request">Permintaan peninjauan ulang</option></select></div><div class="field"><label for="feedback-message">Pesan</label><textarea id="feedback-message" name="message" rows="3" minlength="10" maxlength="1000" required placeholder="Jelaskan informasi tambahan atau alasan peninjauan…"></textarea></div></div><p class="error" role="alert"></p><button class="btn" type="submit">Kirim masukan</button></form></section></div>`;
}
function ticketPage() {
  return `<div class="wrap page">${heading('02 / PORTAL WARGA', 'Lacak tiket', 'Pantau status, keterkaitan ke kasus utama, dan hasil verifikasi laporan Anda.')}<div class="ticket-search">${trackForm('ticket-search', routeQuery.get('id') || '')}</div>${ticketResult()}</div>`;
}
function chart(admin = false, range = '1M') {
  const datasets = {
    '1M': { labels: ['20 Nov', '24 Nov', '28 Nov', '02 Des', '06 Des', '10 Des', '16 Des'], a: [78, 100, 160, 142, 210, 165, 236, 230, 269, 266, 300], b: [40, 55, 92, 75, 132, 110, 155, 160, 214, 210, 242] },
    '1W': { labels: ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'], a: [24, 32, 28, 39, 43, 46, 53], b: [18, 23, 25, 30, 32, 39, 45] },
    '1D': { labels: ['06.00', '09.00', '12.00', '15.00', '18.00', '21.00'], a: [2, 6, 11, 10, 16, 19], b: [1, 4, 5, 8, 10, 13] },
    '1Y': { labels: ['Jan', 'Mar', 'Mei', 'Jul', 'Sep', 'Des'], a: [680, 740, 920, 1030, 1150, 1284], b: [480, 610, 800, 920, 1000, 1092] }
  };
  const d = admin ? datasets[range] : { labels: ['Nov I', 'Nov II', 'Nov III', 'Nov IV', 'Des I', 'Des II'], a: [34, 45, 39, 70, 66, 89] };
  const max = admin ? ({ '1M': 320, '1W': 60, '1D': 20, '1Y': 1400 }[range]) : 100;
  const points = values => values.map((v, i) => [40 + (i / (values.length - 1)) * 710, 195 - (v / max) * 170]);
  const path = values => { const p = points(values); return p.map(([x, y], i) => i === 0 ? `M${x},${y}` : `C${(p[i - 1][0] + x) / 2},${p[i - 1][1]} ${(p[i - 1][0] + x) / 2},${y} ${x},${y}`).join(' '); };
  const rows = [0, 1, 2, 3, 4].map(i => `<line class="grid-line" x1="40" x2="750" y1="${25 + i * 42.5}" y2="${25 + i * 42.5}"/><text x="0" y="${29 + i * 42.5}">${Math.round(max * (1 - i / 4))}</text>`).join('');
  return `<svg class="chart-svg" viewBox="0 0 770 220" role="img" aria-label="${admin ? `Tren laporan ${range}, ilustrasi data demo` : 'Tren penyelesaian, ilustrasi data demo'}"><title>Grafik ilustrasi dari desain SIGAP</title>${rows}<path d="${path(d.a)} L750 195 L40 195 Z" fill="${admin ? '#eef2ff' : '#e3f2ee'}"/><path class="chart-line ${admin ? 'blue' : ''}" d="${path(d.a)}"/>${admin ? `<path class="chart-line" d="${path(d.b)}"/>` : ''}${d.labels.map((label, i) => `<text x="${40 + i * 710 / (d.labels.length - 1)}" y="216" text-anchor="${i === 0 ? 'start' : i === d.labels.length - 1 ? 'end' : 'middle'}">${label}</text>`).join('')}</svg>`;
}
function transparencyPage() {
  const recurrences = publicStats.recurrences || [];
  const categories = publicStats.categories || [];
  const byStatus = publicStats.byCaseStatus || {};
  const statusTotal = Object.values(byStatus).reduce((sum, value) => sum + Number(value || 0), 0);
  const m = publicStats.processMetrics || {};
  const metricValue = (value, suffix = '') => value === null || value === undefined ? '—' : `${number(value)}${suffix}`;
  return `<div class="wrap page">${heading('03 / PORTAL WARGA', 'Transparansi layanan', 'Statistik agregat penanganan fasilitas publik dan sinyal masalah yang perlu ditinjau.', '<span class="badge no-dot">Data sistem</span>')}<div class="metrics">${[['list', number(publicStats.totalReports), 'Laporan warga'], ['grid', number(publicStats.totalCases), 'Kasus utama'], ['check', number(publicStats.verifiedCases), 'Terverifikasi'], ['chart', `${number(publicStats.completionRate)}%`, 'Rasio verifikasi']].map(([ico, value, label], i) => `<section class="card metric">${iconBox(ico, i === 2)}<div class="metric-line"><strong>${value}</strong><span>${label}</span></div></section>`).join('')}</div><section class="card process-metrics-card"><div class="between"><div><h2>Metrik proses penanganan</h2><p class="muted">Median waktu dan rasio dihitung dari data yang memiliki catatan terkait.</p></div><span class="badge no-dot">Agregat</span></div><div class="metrics process-metrics"><section class="metric"><div class="metric-line"><strong>${metricValue(m.responseMedianHours, ' jam')}</strong><span>Median respons awal</span><small>${number(m.responseSamples || 0)} laporan yang terhubung ke kasus</small></div></section><section class="metric"><div class="metric-line"><strong>${metricValue(m.verifiedMedianHours, ' jam')}</strong><span>Median hingga verifikasi</span><small>${number(m.verifiedSamples || 0)} kasus yang disetujui</small></div></section><section class="metric"><div class="metric-line"><strong>${metricValue(m.evidenceAcceptedRate, '%')}</strong><span>Rasio bukti diterima</span><small>${number(m.evidenceSubmittedCases || 0)} kasus yang mengirim bukti</small></div></section><section class="metric"><div class="metric-line"><strong>${metricValue(m.reopenedRate, '%')}</strong><span>Rasio kasus dibuka kembali</span><small>${number(m.approvedCaseSamples || 0)} kasus pernah disetujui</small></div></section></div><p class="muted evidence-note">Definisi: respons awal dihitung dari laporan dibuat sampai laporan dihubungkan ke kasus; waktu verifikasi dari kasus dibuat sampai persetujuan terakhir; rasio bukti diterima = kasus dengan minimal satu bukti disetujui dibagi kasus yang pernah mengirim bukti; rasio dibuka kembali = kasus yang pernah dibuka kembali dibagi kasus yang pernah disetujui. Nilai tanpa sampel ditampilkan sebagai —.</p></section><div class="transparency-grid"><section class="card"><h2>Kasus berdasarkan kategori</h2>${categories.length ? categories.map(row => `<div class="category-bar"><div class="between"><span>${e(row.category)}</span><strong>${number(row.count)}</strong></div><div class="bar-track"><div class="bar-fill" style="width:${Math.max(2, row.count / Math.max(1, ...categories.map(x => x.count)) * 100)}%"></div></div></div>`).join('') : '<div class="empty"><h3>Belum ada kasus</h3><p>Statistik akan tampil setelah laporan dikelompokkan menjadi kasus utama.</p></div>'}</section><section class="card"><h2>Distribusi status kasus</h2><p class="muted evidence-note">Jumlah kasus menurut tahap penanganan saat dashboard dibuka.</p>${statusTotal ? CASE_STATUS_LABELS.filter(label => Number(byStatus[label] || 0) > 0).map(label => `<div class="category-bar"><div class="between"><span>${e(label)}</span><strong>${number(byStatus[label])}</strong></div><div class="bar-track"><div class="bar-fill" style="width:${Math.max(2, Number(byStatus[label]) / statusTotal * 100)}%"></div></div></div>`).join('') : '<div class="empty"><h3>Belum ada distribusi</h3><p>Kasus akan muncul setelah laporan dikelompokkan.</p></div>'}</section><section class="card"><h2>Sinyal masalah berulang</h2><p class="muted evidence-note">Pengelompokan deskriptif berdasarkan kategori dan wilayah dalam 90 hari terakhir. Ini sinyal untuk ditinjau manusia, bukan prediksi akar masalah.</p>${recurrences.length ? recurrences.map(r => `<div class="region-row"><span>${icon('info')}</span><strong>${e(r.category)}</strong><span class="muted">${e(r.region)} · ${r.count} kasus</span></div>`).join('') : '<div class="empty"><h3>Belum ada sinyal</h3><p>Belum ditemukan dua atau lebih kasus pada kategori dan wilayah yang sama dalam periode 90 hari.</p></div>'}</section></div><section class="card schedule"><h2>Prinsip transparansi</h2><p>Dashboard ini hanya menampilkan data agregat. Identitas pelapor, alamat rinci, kontak, isi masukan warga, serta lampiran mentah tidak ditampilkan ke publik. Jumlah sampel dan periode perlu dipertimbangkan saat membaca metrik.</p></section></div>`;
}
function miniCalendar() {
  const start = new Date(2026, 11, 14 + calendarOffset * 7);
  return `<div class="between"><span class="calendar-title">${start.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}</span><div class="calendar-arrows"><button class="icon-btn" data-action="calendar-prev" aria-label="Minggu sebelumnya">${icon('left')}</button><button class="icon-btn" data-action="calendar-next" aria-label="Minggu berikutnya">${icon('right')}</button></div></div><div class="calendar-week">${['S', 'S', 'R', 'K', 'J', 'S', 'M'].map((day, i) => { const d = new Date(start); d.setDate(d.getDate() + i); return `<div><small>${day}</small><span class="${d.getDate() === 17 && d.getMonth() === 11 ? 'today' : ''}">${d.getDate()}</span></div>`; }).join('')}</div>`;
}
function dashboardPage() {
  const cases = store.cases || [];
  const count = status => cases.filter(c => c.status === status).length;
  const pendingTriage = (store.suggestions || []).length;
  const total = cases.length;
  const verified = count('Terverifikasi selesai');
  const recurring = store.recurrences || [];
  return `<div class="page">${heading('RUANG KERJA / SIGAP', 'Dashboard akuntabilitas', 'Pantau kasus utama, tugas penanganan, verifikasi, dan sinyal masalah berulang.', `<span class="badge no-dot">${e(roleLabel())}</span>`)}<div class="metrics admin-metrics">${[['inbox', pendingTriage, 'Laporan menunggu triage'], ['grid', total, 'Kasus utama'], ['clock', count('Menunggu verifikasi'), 'Menunggu verifikasi'], ['check', verified, 'Terverifikasi selesai']].map(([ico, value, label], i) => `<section class="card metric"><div class="row">${iconBox(ico, i === 3)}<div><div class="metric-label">${label}</div><strong>${number(value)}</strong></div></div></section>`).join('')}</div><div class="dashboard-bottom"><section class="card"><div class="between"><h2>Antrean triage</h2><a class="link-button" href="#/admin/triage">Buka antrean ${icon('arrow')}</a></div><p class="muted">Laporan yang belum terhubung ke kasus utama.</p><strong class="chart-total">${number(pendingTriage)}</strong></section><section class="card"><div class="between"><h2>Sinyal masalah berulang</h2><a class="link-button" href="#/transparansi">Lihat publik ${icon('arrow')}</a></div>${recurring.length ? recurring.slice(0,4).map(r => `<div class="region-row"><span>${icon('info')}</span><strong>${e(r.category)}</strong><span class="muted">${e(r.region)} · ${r.count}</span></div>`).join('') : '<p class="muted">Belum ada sinyal berulang 90 hari terakhir.</p>'}</section><section class="card"><h2>Status kasus</h2>${CASE_STATUS_LABELS.map(label => `<div class="category-bar"><div class="between"><span>${e(label)}</span><strong>${count(label)}</strong></div><div class="bar-track"><div class="bar-fill" style="width:${total ? count(label)/total*100 : 0}%"></div></div></div>`).join('')}</section></div><p class="admin-demo">Angka ditampilkan berdasarkan data kasus aktif yang dapat diakses oleh peran akun Anda.</p></div>`;
}
function filteredReports() {
  return store.reports.filter(r => (!reportFilters.category || r.category === reportFilters.category) && (!reportFilters.status || r.status === reportFilters.status) && (!reportFilters.region || r.region === reportFilters.region) && (!reportFilters.month || r.date.startsWith(reportFilters.month)) && `${r.id} ${r.title} ${r.region}`.toLowerCase().includes(reportFilters.query.toLowerCase()));
}
function pagination(total, page, action, size = 7) {
  const pages = Math.max(1, Math.ceil(total / size));
  return `<nav class="pagination" aria-label="Halaman daftar"><button data-action="${action}" data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''} aria-label="Halaman sebelumnya">${icon('left')}</button>${Array.from({ length: pages }, (_, i) => `<button data-action="${action}" data-page="${i + 1}" class="${page === i + 1 ? 'active' : ''}" ${page === i + 1 ? 'aria-current="page"' : ''}>${i + 1}</button>`).join('')}<button data-action="${action}" data-page="${page + 1}" ${page >= pages ? 'disabled' : ''} aria-label="Halaman berikutnya">${icon('right')}</button></nav>`;
}
function reportTable(reports, { page = 1, map = false } = {}) {
  const rows = map ? reports : reports.slice((page - 1) * 7, page * 7);
  return `<section class="card table-card"><div class="between table-heading"><h2>${map ? 'Daftar titik laporan' : 'Daftar laporan'}</h2>${button(icon('download') + 'Ekspor', map ? 'export-map' : 'export-reports', 'ghost')}</div>${rows.length ? `<div class="table-scroll" tabindex="0" role="region" aria-label="Tabel laporan, geser untuk kolom lain"><table class="data-table"><thead><tr><th scope="col">ID Tiket</th><th scope="col">Laporan</th><th scope="col">Kategori</th><th scope="col">Wilayah</th><th scope="col">Tanggal</th><th scope="col">Status</th><th scope="col"><span class="sr-only">Tindakan</span></th></tr></thead><tbody>${rows.map(r => `<tr><td><button class="link-button ticket-id" data-action="report-detail" data-id="${e(r.id)}">#${e(r.id)}</button></td><td class="report-title">${e(r.title)}</td><td>${e(r.category)}</td><td>${e(r.region)}</td><td>${shortDate(r.date)}</td><td>${badge(r.status)}</td><td><button class="icon-btn" data-action="report-detail" data-id="${e(r.id)}" aria-label="Detail ${e(r.id)}">${icon('more')}</button></td></tr>`).join('')}</tbody></table></div><div class="table-footer"><span>Menampilkan ${map ? 1 : (page - 1) * 7 + 1}–${map ? reports.length : Math.min(page * 7, reports.length)} dari ${reports.length} laporan</span>${map ? '' : pagination(reports.length, page, 'reports-page')}</div>` : `<div class="empty">${iconBox('inbox')}<h3>Belum ada laporan</h3><p>Tidak ada laporan yang cocok dengan filter saat ini.</p>${button('Reset Filter', map ? 'reset-map' : 'reset-filters', '')}</div>`}</section>`;
}
function reportsPage() {
  const filtered = filteredReports();
  reportFilters.page = Math.min(reportFilters.page, Math.max(1, Math.ceil(filtered.length / 7)));
  return `<div class="page">${heading('ADMIN / 02', 'Kelola Laporan', 'Tinjau, filter, dan tindak lanjuti laporan warga dari satu tempat.', button(icon('download') + 'Unduh laporan', 'export-reports'))}<section class="card summary-strip">${['Total', ...SIGAP.statuses].map(label => `<div class="summary-item"><small>${label}</small><strong>${label === 'Total' ? store.reports.length : store.reports.filter(r => r.status === label).length}</strong></div>`).join('')}</section><div class="filter-layout"><aside class="card filter-card"><h2>Filter laporan</h2><p>Atur tampilan daftar laporan.</p><form id="report-filters">${selectField('Kategori', 'category', SIGAP.categories, reportFilters.category, 'Semua kategori')}${selectField('Status', 'status', SIGAP.statuses, reportFilters.status, 'Semua status')}${selectField('Wilayah', 'region', SIGAP.regions, reportFilters.region, 'Semua wilayah')}<div class="field"><label for="month">Periode</label><input type="month" id="month" name="month" value="${e(reportFilters.month)}"></div><div class="field"><label for="report-query">Cari laporan</label><input id="report-query" name="query" placeholder="ID atau judul laporan" value="${e(reportFilters.query)}" maxlength="120"></div><div class="filter-actions"><button type="submit" class="btn full">Terapkan Filter</button>${button('Reset Filter', 'reset-filters', 'ghost full')}</div></form></aside><div id="report-results">${reportTable(filtered, { page: reportFilters.page })}</div></div></div>`;
}
function mapReports() { return store.reports.filter(r => (!mapFilters.region || r.region === mapFilters.region) && (!mapFilters.category || r.category === mapFilters.category) && (!mapFilters.status || r.status === mapFilters.status)); }
function adminMapPage() {
  const reports = mapReports();
  return `<div class="page">${heading('ADMIN / 03', 'Peta Pengaduan', 'Pantau laporan berdasarkan titik lokasi dan wilayah penanganan.')}<div class="map-layout"><section class="card map-filter"><h2>Ringkasan wilayah</h2><strong>${reports.length} laporan</strong><p class="muted">${e(mapFilters.region || 'Semua wilayah')} · Data sistem</p><form id="map-filters">${selectField('Wilayah', 'map-region', SIGAP.regions, mapFilters.region, 'Semua wilayah')}${selectField('Kategori', 'map-category', SIGAP.categories, mapFilters.category, 'Semua kategori')}<button class="btn full" type="submit">Terapkan Filter</button></form></section><section class="card">${mapMarkup('reports', reports)}</section></div><div class="map-section-heading"><h2>Laporan pada peta</h2><div class="chip-group">${['', ...SIGAP.statuses].map(status => `<button class="chip ${mapFilters.status === status ? 'active' : ''}" data-action="map-status" data-value="${status}" aria-pressed="${mapFilters.status === status}">${status || 'Semua'}</button>`).join('')}</div></div>${reportTable(reports, { map: true })}</div>`;
}
function filteredOfficers() { return store.officers.filter(o => `${o.name} ${o.id}`.toLowerCase().includes(officerFilters.query.toLowerCase()) && (!officerFilters.division || o.division === officerFilters.division) && (!officerFilters.status || (officerFilters.status === 'Aktif') === o.active)); }
function officersTable() {
  const all = filteredOfficers();
  officerFilters.page = Math.min(officerFilters.page, Math.max(1, Math.ceil(all.length / 7)));
  const rows = all.slice((officerFilters.page - 1) * 7, officerFilters.page * 7);
  return `<section class="card table-card"><div class="between table-heading"><h2>Daftar petugas</h2>${button(icon('download') + 'Ekspor', 'export-officers', 'ghost')}</div>${rows.length ? `<div class="table-scroll" tabindex="0" role="region" aria-label="Daftar petugas"><table class="data-table"><thead><tr><th scope="col">Nama</th><th scope="col">ID</th><th scope="col">Divisi</th><th scope="col">Status</th><th scope="col"><span class="sr-only">Tindakan</span></th></tr></thead><tbody>${rows.map(o => `<tr><td><button class="link-button officer-name" data-action="edit-officer" data-id="${e(o.id)}"><span class="initial-avatar">${e(o.name.split(' ').slice(0, 2).map(n => n[0]).join(''))}</span>${e(o.name)}</button></td><td>${e(o.id)}</td><td>${e(o.division)}</td><td>${badge(o.active ? 'Aktif' : 'Tidak aktif')}</td><td><button class="icon-btn" data-action="edit-officer" data-id="${e(o.id)}" aria-label="Ubah ${e(o.name)}">${icon('more')}</button></td></tr>`).join('')}</tbody></table></div><div class="table-footer"><span>Menampilkan ${(officerFilters.page - 1) * 7 + 1}–${Math.min(officerFilters.page * 7, all.length)} dari ${all.length} petugas</span>${pagination(all.length, officerFilters.page, 'officers-page')}</div>` : `<div class="empty">${iconBox('users')}<h3>Petugas tidak ditemukan</h3><p>Coba nama lain atau hapus filter.</p>${button('Reset Filter', 'reset-officers', '')}</div>`}</section>`;
}
function officersPage() {
  return `<div class="page">${heading('ADMIN / 04', 'Kelola Petugas', 'Kelola akun dan penugasan tim lapangan.', button(icon('plus') + 'Tambah Petugas', 'add-officer', ''))}<section class="card summary-strip three">${[['Total petugas', store.officers.length], ['Aktif', store.officers.filter(o => o.active).length], ['Tidak aktif', store.officers.filter(o => !o.active).length]].map(([label, n]) => `<div class="summary-item"><small>${label}</small><strong>${n}</strong></div>`).join('')}</section><form id="officer-filters" class="card officer-toolbar"><div class="search-field">${icon('search')}<input name="query" class="input" placeholder="Cari nama atau ID petugas…" aria-label="Cari nama atau ID petugas" value="${e(officerFilters.query)}" maxlength="100"></div><select class="input" name="division" aria-label="Filter divisi">${options(SIGAP.divisions, officerFilters.division, 'Semua divisi')}</select><select class="input" name="status" aria-label="Filter status petugas">${options(['Aktif', 'Tidak aktif'], officerFilters.status, 'Semua status')}</select></form><div id="officer-results">${officersTable()}</div></div>`;
}
function settingsContent() {
  if (settingsTab === 'Keamanan') return `<div class="settings-security"><h3>Ganti kata sandi</h3><form id="password-form"><div class="form-two-columns"><div class="field"><label for="pw-current">Kata sandi saat ini</label><input id="pw-current" name="current" type="password" autocomplete="current-password" required maxlength="200"></div><div class="field"><label for="pw-new">Kata sandi baru (min. 10 karakter)</label><input id="pw-new" name="new" type="password" autocomplete="new-password" required minlength="10" maxlength="200"></div></div><p class="error" role="alert"></p><button class="btn" type="submit">Simpan kata sandi</button></form><h3>Sesi saat ini</h3><p class="muted">Keluar untuk mengakhiri sesi akun SIGAP di browser ini.</p>${button(icon('logout') + 'Keluar', 'logout', 'secondary')}${store.demoReset ? `<h3>Data demonstrasi</h3><p class="muted">Reset menghapus seluruh laporan, foto, dan petugas di server, lalu memulihkan data contoh bawaan.</p>${button('Reset data demo', 'confirm-reset', 'danger')}` : ''}</div>`;
  if (settingsTab === 'Notifikasi') return `<form id="preferences-form">${[['newReport', 'Laporan baru', 'Tampilkan pemberitahuan ketika laporan baru dibuat.'], ['deadline', 'Batas penanganan', 'Tampilkan contoh pengingat SLA pada notifikasi.'], ['completed', 'Laporan selesai', 'Tampilkan laporan yang telah selesai ditangani.']].map(([key, title, desc]) => `<div class="switch-row"><div><strong>${title}</strong><small>${desc}</small></div><label class="switch"><input type="checkbox" name="${key}" aria-label="${title}" ${store.preferences?.[key] !== false ? 'checked' : ''}><span class="switch-track"></span></label></div>`).join('')}<div class="settings-footer"><small>Preferensi tersimpan di akun Anda.</small><button class="btn" type="submit">Simpan</button></div><p class="error" role="alert"></p></form>`;
  const p = store.profile;
  return `<form id="profile-form"><div class="profile-photo"><img src="${profileImage()}" alt="Foto profil"><div><h3>${e(p.name)}</h3><small class="muted">${e(roleLabel())} SIGAP</small></div><label class="btn secondary" for="profile-photo">Ubah Foto</label><input id="profile-photo" class="sr-only" type="file" accept="image/jpeg,image/png"></div><div class="form-two-columns"><div class="field"><label for="profile-name">Nama lengkap</label><input id="profile-name" name="name" value="${e(p.name)}" required minlength="2" maxlength="80"></div><div class="field"><label for="profile-email">Alamat email</label><input id="profile-email" name="email" type="email" value="${e(p.email)}" maxlength="120" required></div><div class="field"><label for="profile-phone">Nomor telepon</label><input id="profile-phone" name="phone" type="tel" value="${e(p.phone)}" maxlength="25" pattern="[+0-9 ()-]{8,25}" required></div><div class="field"><label for="profile-unit">Unit kerja</label><input id="profile-unit" name="unit" value="${e(p.unit)}" maxlength="80" required></div><div class="field"><label for="profile-role">Peran akun</label><input id="profile-role" value="${e(roleLabel())}" readonly></div><div class="field"><label for="profile-region">Wilayah</label><input id="profile-region" name="region" value="${e(p.region)}" maxlength="80" required></div></div><div class="settings-footer"><small>Perubahan tersimpan di akun Anda.</small><button type="submit" class="btn">Simpan</button></div><p class="error" role="alert"></p></form>`;
}
function settingsPage() { return `<div class="page">${heading('AKUN / 05', 'Pengaturan', 'Atur profil, keamanan, dan preferensi akun SIGAP.')}<section class="card settings-card"><h2>Profil saya</h2><p class="muted evidence-note">Kelola identitas dan informasi kontak Anda.</p><div class="tabs" role="tablist" aria-label="Pengaturan akun">${['Profil', 'Keamanan', 'Notifikasi'].map(tab => `<button role="tab" id="tab-${tab}" aria-selected="${settingsTab === tab}" aria-controls="settings-content" tabindex="${settingsTab === tab ? 0 : -1}" class="${settingsTab === tab ? 'active' : ''}" data-action="settings-tab" data-value="${tab}">${tab}</button>`).join('')}</div><div id="settings-content" role="tabpanel" aria-labelledby="tab-${settingsTab}">${settingsContent()}</div></section></div>`; }
function caseStatusBadge(status) { return `<span class="badge ${e(String(status).replace(/\s/g, '-'))}">${e(status)}</span>`; }
function caseCard(c, compact = false) {
  const role = store.profile.role || 'admin';
  const actions = [button('Detail kasus', 'case-detail', 'ghost', `data-code="${e(c.code)}"`)];
  if (['admin', 'triage'].includes(role) && ['Ditelaah', 'Ditugaskan', 'Dalam tindakan', 'Dibuka kembali'].includes(c.status)) actions.push(button('Tugaskan', 'assign-case', 'secondary', `data-code="${e(c.code)}"`));
  if (role === 'officer' && ['Ditugaskan', 'Dibuka kembali', 'Dalam tindakan'].includes(c.status)) {
    if (c.status !== 'Dalam tindakan') actions.push(button('Mulai tindakan', 'case-start', '', `data-code="${e(c.code)}"`));
    actions.push(button('Kirim bukti', 'case-upload', 'secondary', `data-code="${e(c.code)}"`));
  }
  if (['verifier', 'admin'].includes(role) && c.status === 'Menunggu verifikasi') actions.push(button('Periksa bukti', 'case-verify', '', `data-code="${e(c.code)}"`));
  if (['verifier', 'admin'].includes(role) && c.status === 'Terverifikasi selesai') actions.push(button('Buka kembali', 'case-reopen', 'secondary', `data-code="${e(c.code)}"`));
  return `<article class="card case-card"><div class="between"><div><p class="eyebrow">${e(c.code)} · ${e(c.category)}</p><h3>${e(c.title)}</h3></div>${caseStatusBadge(c.status)}</div><p class="muted">${e(c.region)} · ${number(c.reportCount)} laporan terkait · ${number(c.evidenceCount)} bukti</p>${c.officerName ? `<p class="case-meta"><strong>Penanggung jawab:</strong> ${e(c.officerName)}</p>` : '<p class="case-meta muted">Belum memiliki petugas penanggung jawab.</p>'}${!compact ? `<p>${e(c.description)}</p>` : ''}<div class="case-actions">${actions.join('')}</div></article>`;
}
function feedbackReviewDialog(id) {
  const item = (store.feedback || []).find(f => Number(f.id) === Number(id));
  if (!item) return notify('Masukan tidak ditemukan. Muat ulang antrean.');
  showDialog('Tinjau masukan warga', `<div class="feedback-detail"><p class="eyebrow">${e(item.ticket)} · ${e(item.category)} · ${e(item.region)}</p><h3>${e(item.report_title)}</h3><p>${e(item.message)}</p><small class="muted">${shortDate(item.created_at.slice(0,10))} · ${item.feedback_type === 'review_request' ? 'Permintaan peninjauan ulang' : 'Masukan tambahan'}</small></div><form id="feedback-review-form" data-id="${e(item.id)}"><div class="field"><label for="feedback-review-status">Hasil peninjauan masukan</label><select id="feedback-review-status" name="status"><option value="Ditinjau">Sudah ditinjau</option><option value="Perlu tindak lanjut">Perlu tindak lanjut</option></select></div><div class="field"><label for="feedback-review-note">Catatan petugas</label><textarea id="feedback-review-note" name="note" rows="3" required maxlength="1000" placeholder="Catat hasil telaah atau tindak lanjut yang diperlukan"></textarea></div><p class="muted evidence-note">Keputusan ini hanya memperbarui status masukan, bukan status kasus atau laporan.</p><p class="error" role="alert"></p><div class="form-actions">${button('Batal', 'close-dialog')}<button class="btn" type="submit">Simpan hasil tinjauan</button></div></form>`, '', false, 'AKUNTABILITAS WARGA');
}
function triagePage() {
  const items = store.suggestions || [];
  const feedback = store.feedback || [];
  return `<div class="page">${heading('WORKFLOW / 01', 'Triage & pengelompokan', 'Periksa laporan baru, hubungkan laporan serupa ke satu kasus utama, atau buat kasus baru.')}<section class="feedback-inbox"><div class="between"><div><h2>Masukan warga</h2><p class="muted">Antrean masukan dan permintaan peninjauan; tidak mengubah status kasus secara otomatis.</p></div><span class="badge">${feedback.filter(f => f.status === 'Belum ditinjau').length} belum ditinjau</span></div>${feedback.length ? feedback.map(f => `<article class="card feedback-row"><div class="between"><div><p class="eyebrow">${e(f.ticket)} · ${e(f.category)} · ${e(f.region)}</p><strong>${e(f.report_title)}</strong></div>${badge(f.status)}</div><p>${e(f.message)}</p><small class="muted">${f.feedback_type === 'review_request' ? 'Permintaan peninjauan ulang' : 'Masukan tambahan'} · ${shortDate(f.created_at.slice(0,10))}</small>${f.review_note ? `<p class="muted"><strong>Catatan tinjauan:</strong> ${e(f.review_note)}</p>` : ''}${f.status === 'Belum ditinjau' ? `<div class="case-actions">${button('Tinjau masukan', 'review-feedback', 'secondary', `data-id="${e(f.id)}"`)}</div>` : ''}</article>`).join('') : `<section class="card empty"><h3>Belum ada masukan</h3><p>Masukan warga dari halaman pelacakan tiket akan tampil di sini.</p></section>`}</section><h2 class="section-heading">Laporan menunggu pengelompokan</h2>${items.length ? `<div class="stack">${items.map(item => `<section class="card triage-card"><div class="between"><div><p class="eyebrow">${e(item.reportId)} · ${e(item.category)}</p><h2>${e(item.title)}</h2><p class="muted">${e(item.region)} · ${shortDate(item.date)}</p></div>${badge(item.status)}</div><p>${e(item.description)}</p><div class="triage-match"><strong>Rekomendasi hubungan</strong>${item.matches.length ? item.matches.map(m => `<div class="match-row"><div><strong>${e(m.code)} / ${e(m.title)}</strong><small>${e(m.region)} · ${m.reportCount} laporan · ${e(m.reason)}</small></div>${button('Hubungkan', 'link-report-case', '', `data-id="${e(item.reportId)}" data-case="${e(m.code)}"`)}</div>`).join('') : '<p class="muted">Belum ada kasus yang cukup mirip. SIGAP menyarankan membuat kasus utama baru.</p>'}</div><div class="case-actions">${button('Buat kasus utama baru', 'link-report-case', 'secondary', `data-id="${e(item.reportId)}" data-case=""`)}</div></section>`).join('')}</div>` : `<section class="card empty">${iconBox('check', true)}<h3>Antrean triage kosong</h3><p>Semua laporan yang tersedia sudah terhubung ke kasus utama atau tidak memerlukan penelaahan.</p></section>`}</div>`;
}
function casesPage() {
  const cases = store.cases || [];
  return `<div class="page">${heading('WORKFLOW / 02', 'Kasus utama', 'Setiap kasus menyatukan laporan yang terkait, penanggung jawab, bukti, keputusan, dan riwayatnya.')}<div class="summary-strip three">${[['Total kasus', cases.length], ['Menunggu verifikasi', cases.filter(c => c.status === 'Menunggu verifikasi').length], ['Terverifikasi selesai', cases.filter(c => c.status === 'Terverifikasi selesai').length]].map(([label,n]) => `<div class="summary-item"><small>${label}</small><strong>${number(n)}</strong></div>`).join('')}</div>${cases.length ? `<div class="case-grid">${cases.map(c => caseCard(c)).join('')}</div>` : `<section class="card empty"><h3>Belum ada kasus utama</h3><p>Mulai dengan memeriksa laporan warga di menu Triage & Pengelompokan.</p><a class="btn" href="#/admin/triage">Buka triage ${icon('arrow')}</a></section>`}</div>`;
}
function officerTasksPage() {
  const cases = store.cases || [];
  return `<div class="page">${heading('WORKFLOW / 03', 'Tugas saya', 'Kasus yang sedang ditugaskan kepada akun petugas Anda. Unggah bukti setelah tindakan dilakukan.')}<div class="case-grid">${cases.length ? cases.map(c => caseCard(c)).join('') : '<section class="card empty"><h3>Belum ada tugas aktif</h3><p>Kasus yang ditugaskan kepada Anda akan muncul di halaman ini.</p></section>'}</div></div>`;
}
function verifierPage() {
  const cases = (store.cases || []).filter(c => c.status === 'Menunggu verifikasi');
  const closed = (store.cases || []).filter(c => c.status === 'Terverifikasi selesai');
  return `<div class="page">${heading('WORKFLOW / 04', 'Verifikasi penyelesaian', 'Periksa bukti, kesesuaian lokasi, dan kelengkapan tindakan. Pelaksana tidak boleh memverifikasi pekerjaannya sendiri.')}<h2 class="section-title">Menunggu pemeriksaan</h2><div class="case-grid">${cases.length ? cases.map(c => caseCard(c)).join('') : '<section class="card empty"><h3>Tidak ada kasus menunggu verifikasi</h3><p>Kasus akan muncul setelah petugas mengunggah bukti tindakan.</p></section>'}</div><h2 class="section-title">Kasus terverifikasi</h2><p class="muted evidence-note">Kasus dapat dibuka kembali bila laporan terkait baru menunjukkan masalah belum selesai atau muncul kembali. Keputusan harus disertai alasan.</p><div class="case-grid">${closed.length ? closed.map(c => caseCard(c, true)).join('') : '<section class="card empty"><p>Belum ada kasus terverifikasi.</p></section>'}</div></div>`;
}
function accessPage() {
  const users = store.users || [];
  return `<div class="page">${heading('ADMIN / AKSES', 'Manajemen akses', 'Buat akun dengan peran terpisah untuk triage, petugas pelaksana, dan verifikator.', button(icon('plus') + 'Tambah akun', 'add-user', ''))}<section class="card table-card"><div class="table-scroll"><table class="data-table"><thead><tr><th>Nama</th><th>Email</th><th>Peran</th><th>Petugas terhubung</th><th>Status</th><th>Aksi</th></tr></thead><tbody>${users.map(u => `<tr><td>${e(u.name)}</td><td>${e(u.email)}</td><td>${e(roleLabel(u.role))}</td><td>${e(u.officer_name || u.officer_id || '—')}</td><td>${u.is_active ? badge('Aktif') : badge('Nonaktif')}</td><td>${button(u.is_active ? 'Nonaktifkan' : 'Aktifkan', 'toggle-user', 'ghost', `data-id="${u.id}" data-active="${u.is_active ? '0' : '1'}"`)}</td></tr>`).join('')}</tbody></table></div><p class="muted evidence-note">Akun petugas harus dihubungkan dengan data petugas agar hanya dapat melihat kasus yang menjadi tanggung jawabnya.</p></section></div>`;
}
function caseDetailDialog(code) {
  const c = (store.cases || []).find(item => item.code === code);
  if (!c) return;
  const role = store.profile.role || 'admin';
  const evidenceRows = (c.evidence || []).map(ev => `<div class="evidence-entry"><img src="${e(ev.url)}" alt="Bukti tindakan"><div><strong>${e(ev.caption)}</strong><small>${e(ev.date)} · ${e(ev.reviewStatus)}</small></div></div>`).join('') || '<p class="muted">Belum ada bukti tindakan.</p>';
  const events = (c.events || []).map(ev => `<li><span class="timeline-dot">${icon('check')}</span><strong>${e(ev.to || ev.type)}</strong><time>${e(ev.date)}</time><p>${e(ev.note)}</p></li>`).join('');
  const actions = [];
  if (['admin', 'triage'].includes(role) && ['Ditelaah', 'Ditugaskan', 'Dalam tindakan', 'Dibuka kembali'].includes(c.status)) actions.push(button('Tugaskan petugas', 'assign-case', '', `data-code="${e(code)}"`));
  if (role === 'officer' && ['Ditugaskan', 'Dibuka kembali', 'Dalam tindakan'].includes(c.status)) actions.push(button('Kirim bukti', 'case-upload', '', `data-code="${e(code)}"`));
  if (['verifier', 'admin'].includes(role) && c.status === 'Menunggu verifikasi') actions.push(button('Buat keputusan', 'case-verify', '', `data-code="${e(code)}"`));
  if (['verifier', 'admin'].includes(role) && c.status === 'Terverifikasi selesai') actions.push(button('Buka kembali kasus', 'case-reopen', 'secondary', `data-code="${e(code)}"`));
  showDialog(`${e(c.code)} · Detail kasus`, `<div class="case-detail"><h3>${e(c.title)}</h3><div class="row">${caseStatusBadge(c.status)}<span class="badge no-dot">${e(c.priority)}</span></div><dl class="details-list">${[['Kategori', c.category], ['Wilayah', c.region], ['Lokasi', c.address], ['Petugas', c.officerName || 'Belum ditugaskan'], ['Jumlah laporan', c.reportCount], ['Dibuat', c.createdAt]].map(([a,b]) => `<div><dt>${e(a)}</dt><dd>${e(b)}</dd></div>`).join('')}</dl><h3>Laporan yang tergabung</h3><ul>${(c.reports || []).map(r => `<li><strong>${e(r.id)}</strong> · ${e(r.title)} · ${e(r.status)}</li>`).join('')}</ul><h3>Bukti tindakan</h3>${evidenceRows}<h3>Timeline kasus (audit trail)</h3><ol class="timeline">${events || '<li>Belum ada aktivitas.</li>'}</ol></div>`, `${actions.join('')}${button('Tutup', 'close-dialog', 'secondary')}`, true, 'KASUS UTAMA');
}
function assignCaseDialog(code) {
  const c = store.cases.find(x => x.code === code);
  if (!c) return;
  const officers = store.officers.filter(o => o.active);
  showDialog('Tetapkan penanggung jawab', `<p>Penugasan berlaku untuk seluruh laporan yang tergabung dalam kasus utama ini.</p><div class="assignment-report"><strong>${e(c.code)} / ${e(c.title)}</strong><small>${e(c.category)} · ${e(c.region)}</small></div><form id="case-assignment-form" data-code="${e(code)}"><div class="field"><label for="case-officer">Petugas pelaksana</label><select id="case-officer" name="officerId" required>${officers.map(o => `<option value="${e(o.id)}" ${c.officerId === o.id ? 'selected' : ''}>${e(o.name)} · ${e(o.division)}</option>`).join('')}</select></div><div class="field"><label for="case-reason">Alasan / instruksi penugasan</label><textarea id="case-reason" name="reason" rows="3" maxlength="1000" placeholder="Jelaskan tindakan yang perlu dilakukan" required></textarea></div><p class="error" role="alert"></p><div class="form-actions">${button('Batal', 'close-dialog')}<button class="btn" type="submit" ${officers.length ? '' : 'disabled'}>Simpan penugasan</button></div></form>`);
}
let caseEvidenceImage = '';
function caseEvidenceDialog(code) {
  caseEvidenceImage = '';
  showDialog('Kirim bukti tindakan', `<p>Unggah dokumentasi yang terkait langsung dengan kasus. Foto akan disimpan sebagai lampiran privat dan diperiksa oleh verifikator.</p><form id="case-evidence-form" data-code="${e(code)}"><div class="field"><label for="case-evidence-photo">Foto bukti</label><input id="case-evidence-photo" type="file" accept="image/jpeg,image/png" required><small>JPG/PNG · maksimal 5 MB sebelum pemrosesan.</small><div id="case-evidence-preview" class="photo-previews"></div></div><div class="field"><label for="evidence-caption">Catatan tindakan</label><textarea id="evidence-caption" name="caption" rows="3" required maxlength="1000" placeholder="Apa yang dilakukan dan bagian mana yang diperbaiki?"></textarea></div><p class="error" role="alert"></p><div class="form-actions">${button('Batal', 'close-dialog')}<button class="btn" type="submit">Kirim untuk verifikasi</button></div></form>`);
}
function verifyCaseDialog(code) {
  const c = store.cases.find(x => x.code === code);
  if (!c) return;
  const ev = c.evidence?.[0];
  showDialog('Verifikasi bukti penyelesaian', `<p><strong>${e(c.code)} · ${e(c.title)}</strong></p>${ev ? `<div class="evidence-entry"><img src="${e(ev.url)}" alt="Bukti tindakan"><div><strong>${e(ev.caption)}</strong><small>${e(ev.date)}</small></div></div>` : '<p class="notice">Bukti belum tersedia.</p>'}<form id="case-verification-form" data-code="${e(code)}"><fieldset class="field"><legend>Checklist pemeriksaan</legend><label class="check-label"><input type="checkbox" name="relevant"> Bukti relevan dengan kasus dan lokasi</label><label class="check-label"><input type="checkbox" name="clear"> Dokumentasi jelas dan dapat diperiksa</label><label class="check-label"><input type="checkbox" name="complete"> Tindakan sesuai uraian penanganan</label></fieldset><div class="field"><label for="verification-decision">Keputusan</label><select name="decision" id="verification-decision"><option value="approve">Setujui · terverifikasi selesai</option><option value="revision">Minta perbaikan bukti / tindakan</option></select></div><div class="field"><label for="verification-note">Alasan keputusan</label><textarea id="verification-note" name="note" rows="3" maxlength="1000" required placeholder="Jelaskan dasar keputusan verifikasi"></textarea></div><p class="error" role="alert"></p><div class="form-actions">${button('Batal', 'close-dialog')}<button class="btn" type="submit">Simpan keputusan</button></div></form>`, '', true, 'VERIFIKATOR INDEPENDEN');
}
function reopenCaseDialog(code) {
  showDialog('Buka kembali kasus', `<p>Gunakan tindakan ini bila masalah belum selesai atau muncul kembali setelah verifikasi. Riwayat verifikasi sebelumnya tetap disimpan.</p><form id="case-reopen-form" data-code="${e(code)}"><div class="field"><label for="reopen-note">Alasan membuka kembali</label><textarea id="reopen-note" name="note" rows="3" required maxlength="1000" placeholder="Jelaskan laporan atau temuan yang menjadi dasar pembukaan kembali"></textarea></div><p class="error" role="alert"></p><div class="form-actions">${button('Batal', 'close-dialog')}<button class="btn" type="submit">Buka kembali kasus</button></div></form>`, '', true, 'TINJAUAN ULANG');
}

function userDialog() {
  const activeOfficers = store.officers.filter(o => o.active);
  showDialog('Buat akun SIGAP', `<p>Gunakan akun berbeda untuk setiap peran. Verifikator harus merupakan pengguna yang berbeda dari pengunggah bukti.</p><form id="user-form"><div class="field"><label for="user-name">Nama lengkap</label><input id="user-name" name="name" required minlength="2" maxlength="80"></div><div class="field"><label for="user-email">Email</label><input id="user-email" name="email" type="email" required maxlength="120"></div><div class="field"><label for="user-role">Peran</label><select id="user-role" name="role"><option value="triage">Admin Triage</option><option value="officer">Petugas Pelaksana</option><option value="verifier">Verifikator</option><option value="admin">Administrator</option></select></div><div class="field"><label for="user-officer">Hubungkan ke data petugas (wajib untuk petugas pelaksana)</label><select id="user-officer" name="officerId"><option value="">Tidak ada</option>${activeOfficers.map(o => `<option value="${e(o.id)}">${e(o.name)} · ${e(o.id)}</option>`).join('')}</select></div><div class="field"><label for="user-password">Kata sandi awal (minimal 10 karakter)</label><input id="user-password" name="password" type="password" required minlength="10" maxlength="200" autocomplete="new-password"></div><p class="error" role="alert"></p><div class="form-actions">${button('Batal', 'close-dialog')}<button class="btn" type="submit">Buat akun</button></div></form>`);
}

function loginPage() {
  return `${demoBar()}<main id="main" class="login page"><section class="login-scene">${brand()}<div class="login-copy"><p class="eyebrow">RUANG KERJA ADMIN</p><h1>Layanan publik<br>yang lebih tanggap.</h1><p>Kelola laporan, koordinasikan tim lapangan, dan pantau tindak lanjut untuk warga.</p></div><div class="login-scene-footer"><strong>SIGAP / SMART GOVERNANCE</strong><span>© 2026</span></div></section><section class="login-panel"><a class="login-back" href="#/">${icon('left')}Kembali ke Portal Warga</a><form id="login-form" class="login-form">${iconBox('shield')}<div class="eyebrow">AKSES ADMIN</div><h1>Masuk ke SIGAP</h1><p>Masuk dengan akun SIGAP sesuai peran Anda: admin, triage, petugas pelaksana, atau verifikator.</p><div class="field"><label for="login-email">Alamat email</label><input id="login-email" name="email" type="email" placeholder="nama@sigap.go.id" autocomplete="username" required maxlength="120"></div><div class="field"><label for="login-password">Kata sandi</label><div class="password-field"><input id="login-password" name="password" type="password" placeholder="Masukkan kata sandi" autocomplete="current-password" required maxlength="100"><button type="button" class="icon-btn" data-action="toggle-password" aria-label="Tampilkan kata sandi" aria-pressed="false">${icon('eye')}</button></div></div><div class="login-options"><label class="check-label"><input type="checkbox" name="remember">Ingat email saya</label><button type="button" class="link-button" data-action="forgot">Lupa kata sandi?</button></div><p class="error" id="login-error" role="alert"></p><button type="submit" class="btn full">Masuk ${icon('arrow')}</button><p class="login-help">Lupa kata sandi? Hubungi administrator sistem.</p></form></section></main>`;
}
function componentsPage() { return `<div class="wrap page">${heading('SIGAP / FOUNDATIONS', 'Komponen UI', 'Poppins · Light mode · Portal warga & admin')}<div class="component-grid"><section class="card"><h2>Status laporan</h2><p class="muted">Status selalu menggunakan label dan warna.</p><div class="chip-group evidence-note">${SIGAP.statuses.map(badge).join('')}</div></section><section class="card"><h2>Tombol</h2><div class="row">${button('Simpan', 'sample-save', '')}${button('Simpan', 'sample-save')}<button class="btn" disabled>Simpan</button></div></section><section class="card"><h2>Input tiket</h2>${trackForm('component-search')}</section><section class="card"><h2>Warna inti</h2><div class="color-swatches">${[['Navy', '#1E3A8A'], ['Teal', '#0D9488'], ['Canvas', '#F4F6F9'], ['Surface', '#FFFFFF'], ['Border', '#E2E8F0']].map(([name, color]) => `<div class="swatch"><div style="background:${color}"></div><strong>${name}</strong><br>${color}</div>`).join('')}</div></section><section class="card"><h2>Keadaan kosong</h2><div class="empty">${iconBox('inbox')}<h3>Belum ada laporan</h3><p>Tidak ada laporan yang cocok dengan filter saat ini.</p><a class="btn" href="#/admin/laporan">Lihat laporan demo</a></div></section><section class="card"><h2>Loading dan error</h2>${button('Pratinjau memuat', 'preview-loading')}${button('Pratinjau gagal', 'preview-error')}<div id="state-preview" aria-live="polite"></div></section></div></div>`; }
function privacyPage() { return `<div class="wrap page policy">${heading('INFORMASI PRIVASI', 'Privasi dan data laporan', 'Cara SIGAP menyimpan informasi yang Anda kirim.')}<section class="card"><h2>Data yang disimpan</h2><p>Judul, deskripsi, alamat, kategori, wilayah, foto, dan koordinat (jika Anda mengizinkan lokasi) disimpan di server SIGAP agar dapat ditindaklanjuti petugas. Nama dan kontak pelapor tidak diminta.</p><h2>Foto dan lokasi</h2><p>Foto diperkecil di browser lalu diproses ulang di server; data tersembunyi seperti EXIF dihapus. Browser meminta izin lokasi hanya saat Anda menekan “Gunakan lokasi saya”.</p><h2>Siapa yang dapat melihat</h2><p>Siapa pun yang memiliki ID tiket dapat melihat status dan riwayat ringkas. Data internal, alamat rinci, lampiran bukti, serta isi masukan/permintaan peninjauan hanya dapat diakses pengguna berwenang. Masukan warga ditinjau admin triage dan tidak otomatis mengubah status laporan atau kasus.</p><h2>Batas</h2><p>Peta pada aplikasi ini adalah ilustrasi, bukan navigasi. Ini bukan kebijakan resmi instansi; sesuaikan dengan ketentuan lembaga Anda.</p><a class="btn secondary" href="#/">Kembali ke beranda</a></section></div>`; }

function render({ scroll = false } = {}) {
  routeVersion++;
  const [path, query = ''] = (location.hash.slice(1) || '/').split('?');
  route = path.replace(/\/$/, '') || '/';
  routeQuery = new URLSearchParams(query);
  if (route.startsWith('/admin') && !auth.loggedIn) { location.hash = '/login'; return; }
  if (route === '/admin' && auth.loggedIn) {
    const role = store.profile.role || 'admin';
    if (role === 'officer') route = '/admin/tugas';
    if (role === 'verifier') route = '/admin/verifikasi';
  }
  if (route.startsWith('/admin') && auth.loggedIn) {
    const role = store.profile.role || 'admin';
    const allowed = role === 'admin'
      ? ['/admin','/admin/triage','/admin/kasus','/admin/laporan','/admin/peta','/admin/petugas','/admin/akses','/admin/verifikasi','/admin/pengaturan']
      : role === 'triage' ? ['/admin','/admin/triage','/admin/kasus','/admin/laporan','/admin/peta','/admin/pengaturan']
      : role === 'officer' ? ['/admin/tugas','/admin/pengaturan']
      : ['/admin/verifikasi','/admin/kasus','/admin/pengaturan'];
    if (!allowed.includes(route)) route = role === 'officer' ? '/admin/tugas' : role === 'verifier' ? '/admin/verifikasi' : '/admin';
  }
  if (dialog.open) dialog.close();
  const pages = { '/': homePage, '/lapor': reportPage, '/lacak': ticketPage, '/transparansi': transparencyPage, '/admin': dashboardPage, '/admin/triage': triagePage, '/admin/kasus': casesPage, '/admin/tugas': officerTasksPage, '/admin/verifikasi': verifierPage, '/admin/akses': accessPage, '/admin/laporan': reportsPage, '/admin/peta': adminMapPage, '/admin/petugas': officersPage, '/admin/pengaturan': settingsPage, '/komponen': componentsPage, '/privasi': privacyPage };
  if (route === '/login') app.innerHTML = loginPage();
  else {
    const content = pages[route] ? pages[route]() : `<div class="wrap"><section class="empty"><h1>Halaman tidak ditemukan</h1><a class="btn" href="#/">Kembali ke beranda</a></section></div>`;
    app.innerHTML = route.startsWith('/admin') ? adminShell(content) : publicShell(content);
  }
  document.title = `SIGAP | ${$('h1')?.textContent.replace(/\s+/g, ' ').trim() || 'Portal Warga'}`;
  if (loadError && $('#main')) $('#main').insertAdjacentHTML('afterbegin', `<p class="notice error">${e(loadError)}</p>`);
  if (route !== '/lacak') trackState = { id: '', status: 'idle', report: null, error: '' };
  else loadTrack();
  if (route === '/lapor') { uploadPhotos = []; geoLocation = null; }
  if (route === '/login') { try { $('#login-email').value = localStorage.getItem('sigap-email') || ''; } catch {} }
  if (scroll) { window.scrollTo(0, 0); if (keyboardNavigation) $('#main')?.focus({ preventScroll: true }); }
}
function reportDetail(id) {
  const r = store.reports.find(item => item.id === id);
  if (!r) return;
  const officer = store.officers.find(o => o.id === r.officer);
  const content = `<h3 class="detail-title">${e(r.title)}</h3><div class="row">${badge(r.status)}${r.id === 'LPG-401' ? `<span class="badge sla">${icon('check')}SLA terpenuhi</span>` : ''}</div><dl class="details-list">${[['Kategori', r.category], ['Lokasi', r.address || `${r.region}, Jakarta Selatan`], ['Dilaporkan', shortDate(r.date)], ['Petugas', officer ? `${officer.name} · ${officer.division}` : 'Belum ditugaskan'], ...(r.deadline ? [['Batas penanganan', shortDate(r.deadline)]] : [])].map(([label, value]) => `<div><dt>${label}</dt><dd>${e(value)}</dd></div>`).join('')}</dl><h3>Deskripsi warga</h3><p class="muted">${e(r.description || 'Deskripsi lengkap tidak disertakan dalam desain referensi.')}</p><h3>Foto penanganan</h3>${evidence(r)}${r.assignmentNote ? `<h3>Catatan penugasan</h3><p>${e(r.assignmentNote)}</p>` : ''}${r.id === 'LPG-401' ? '<h3>Catatan penyelesaian</h3><div class="notice success"><strong>Ditutup oleh Dimas Saputra</strong><br>14 Des 2026 · 14.20<br>Lubang ditambal dan jalur dibuka kembali.</div>' : ''}`;
  showDialog(`#${e(r.id)}`, content, `${button('Tutup', 'close-dialog')}${button(icon('download') + 'Unduh Detail', 'export-detail', r.status === 'Selesai' ? '' : 'secondary', `data-id="${e(r.id)}"`)}`, true, 'DETAIL LAPORAN');
}
function assignDialog(id) {
  const r = store.reports.find(item => item.id === id);
  if (!r) return;
  const officers = store.officers.filter(o => o.active);
  showDialog('Tugaskan Petugas', `<p>Pilih petugas yang akan menindaklanjuti laporan ini.</p><div class="assignment-report"><strong>#${e(r.id)} / ${e(r.title)}</strong><small>${e(r.category)} · ${e(r.region)}, Jakarta Selatan</small></div><form id="assignment-form" data-id="${e(r.id)}"><div class="field"><label for="assign-officer">Petugas lapangan</label><select name="officer" id="assign-officer" required>${officers.map(o => `<option value="${e(o.id)}" ${r.officer === o.id ? 'selected' : ''}>${e(o.name)} · ${e(o.id)} · ${e(o.division)}</option>`).join('')}</select></div><div class="field"><label for="assign-deadline">Batas penanganan</label><input name="deadline" type="date" id="assign-deadline" min="${r.date}" value="${e(r.deadline || '2026-12-18')}" required></div><div class="field"><label for="assign-note">Catatan penugasan</label><textarea id="assign-note" name="note" rows="3" maxlength="1000" placeholder="Informasi untuk petugas lapangan">${e(r.assignmentNote || '')}</textarea></div><p class="error" role="alert"></p><div class="form-actions">${button('Batal', 'close-dialog')}<button class="btn" type="submit" ${officers.length ? '' : 'disabled'}>Tugaskan</button></div></form>`);
}
function officerDialog(id = '') {
  const officer = store.officers.find(o => o.id === id);
  showDialog(officer ? 'Ubah Petugas' : 'Tambah Petugas', `<p>${officer ? 'Perbarui informasi petugas demo.' : 'Tambahkan petugas untuk penugasan dalam demo ini.'}</p><form id="officer-form" data-id="${e(id)}"><div class="field"><label for="officer-name">Nama lengkap</label><input id="officer-name" name="name" value="${e(officer?.name || '')}" placeholder="Nama petugas" required minlength="2" maxlength="80"></div>${selectField('Divisi', 'division', SIGAP.divisions, officer?.division || 'Bina Marga')}<div class="switch-row"><span>Petugas aktif</span><label class="switch"><input type="checkbox" name="active" aria-label="Petugas aktif" ${!officer || officer.active ? 'checked' : ''}><span class="switch-track"></span></label></div><p class="error" role="alert"></p><div class="form-actions">${button('Batal', 'close-dialog')}<button type="submit" class="btn">Simpan Petugas</button></div></form>`);
}
function downloadFile(filename, data, type = 'text/plain;charset=utf-8') {
  const blob = new Blob([data], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function csvFile(name, headers, rows) {
  const cell = value => `"${String(value ?? '').replace(/^[=+@\-\t\r]/, m => `'${m}`).replaceAll('"', '""')}"`;
  downloadFile(name, '\uFEFF' + [headers, ...rows].map(row => row.map(cell).join(',')).join('\r\n'), 'text/csv;charset=utf-8');
  notify('File CSV berhasil disiapkan.');
}
function exportReports(list) { csvFile('sigap-laporan.csv', ['ID Tiket', 'Laporan', 'Kategori', 'Wilayah', 'Tanggal', 'Status', 'Petugas'], list.map(r => [r.id, r.title, r.category, r.region, r.date, r.status, store.officers.find(o => o.id === r.officer)?.name || ''])); }
function notificationsMarkup() {
  const items = (store.notifications || []).filter(n => store.preferences?.[n.key] !== false);
  return `<section class="notifications" aria-label="Daftar notifikasi"><div class="popover-head"><h2>Notifikasi</h2><button class="link-button" data-action="read-notifications">Tandai semua dibaca</button></div>${items.length ? items.map(n => `<button class="notification-item ${store.notificationsRead ? '' : 'unread'}" data-action="report-detail" data-id="${e(n.id)}">${iconBox(n.icon, n.icon === 'check')}<span><strong>${e(n.title)}</strong><small>#${e(n.id)} · ${e(n.desc)}</small><small>${e(n.time)}</small></span></button>`).join('') : '<p class="no-results-inline">Tidak ada notifikasi untuk preferensi Anda.</p>'}<a class="link-button full" href="#/admin/laporan">Lihat semua laporan ${icon('arrow')}</a></section>`;
}
function loadingMarkup() { return '<div class="loading" role="status" aria-live="polite"><p>Memuat laporan…</p><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div></div>'; }
async function fileToImage(file, maxWidth = 1200) {
  if (!['image/jpeg', 'image/png'].includes(file.type)) throw new Error('Gunakan foto JPG atau PNG.');
  if (file.size > 5 * 1024 * 1024) throw new Error('Ukuran foto melebihi 5 MB. Pilih foto yang lebih kecil.');
  const bitmap = await createImageBitmap(file).catch(() => { throw new Error('Foto tidak dapat dibaca. Pilih berkas gambar yang valid.'); });
  try {
    const scale = Math.min(1, maxWidth / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas'); canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', .8);
  } finally { bitmap.close(); }
}
async function addPhotos(files) {
  const version = routeVersion;
  const error = $('#photo-error');
  if (!error) return;
  error.textContent = '';
  if (uploadPhotos.length + files.length + uploadPending > 3) { error.textContent = 'Maksimal 3 foto. Hapus salah satu foto untuk menggantinya.'; return; }
  uploadPending += files.length;
  const submit = $('#report-form button[type="submit"]');
  if (submit) submit.disabled = true;
  try {
    for (const file of files) {
      const image = await fileToImage(file);
      if (version !== routeVersion) return;
      uploadPhotos.push(image);
    }
  } catch (err) { if (error.isConnected) error.textContent = err.message; }
  finally { uploadPending -= files.length; if (submit?.isConnected) submit.disabled = uploadPending > 0; if (version === routeVersion) renderPhotoPreviews(); }
}
function renderPhotoPreviews() { const el = $('#photo-previews'); if (el) el.innerHTML = uploadPhotos.map((src, i) => `<div class="photo-preview"><img src="${src}" alt="Pratinjau foto ${i + 1}"><button type="button" data-action="remove-photo" data-index="${i}" aria-label="Hapus foto ${i + 1}">${icon('close')}</button></div>`).join(''); }

document.addEventListener('click', async event => {
  if (event.target.closest('.skip-link')) {
    event.preventDefault();
    $('#main')?.focus();
    $('#main')?.scrollIntoView({ block: 'start' });
    return;
  }
  const target = event.target.closest('[data-action]');
  if (!target || target.disabled) return;
  const action = target.dataset.action;
  const id = target.dataset.id;
  try {
    switch (action) {
      case 'close-dialog': dialog.close(); break;
      case 'help': showDialog('Pusat bantuan', '<p>Laporkan masalah fasilitas publik melalui menu Lapor. Setelah mengirim, simpan ID tiket untuk melihat riwayatnya di menu Lacak Tiket.</p><h3>Membuat laporan</h3><p>Isi judul, deskripsi, dan alamat. Foto dapat ditambahkan hingga 3 berkas JPG atau PNG.</p><h3>Mengelola laporan</h3><p>Petugas admin masuk melalui Akses admin, lalu memfilter laporan, menugaskan petugas, dan mengunduh CSV dari ruang kerja admin.</p>', button('Tutup', 'close-dialog', '')); break;
      case 'account': location.hash = '/admin/pengaturan'; break;
      case 'logout': await api('auth/logout', { method: 'POST', body: {} }).catch(() => {}); auth = { loggedIn: false }; csrfToken = ''; store = emptyStore(); location.hash = '/login'; notify('Anda telah keluar.'); break;
      case 'retry-track': trackState = { id: '', status: 'idle', report: null, error: '' }; render(); break;
      case 'menu': { const side = $('.sidebar'); const open = side.classList.toggle('open'); $('.admin-mobile-menu')?.setAttribute('aria-expanded', String(open)); if (open) $('.close-sidebar')?.focus(); else $('.admin-mobile-menu')?.focus(); break; }
      case 'notifications': { const popover = $('#notifications'); const open = popover.hidden; popover.hidden = !open; target.setAttribute('aria-expanded', String(open)); if (open) popover.innerHTML = notificationsMarkup(); break; }
      case 'read-notifications': await api('admin/notifications/read', { method: 'POST', body: {} }); store = { ...store, notificationsRead: true }; $('#notifications').innerHTML = notificationsMarkup(); $('.notification-dot')?.remove(); notify('Semua notifikasi ditandai dibaca.'); break;
      case 'report-detail': if ($('#notifications')) $('#notifications').hidden = true; reportDetail(id); break;
      case 'assign': assignDialog(id); break;
      case 'link-report-case': { const reportId = target.dataset.id; const caseCode = target.dataset.case || ''; if (!confirm(caseCode ? `Hubungkan ${reportId} ke ${caseCode}?` : `Buat kasus utama baru dari ${reportId}?`)) break; const result = await api('admin/triage/link', { method: 'POST', body: { reportId, caseCode } }); await loadAdmin(); await loadPublicStats(); render(); notify(`Laporan dihubungkan ke kasus ${result.caseCode}.`); break; }
      case 'case-detail': caseDetailDialog(target.dataset.code); break;
      case 'review-feedback': feedbackReviewDialog(target.dataset.id); break;
      case 'assign-case': assignCaseDialog(target.dataset.code); break;
      case 'case-start': await api('officer/cases/start', { method: 'POST', body: { caseCode: target.dataset.code } }); await loadAdmin(); render(); notify('Penanganan kasus dimulai.'); break;
      case 'case-upload': caseEvidenceDialog(target.dataset.code); break;
      case 'case-verify': verifyCaseDialog(target.dataset.code); break;
      case 'case-reopen': reopenCaseDialog(target.dataset.code); break;
      case 'add-user': userDialog(); break;
      case 'toggle-user': { const active = target.dataset.active === '1'; if (!confirm(`${active ? 'Aktifkan' : 'Nonaktifkan'} akun ini?`)) break; await api('admin/users/status', { method: 'POST', body: { id: Number(target.dataset.id), active } }); await loadAdmin(); render(); notify(`Akun berhasil ${active ? 'diaktifkan' : 'dinonaktifkan'}.`); break; }
      case 'add-officer': officerDialog(); break;
      case 'edit-officer': officerDialog(id); break;
      case 'reset-filters': reportFilters = { category: '', status: '', region: '', month: '', query: '', page: 1 }; render(); break;
      case 'reports-page': reportFilters.page = Number(target.dataset.page); $('#report-results').innerHTML = reportTable(filteredReports(), { page: reportFilters.page }); break;
      case 'export-reports': exportReports(filteredReports()); break;
      case 'export-map': exportReports(mapReports()); break;
      case 'export-detail': { const r = store.reports.find(item => item.id === id); if (r) downloadFile(`SIGAP-${r.id}.txt`, `SIGAP · DETAIL LAPORAN\n\nID: ${r.id}\nJudul: ${r.title}\nKategori: ${r.category}\nLokasi: ${r.address || r.region}\nTanggal: ${r.date}\nStatus: ${r.status}\n\n${r.description || 'Deskripsi tidak tersedia.'}\n\n${(r.history || []).map(h => `${h.title} | ${h.date}\n${h.note}`).join('\n\n')}`); break; }
      case 'map-status': mapFilters.status = target.dataset.value; render(); break;
      case 'reset-map': mapFilters = { region: '', category: '', status: '' }; render(); break;
      case 'map-detail': { const r = store.reports.find(item => item.id === id); const map = target.closest('.map'); $('.map-popup', map)?.remove(); if (r) map.insertAdjacentHTML('beforeend', `<div class="map-popup"><small>#${e(r.id)}</small><strong>${e(r.title)}</strong><p class="muted">${e(r.region)}, Jakarta Selatan</p>${badge(r.status)}${button('Lihat detail', 'report-detail', 'ghost', `data-id="${e(r.id)}"`)}</div>`); break; }
      case 'zoom-in': case 'zoom-out': { const map = target.closest('.map'); const zoom = Math.max(1, Math.min(2.5, Number(map.dataset.zoom) + (action === 'zoom-in' ? .25 : -.25))); map.dataset.zoom = zoom; $('.map-scene', map).style.transform = `scale(${zoom})`; break; }
      case 'calendar-prev': case 'calendar-next': calendarOffset += action === 'calendar-next' ? 1 : -1; $('.mini-calendar').innerHTML = miniCalendar(); break;
      case 'chart-range': chartRange = target.dataset.value; $$('.range-tabs button').forEach(b => { b.classList.toggle('active', b === target); b.setAttribute('aria-pressed', String(b === target)); }); $('#dashboard-chart').innerHTML = chart(true, chartRange); break;
      case 'officers-page': officerFilters.page = Number(target.dataset.page); $('#officer-results').innerHTML = officersTable(); break;
      case 'reset-officers': officerFilters = { query: '', division: '', status: '', page: 1 }; render(); break;
      case 'export-officers': csvFile('sigap-petugas.csv', ['Nama', 'ID', 'Divisi', 'Status'], filteredOfficers().map(o => [o.name, o.id, o.division, o.active ? 'Aktif' : 'Tidak aktif'])); break;
      case 'settings-tab': settingsTab = target.dataset.value; $$('.tabs button').forEach(b => { const active = b === target; b.classList.toggle('active', active); b.setAttribute('aria-selected', active); b.tabIndex = active ? 0 : -1; }); $('#settings-content').innerHTML = settingsContent(); $('#settings-content').setAttribute('aria-labelledby', target.id); break;
      case 'confirm-reset': showDialog('Reset data demo?', '<p>Seluruh laporan, foto, dan petugas di server akan dihapus lalu diganti data contoh bawaan. Tindakan ini tidak dapat dibatalkan.</p>', button('Batal', 'close-dialog') + button('Hapus dan reset', 'reset-data', 'danger')); break;
      case 'reset-data': await api('admin/reset', { method: 'POST', body: {} }); await loadAdmin(); dialog.close(); render(); notify('Data contoh berhasil dipulihkan.'); break;
      case 'toggle-password': { const input = $('#login-password'); const visible = input.type === 'password'; input.type = visible ? 'text' : 'password'; target.setAttribute('aria-pressed', String(visible)); target.setAttribute('aria-label', visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'); break; }
      case 'forgot': showDialog('Lupa kata sandi', '<p>Hubungi administrator sistem SIGAP untuk mengatur ulang kata sandi. Anda dapat mengganti kata sandi sendiri di Pengaturan > Keamanan setelah masuk.</p>', button('Tutup', 'close-dialog', '')); break;
      case 'remove-photo': uploadPhotos.splice(Number(target.dataset.index), 1); renderPhotoPreviews(); break;
      case 'geolocate': {
        const status = $('#location-status');
        if (!navigator.geolocation) { status.textContent = 'Browser tidak mendukung lokasi. Isi alamat secara manual.'; break; }
        status.textContent = 'Meminta izin dan mencari lokasi…'; target.disabled = true;
        const version = routeVersion;
        navigator.geolocation.getCurrentPosition(position => { if (version !== routeVersion) return; geoLocation = { lat: position.coords.latitude, lng: position.coords.longitude }; status.textContent = `GPS: ${geoLocation.lat.toFixed(5)}, ${geoLocation.lng.toFixed(5)}. Tetap isi alamat kejadian. Peta adalah ilustrasi.`; target.disabled = false; }, error => { if (version !== routeVersion) return; status.textContent = error.code === 1 ? 'Izin lokasi ditolak. Anda tetap dapat mengisi alamat secara manual.' : 'Lokasi belum ditemukan. Coba lagi atau isi alamat secara manual.'; target.disabled = false; }, { timeout: 10000, maximumAge: 60000 });
        break;
      }
      case 'copy-ticket': { const value = target.dataset.id; try { await navigator.clipboard.writeText(value); notify('ID tiket disalin.'); } catch { showDialog('Salin ID tiket', `<p>Salin ID berikut untuk melacak laporan Anda.</p><input class="input" readonly value="${e(value)}" aria-label="ID tiket">`, button('Tutup', 'close-dialog', '')); $('input', dialog).select(); } break; }
      case 'sample-save': notify('Contoh respons tombol simpan.'); break;
      case 'preview-loading': $('#state-preview').innerHTML = loadingMarkup(); break;
      case 'preview-error': $('#state-preview').innerHTML = `<div class="empty"><h3>Laporan gagal dimuat</h3><p>Ini adalah pratinjau keadaan gagal. Coba ulang untuk menampilkan keadaan berhasil.</p>${button('Coba lagi', 'preview-retry', '')}</div>`; break;
      case 'preview-retry': $('#state-preview').innerHTML = '<div class="notice success evidence-note">Laporan berhasil dimuat. Contoh keadaan berhasil.</div>'; break;
    }
  } catch (err) { notify(err.message || 'Tindakan belum berhasil. Coba lagi.'); }
});

document.addEventListener('submit', async event => {
  const form = event.target;
  event.preventDefault();
  const data = new FormData(form);
  const values = Object.fromEntries(data);
  try {
    if (form.id === 'public-feedback-form') {
      const message = String(values.message || '').trim();
      if (message.length < 10 || message.length > 1000) throw new Error('Masukan harus berisi 10 sampai 1000 karakter.');
      await api('public/feedback', { method: 'POST', body: { ticket: form.dataset.ticket, type: values.type, message } });
      form.reset(); notify('Masukan tersimpan. Petugas akan meninjaunya tanpa mengubah status kasus secara otomatis.');
    } else if (form.id === 'feedback-review-form') {
      await api('admin/feedback/review', { method: 'POST', body: { id: Number(form.dataset.id), status: values.status, note: String(values.note || '').trim() } });
      await loadAdmin(); dialog.close(); render(); notify('Hasil peninjauan masukan tersimpan. Status kasus tidak berubah.');
    } else if (['track-form', 'ticket-search', 'component-search'].includes(form.id)) {
      const id = String(values.ticket || '').trim().toUpperCase().replace(/^#/, '');
      if (!/^LPG-\d+$/.test(id)) { $('.error', form).textContent = 'Format ID tiket tidak sesuai. Contoh: LPG-401.'; return; }
      location.hash = `/lacak?id=${encodeURIComponent(id)}`;
    } else if (form.id === 'report-form') {
      const title = String(values.title || '').trim(); const description = String(values.description || '').trim(); const address = String(values.address || '').trim();
      if (title.length < 8 || description.length < 20 || address.length < 5) throw new Error('Isi judul minimal 8 karakter, deskripsi 20 karakter, dan alamat 5 karakter.');
      if (!SIGAP.categories.includes(values.category) || !SIGAP.regions.includes(values.region)) throw new Error('Pilih kategori dan wilayah yang tersedia.');
      if (uploadPending) throw new Error('Tunggu hingga semua foto selesai diproses.');
      const submit = $('button[type="submit"]', form); submit.disabled = true;
      let id;
      try { id = (await api('reports', { method: 'POST', body: { title, description, address, category: values.category, region: values.region, anonymous: data.has('anonymous'), photos: uploadPhotos, coordinates: geoLocation } })).id; }
      finally { submit.disabled = false; }
      form.reset(); uploadPhotos = []; geoLocation = null; renderPhotoPreviews(); await loadPublicStats();
      showDialog('Laporan terkirim', `<p>Laporan Anda sudah diterima SIGAP. Simpan ID tiket untuk memantau statusnya.</p><div class="success-ticket"><small>ID TIKET ANDA</small><strong>${e(id)}</strong>${button(icon('copy') + 'Salin ID tiket', 'copy-ticket', 'ghost', `data-id="${e(id)}"`)}</div>`, button('Tutup', 'close-dialog') + `<a class="btn" href="#/lacak?id=${encodeURIComponent(id)}">Lacak Laporan ${icon('arrow')}</a>`);
    } else if (form.id === 'login-form') {
      const submit = $('button[type="submit"]', form); submit.disabled = true;
      try {
        const result = await api('auth/login', { method: 'POST', body: { email: values.email.trim(), password: values.password } });
        auth = { loggedIn: true }; csrfToken = result.csrf; await loadAdmin(); loadError = '';
      } finally { submit.disabled = false; }
      if (data.has('remember')) localStorage.setItem('sigap-email', values.email); else localStorage.removeItem('sigap-email');
      form.reset(); location.hash = '/admin';
    } else if (form.id === 'report-filters') {
      reportFilters = { category: values.category, status: values.status, region: values.region, month: values.month, query: values.query.trim(), page: 1 };
      const results = $('#report-results'); const version = routeVersion; results.innerHTML = loadingMarkup();
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      if (version === routeVersion) results.innerHTML = reportTable(filteredReports());
    } else if (form.id === 'global-search') {
      reportFilters = { category: '', status: '', region: '', month: '', query: values.query.trim(), page: 1 };
      if (route === '/admin/laporan') render(); else location.hash = '/admin/laporan';
    } else if (form.id === 'map-filters') {
      mapFilters = { ...mapFilters, region: values['map-region'], category: values['map-category'] }; render();
    } else if (form.id === 'officer-filters') {
      updateOfficerFilters(form);
    } else if (form.id === 'case-assignment-form') {
      await api('admin/cases/assign', { method: 'POST', body: { caseCode: form.dataset.code, officerId: values.officerId, reason: String(values.reason || '').trim() } });
      await loadAdmin(); dialog.close(); render(); notify('Penanggung jawab kasus berhasil ditetapkan.');
    } else if (form.id === 'case-evidence-form') {
      if (!caseEvidenceImage) throw new Error('Pilih foto bukti tindakan terlebih dahulu.');
      await api('officer/cases/evidence', { method: 'POST', body: { caseCode: form.dataset.code, caption: String(values.caption || '').trim(), photo: caseEvidenceImage } });
      caseEvidenceImage = ''; await loadAdmin(); dialog.close(); render(); notify('Bukti berhasil dikirim untuk verifikasi.');
    } else if (form.id === 'case-verification-form') {
      const checklist = { relevant: data.has('relevant'), clear: data.has('clear'), complete: data.has('complete') };
      if (values.decision === 'approve' && Object.values(checklist).some(value => !value)) throw new Error('Semua kriteria harus terpenuhi untuk menyetujui penyelesaian. Pilih Minta revisi bila ada bukti yang belum memadai.');
      await api('verifier/cases/decision', { method: 'POST', body: { caseCode: form.dataset.code, decision: values.decision, note: String(values.note || '').trim(), checklist } });
      await loadAdmin(); await loadPublicStats(); dialog.close(); render(); notify(values.decision === 'approve' ? 'Kasus diverifikasi selesai.' : 'Keputusan revisi tersimpan.');
    } else if (form.id === 'case-reopen-form') {
      await api('verifier/cases/decision', { method: 'POST', body: { caseCode: form.dataset.code, decision: 'reopen', note: String(values.note || '').trim(), checklist: {} } });
      await loadAdmin(); await loadPublicStats(); dialog.close(); render(); notify('Kasus dibuka kembali untuk tindak lanjut.');
    } else if (form.id === 'user-form') {
      await api('admin/users', { method: 'POST', body: { name: String(values.name || '').trim(), email: String(values.email || '').trim(), role: values.role, officerId: values.officerId, password: values.password } });
      await loadAdmin(); dialog.close(); render(); notify('Akun SIGAP berhasil dibuat.');
    } else if (form.id === 'officer-form') {
      if (values.name.trim().length < 2 || !SIGAP.divisions.includes(values.division)) throw new Error('Isi nama dan pilih divisi yang valid.');
      await api('admin/officers', { method: 'POST', body: { id: form.dataset.id || '', name: values.name.trim(), division: values.division, active: data.has('active') } });
      await loadAdmin(); dialog.close(); render(); notify('Informasi petugas tersimpan.');
    } else if (form.id === 'profile-form') {
      if (values.name.trim().length < 2 || !values.unit.trim() || !values.region.trim()) throw new Error('Lengkapi nama, unit kerja, dan wilayah.');
      const result = await api('admin/profile', { method: 'POST', body: Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v.trim()])) });
      store = { ...store, profile: result.profile }; render(); notify('Profil tersimpan.');
    } else if (form.id === 'preferences-form') {
      const result = await api('admin/preferences', { method: 'POST', body: { newReport: data.has('newReport'), deadline: data.has('deadline'), completed: data.has('completed') } });
      store = { ...store, preferences: result.preferences }; notify('Preferensi notifikasi tersimpan.');
    } else if (form.id === 'password-form') {
      await api('admin/password', { method: 'POST', body: { current: values.current, new: values.new } });
      form.reset(); notify('Kata sandi berhasil diganti.');
    }
  } catch (err) {
    const error = form.id === 'report-form' ? $('#report-error') : $('.error', form);
    if (error) { error.textContent = err.message || 'Data belum tersimpan. Coba lagi.'; error.scrollIntoView({ block: 'nearest' }); }
    else notify(err.message || 'Tindakan belum berhasil.');
  }
});
function updateOfficerFilters(form) {
  const values = Object.fromEntries(new FormData(form));
  officerFilters = { query: values.query, division: values.division, status: values.status, page: 1 };
  $('#officer-results').innerHTML = officersTable();
}
document.addEventListener('input', event => { if (event.target.matches('#officer-filters input')) updateOfficerFilters($('#officer-filters')); });
document.addEventListener('change', async event => {
  if (event.target.matches('#officer-filters select')) updateOfficerFilters($('#officer-filters'));
  if (event.target.id === 'case-evidence-photo' && event.target.files[0]) {
    try { caseEvidenceImage = await fileToImage(event.target.files[0], 1200); const preview = $('#case-evidence-preview'); if (preview) preview.innerHTML = `<div class="photo-preview"><img src="${caseEvidenceImage}" alt="Pratinjau bukti tindakan"></div>`; }
    catch (err) { const error = $('#case-evidence-form .error'); if (error) error.textContent = err.message; }
  }
  if (event.target.id === 'report-photos') { await addPhotos([...event.target.files]); event.target.value = ''; }
  if (event.target.id === 'profile-photo' && event.target.files[0]) {
    try { const photo = await fileToImage(event.target.files[0], 300); const result = await api('admin/profile', { method: 'POST', body: { ...store.profile, photo } }); store = { ...store, profile: result.profile }; if (route === '/admin/pengaturan') { $('.profile-photo img').src = store.profile.photo; $('.account-button img').src = store.profile.photo; } notify('Foto profil tersimpan.'); }
    catch (err) { notify(err.message); }
  }
});
document.addEventListener('dragover', event => { const zone = event.target.closest('.dropzone'); if (zone) { event.preventDefault(); zone.classList.add('dragging'); } });
document.addEventListener('dragleave', event => event.target.closest('.dropzone')?.classList.remove('dragging'));
document.addEventListener('drop', event => { const zone = event.target.closest('.dropzone'); if (zone) { event.preventDefault(); zone.classList.remove('dragging'); addPhotos([...event.dataTransfer.files]); } });
document.addEventListener('click', event => { if (!event.target.closest('.notification-wrap') && $('#notifications')) { $('#notifications').hidden = true; $('[data-action="notifications"]')?.setAttribute('aria-expanded', 'false'); } });
document.addEventListener('pointerdown', () => { keyboardNavigation = false; });
document.addEventListener('keydown', event => {
  keyboardNavigation = true;
  if (event.key === 'Escape') {
    if ($('#notifications') && !$('#notifications').hidden) { $('#notifications').hidden = true; $('[data-action="notifications"]').setAttribute('aria-expanded', 'false'); $('[data-action="notifications"]').focus(); }
    if ($('.sidebar.open')) { $('.sidebar').classList.remove('open'); $('.admin-mobile-menu').setAttribute('aria-expanded', 'false'); $('.admin-mobile-menu').focus(); }
  }
  if (event.target.matches('[role="tab"]') && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
    event.preventDefault(); const tabs = $$('[role="tab"]'); let index = tabs.indexOf(event.target); index = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length; tabs[index].click(); tabs[index].focus();
  }
});
window.addEventListener('hashchange', async () => {
  const path = (location.hash.slice(1) || '/').split('?')[0];
  if (path.startsWith('/admin') && auth.loggedIn) await refreshAdmin();
  render({ scroll: true });
});
async function init() {
  await loadPublicStats();
  try {
    const me = await api('auth/me');
    if (me.loggedIn) { auth = { loggedIn: true }; csrfToken = me.csrf; await loadAdmin(); }
  } catch (err) { if (err.status === 401) auth = { loggedIn: false }; else { loadError = err.message; auth = { loggedIn: false }; } }
  render();
}
app.innerHTML = loadingMarkup();
init();
