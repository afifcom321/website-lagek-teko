<?php
declare(strict_types=1);
/**
 * SIGAP - Installer sekali jalan: membuat tabel, akun admin, dan (opsional) data contoh.
 * Akses: https://DOMAIN/api/install.php?key=INSTALL_KEY
 * Hapus berkas ini dari server setelah instalasi berhasil.
 */
require __DIR__ . '/bootstrap.php';
require __DIR__ . '/seed.php';

$cli = PHP_SAPI === 'cli';
header('Content-Type: text/plain; charset=utf-8');
header('Cache-Control: no-store');
$out = function (string $m) { echo $m . "\n"; };
$stop = function (string $m, int $code = 400) use ($out): never { if (!headers_sent()) http_response_code($code); $out($m); exit(1); };

if (!$cli) {
    if (strlen(INSTALL_KEY) < 12 || str_starts_with(INSTALL_KEY, 'GANTI_')) $stop('Ubah INSTALL_KEY di config.php (minimal 12 karakter) lalu coba lagi.', 403);
    if (!hash_equals(INSTALL_KEY, (string)($_GET['key'] ?? ''))) $stop('Kunci instalasi salah.', 403);
}
if (file_exists(__DIR__ . '/install.lock')) $stop('Sudah terpasang (install.lock ada). Hapus install.php dari server.', 409);
if (strlen(ADMIN_PASSWORD) < 10 || str_starts_with(ADMIN_PASSWORD, 'GANTI_')) $stop('Ubah ADMIN_PASSWORD di config.php (minimal 10 karakter).', 400);
if (!filter_var(ADMIN_EMAIL, FILTER_VALIDATE_EMAIL)) $stop('ADMIN_EMAIL tidak valid.', 400);

try {
    $schema = file_get_contents(DB_DRIVER === 'sqlite' ? __DIR__ . '/../tests/schema.sqlite.sql' : __DIR__ . '/schema.sql');
    if ($schema === false || trim($schema) === '') throw new RuntimeException('Berkas skema database tidak tersedia atau kosong.');
    db()->exec($schema);
    // Penyesuaian skema untuk instalasi dari versi sebelumnya.
    $driver = DB_DRIVER;
    $columns = $driver === 'sqlite'
        ? array_column(q('PRAGMA table_info(users)')->fetchAll(), 'name')
        : array_column(q('SHOW COLUMNS FROM users')->fetchAll(), 'Field');
    if (!in_array('role', $columns, true)) {
        db()->exec($driver === 'sqlite' ? "ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'admin'" : "ALTER TABLE users ADD COLUMN role VARCHAR(24) NOT NULL DEFAULT 'admin' AFTER phone");
        $columns[] = 'role';
    }
    if (!in_array('officer_id', $columns, true)) db()->exec($driver === 'sqlite' ? 'ALTER TABLE users ADD COLUMN officer_id TEXT NULL' : 'ALTER TABLE users ADD COLUMN officer_id VARCHAR(12) NULL AFTER role');
    if (!in_array('is_active', $columns, true)) db()->exec($driver === 'sqlite' ? 'ALTER TABLE users ADD COLUMN is_active INTEGER NOT NULL DEFAULT 1' : 'ALTER TABLE users ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1');
    $caseColumns = $driver === 'sqlite'
        ? array_column(q('PRAGMA table_info(cases)')->fetchAll(), 'name')
        : array_column(q('SHOW COLUMNS FROM cases')->fetchAll(), 'Field');
    if (!in_array('lat', $caseColumns, true)) db()->exec($driver === 'sqlite' ? 'ALTER TABLE cases ADD COLUMN lat REAL NULL' : 'ALTER TABLE cases ADD COLUMN lat DECIMAL(9,6) NULL AFTER address_private');
    if (!in_array('lng', $caseColumns, true)) db()->exec($driver === 'sqlite' ? 'ALTER TABLE cases ADD COLUMN lng REAL NULL' : 'ALTER TABLE cases ADD COLUMN lng DECIMAL(9,6) NULL AFTER lat');
    $out('Tabel dan migrasi database dibuat.');

    if ((int)q('SELECT COUNT(*) FROM users')->fetchColumn() === 0) {
        q('INSERT INTO users (name, email, password_hash, phone, unit, region, role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [ADMIN_NAME, strtolower(ADMIN_EMAIL), password_hash(ADMIN_PASSWORD, PASSWORD_DEFAULT), '+62 812 3456 7890', 'Layanan Publik', 'Jakarta Selatan', 'admin', now()]);
        $out('Akun admin dibuat: ' . strtolower(ADMIN_EMAIL));
    } else $out('Akun admin sudah ada, dilewati.');

    if (SEED_DEMO_DATA && (int)q('SELECT COUNT(*) FROM reports')->fetchColumn() === 0) {
        seed_officers(); seed_reports();
        $out('Data contoh dimasukkan (8 laporan, 7 petugas).');
    }
    @file_put_contents(__DIR__ . '/install.lock', date('c'));
    $out("\nSELESAI. Sekarang hapus api/install.php dari server.");
} catch (Throwable $e) {
    $stop('Gagal: ' . (DEBUG ? $e->getMessage() : 'periksa kredensial database di config.php.'), 500);
}
