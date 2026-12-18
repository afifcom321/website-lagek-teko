"""Uji installer dan upgrade PHP: python3 tests/migration_test.py [--mysql]."""
import argparse, json, os, secrets, shutil, subprocess, tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--mysql', action='store_true', help='Gunakan database MySQL sementara (memerlukan CREATE/DROP DATABASE).')
args = parser.parse_args()
driver = 'mysql' if args.mysql else 'sqlite'

with tempfile.TemporaryDirectory(prefix='sigap-migration-') as temp:
    app = Path(temp) / 'app'
    shutil.copytree(ROOT / 'api', app / 'api', ignore=shutil.ignore_patterns('uploads', 'install.lock'))
    (app / 'tests').mkdir()
    shutil.copy2(ROOT / 'tests/schema.sqlite.sql', app / 'tests/schema.sqlite.sql')
    config = app / 'tests/config.php'
    config.write_text("<?php foreach (json_decode(getenv('SIGAP_TEST_SETTINGS'), true) as $key => $value) define($key, $value);", encoding='utf-8')
    settings = {
        'DB_DRIVER': driver,
        'DB_HOST': os.environ.get('SIGAP_TEST_MYSQL_HOST', '127.0.0.1'),
        'DB_USER': os.environ.get('SIGAP_TEST_MYSQL_USER', 'root'),
        'DB_PASS': os.environ.get('SIGAP_TEST_MYSQL_PASS', ''),
        'DB_NAME': 'sigap_test_' + secrets.token_hex(8) if args.mysql else str(Path(temp) / 'sigap.sqlite'),
        'INSTALL_KEY': 'kunci-uji-1234567', 'ADMIN_NAME': 'Admin Uji',
        'ADMIN_EMAIL': 'admin@sigap.test', 'ADMIN_PASSWORD': 'PasswordUji2026!',
        'SEED_DEMO_DATA': True, 'TIMEZONE': 'Asia/Jakarta', 'DEBUG': True,
    }
    env = dict(os.environ, SIGAP_CONFIG=str(config), SIGAP_TEST_SETTINGS=json.dumps(settings))

    def php(code, *params):
        return subprocess.run(['php', '-r', code, *params], cwd=app, env=env, capture_output=True, text=True, encoding='utf-8')

    def sql(statement):
        result = php('require "api/bootstrap.php"; db()->exec($argv[1]);', statement)
        assert result.returncode == 0, result.stdout + result.stderr

    def rows(statement):
        result = php('require "api/bootstrap.php"; echo json_encode(q($argv[1])->fetchAll());', statement)
        assert result.returncode == 0, result.stdout + result.stderr
        return json.loads(result.stdout)

    def run_script(name, success, key=settings['INSTALL_KEY']):
        result = php('$_GET["key"] = $argv[1]; require $argv[2];', key, 'api/' + name + '.php')
        output = result.stdout + result.stderr
        marker = 'SELESAI.' if name == 'install' else 'Migrasi SIGAP selesai.'
        assert (marker in output) == success, output
        if success:
            assert result.returncode == 0, output
        return output

    def server_sql(statement):
        result = php('require getenv("SIGAP_CONFIG"); $pdo = new PDO("mysql:host=" . DB_HOST, DB_USER, DB_PASS, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]); $pdo->exec($argv[1]);', statement)
        assert result.returncode == 0, result.stdout + result.stderr

    def check_tables():
        tables = rows('SHOW TABLES' if args.mysql else "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")
        assert {next(iter(row.values())) for row in tables} == {
            'users', 'officers', 'reports', 'report_photos', 'report_history', 'throttle',
            'cases', 'case_reports', 'assignments', 'case_events', 'evidence_files',
            'verifications', 'audit_logs', 'report_feedback',
        }

    created = False
    try:
        if args.mysql:
            server_sql(f"CREATE DATABASE `{settings['DB_NAME']}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci")
            created = True
        run_script('install', True)
        check_tables()
        lock = app / 'api/install.lock'
        assert lock.is_file()
        assert len(rows('SELECT id FROM reports')) == 8
        assert rows('SELECT email, role, is_active FROM users') == [{'email': 'admin@sigap.test', 'role': 'admin', 'is_active': 1}]
        assert 'Sudah terpasang' in run_script('install', False)
        print(f'PASS {driver}: instalasi lengkap dan instalasi ulang ditolak')

        sql("INSERT INTO cases (case_code,title,category,region,address_private,description,status,created_at,updated_at) VALUES ('SIG-OLD','Kasus lama','Drainase','Tebet','Alamat privat','Catatan; tetap utuh','Dalam tindakan','2026-01-01','2026-01-01')")
        preserved = {table: rows(f'SELECT * FROM {table} ORDER BY id') for table in ('users', 'officers', 'reports', 'report_photos', 'report_history', 'cases')}
        lock_contents = lock.read_bytes()
        for table in ('report_feedback', 'audit_logs', 'verifications', 'evidence_files', 'case_events', 'assignments', 'case_reports'):
            sql(f'DROP TABLE {table}')
        for table, columns in (('users', ('role', 'officer_id', 'is_active')), ('cases', ('lat', 'lng'))):
            for column in columns:
                sql(f'ALTER TABLE {table} DROP COLUMN {column}')
        assert 'Kunci migrasi tidak valid' in run_script('upgrade', False, key='salah')
        for attempt in range(2):
            run_script('upgrade', True)
            check_tables()
            for table, original in preserved.items():
                assert rows(f'SELECT * FROM {table} ORDER BY id') == original, table
            assert lock.read_bytes() == lock_contents
        print(f'PASS {driver}: upgrade berulang memulihkan tabel/kolom dan mempertahankan seluruh data lama')

        schema = app / ('api/schema.sql' if args.mysql else 'tests/schema.sqlite.sql')
        original_schema = schema.read_text(encoding='utf-8')
        lock.unlink()
        schema.write_text(original_schema + '\nSQL_TIDAK_VALID;\n', encoding='utf-8')
        assert 'Gagal:' in run_script('install', False)
        assert not lock.exists()
        assert 'Migrasi gagal:' in run_script('upgrade', False)
        schema.write_text('', encoding='utf-8')
        assert 'Gagal:' in run_script('install', False)
        assert not lock.exists()
        assert 'Migrasi gagal:' in run_script('upgrade', False)
        schema.unlink()
        assert 'Gagal:' in run_script('install', False)
        assert not lock.exists()
        assert 'Migrasi gagal:' in run_script('upgrade', False)
        schema.write_text(original_schema + "\n-- Komentar; bukan pemisah SQL.\nUPDATE cases SET description='Catatan; tetap utuh' WHERE case_code='SIG-OLD';\n", encoding='utf-8')
        run_script('install', True)
        run_script('upgrade', True)
        check_tables()
        assert lock.is_file()
        for table, original in preserved.items():
            assert rows(f'SELECT * FROM {table} ORDER BY id') == original, table
        print(f'PASS {driver}: skema gagal tidak dilaporkan sukses; percobaan ulang mempertahankan data dan titik koma')
    finally:
        if created:
            server_sql(f"DROP DATABASE `{settings['DB_NAME']}`")
