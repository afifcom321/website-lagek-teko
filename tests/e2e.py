"""Uji end-to-end browser SIGAP (membutuhkan PDO SQLite, GD, Playwright, Chromium).
Jalankan: python3 tests/e2e.py
"""
import base64, os, shutil, socket, subprocess, sys, tempfile, time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
modules = subprocess.run(['php', '-m'], capture_output=True, text=True).stdout.lower()
if not all(x in modules for x in ['pdo_sqlite', 'gd']):
    print('SKIP browser E2E: PHP pdo_sqlite dan gd harus terpasang.')
    sys.exit(0)
try:
    from playwright.sync_api import sync_playwright, expect
except ImportError:
    print('SKIP browser E2E: pasang dependency playwright dan Chromium.')
    sys.exit(0)

with socket.socket() as sock:
    sock.bind(('127.0.0.1', 0)); PORT = sock.getsockname()[1]
BASE = f'http://127.0.0.1:{PORT}'
TMP = None
server = None
PNG = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAEklEQVR4AWL6z8DwH4SZGKAAAAAA//8qMqaOAAAABklEQVQDADYSBAFv606fAAAAAElFTkSuQmCC')

try:
    TMP = Path(tempfile.mkdtemp(prefix='sigap-e2e-'))
    app = TMP / 'app'
    shutil.copytree(ROOT / 'api', app / 'api', ignore=shutil.ignore_patterns('uploads', 'install.lock'))
    shutil.copytree(ROOT / 'assets', app / 'assets')
    for name in ('index.html', 'app.js', 'data.js', 'styles.css'):
        shutil.copy2(ROOT / name, app / name)
    (app / 'tests').mkdir()
    for name in ('config.test.php', 'schema.sqlite.sql'):
        shutil.copy2(ROOT / 'tests' / name, app / 'tests' / name)
    ENV = dict(os.environ, SIGAP_CONFIG=str(app / 'tests/config.test.php'), SIGAP_TEST_DB=str(TMP / 'sigap.sqlite'))
    installed = subprocess.run(['php', 'api/install.php'], cwd=app, env=ENV, capture_output=True, text=True)
    assert 'SELESAI' in installed.stdout, installed.stdout + installed.stderr
    server = subprocess.Popen(['php', '-S', f'127.0.0.1:{PORT}', '-t', str(app)], env=ENV, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1)

    with sync_playwright() as p:
        browser = p.chromium.launch()
        context = browser.new_context(viewport={'width': 1440, 'height': 1000}, reduced_motion='reduce')
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))

        def go(path):
            page.goto(BASE + '/#' + path)
            page.wait_for_load_state('networkidle')

        def login(email, password):
            go('/login')
            page.locator('#login-email').fill(email)
            page.locator('#login-password').fill(password)
            page.get_by_role('button', name='Masuk', exact=False).click()
            page.wait_for_load_state('networkidle')

        # Pengajuan laporan publik.
        go('/')
        expect(page.locator('h1')).to_contain_text('Laporan Anda')
        go('/lapor')
        page.locator('#report-title').fill('Lampu jalan mati di gang E2E')
        page.locator('#report-description').fill('Lampu jalan tidak menyala dan area menjadi gelap saat malam hari.')
        page.locator('#report-address').fill('Jalan uji dekat persimpangan, Tebet')
        page.locator('#region').select_option('Tebet')
        page.locator('input[name="category"][value="Penerangan"]').check()
        page.get_by_role('button', name='Kirim Laporan').click()
        expect(page.get_by_role('heading', name='Laporan terkirim')).to_be_visible()
        ticket = page.locator('.success-ticket strong').inner_text()
        assert ticket == 'LPG-407', ticket
        page.get_by_role('button', name='Tutup').click()
        print('PASS warga: laporan baru tersimpan dan nomor tiket ditampilkan')

        # Admin triage membuat kasus utama.
        login('ayu@example.com', 'PasswordUji2026!')
        go('/admin/triage')
        selector = page.locator(f'[data-action="link-report-case"][data-id="{ticket}"][data-case=""]')
        page.once('dialog', lambda dialog: dialog.accept())
        selector.click()
        expect(page.locator('#toast')).to_contain_text('Laporan dihubungkan')
        go('/admin/kasus')
        code_text = page.locator('.case-card .eyebrow').filter(has_text='Penerangan').first.inner_text()
        case_code = code_text.split(' · ')[0]
        assert case_code.startswith('SIG-'), case_code
        print('PASS triage: laporan dibentuk menjadi satu kasus utama')

        # Admin membuat dua akun terpisah sesuai peran.
        go('/admin/akses')
        page.locator('[data-action="add-user"]').click()
        page.locator('#user-name').fill('Petugas E2E')
        page.locator('#user-email').fill('petugas-e2e@sigap.test')
        page.locator('#user-role').select_option('officer')
        page.locator('#user-officer').select_option('PTG-014')
        page.locator('#user-password').fill('PetugasE2E2026!')
        page.get_by_role('button', name='Buat akun').click()
        expect(page.locator('#toast')).to_contain_text('Akun SIGAP berhasil dibuat')
        page.locator('[data-action="add-user"]').click()
        page.locator('#user-name').fill('Verifikator E2E')
        page.locator('#user-email').fill('verifikator-e2e@sigap.test')
        page.locator('#user-role').select_option('verifier')
        page.locator('#user-password').fill('VerifikatorE2E2026!')
        page.get_by_role('button', name='Buat akun').click()
        expect(page.locator('#toast')).to_contain_text('Akun SIGAP berhasil dibuat')
        print('PASS akses: akun petugas dan verifikator terpisah dibuat')

        # Admin menugaskan kasus kepada petugas.
        go('/admin/kasus')
        page.locator(f'[data-action="assign-case"][data-code="{case_code}"]').click()
        page.locator('#case-officer').select_option('PTG-014')
        page.locator('#case-reason').fill('Periksa sambungan dan ganti komponen lampu.')
        page.get_by_role('button', name='Simpan penugasan').click()
        expect(page.locator('#toast')).to_contain_text('Penanggung jawab kasus')
        print('PASS admin: kasus ditugaskan kepada petugas aktif')

        # Petugas memulai penanganan dan mengunggah bukti.
        login('petugas-e2e@sigap.test', 'PetugasE2E2026!')
        expect(page.get_by_role('heading', name='Tugas saya')).to_be_visible()
        page.locator(f'[data-action="case-start"][data-code="{case_code}"]').click()
        expect(page.locator('#toast')).to_contain_text('Penanganan kasus dimulai')
        page.locator(f'[data-action="case-upload"][data-code="{case_code}"]').click()
        page.locator('#case-evidence-photo').set_input_files({'name': 'bukti.png', 'mimeType': 'image/png', 'buffer': PNG})
        page.locator('#evidence-caption').fill('Lampu telah diganti dan diuji menyala.')
        page.get_by_role('button', name='Kirim untuk verifikasi').click()
        expect(page.locator('#toast')).to_contain_text('Bukti berhasil dikirim')
        print('PASS petugas: mulai penanganan dan kirim bukti privat')

        # Verifikator berbeda memeriksa dan menyetujui pekerjaan.
        login('verifikator-e2e@sigap.test', 'VerifikatorE2E2026!')
        expect(page.get_by_role('heading', name='Verifikasi penyelesaian')).to_be_visible()
        page.locator(f'[data-action="case-verify"][data-code="{case_code}"]').click()
        page.locator('input[name="relevant"]').check()
        page.locator('input[name="clear"]').check()
        page.locator('input[name="complete"]').check()
        page.locator('#verification-note').fill('Lokasi, foto, dan tindakan sesuai.')
        page.get_by_role('button', name='Simpan keputusan').click()
        expect(page.locator('#toast')).to_contain_text('Kasus diverifikasi selesai')
        print('PASS verifikator: checklist lengkap dan penyelesaian diverifikasi')

        # Pembukaan kembali kasus setelah terverifikasi selesai.
        page.locator(f'[data-action="case-reopen"][data-code="{case_code}"]').click()
        page.locator('#reopen-note').fill('Warga melaporkan lampu kembali padam setelah verifikasi.')
        page.get_by_role('button', name='Buka kembali kasus').click()
        expect(page.locator('#toast')).to_contain_text('Kasus dibuka kembali')
        go('/admin/kasus')
        expect(page.locator('.case-card').filter(has_text=case_code)).to_contain_text('Dibuka kembali')
        print('PASS tinjauan ulang: kasus terverifikasi dapat dibuka kembali dengan alasan')

        # Pelacakan publik dan masukan warga terpisah dari status kasus.
        go('/lacak?id=' + ticket)
        expect(page.locator('.ticket-summary')).to_contain_text(ticket)
        expect(page.locator('.ticket-result')).to_contain_text(case_code)
        expect(page.locator('.ticket-result')).to_contain_text('Dibuka kembali')
        assert not page.locator('.ticket-result img').count()
        page.locator('#feedback-type').select_option('review_request')
        page.locator('#feedback-message').fill('Mohon periksa kembali kondisi lampu yang masih berkedip pada malam hari.')
        page.get_by_role('button', name='Kirim masukan').click()
        expect(page.locator('#toast')).to_contain_text('Masukan tersimpan')
        print('PASS publik: pelacakan aman dan permintaan peninjauan dapat dikirim')

        # Triage meninjau masukan secara privat tanpa mengubah status kasus.
        login('ayu@example.com', 'PasswordUji2026!')
        go('/admin/triage')
        expect(page.locator('.feedback-inbox')).to_contain_text(ticket)
        page.locator('[data-action="review-feedback"]').first.click()
        page.locator('#feedback-review-status').select_option('Perlu tindak lanjut')
        page.locator('#feedback-review-note').fill('Diteruskan kepada unit untuk pemeriksaan lanjutan.')
        page.get_by_role('button', name='Simpan hasil tinjauan').click()
        expect(page.locator('#toast')).to_contain_text('Hasil peninjauan masukan tersimpan')
        go('/lacak?id=' + ticket)
        expect(page.locator('.ticket-result')).to_contain_text('Dibuka kembali')
        print('PASS triage: masukan ditinjau tanpa mengubah status kasus otomatis')

        assert not errors, errors
        browser.close()
    print('\nSemua alur browser SIGAP lulus.')
finally:
    try:
        if server:
            server.terminate()
            try:
                server.wait(timeout=3)
            except subprocess.TimeoutExpired:
                server.kill(); server.wait()
    finally:
        if TMP is not None:
            shutil.rmtree(TMP)
