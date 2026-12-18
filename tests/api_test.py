"""Uji integrasi API SIGAP (PHP + PDO SQLite + GD).
Jalankan: python3 tests/api_test.py
"""
from __future__ import annotations
import base64, json, os, shutil, socket, subprocess, sys, tempfile, time, urllib.request, urllib.error, http.cookiejar
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MODULES = subprocess.run(['php', '-m'], capture_output=True, text=True).stdout.lower()
REQUIRED = ['pdo_sqlite', 'gd']
missing = [name for name in REQUIRED if name not in MODULES]
if missing:
    print('SKIP API integration: modul PHP belum tersedia: ' + ', '.join(missing))
    print('Install pdo_sqlite dan gd, lalu jalankan kembali: python3 tests/api_test.py')
    sys.exit(0)

with socket.socket() as sock:
    sock.bind(('127.0.0.1', 0)); PORT = sock.getsockname()[1]
BASE = f'http://127.0.0.1:{PORT}/api/index.php'
SERVER = None
TMP = None
FAILS: list[str] = []


def check(name: str, condition: bool, detail=''):
    print(('PASS ' if condition else 'FAIL ') + name + ('' if condition else f' :: {detail}'))
    if not condition: FAILS.append(name)


def png_data_url():
    # PNG 8x8 valid; server mengonversinya ke JPEG tanpa metadata.
    import struct, zlib
    raw = b''.join(b'\x00' + b'\x00\x80\x20' * 8 for _ in range(8))
    def chunk(kind, payload):
        data = struct.pack('>I', len(payload)) + kind + payload
        return data + struct.pack('>I', zlib.crc32(kind + payload) & 0xffffffff)
    png = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', 8, 8, 8, 2, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(raw)) + chunk(b'IEND', b'')
    return 'data:image/png;base64,' + base64.b64encode(png).decode()


class Client:
    def __init__(self):
        jar = http.cookiejar.CookieJar()
        self.opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))
        self.csrf = ''

    def request(self, route, method='GET', body=None, params='', raw=False, origin=None):
        url = f'{BASE}?r={route}{params}'
        headers = {}
        if body is not None: headers['Content-Type'] = 'application/json'
        if self.csrf: headers['X-CSRF-Token'] = self.csrf
        if origin: headers['Origin'] = origin
        req = urllib.request.Request(url, data=json.dumps(body).encode() if body is not None else None, headers=headers, method=method)
        try:
            response = self.opener.open(req)
            payload = response.read()
            return response.status, (payload if raw else json.loads(payload)), response.headers
        except urllib.error.HTTPError as exc:
            payload = exc.read()
            try: parsed = payload if raw else json.loads(payload)
            except Exception: parsed = payload
            return exc.code, parsed, exc.headers

    def login(self, email, password):
        status, data, _ = self.request('auth/login', 'POST', {'email': email, 'password': password})
        if status == 200: self.csrf = data['csrf']
        return status, data

    def post(self, route, data): return self.request(route, 'POST', data)


def create_report(client, title, lat=-6.2300, lng=106.8500):
    status, data, _ = client.request('reports', 'POST', {
        'title': title,
        'description': 'Lampu jalan tidak menyala dan area menjadi gelap pada malam hari.',
        'address': 'Jalan uji dekat persimpangan, Tebet',
        'category': 'Penerangan', 'region': 'Tebet', 'anonymous': True,
        'coordinates': {'lat': lat, 'lng': lng}, 'photos': []
    })
    return status, data.get('id')


try:
    TMP = Path(tempfile.mkdtemp(prefix='sigap-test-'))
    app = TMP / 'app'
    shutil.copytree(ROOT / 'api', app / 'api', ignore=shutil.ignore_patterns('uploads', 'install.lock'))
    (app / 'tests').mkdir()
    for name in ('config.test.php', 'schema.sqlite.sql'):
        shutil.copy2(ROOT / 'tests' / name, app / 'tests' / name)
    ENV = dict(os.environ, SIGAP_CONFIG=str(app / 'tests/config.test.php'), SIGAP_TEST_DB=str(TMP / 'sigap.sqlite'))
    inst = subprocess.run(['php', 'api/install.php'], cwd=app, env=ENV, capture_output=True, text=True)
    if 'SELESAI' not in inst.stdout:
        raise RuntimeError('Install gagal: ' + inst.stdout + inst.stderr)
    SERVER = subprocess.Popen(['php', '-S', f'127.0.0.1:{PORT}', '-t', str(app)], env=ENV,
                              stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1.0)

    public = Client(); admin = Client(); officer = Client(); verifier = Client()
    s, d, _ = public.request('ping'); check('API aktif', s == 200 and d.get('status') == 'up', str(d))
    s, d, _ = public.request('public/stats'); check('statistik publik tersedia', s == 200 and 'totalCases' in d and 'processMetrics' in d, str(d))
    s, d = admin.login('ayu@example.com', 'PasswordUji2026!'); check('login admin', s == 200)
    csrf = admin.csrf
    s, data, _ = admin.request('admin/bootstrap'); check('bootstrap admin', s == 200 and len(data['reports']) == 8, str(data)[:300])

    # Buat laporan, buat kasus utama, lalu kelompokkan laporan berdekatan ke kasus tersebut.
    s, first_id = create_report(public, 'Lampu jalan mati di gang utama')
    check('warga membuat laporan pertama', s == 201 and first_id == 'LPG-407', str(first_id))
    s, d, _ = admin.post('admin/triage/link', {'reportId': first_id, 'caseCode': ''})
    case_code = d.get('caseCode')
    check('triage membuat kasus utama', s == 201 and case_code and case_code.startswith('SIG-'), str(d))

    s, second_id = create_report(public, 'Lampu jalan mati dekat gang utama', lat=-6.2302, lng=106.8502)
    check('warga membuat laporan kedua', s == 201 and second_id == 'LPG-408', str(second_id))
    s, boot, _ = admin.request('admin/bootstrap')
    suggestions = next((x for x in boot.get('suggestions', []) if x['reportId'] == second_id), None)
    check('rekomendasi duplikasi memakai kategori/lokasi/kata kunci/waktu', bool(suggestions and any(m['code'] == case_code for m in suggestions['matches'])), str(suggestions))
    s, d, _ = admin.post('admin/triage/link', {'reportId': second_id, 'caseCode': case_code})
    check('laporan terhubung tanpa menghapus nomor asli', s == 201 and d.get('reportCount') == 2, str(d))

    # Buat akun dengan peran berbeda.
    s, d, _ = admin.post('admin/users', {'name': 'Petugas Uji', 'email': 'petugas@sigap.test', 'role': 'officer', 'officerId': 'PTG-014', 'password': 'PetugasUji2026!'})
    check('admin membuat akun petugas', s == 201, str(d))
    s, d, _ = admin.post('admin/users', {'name': 'Verifikator Uji', 'email': 'verifikator@sigap.test', 'role': 'verifier', 'password': 'VerifikatorUji2026!'})
    check('admin membuat akun verifikator berbeda', s == 201, str(d))
    s, d, _ = admin.post('admin/cases/assign', {'caseCode': case_code, 'officerId': 'PTG-014', 'reason': 'Periksa sambungan listrik dan ganti komponen lampu.'})
    check('admin menugaskan kasus utama', s == 200 and d.get('status') == 'Ditugaskan', str(d))

    # Petugas hanya dapat melihat dan menangani kasus yang ditugaskan.
    s, d = officer.login('petugas@sigap.test', 'PetugasUji2026!')
    check('login petugas', s == 200)
    s, data, _ = officer.request('admin/bootstrap')
    check('petugas hanya melihat tugas terkait', s == 200 and len(data['cases']) == 1 and data['cases'][0]['code'] == case_code and not data['reports'])
    s, d, _ = officer.post('officer/cases/start', {'caseCode': case_code, 'note': 'Pemeriksaan lapangan dimulai.'})
    check('petugas memulai tindakan', s == 200 and d.get('status') == 'Dalam tindakan', str(d))
    s, d, _ = officer.post('verifier/cases/decision', {'caseCode': case_code, 'decision': 'approve', 'note': 'Tidak boleh', 'checklist': {'relevant': True, 'clear': True, 'complete': True}})
    check('petugas tidak dapat memverifikasi', s == 403, str(d))
    s, d, _ = officer.post('officer/cases/evidence', {'caseCode': case_code, 'caption': 'Lampu diganti dan diuji menyala.', 'photo': png_data_url()})
    check('petugas mengirim bukti privat', s == 201 and d.get('status') == 'Menunggu verifikasi', str(d))

    # Verifikator independen memeriksa bukti privat dan meminta revisi.
    s, d = verifier.login('verifikator@sigap.test', 'VerifikatorUji2026!')
    check('login verifikator independen', s == 200)
    s, d, _ = verifier.post('verifier/cases/decision', {'caseCode': case_code, 'decision': 'approve', 'note': 'Satu kriteria belum terpenuhi.', 'checklist': {'relevant': True, 'clear': False, 'complete': True}})
    check('API menolak persetujuan dengan checklist tidak lengkap', s == 422, str(d))
    s, data, _ = verifier.request('admin/bootstrap')
    pending = next((c for c in data.get('cases', []) if c['code'] == case_code), None)
    check('verifikator melihat antrean verifikasi', s == 200 and bool(pending), str(data.get('cases')))
    if pending and pending['evidence']:
        s, image_data, headers = verifier.request('media/evidence', params='&id=' + str(pending['evidence'][0]['id']), raw=True)
        check('bukti dapat diakses verifikator berwenang', s == 200 and headers.get_content_type() == 'image/jpeg' and len(image_data) > 100)
    s, d, _ = verifier.post('verifier/cases/decision', {'caseCode': case_code, 'decision': 'revision', 'note': 'Foto kurang menunjukkan kondisi setelah perbaikan.', 'checklist': {'relevant': True, 'clear': False, 'complete': False}})
    check('verifikator meminta revisi dengan checklist parsial', s == 200 and d.get('status') == 'Dalam tindakan', str(d))

    # Petugas mengunggah bukti perbaikan; verifikator independen menyetujui.
    officer = Client(); s, _ = officer.login('petugas@sigap.test', 'PetugasUji2026!')
    s, d, _ = officer.post('officer/cases/evidence', {'caseCode': case_code, 'caption': 'Foto uji setelah penggantian lampu dan pengujian malam.', 'photo': png_data_url()})
    check('petugas mengirim bukti revisi', s == 201, str(d))
    verifier = Client(); s, _ = verifier.login('verifikator@sigap.test', 'VerifikatorUji2026!')
    s, d, _ = verifier.post('verifier/cases/decision', {'caseCode': case_code, 'decision': 'approve', 'note': 'Lokasi dan tindakan sesuai, bukti jelas.', 'checklist': {'relevant': True, 'clear': True, 'complete': True}})
    check('verifikator menyetujui hasil dengan checklist lengkap', s == 200 and d.get('status') == 'Terverifikasi selesai', str(d))

    # Pelacakan publik tidak boleh menampilkan lokasi presisi maupun bukti mentah.
    s, d, _ = public.request('public/track', params='&id=' + first_id)
    report = d.get('report', {})
    check('pelacakan publik menunjukkan kasus utama', s == 200 and report.get('caseCode') == case_code and report.get('caseStatus') == 'Terverifikasi selesai')
    check('pelacakan publik menyaring data sensitif', not any(k in report for k in ['address', 'coordinates', 'photos', 'evidence', 'officer', 'assignmentNote']))
    s, d, _ = public.request('public/track', params='&id=' + second_id)
    check('status kedua laporan sinkron setelah verifikasi', s == 200 and d['report']['status'] == 'Selesai')

    # Masukan warga bersifat privat, ditinjau triage, dan tidak mengubah status kasus.
    s, d, _ = public.post('public/feedback', {'ticket': first_id, 'type': 'review_request', 'message': 'Mohon periksa kembali kondisi lampu karena masih berkedip pada malam hari.'})
    check('pelapor dapat mengirim permintaan peninjauan', s == 201 and d.get('status') == 'Belum ditinjau', str(d))
    s, boot, _ = admin.request('admin/bootstrap')
    feedback_item = next((f for f in boot.get('feedback', []) if f['ticket'] == first_id), None)
    check('masukan privat muncul pada antrean triage', s == 200 and bool(feedback_item and feedback_item['feedback_type'] == 'review_request'), str(boot.get('feedback', [])))
    s, d, _ = admin.post('admin/feedback/review', {'id': feedback_item['id'] if feedback_item else 0, 'status': 'Perlu tindak lanjut', 'note': 'Diteruskan kepada petugas untuk pemeriksaan lapangan.'})
    check('triage dapat meninjau masukan tanpa mengubah status kasus', s == 200 and d.get('status') == 'Perlu tindak lanjut', str(d))
    s, track, _ = public.request('public/track', params='&id=' + first_id)
    check('isi masukan tidak diekspos pada pelacakan publik dan status tetap terverifikasi', s == 200 and 'feedback' not in track['report'] and track['report']['caseStatus'] == 'Terverifikasi selesai')
    s, stats, _ = public.request('public/stats')
    pm = stats.get('processMetrics', {})
    check('metrik waktu dan rasio menyertakan ukuran sampel', s == 200 and pm.get('verifiedSamples', 0) >= 1 and pm.get('evidenceSubmittedCases', 0) >= 1, str(pm))

    # Laporan baru yang terhubung membuka kembali kasus terverifikasi; kasus terpisah memicu sinyal berulang.
    s, third_id = create_report(public, 'Lampu jalan kembali mati di gang utama')
    s, d, _ = admin.post('admin/triage/link', {'reportId': third_id, 'caseCode': case_code})
    check('laporan baru membuka kembali kasus terverifikasi', s == 201 and d.get('caseCode') == case_code)
    s, d, _ = admin.request('admin/bootstrap')
    case_now = next((c for c in d.get('cases', []) if c['code'] == case_code), None)
    check('kasus kembali ke status Dibuka kembali', bool(case_now and case_now['status'] == 'Dibuka kembali'))
    s, public_first, _ = public.request('public/track', params='&id=' + first_id)
    check('status laporan lama ikut sinkron saat kasus dibuka kembali', s == 200 and public_first['report']['status'] == 'Diproses' and public_first['report']['caseStatus'] == 'Dibuka kembali')

    s, fourth_id = create_report(public, 'Lampu penerangan jalan tidak berfungsi di area lain')
    s, d, _ = admin.post('admin/triage/link', {'reportId': fourth_id, 'caseCode': ''})
    check('triage dapat membuat kasus terpisah untuk mengukur pola berulang', s == 201, str(d))
    s, d, _ = public.request('public/stats')
    repeated = any(x['category'] == 'Penerangan' and x['region'] == 'Tebet' and x['count'] >= 2 for x in d.get('recurrences', []))
    check('dashboard publik memberi sinyal berulang berbasis aturan', s == 200 and repeated, str(d.get('recurrences')))

    s, d, _ = admin.post('admin/reports/status', {'id': first_id, 'status': 'Selesai'})
    check('endpoint lama tidak dapat menutup tiket individual', s == 409, str(d))
    s, d, _ = public.request('public/track', params='&id=invalid')
    check('validasi ID tiket publik', s == 422, str(d))

    print('\n' + ('GAGAL: ' + ', '.join(FAILS) if FAILS else 'Semua skenario integrasi API SIGAP lulus.'))
finally:
    try:
        if SERVER:
            SERVER.terminate()
            try:
                SERVER.wait(timeout=3)
            except subprocess.TimeoutExpired:
                SERVER.kill(); SERVER.wait()
    finally:
        if TMP is not None:
            shutil.rmtree(TMP)

sys.exit(1 if FAILS else 0)
