"""Uji cleanup saat setup atau skenario gagal. Jalankan: python3 tests/isolation_test.py"""
import runpy, shutil, subprocess, sys, tempfile, types
from pathlib import Path
from unittest.mock import Mock, patch

ROOT = Path(__file__).resolve().parents[1]


def check_isolation(script, failure):
    with tempfile.TemporaryDirectory(prefix='sigap-isolation-') as temp:
        source = Path(temp) / 'source'
        shutil.copytree(ROOT, source, ignore=shutil.ignore_patterns('.git', 'uploads', 'install.lock', '__pycache__'))
        originals = {
            source / 'api/install.lock': b'installed before tests',
            source / 'api/uploads' / ('a' * 28 + '.jpg'): b'existing photo',
            source / 'api/uploads/notes.txt': b'existing file',
        }
        for path, content in originals.items():
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(content)
        workdirs = []
        server = Mock()
        if failure == 'server-timeout':
            server.wait.side_effect = [subprocess.TimeoutExpired('php', 3), 0]

        def run(command, **kwargs):
            if command == ['php', '-m']:
                return subprocess.CompletedProcess(command, 0, 'pdo_sqlite\ngd\n', '')
            assert command == ['php', 'api/install.php'], command
            app = Path(kwargs['cwd'])
            workdirs.append(app)
            lock = app / 'api/install.lock'
            if lock.exists():
                return subprocess.CompletedProcess(command, 1, 'Sudah terpasang', '')
            assert Path(kwargs['env']['SIGAP_CONFIG']) == app / 'tests/config.test.php'
            assert not Path(kwargs['env']['SIGAP_TEST_DB']).is_relative_to(source)
            lock.write_text('installed by test')
            uploads = app / 'api/uploads'
            uploads.mkdir()
            (uploads / ('b' * 28 + '.jpg')).write_bytes(b'test photo')
            return subprocess.CompletedProcess(command, 1 if failure == 'install' else 0,
                                               'setup gagal' if failure == 'install' else 'SELESAI', '')

        def start(command, **kwargs):
            assert Path(command[-1]) == workdirs[-1]
            if failure == 'server-start':
                raise RuntimeError('server gagal dimulai')
            return server

        playwright = types.ModuleType('playwright.sync_api')
        playwright.sync_playwright = Mock()
        playwright.expect = Mock()
        modules = {'playwright': types.ModuleType('playwright'), 'playwright.sync_api': playwright}
        with patch.dict(sys.modules, modules), patch('subprocess.run', side_effect=run), \
                patch('subprocess.Popen', side_effect=start), \
                patch('time.sleep', side_effect=RuntimeError('skenario gagal')):
            try:
                runpy.run_path(str(source / 'tests' / script), run_name='__main__')
            except (RuntimeError, AssertionError) as exc:
                error = str(exc)
            else:
                raise AssertionError('Skenario seharusnya gagal')

        for path, content in originals.items():
            assert path.exists() and path.read_bytes() == content, f'File asli berubah: {path}'
        expected = {'install': 'setup gagal', 'server-start': 'server gagal dimulai'}.get(failure, 'skenario gagal')
        assert expected in error, error
        assert workdirs and all(app != source and not app.parent.exists() for app in workdirs)
        if failure in ('scenario', 'server-timeout'):
            server.terminate.assert_called_once()
            if failure == 'server-timeout':
                server.kill.assert_called_once()
                assert server.wait.call_count == 2
            else:
                server.wait.assert_called_once_with(timeout=3)
        print(f'PASS {script}: {failure}, file asli utuh dan direktori sementara dibersihkan')


for script in ('api_test.py', 'e2e.py'):
    for failure in ('install', 'server-start', 'scenario', 'server-timeout'):
        check_isolation(script, failure)
