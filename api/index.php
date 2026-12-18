<?php
declare(strict_types=1);
/**
 * SIGAP - REST API
 * Tim Lagek Teko
 *
 * Seluruh permintaan dikirim ke api/index.php?r=<rute>.
 *
 * Kelompok rute:
 *   Publik   : ping, public/track, public/stats, public/feedback, reports (POST)
 *   Auth     : auth/login, auth/logout, auth/me
 *   Workflow : admin/triage/link, admin/cases/assign, officer/cases/start,
 *              officer/cases/evidence, verifier/cases/decision, admin/feedback/review
 *   Admin    : admin/bootstrap, admin/users, admin/officers, admin/profile,
 *              admin/preferences, admin/notifications/read, admin/password, admin/reset
 */
require __DIR__ . '/bootstrap.php';

send_headers();
set_exception_handler(function (Throwable $e) {
    error_log('[SIGAP] ' . $e->getMessage() . ' @ ' . $e->getFile() . ':' . $e->getLine());
    fail(DEBUG ? $e->getMessage() : 'Terjadi kesalahan di server. Coba lagi beberapa saat.', 500);
});

$method = $_SERVER['REQUEST_METHOD'];
$route = trim((string)($_GET['r'] ?? ''), '/');
if ($method === 'OPTIONS') { http_response_code(204); exit; }
if (!in_array($method, ['GET', 'POST'], true)) fail('Metode tidak didukung.', 405);
if ($method === 'POST') check_origin();

switch ($method . ' ' . $route) {
    case 'GET ping':
        q('SELECT 1');
        respond(['status' => 'up', 'time' => date('c')]);

    /* ---------- Media privat (akses terautentikasi) ---------- */
    case 'GET media/profile': {
        $user = require_workspace();
        $uid = filter_var($_GET['id'] ?? null, FILTER_VALIDATE_INT);
        if (!$uid || ((int)$user['id'] !== $uid && ($user['role'] ?? '') !== 'admin')) fail('Berkas tidak ditemukan.', 404);
        $row = q('SELECT photo FROM users WHERE id = ?', [$uid])->fetch();
        serve_private_image($row['photo'] ?? null);
    }

    case 'GET media/report-photo': {
        $user = require_workspace();
        $id = filter_var($_GET['id'] ?? null, FILTER_VALIDATE_INT);
        $row = $id ? q('SELECT p.path, p.report_id FROM report_photos p WHERE p.id = ?', [$id])->fetch() : false;
        if (!$row) fail('Berkas tidak ditemukan.', 404);
        $role = $user['role'] ?? 'admin';
        if ($role === 'officer') {
            $allowed = q('SELECT 1 FROM case_reports cr JOIN assignments a ON a.case_id = cr.case_id WHERE cr.report_id = ? AND a.officer_id = ? AND a.ended_at IS NULL', [$row['report_id'], $user['officer_id'] ?? ''])->fetch();
            if (!$allowed) fail('Anda tidak memiliki akses ke lampiran ini.', 403);
        } elseif ($role === 'verifier') {
            $allowed = q("SELECT 1 FROM case_reports cr JOIN cases c ON c.id = cr.case_id WHERE cr.report_id = ? AND c.status IN ('Menunggu verifikasi','Terverifikasi selesai')", [$row['report_id']])->fetch();
            if (!$allowed) fail('Anda tidak memiliki akses ke lampiran ini.', 403);
        }
        serve_private_image($row['path']);
    }

    case 'GET media/evidence': {
        $user = require_workspace();
        $id = filter_var($_GET['id'] ?? null, FILTER_VALIDATE_INT);
        $row = $id ? q('SELECT e.path, e.case_id FROM evidence_files e WHERE e.id = ?', [$id])->fetch() : false;
        if (!$row) fail('Berkas tidak ditemukan.', 404);
        $role = $user['role'] ?? 'admin';
        if ($role === 'officer') {
            $allowed = q('SELECT 1 FROM assignments WHERE case_id = ? AND officer_id = ? AND ended_at IS NULL', [$row['case_id'], $user['officer_id'] ?? ''])->fetch();
            if (!$allowed) fail('Anda tidak memiliki akses ke lampiran ini.', 403);
        } elseif ($role === 'verifier') {
            $allowed = q("SELECT 1 FROM cases WHERE id = ? AND status IN ('Menunggu verifikasi','Terverifikasi selesai')", [$row['case_id']])->fetch();
            if (!$allowed) fail('Anda tidak memiliki akses ke lampiran ini.', 403);
        }
        serve_private_image($row['path']);
    }

    /* ---------- Publik ---------- */
    case 'GET public/track': {
        $id = parse_ticket($_GET['id'] ?? '');
        $found = fetch_reports('WHERE id = ?', [$id], 1);
        if (!$found) fail('Tiket tidak ditemukan.', 404);
        // Respons publik hanya memuat data yang sudah disaring (tanpa alamat rinci, koordinat, atau lampiran).
        $public = $found[0];
        unset($public['address'], $public['photos'], $public['evidence'], $public['coordinates'],
              $public['officer'], $public['deadline'], $public['assignmentNote']);
        $public['description'] = 'Informasi ringkas laporan disediakan untuk pelacakan publik.';
        $public['history'] = array_map(static function ($event) {
            return ['title' => $event['title'], 'date' => $event['date'], 'note' => 'Pembaruan status tercatat.'];
        }, $public['history'] ?? []);
        $case = q('SELECT c.case_code, c.status FROM case_reports cr JOIN cases c ON c.id = cr.case_id WHERE cr.report_id = ?', [$id])->fetch();
        if ($case) {
            $public['caseCode'] = $case['case_code'];
            $public['caseStatus'] = $case['status'];
            $events = q('SELECT to_status, created_at FROM case_events WHERE case_id = (SELECT case_id FROM case_reports WHERE report_id = ?) ORDER BY id', [$id])->fetchAll();
            $public['caseHistory'] = array_map(static fn($ev) => ['title' => $ev['to_status'] ?: 'Pembaruan kasus', 'date' => id_datetime($ev['created_at']), 'note' => 'Pembaruan proses kasus tercatat.'], $events);
        }
        respond(['report' => $public]);
    }

    case 'GET public/stats': {
        $totalReports = (int)q('SELECT COUNT(*) FROM reports')->fetchColumn();
        $totalCases = (int)q('SELECT COUNT(*) FROM cases')->fetchColumn();
        $verified = (int)q("SELECT COUNT(*) FROM cases WHERE status = 'Terverifikasi selesai'")->fetchColumn();
        $caseStatus = q('SELECT status, COUNT(*) AS n FROM cases GROUP BY status')->fetchAll();
        $byCaseStatus = [];
        foreach ($caseStatus as $row) $byCaseStatus[$row['status']] = (int)$row['n'];
        $categories = q('SELECT category, COUNT(*) AS n FROM cases GROUP BY category ORDER BY n DESC')->fetchAll();
        $recurrences = q("SELECT category, region, COUNT(*) AS total FROM cases WHERE created_at >= ? GROUP BY category, region HAVING COUNT(*) >= 2 ORDER BY total DESC LIMIT 8", [date('Y-m-d H:i:s', strtotime('-90 days'))])->fetchAll();
        // Metrik dihitung hanya dari data yang memiliki cap waktu dan keputusan terkait.
        $medianHours = static function (array $values): ?float {
            $values = array_values(array_filter($values, static fn($v) => is_numeric($v) && $v >= 0));
            if (!$values) return null;
            sort($values, SORT_NUMERIC); $n = count($values); $mid = intdiv($n, 2);
            $seconds = $n % 2 ? $values[$mid] : (($values[$mid - 1] + $values[$mid]) / 2);
            return round($seconds / 3600, 1);
        };
        $responseIntervals = [];
        foreach (q('SELECT r.created_at AS started, cr.linked_at AS ended FROM case_reports cr JOIN reports r ON r.id = cr.report_id')->fetchAll() as $row) {
            $delta = strtotime($row['ended']) - strtotime($row['started']); if ($delta >= 0) $responseIntervals[] = $delta;
        }
        $verificationIntervals = []; $latestApproval = [];
        foreach (q("SELECT v.case_id, v.created_at, c.created_at AS case_created FROM verifications v JOIN cases c ON c.id = v.case_id WHERE v.decision = 'approve' ORDER BY v.created_at")->fetchAll() as $row) $latestApproval[$row['case_id']] = [$row['case_created'], $row['created_at']];
        foreach ($latestApproval as [$started, $ended]) { $delta = strtotime($ended) - strtotime($started); if ($delta >= 0) $verificationIntervals[] = $delta; }
        $evidenceSubmittedCases = (int)q('SELECT COUNT(DISTINCT case_id) FROM evidence_files')->fetchColumn();
        $evidenceAcceptedCases = (int)q("SELECT COUNT(DISTINCT case_id) FROM evidence_files WHERE review_status = 'Disetujui'")->fetchColumn();
        $approvedCases = count($latestApproval);
        $reopenedCases = (int)q("SELECT COUNT(DISTINCT case_id) FROM case_events WHERE event_type IN ('verification_reopen','recurrence_reopened')")->fetchColumn();
        respond(['totalReports' => $totalReports, 'totalCases' => $totalCases, 'verifiedCases' => $verified,
            'completionRate' => $totalCases ? round($verified / $totalCases * 100, 1) : 0,
            'byCaseStatus' => $byCaseStatus, 'categories' => array_map(static fn($r) => ['category' => $r['category'], 'count' => (int)$r['n']], $categories),
            'recurrences' => array_map(static fn($r) => ['category' => $r['category'], 'region' => $r['region'], 'count' => (int)$r['total'], 'periodDays' => 90], $recurrences),
            'processMetrics' => ['responseMedianHours' => $medianHours($responseIntervals), 'responseSamples' => count($responseIntervals),
                'verifiedMedianHours' => $medianHours($verificationIntervals), 'verifiedSamples' => count($verificationIntervals),
                'evidenceAcceptedRate' => $evidenceSubmittedCases ? round($evidenceAcceptedCases / $evidenceSubmittedCases * 100, 1) : null,
                'evidenceSubmittedCases' => $evidenceSubmittedCases, 'reopenedRate' => $approvedCases ? round(min($reopenedCases, $approvedCases) / $approvedCases * 100, 1) : null,
                'approvedCaseSamples' => $approvedCases]]);
    }

    case 'POST public/feedback': {
        $in = body(); $ticketId = parse_ticket($in['ticket'] ?? '');
        $report = q('SELECT id, status FROM reports WHERE id = ?', [$ticketId])->fetch();
        if (!$report) fail('Tiket tidak ditemukan.', 404);
        $type = (string)($in['type'] ?? 'feedback');
        if (!in_array($type, ['feedback', 'review_request'], true)) fail('Jenis masukan tidak valid.', 422);
        $message = text($in, 'message', 10, 1000, 'Masukan harus berisi 10 sampai 1000 karakter.');
        $ip = client_ip(); $key = $ip . '|ticket|' . $ticketId;
        if (throttle_count('feedback', $key, 86400) >= 3) fail('Batas masukan untuk tiket ini tercapai. Coba lagi besok.', 429);
        $pdo = db(); $pdo->beginTransaction();
        try {
            q('INSERT INTO report_feedback (report_id, feedback_type, message, status, created_at) VALUES (?, ?, ?, ?, ?)', [$ticketId, $type, $message, 'Belum ditinjau', now()]);
            $feedbackId = (int)$pdo->lastInsertId();
            $case = q('SELECT case_id FROM case_reports WHERE report_id = ?', [$ticketId])->fetchColumn();
            if ($case) case_event((int)$case, null, 'citizen_feedback', null, null, 'Pelapor mengirim masukan atau permintaan peninjauan. Isi masukan disimpan privat.');
            audit_log(null, 'citizen_feedback_submitted', 'report_feedback', $feedbackId, ['report_id' => $ticketId, 'type' => $type]);
            throttle_hit('feedback', $key);
            $pdo->commit();
        } catch (Throwable $e) { if ($pdo->inTransaction()) $pdo->rollBack(); throw $e; }
        respond(['status' => 'Belum ditinjau', 'message' => 'Masukan tersimpan untuk ditinjau petugas. Masukan tidak mengubah status laporan atau kasus secara otomatis.'], 201);
    }

    case 'POST reports': {
        $ip = client_ip();
        if (throttle_count('report', $ip, 3600) >= (defined('REPORT_LIMIT_PER_HOUR') ? REPORT_LIMIT_PER_HOUR : 5)) fail('Terlalu banyak laporan dari jaringan ini. Coba lagi dalam satu jam.', 429);
        $in = body();
        $title = text($in, 'title', 8, 120, 'Isi judul minimal 8 karakter, deskripsi 20 karakter, dan alamat 5 karakter.');
        $description = text($in, 'description', 20, 2000, 'Isi judul minimal 8 karakter, deskripsi 20 karakter, dan alamat 5 karakter.');
        $address = text($in, 'address', 5, 200, 'Isi judul minimal 8 karakter, deskripsi 20 karakter, dan alamat 5 karakter.');
        $category = $in['category'] ?? ''; $region = $in['region'] ?? '';
        if (!in_array($category, CATEGORIES, true) || !in_array($region, REGIONS, true)) fail('Pilih kategori dan wilayah yang tersedia.', 422);
        $photos = $in['photos'] ?? [];
        if (!is_array($photos) || count($photos) > 3) fail('Maksimal 3 foto.', 422);
        $lat = $lng = null;
        $c = $in['coordinates'] ?? null;
        if (is_array($c) && is_numeric($c['lat'] ?? null) && is_numeric($c['lng'] ?? null) && abs((float)$c['lat']) <= 90 && abs((float)$c['lng']) <= 180) { $lat = round((float)$c['lat'], 6); $lng = round((float)$c['lng'], 6); }
        [$cx, $cy] = REGION_CENTER[$region];
        $saved = [];
        try {
            foreach ($photos as $p) $saved[] = save_image($p);
            $pdo = db(); $pdo->beginTransaction();
            $t = now();
            q('INSERT INTO reports (title, description, address, category, region, anonymous, status, lat, lng, map_x, map_y, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                [$title, $description, $address, $category, $region, empty($in['anonymous']) ? 0 : 1, 'Pending', $lat, $lng, max(5, min(95, $cx + random_int(-9, 9))), max(5, min(95, $cy + random_int(-9, 9))), $t, $t]);
            $id = (int)$pdo->lastInsertId();
            foreach ($saved as $file) q('INSERT INTO report_photos (report_id, kind, path, created_at) VALUES (?, ?, ?, ?)', [$id, 'reporter', $file, $t]);
            add_history($id, 'Diterima', 'Laporan warga tercatat di sistem SIGAP.', $t);
            audit_log(null, 'report_created', 'report', $id, ['category' => $category, 'region' => $region]);
            $pdo->commit();
        } catch (Throwable $e) {
            if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
            foreach ($saved as $file) delete_upload($file);
            throw $e;
        }
        throttle_hit('report', $ip);
        respond(['id' => ticket($id)], 201);
    }

    /* ---------- Auth ---------- */
    case 'POST auth/login': {
        $in = body();
        $email = strtolower(trim((string)($in['email'] ?? '')));
        $password = (string)($in['password'] ?? '');
        $key = client_ip() . '|' . $email;
        if (throttle_count('login', $key, 900) >= (defined('LOGIN_MAX_ATTEMPTS') ? LOGIN_MAX_ATTEMPTS : 5)) fail('Terlalu banyak percobaan masuk. Coba lagi dalam 15 menit.', 429);
        $user = $email !== '' && strlen($password) <= 200 ? q('SELECT * FROM users WHERE email = ? AND COALESCE(is_active, 1) = 1', [$email])->fetch() : false;
        $hash = $user ? $user['password_hash'] : '$2y$10$usesomesillystringforsaltuQ5mWq4m3Ew1kS0JrH1d3k1d9Q1Gyu';
        if (!password_verify($password, $hash) || !$user) {
            throttle_hit('login', $key);
            fail('Email atau kata sandi tidak cocok.', 401);
        }
        start_session();
        session_regenerate_id(true);
        $_SESSION['uid'] = (int)$user['id'];
        $_SESSION['csrf'] = bin2hex(random_bytes(24));
        q('DELETE FROM throttle WHERE bucket = ? AND k = ?', ['login', hash('sha256', $key)]);
        respond(['csrf' => $_SESSION['csrf'], 'profile' => profile_of($user)]);
    }

    case 'GET auth/me': {
        $user = current_user();
        respond($user ? ['loggedIn' => true, 'csrf' => csrf_token(), 'profile' => profile_of($user)] : ['loggedIn' => false]);
    }

    case 'POST auth/logout': {
        start_session();
        $_SESSION = [];
        if (session_status() === PHP_SESSION_ACTIVE) session_destroy();
        respond([]);
    }

    /* ---------- Admin ---------- */
    case 'GET admin/bootstrap': {
        $user = require_workspace();
        $role = $user['role'] ?? 'admin';
        $reports = in_array($role, ['admin', 'triage'], true) ? fetch_reports() : [];
        $cases = fetch_cases_for($user);
        $officers = in_array($role, ['admin', 'triage'], true) ? array_map('officer_row', q('SELECT * FROM officers ORDER BY name')->fetchAll()) : [];
        $users = $role === 'admin' ? q('SELECT u.id, u.name, u.email, u.role, u.officer_id, u.is_active, o.name AS officer_name FROM users u LEFT JOIN officers o ON o.id = u.officer_id ORDER BY u.name')->fetchAll() : [];
        $suggestions = in_array($role, ['admin', 'triage'], true) ? fetch_case_suggestions() : [];
        $feedback = in_array($role, ['admin', 'triage'], true) ? q("SELECT f.id, f.report_id, f.feedback_type, f.message, f.status, f.review_note, f.created_at, r.title AS report_title, r.category, r.region, r.status AS report_status FROM report_feedback f JOIN reports r ON r.id = f.report_id ORDER BY CASE WHEN f.status = 'Belum ditinjau' THEN 0 ELSE 1 END, f.created_at DESC LIMIT 100")->fetchAll() : [];
        $feedback = array_map(static function ($f) { $f['ticket'] = ticket((int)$f['report_id']); return $f; }, $feedback);
        $recurrences = q("SELECT category, region, COUNT(*) AS total FROM cases WHERE created_at >= ? GROUP BY category, region HAVING COUNT(*) >= 2 ORDER BY total DESC LIMIT 12", [date('Y-m-d H:i:s', strtotime('-90 days'))])->fetchAll();
        $recurrences = array_map(static fn($r) => ['category' => $r['category'], 'region' => $r['region'], 'count' => (int)$r['total'], 'periodDays' => 90], $recurrences);
        $latest = q('SELECT MAX(updated_at) FROM reports')->fetchColumn();
        $read = $user['notifications_read_at'] && (!$latest || $user['notifications_read_at'] >= $latest);
        $notifications = [];
        foreach (in_array($role, ['admin', 'triage'], true) ? [
            ['newReport', 'bell', 'Laporan baru diterima', "WHERE status = 'Pending' ORDER BY id DESC"],
            ['deadline', 'clock', 'Batas penanganan mendekat', "WHERE status = 'Diproses' AND deadline IS NOT NULL ORDER BY deadline ASC, id DESC"],
            ['completed', 'check', 'Laporan selesai', "WHERE status = 'Selesai' ORDER BY updated_at DESC, id DESC"],
        ] : [] as [$key, $icon, $title, $query]) {
            $row = q("SELECT id, title, created_at, updated_at, deadline FROM reports $query LIMIT 1")->fetch();
            if (!$row) continue;
            $time = match ($key) {
                'deadline' => 'Batas ' . date('j', strtotime($row['deadline'])) . ' ' . MONTHS_ID[(int)date('n', strtotime($row['deadline'])) - 1] . ' ' . date('Y', strtotime($row['deadline'])),
                'completed' => id_datetime($row['updated_at']),
                default => id_datetime($row['created_at']),
            };
            $notifications[] = ['key' => $key, 'icon' => $icon, 'title' => $title, 'id' => ticket($row['id']), 'desc' => $row['title'], 'time' => $time];
        }
        respond([
            'csrf' => csrf_token(),
            'reports' => $reports,
            'cases' => $cases,
            'suggestions' => $suggestions,
            'feedback' => $feedback,
            'recurrences' => $recurrences,
            'users' => $users,
            'officers' => $officers,
            'profile' => profile_of($user),
            'preferences' => prefs_of($user),
            'notificationsRead' => (bool)$read,
            'notifications' => $notifications,
            'demoReset' => defined('ALLOW_DEMO_RESET') && ALLOW_DEMO_RESET,
        ]);
    }

    case 'POST admin/reports/assign': {
        require_triage();
        fail('Penugasan SIGAP dilakukan pada kasus utama melalui admin/cases/assign, bukan pada laporan individual.', 409);
    }

    case 'POST admin/reports/status': {
        require_triage();
        fail('Status penyelesaian dikendalikan oleh workflow kasus dan verifikator. Gunakan modul kasus utama.', 409);
    }

    /* ---------- Workflow kasus ---------- */
    case 'POST admin/triage/link': {
        $user = require_triage();
        $in = body();
        $reportId = parse_ticket($in['reportId'] ?? '');
        $report = q('SELECT * FROM reports WHERE id = ?', [$reportId])->fetch() ?: fail('Laporan tidak ditemukan.', 404);
        if ($report['status'] === 'Ditolak') fail('Laporan yang ditolak tidak dapat dimasukkan ke kasus.', 409);
        if (q('SELECT id FROM case_reports WHERE report_id = ?', [$reportId])->fetch()) fail('Laporan sudah terhubung ke kasus.', 409);
        $targetCode = trim((string)($in['caseCode'] ?? ''));
        $pdo = db(); $pdo->beginTransaction();
        try {
            if ($targetCode !== '') {
                $case = q('SELECT * FROM cases WHERE case_code = ?', [$targetCode])->fetch() ?: fail('Kasus tujuan tidak ditemukan.', 404);
                if ($case['category'] !== $report['category']) fail('Kategori laporan harus sama dengan kategori kasus utama.', 422);
                $sameRegion = $case['region'] === $report['region'];
                $nearby = false;
                if (!$sameRegion && $report['lat'] !== null && $report['lng'] !== null && $case['lat'] !== null && $case['lng'] !== null) {
                    $lat1 = deg2rad((float)$report['lat']); $lat2 = deg2rad((float)$case['lat']);
                    $dLat = $lat2 - $lat1; $dLng = deg2rad((float)$case['lng'] - (float)$report['lng']);
                    $a = sin($dLat / 2) ** 2 + cos($lat1) * cos($lat2) * sin($dLng / 2) ** 2;
                    $nearby = 6371000 * 2 * atan2(sqrt($a), sqrt(max(0, 1 - $a))) <= 1000;
                }
                if (!$sameRegion && !$nearby) fail('Laporan hanya dapat dihubungkan bila berada di wilayah yang sama atau dalam radius 1 km berdasarkan koordinat yang tersedia.', 422);
                $caseId = (int)$case['id'];
                $oldStatus = $case['status'];
                if ($case['lat'] === null && $report['lat'] !== null) q('UPDATE cases SET lat = ?, lng = ? WHERE id = ?', [$report['lat'], $report['lng'], $caseId]);
                if ($case['status'] === 'Terverifikasi selesai') {
                    q("UPDATE cases SET status = 'Dibuka kembali', updated_at = ? WHERE id = ?", [now(), $caseId]);
                    case_event($caseId, (int)$user['id'], 'recurrence_reopened', 'Terverifikasi selesai', 'Dibuka kembali', 'Laporan baru terkait kasus yang sebelumnya diverifikasi; kasus dibuka kembali untuk ditinjau.');
                    foreach (q('SELECT report_id FROM case_reports WHERE case_id = ?', [$caseId])->fetchAll() as $previousLink) {
                        q("UPDATE reports SET status = 'Diproses', updated_at = ? WHERE id = ?", [now(), $previousLink['report_id']]);
                        add_history((int)$previousLink['report_id'], 'Ditinjau ulang', 'Kasus utama dibuka kembali karena ada laporan baru yang terkait.', now());
                    }
                }
            } else {
                $caseCode = 'SIG-' . date('Ymd') . '-' . strtoupper(bin2hex(random_bytes(2)));
                q('INSERT INTO cases (case_code, title, category, region, address_private, lat, lng, description, status, priority, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                    [$caseCode, $report['title'], $report['category'], $report['region'], $report['address'], $report['lat'], $report['lng'], $report['description'], 'Ditelaah', 'Normal', $user['id'], now(), now()]);
                $caseId = (int)$pdo->lastInsertId();
                $oldStatus = null;
                case_event($caseId, (int)$user['id'], 'case_created', null, 'Ditelaah', 'Kasus utama dibuat dari laporan ' . ticket($reportId) . '.');
            }
            q('INSERT INTO case_reports (case_id, report_id, linked_by, linked_at) VALUES (?, ?, ?, ?)', [$caseId, $reportId, $user['id'], now()]);
            $count = (int)q('SELECT COUNT(*) FROM case_reports WHERE case_id = ?', [$caseId])->fetchColumn();
            if ($targetCode !== '') q('UPDATE cases SET updated_at = ? WHERE id = ?', [now(), $caseId]);
            $currentCaseStatus = (string)q('SELECT status FROM cases WHERE id = ?', [$caseId])->fetchColumn();
            case_event($caseId, (int)$user['id'], 'report_linked', $oldStatus, $currentCaseStatus, 'Laporan ' . ticket($reportId) . ' dihubungkan ke kasus utama. Total laporan terkait: ' . $count . '.');
            q("UPDATE reports SET status = 'Diproses', updated_at = ? WHERE id = ?", [now(), $reportId]);
            add_history($reportId, 'Dikelompokkan', 'Laporan dihubungkan ke kasus utama ' . ($targetCode ?: $caseCode) . '.', now());
            add_history($reportId, 'Diproses', 'Laporan masuk dalam alur penanganan kasus utama.', now());
            audit_log((int)$user['id'], 'report_linked_to_case', 'case', $caseId, ['report_id' => $reportId]);
            $pdo->commit();
            respond(['caseCode' => $targetCode ?: $caseCode, 'caseId' => $caseId, 'reportCount' => $count], 201);
        } catch (Throwable $e) { if ($pdo->inTransaction()) $pdo->rollBack(); throw $e; }
    }

    case 'POST admin/cases/assign': {
        $user = require_triage(); $in = body();
        $code = trim((string)($in['caseCode'] ?? ''));
        $case = q('SELECT * FROM cases WHERE case_code = ?', [$code])->fetch() ?: fail('Kasus tidak ditemukan.', 404);
        if (!in_array($case['status'], ['Ditelaah', 'Ditugaskan', 'Dalam tindakan', 'Dibuka kembali'], true)) fail('Kasus terverifikasi selesai tidak dapat ditugaskan ulang sebelum dibuka kembali.', 409);
        $officerId = trim((string)($in['officerId'] ?? ''));
        $officer = q('SELECT * FROM officers WHERE id = ? AND active = 1', [$officerId])->fetch() ?: fail('Pilih petugas yang aktif.', 422);
        $reason = trim((string)($in['reason'] ?? ''));
        if ($reason === '' || mb_strlen($reason) > 1000) fail('Alasan atau instruksi penugasan wajib diisi (maksimal 1000 karakter).', 422);
        $pdo = db(); $pdo->beginTransaction();
        try {
            q('UPDATE assignments SET ended_at = ? WHERE case_id = ? AND ended_at IS NULL', [now(), $case['id']]);
            q('INSERT INTO assignments (case_id, officer_id, assigned_by, reason, assigned_at) VALUES (?, ?, ?, ?, ?)', [$case['id'], $officerId, $user['id'], $reason, now()]);
            q("UPDATE cases SET status = 'Ditugaskan', updated_at = ? WHERE id = ?", [now(), $case['id']]);
            $linked = q('SELECT report_id FROM case_reports WHERE case_id = ?', [$case['id']])->fetchAll();
            foreach ($linked as $link) {
                q("UPDATE reports SET officer_id = ?, status = 'Diproses', updated_at = ?, assignment_note = ? WHERE id = ?", [$officerId, now(), $reason, $link['report_id']]);
                add_history((int)$link['report_id'], 'Ditugaskan', 'Kasus utama ditugaskan kepada ' . $officer['name'] . '.', now());
            }
            case_event((int)$case['id'], (int)$user['id'], 'assignment_changed', $case['status'], 'Ditugaskan', 'Kasus ditugaskan kepada ' . $officer['name'] . ($reason ? '. ' . $reason : '.'));
            audit_log((int)$user['id'], 'case_assigned', 'case', (int)$case['id'], ['officer_id' => $officerId]);
            $pdo->commit();
        } catch (Throwable $e) { if ($pdo->inTransaction()) $pdo->rollBack(); throw $e; }
        respond(['caseCode' => $code, 'officer' => $officer['name'], 'status' => 'Ditugaskan']);
    }

    case 'POST officer/cases/start': {
        $user = require_officer(); $in = body();
        if (empty($user['officer_id'])) fail('Akun petugas belum dihubungkan dengan data petugas. Hubungi admin.', 403);
        $code = trim((string)($in['caseCode'] ?? ''));
        $case = q('SELECT c.* FROM cases c JOIN assignments a ON a.case_id = c.id WHERE c.case_code = ? AND a.officer_id = ? AND a.ended_at IS NULL', [$code, $user['officer_id']])->fetch() ?: fail('Kasus tidak ditemukan pada daftar tugas Anda.', 404);
        if (!in_array($case['status'], ['Ditugaskan', 'Dibuka kembali', 'Dalam tindakan'], true)) fail('Kasus ini tidak dapat dimulai pada status sekarang.', 409);
        $note = trim((string)($in['note'] ?? 'Petugas mulai melakukan penanganan.'));
        q("UPDATE cases SET status = 'Dalam tindakan', updated_at = ? WHERE id = ?", [now(), $case['id']]);
        case_event((int)$case['id'], (int)$user['id'], 'work_started', $case['status'], 'Dalam tindakan', $note);
        audit_log((int)$user['id'], 'case_work_started', 'case', (int)$case['id']);
        respond(['caseCode' => $code, 'status' => 'Dalam tindakan']);
    }

    case 'POST officer/cases/evidence': {
        $user = require_officer(); $in = body();
        if (empty($user['officer_id'])) fail('Akun petugas belum dihubungkan dengan data petugas. Hubungi admin.', 403);
        $code = trim((string)($in['caseCode'] ?? ''));
        $case = q('SELECT c.* FROM cases c JOIN assignments a ON a.case_id = c.id WHERE c.case_code = ? AND a.officer_id = ? AND a.ended_at IS NULL', [$code, $user['officer_id']])->fetch() ?: fail('Kasus tidak ditemukan pada daftar tugas Anda.', 404);
        if (!in_array($case['status'], ['Dalam tindakan', 'Ditugaskan', 'Dibuka kembali'], true)) fail('Kasus tidak menerima bukti pada status sekarang.', 409);
        $caption = trim((string)($in['caption'] ?? ''));
        if ($caption === '' || mb_strlen($caption) > 1000) fail('Deskripsi bukti wajib diisi (maksimal 1000 karakter).', 422);
        $photo = save_image($in['photo'] ?? null);
        $pdo = db(); $pdo->beginTransaction();
        try {
            q("INSERT INTO evidence_files (case_id, uploaded_by, path, evidence_type, caption, review_status, created_at) VALUES (?, ?, ?, 'after', ?, 'Menunggu', ?)", [$case['id'], $user['id'], $photo, $caption, now()]);
            q("UPDATE cases SET status = 'Menunggu verifikasi', updated_at = ? WHERE id = ?", [now(), $case['id']]);
            case_event((int)$case['id'], (int)$user['id'], 'evidence_submitted', $case['status'], 'Menunggu verifikasi', 'Petugas mengirim bukti tindakan: ' . $caption);
            foreach (q('SELECT report_id FROM case_reports WHERE case_id = ?', [$case['id']])->fetchAll() as $link) add_history((int)$link['report_id'], 'Menunggu verifikasi', 'Petugas mengirim bukti tindakan. Hasil menunggu pemeriksaan verifikator.', now());
            audit_log((int)$user['id'], 'evidence_uploaded', 'case', (int)$case['id']);
            $pdo->commit();
        } catch (Throwable $e) { if ($pdo->inTransaction()) $pdo->rollBack(); delete_upload($photo); throw $e; }
        respond(['caseCode' => $code, 'status' => 'Menunggu verifikasi'], 201);
    }

    case 'POST verifier/cases/decision': {
        $user = require_verifier(); $in = body();
        $code = trim((string)($in['caseCode'] ?? ''));
        $decision = (string)($in['decision'] ?? '');
        if (!in_array($decision, ['approve', 'revision', 'reopen'], true)) fail('Keputusan verifikasi tidak valid.', 422);
        $note = trim((string)($in['note'] ?? ''));
        if ($note === '' || mb_strlen($note) > 1000) fail('Alasan keputusan wajib diisi (maksimal 1000 karakter).', 422);
        $case = q('SELECT * FROM cases WHERE case_code = ?', [$code])->fetch() ?: fail('Kasus tidak ditemukan.', 404);
        if (in_array($decision, ['approve', 'revision'], true) && $case['status'] !== 'Menunggu verifikasi') fail('Kasus tidak sedang menunggu verifikasi.', 409);
        if ($decision === 'reopen' && $case['status'] !== 'Terverifikasi selesai') fail('Hanya kasus yang sudah diverifikasi selesai yang dapat dibuka kembali.', 409);
        $checklist = is_array($in['checklist'] ?? null) ? $in['checklist'] : [];
        if (in_array($decision, ['approve', 'revision'], true)) {
            foreach (['relevant', 'clear', 'complete'] as $criterion) {
                if (!array_key_exists($criterion, $checklist) || !is_bool($checklist[$criterion])) fail('Checklist verifikasi harus memuat tiga kriteria dengan nilai ya/tidak.', 422);
            }
            if ($decision === 'approve' && in_array(false, array_values($checklist), true)) fail('Penyelesaian hanya dapat disetujui bila semua kriteria checklist terpenuhi.', 422);
        }
        $lastEvidence = q('SELECT * FROM evidence_files WHERE case_id = ? ORDER BY id DESC LIMIT 1', [$case['id']])->fetch();
        if ($decision !== 'reopen' && !$lastEvidence) fail('Belum ada bukti tindakan yang dapat diverifikasi.', 409);
        $uploadedByMe = q('SELECT id FROM evidence_files WHERE case_id = ? AND uploaded_by = ? LIMIT 1', [$case['id'], $user['id']])->fetch();
        $assignedOfficer = q('SELECT officer_id FROM assignments WHERE case_id = ? AND ended_at IS NULL ORDER BY id DESC LIMIT 1', [$case['id']])->fetchColumn();
        if ($uploadedByMe || (!empty($user['officer_id']) && $assignedOfficer && $user['officer_id'] === $assignedOfficer)) fail('Petugas pelaksana atau pengunggah bukti tidak boleh memverifikasi kasusnya sendiri.', 403);
        $newStatus = $decision === 'approve' ? 'Terverifikasi selesai' : ($decision === 'reopen' ? 'Dibuka kembali' : 'Dalam tindakan');
        $pdo = db(); $pdo->beginTransaction();
        try {
            q('INSERT INTO verifications (case_id, verifier_id, decision, checklist_json, note, created_at) VALUES (?, ?, ?, ?, ?, ?)', [$case['id'], $user['id'], $decision, json_encode($checklist, JSON_UNESCAPED_UNICODE), $note, now()]);
            if ($lastEvidence) q('UPDATE evidence_files SET review_status = ? WHERE id = ?', [$decision === 'approve' ? 'Disetujui' : 'Perlu revisi', $lastEvidence['id']]);
            q('UPDATE cases SET status = ?, updated_at = ? WHERE id = ?', [$newStatus, now(), $case['id']]);
            case_event((int)$case['id'], (int)$user['id'], 'verification_' . $decision, $case['status'], $newStatus, $note);
            foreach (q('SELECT report_id FROM case_reports WHERE case_id = ?', [$case['id']])->fetchAll() as $link) {
                $reportStatus = $decision === 'approve' ? 'Selesai' : 'Diproses';
                q('UPDATE reports SET status = ?, updated_at = ? WHERE id = ?', [$reportStatus, now(), $link['report_id']]);
                add_history((int)$link['report_id'], $reportStatus, 'Keputusan verifikator: ' . $note, now());
            }
            audit_log((int)$user['id'], 'case_verified_' . $decision, 'case', (int)$case['id'], ['note' => $note]);
            $pdo->commit();
        } catch (Throwable $e) { if ($pdo->inTransaction()) $pdo->rollBack(); throw $e; }
        respond(['caseCode' => $code, 'status' => $newStatus]);
    }

    case 'POST admin/feedback/review': {
        $user = require_triage(); $in = body();
        $id = filter_var($in['id'] ?? null, FILTER_VALIDATE_INT);
        $status = (string)($in['status'] ?? '');
        $note = trim((string)($in['note'] ?? ''));
        if (!$id || !in_array($status, ['Ditinjau', 'Perlu tindak lanjut'], true)) fail('Keputusan peninjauan tidak valid.', 422);
        if ($note === '' || mb_strlen($note) > 1000) fail('Catatan peninjauan wajib diisi (maksimal 1000 karakter).', 422);
        $feedback = q('SELECT * FROM report_feedback WHERE id = ?', [$id])->fetch() ?: fail('Masukan tidak ditemukan.', 404);
        q('UPDATE report_feedback SET status = ?, review_note = ?, reviewed_by = ?, reviewed_at = ? WHERE id = ?', [$status, $note, $user['id'], now(), $id]);
        $caseId = q('SELECT case_id FROM case_reports WHERE report_id = ?', [$feedback['report_id']])->fetchColumn();
        if ($caseId) case_event((int)$caseId, (int)$user['id'], 'feedback_reviewed', null, null, 'Masukan warga ditinjau. Status masukan: ' . $status . '. Catatan internal tersedia pada antrean masukan.');
        audit_log((int)$user['id'], 'citizen_feedback_reviewed', 'report_feedback', (int)$id, ['status' => $status]);
        respond(['id' => (int)$id, 'status' => $status]);
    }

    case 'POST admin/users': {
        $user = require_admin(); $in = body();
        $name = text($in, 'name', 2, 80, 'Nama minimal 2 karakter.');
        $email = strtolower(text($in, 'email', 5, 120, 'Email tidak valid.'));
        $password = (string)($in['password'] ?? '');
        $role = (string)($in['role'] ?? '');
        $officerId = trim((string)($in['officerId'] ?? ''));
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) fail('Alamat email tidak valid.', 422);
        if (strlen($password) < 10 || strlen($password) > 200) fail('Kata sandi minimal 10 karakter.', 422);
        if (!in_array($role, USER_ROLES, true)) fail('Peran akun tidak valid.', 422);
        if ($role === 'officer') {
            if ($officerId === '' || !q('SELECT id FROM officers WHERE id = ? AND active = 1', [$officerId])->fetch()) fail('Pilih petugas aktif untuk akun pelaksana.', 422);
        } else $officerId = null;
        if (q('SELECT id FROM users WHERE email = ?', [$email])->fetch()) fail('Email sudah digunakan.', 409);
        q('INSERT INTO users (name, email, password_hash, phone, role, officer_id, is_active, unit, region, created_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?)', [$name, $email, password_hash($password, PASSWORD_DEFAULT), '', $role, $officerId, 'SIGAP', 'Jakarta Selatan', now()]);
        $id = (int)db()->lastInsertId();
        audit_log((int)$user['id'], 'user_created', 'user', $id, ['role' => $role]);
        respond(['user' => ['id' => $id, 'name' => $name, 'email' => $email, 'role' => $role, 'officerId' => $officerId]], 201);
    }

    case 'POST admin/users/status': {
        $user = require_admin(); $in = body();
        $id = filter_var($in['id'] ?? null, FILTER_VALIDATE_INT);
        $active = !empty($in['active']) ? 1 : 0;
        $target = $id ? q('SELECT id, role, is_active FROM users WHERE id = ?', [$id])->fetch() : false;
        if (!$target) fail('Akun tidak ditemukan.', 404);
        if ((int)$id === (int)$user['id'] && !$active) fail('Anda tidak dapat menonaktifkan akun yang sedang digunakan.', 409);
        if ($target['role'] === 'admin' && !$active) {
            $activeAdmins = (int)q("SELECT COUNT(*) FROM users WHERE role = 'admin' AND is_active = 1")->fetchColumn();
            if ($activeAdmins <= 1) fail('Minimal harus ada satu administrator aktif.', 409);
        }
        q('UPDATE users SET is_active = ? WHERE id = ?', [$active, $id]);
        audit_log((int)$user['id'], $active ? 'user_activated' : 'user_deactivated', 'user', (int)$id);
        respond(['id' => (int)$id, 'isActive' => (bool)$active]);
    }

    case 'POST admin/officers': {
        require_admin();
        $in = body();
        $name = text($in, 'name', 2, 80, 'Isi nama dan pilih divisi yang valid.');
        $division = $in['division'] ?? '';
        if (!in_array($division, DIVISIONS, true)) fail('Isi nama dan pilih divisi yang valid.', 422);
        $active = empty($in['active']) ? 0 : 1;
        $id = (string)($in['id'] ?? '');
        if ($id !== '') {
            if (!q('SELECT id FROM officers WHERE id = ?', [$id])->fetch()) fail('Petugas tidak ditemukan.', 404);
            q('UPDATE officers SET name = ?, division = ?, active = ? WHERE id = ?', [$name, $division, $active, $id]);
        } else {
            $max = 0;
            foreach (q('SELECT id FROM officers')->fetchAll() as $o) $max = max($max, (int)substr($o['id'], 4));
            $id = 'PTG-' . str_pad((string)($max + 1), 3, '0', STR_PAD_LEFT);
            q('INSERT INTO officers (id, name, division, active, created_at) VALUES (?, ?, ?, ?, ?)', [$id, $name, $division, $active, now()]);
        }
        respond(['officer' => officer_row(q('SELECT * FROM officers WHERE id = ?', [$id])->fetch())]);
    }

    case 'POST admin/profile': {
        $user = require_workspace();
        $in = body();
        $name = text($in, 'name', 2, 80, 'Lengkapi nama, unit kerja, dan wilayah.');
        $unit = text($in, 'unit', 1, 80, 'Lengkapi nama, unit kerja, dan wilayah.');
        $region = text($in, 'region', 1, 80, 'Lengkapi nama, unit kerja, dan wilayah.');
        $email = strtolower(text($in, 'email', 3, 120, 'Alamat email tidak valid.'));
        $phone = text($in, 'phone', 8, 25, 'Nomor telepon tidak valid.');
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) fail('Alamat email tidak valid.', 422);
        if (!preg_match('/^[+0-9 ()-]{8,25}$/', $phone)) fail('Nomor telepon tidak valid.', 422);
        if (q('SELECT id FROM users WHERE email = ? AND id <> ?', [$email, $user['id']])->fetch()) fail('Email sudah dipakai akun lain.', 409);
        $photo = $user['photo'];
        if (!empty($in['photo'])) { $photo = save_image($in['photo'], 300); delete_upload($user['photo']); }
        q('UPDATE users SET name = ?, email = ?, phone = ?, unit = ?, region = ?, photo = ? WHERE id = ?', [$name, $email, $phone, $unit, $region, $photo, $user['id']]);
        respond(['profile' => profile_of(q('SELECT * FROM users WHERE id = ?', [$user['id']])->fetch())]);
    }

    case 'POST admin/preferences': {
        $user = require_workspace();
        $in = body();
        $prefs = ['newReport' => !empty($in['newReport']), 'deadline' => !empty($in['deadline']), 'completed' => !empty($in['completed'])];
        q('UPDATE users SET prefs = ? WHERE id = ?', [json_encode($prefs), $user['id']]);
        respond(['preferences' => $prefs]);
    }

    case 'POST admin/notifications/read': {
        $user = require_workspace();
        q('UPDATE users SET notifications_read_at = ? WHERE id = ?', [now(), $user['id']]);
        respond([]);
    }

    case 'POST admin/password': {
        $user = require_workspace();
        $in = body();
        $new = (string)($in['new'] ?? '');
        if (!password_verify((string)($in['current'] ?? ''), $user['password_hash'])) fail('Kata sandi saat ini salah.', 403);
        if (strlen($new) < 10 || strlen($new) > 200) fail('Kata sandi baru minimal 10 karakter.', 422);
        q('UPDATE users SET password_hash = ? WHERE id = ?', [password_hash($new, PASSWORD_DEFAULT), $user['id']]);
        session_regenerate_id(true);
        respond([]);
    }

    case 'POST admin/reset': {
        require_admin();
        if (!(defined('ALLOW_DEMO_RESET') && ALLOW_DEMO_RESET)) fail('Reset data dinonaktifkan di server ini.', 403);
        require __DIR__ . '/seed.php';
        foreach (q('SELECT path FROM report_photos')->fetchAll() as $p) delete_upload($p['path']);
        foreach (q('SELECT path FROM evidence_files')->fetchAll() as $p) delete_upload($p['path']);
        foreach (['report_feedback', 'verifications', 'evidence_files', 'case_events', 'assignments', 'case_reports', 'cases', 'audit_logs', 'report_history', 'report_photos', 'reports', 'officers'] as $table) q("DELETE FROM $table");
        seed_officers(); seed_reports();
        respond([]);
    }

    default:
        fail('Rute tidak ditemukan.', 404);
}
