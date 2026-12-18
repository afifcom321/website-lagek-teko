<?php
declare(strict_types=1);
/**
 * SIGAP - Migrasi database ke alur case-first untuk instalasi yang sudah ada.
 * Akses sekali: /api/upgrade.php?key=INSTALL_KEY, lalu hapus berkas ini dari server.
 */
require __DIR__ . '/bootstrap.php';
header('Content-Type: text/plain; charset=utf-8');
header('Cache-Control: no-store');
if (strlen(INSTALL_KEY) < 12 || str_starts_with(INSTALL_KEY, 'GANTI_')) { http_response_code(403); exit("INSTALL_KEY belum dikonfigurasi.\n"); }
if (!hash_equals(INSTALL_KEY, (string)($_GET['key'] ?? ''))) { http_response_code(403); exit("Kunci migrasi tidak valid.\n"); }
try {
    $schema = file_get_contents(DB_DRIVER === 'sqlite' ? __DIR__ . '/../tests/schema.sqlite.sql' : __DIR__ . '/schema.sql');
    if ($schema === false || trim($schema) === '') throw new RuntimeException('Berkas skema database tidak tersedia atau kosong.');
    db()->exec($schema);
    $columns = DB_DRIVER === 'sqlite'
        ? array_column(q('PRAGMA table_info(users)')->fetchAll(), 'name')
        : array_column(q('SHOW COLUMNS FROM users')->fetchAll(), 'Field');
    // Skema awal belum memiliki kolom role; akun lama dipertahankan sebagai admin.
    if (!in_array('role', $columns, true)) {
        db()->exec(DB_DRIVER === 'sqlite' ? "ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'admin'" : "ALTER TABLE users ADD COLUMN role VARCHAR(24) NOT NULL DEFAULT 'admin' AFTER phone");
        $columns[] = 'role';
    }
    if (!in_array('officer_id', $columns, true)) db()->exec(DB_DRIVER === 'sqlite' ? 'ALTER TABLE users ADD COLUMN officer_id TEXT NULL' : 'ALTER TABLE users ADD COLUMN officer_id VARCHAR(12) NULL AFTER role');
    if (!in_array('is_active', $columns, true)) db()->exec(DB_DRIVER === 'sqlite' ? 'ALTER TABLE users ADD COLUMN is_active INTEGER NOT NULL DEFAULT 1' : 'ALTER TABLE users ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1');
    $caseColumns = DB_DRIVER === 'sqlite'
        ? array_column(q('PRAGMA table_info(cases)')->fetchAll(), 'name')
        : array_column(q('SHOW COLUMNS FROM cases')->fetchAll(), 'Field');
    if (!in_array('lat', $caseColumns, true)) db()->exec(DB_DRIVER === 'sqlite' ? 'ALTER TABLE cases ADD COLUMN lat REAL NULL' : 'ALTER TABLE cases ADD COLUMN lat DECIMAL(9,6) NULL AFTER address_private');
    if (!in_array('lng', $caseColumns, true)) db()->exec(DB_DRIVER === 'sqlite' ? 'ALTER TABLE cases ADD COLUMN lng REAL NULL' : 'ALTER TABLE cases ADD COLUMN lng DECIMAL(9,6) NULL AFTER lat');
    echo "Migrasi SIGAP selesai. Tabel workflow, antrean masukan warga, dan kolom tambahan sudah tersedia.\n";
    echo "HAPUS api/upgrade.php dari server setelah pesan ini.\n";
} catch (Throwable $e) {
    http_response_code(500);
    echo 'Migrasi gagal: ' . (DEBUG ? $e->getMessage() : 'periksa konfigurasi database dan log server.') . "\n";
}
