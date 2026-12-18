<?php
declare(strict_types=1);
// Data contoh (sinkron dengan data.js). Digunakan oleh install.php dan fitur reset data demo.

function seed_officers(): void {
    $rows = [
        ['PTG-014', 'Dimas Saputra', 'Bina Marga', 1], ['PTG-022', 'Nadia Putri', 'Drainase', 1],
        ['PTG-008', 'Rizky Ramadhan', 'Penerangan Jalan', 1], ['PTG-019', 'Siti Maharani', 'Kebersihan', 1],
        ['PTG-011', 'Fajar Hidayat', 'Bina Marga', 0], ['PTG-024', 'Maya Wulandari', 'Drainase', 1],
        ['PTG-017', 'Ari Wibowo', 'Kebersihan', 1],
    ];
    foreach ($rows as [$id, $name, $division, $active]) {
        q('INSERT INTO officers (id, name, division, active, created_at) VALUES (?, ?, ?, ?, ?)', [$id, $name, $division, $active, now()]);
    }
}

function seed_reports(): void {
    // [id, judul, kategori, wilayah, tanggal, status, petugas, x, y]
    $rows = [
        [399, 'Genangan dekat pasar', 'Drainase', 'Tebet', '2026-12-10', 'Diproses', null, 65, 78],
        [400, 'Lampu taman padam', 'Penerangan', 'Setiabudi', '2026-12-11', 'Selesai', null, 80, 54],
        [401, 'Lubang di Jalan Tebet Raya', 'Jalan & trotoar', 'Tebet', '2026-12-12', 'Selesai', 'PTG-014', 54, 61],
        [402, 'Laporan duplikat', 'Drainase', 'Tebet', '2026-12-13', 'Ditolak', null, 61, 39],
        [403, 'Trotoar rusak', 'Jalan & trotoar', 'Tebet', '2026-12-15', 'Pending', null, 39, 28],
        [404, 'Sampah menumpuk', 'Sampah', 'Mampang', '2026-12-16', 'Diproses', null, 22, 43],
        [405, 'Saluran tersumbat', 'Drainase', 'Pancoran', '2026-12-16', 'Diproses', 'PTG-022', 29, 67],
        [406, 'Lampu jalan padam', 'Penerangan', 'Setiabudi', '2026-12-17', 'Pending', null, 76, 28],
    ];
    foreach ($rows as [$id, $title, $cat, $region, $date, $status, $officer, $x, $y]) {
        $is401 = $id === 401;
        $address = $is401 ? 'Jl. Tebet Raya, Jakarta Selatan' : "$region, Jakarta Selatan";
        $desc = $is401 ? 'Lubang di jalur kiri dekat persimpangan mengganggu pengendara, terutama saat hujan.' : "$title di wilayah $region. Data contoh SIGAP.";
        q('INSERT INTO reports (id, title, description, address, category, region, anonymous, status, map_x, map_y, officer_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?)',
            [$id, $title, $desc, $address, $cat, $region, $status, $x, $y, $officer, "$date 08:30:00", "$date 08:30:00"]);
    }
    // Riwayat lengkap untuk laporan contoh LPG-401.
    q('UPDATE reports SET created_at = ?, updated_at = ? WHERE id = 401', ['2026-12-12 08:42:00', '2026-12-14 14:20:00']);
    foreach ([
        ['Diterima', 'Laporan warga tercatat di sistem SIGAP.', '2026-12-12 08:42:00'],
        ['Diverifikasi', 'Lokasi dan foto diverifikasi oleh admin.', '2026-12-12 10:15:00'],
        ['Diproses', 'Tim lapangan mulai menambal lubang.', '2026-12-13 09:30:00'],
        ['Selesai', 'Permukaan jalan kembali aman dilalui.', '2026-12-14 14:20:00'],
    ] as [$t, $n, $at]) add_history(401, $t, $n, $at);
    q('INSERT INTO report_photos (report_id, kind, path, created_at) VALUES (401, ?, ?, ?)', ['before', 'assets/before.webp', '2026-12-12 08:42:00']);
    q('INSERT INTO report_photos (report_id, kind, path, created_at) VALUES (401, ?, ?, ?)', ['after', 'assets/after.webp', '2026-12-14 14:20:00']);
    foreach ($rows as [$id, , , , $date, $status]) {
        if ($id === 401) continue;
        add_history($id, 'Diterima', 'Laporan warga tercatat di sistem SIGAP.', "$date 08:30:00");
        if ($status !== 'Pending') add_history($id, $status, 'Status diperbarui oleh admin.', "$date 15:00:00");
    }
}
