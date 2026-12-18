<?php
declare(strict_types=1);

require getenv('SIGAP_CONFIG') ?: __DIR__ . '/config.php';

date_default_timezone_set(defined('TIMEZONE') ? TIMEZONE : 'Asia/Jakarta');
ini_set('display_errors', '0');
if (!function_exists('mb_internal_encoding')) {
    function mb_internal_encoding(?string $encoding = null): string|bool { return $encoding === null ? 'UTF-8' : true; }
}
if (!function_exists('mb_strlen')) {
    function mb_strlen(string $value, ?string $encoding = null): int {
        return preg_match_all('/./us', $value, $matches) ?: 0;
    }
}
mb_internal_encoding('UTF-8');

const CATEGORIES = ['Jalan & trotoar', 'Drainase', 'Penerangan', 'Sampah', 'Lainnya'];
const REGIONS = ['Tebet', 'Pancoran', 'Setiabudi', 'Mampang'];
const STATUSES = ['Pending', 'Diproses', 'Selesai', 'Ditolak'];
const DIVISIONS = ['Bina Marga', 'Drainase', 'Penerangan Jalan', 'Kebersihan'];
const CASE_STATUSES = ['Diterima', 'Ditelaah', 'Ditugaskan', 'Dalam tindakan', 'Menunggu verifikasi', 'Terverifikasi selesai', 'Dibuka kembali'];
const USER_ROLES = ['admin', 'triage', 'officer', 'verifier'];
const REGION_CENTER = ['Tebet' => [45, 35], 'Pancoran' => [30, 65], 'Setiabudi' => [75, 35], 'Mampang' => [25, 42]];
const MAX_BODY_BYTES = 8 * 1024 * 1024;
const MAX_PHOTO_BYTES = 4 * 1024 * 1024;
const MONTHS_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

/* ---------- Respons ---------- */

function send_headers(): void {
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    header('Referrer-Policy: same-origin');
}

function respond(array $data, int $code = 200): never {
    http_response_code($code);
    send_headers();
    echo json_encode(['ok' => $code < 400] + $data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

function fail(string $message, int $code = 400): never {
    respond(['error' => $message], $code);
}

/* ---------- Database ---------- */

function db(): PDO {
    static $pdo = null;
    if ($pdo) return $pdo;
    $options = [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC];
    if (DB_DRIVER === 'sqlite') { // khusus lingkungan pengujian
        $pdo = new PDO('sqlite:' . DB_NAME, null, null, $options);
        $pdo->exec('PRAGMA foreign_keys = ON');
    } else {
        $pdo = new PDO('mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4', DB_USER, DB_PASS, $options + [PDO::ATTR_EMULATE_PREPARES => false]);
    }
    return $pdo;
}

function q(string $sql, array $params = []): PDOStatement {
    $stmt = db()->prepare($sql);
    foreach (array_values($params) as $i => $value) {
        $stmt->bindValue($i + 1, $value, is_int($value) ? PDO::PARAM_INT : (is_null($value) ? PDO::PARAM_NULL : PDO::PARAM_STR));
    }
    $stmt->execute();
    return $stmt;
}

function now(): string { return date('Y-m-d H:i:s'); }

/* ---------- Input ---------- */

function check_origin(): void {
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origin === '') return;
    $host = strtolower((string)parse_url($origin, PHP_URL_HOST));
    $self = strtolower(preg_replace('/:\d+$/', '', (string)($_SERVER['HTTP_HOST'] ?? '')));
    if ($host !== $self) fail('Permintaan dari asal yang tidak diizinkan.', 403);
}

function body(): array {
    if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > MAX_BODY_BYTES) fail('Data terlalu besar. Kurangi jumlah atau ukuran foto.', 413);
    $raw = file_get_contents('php://input', false, null, 0, MAX_BODY_BYTES + 1);
    if ($raw === false || $raw === '') return [];
    if (strlen($raw) > MAX_BODY_BYTES) fail('Data terlalu besar. Kurangi jumlah atau ukuran foto.', 413);
    $data = json_decode($raw, true);
    if (!is_array($data)) fail('Format data tidak valid.', 400);
    return $data;
}

function text(array $in, string $key, int $min, int $max, string $message): string {
    $value = $in[$key] ?? '';
    if (!is_string($value)) fail($message, 422);
    $value = trim(preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F]/u', '', $value) ?? '');
    $len = mb_strlen($value);
    if ($len < $min || $len > $max) fail($message, 422);
    return $value;
}

function client_ip(): string {
    $header = defined('CLIENT_IP_HEADER') ? CLIENT_IP_HEADER : '';
    $ip = $header !== '' ? trim(explode(',', (string)($_SERVER[$header] ?? ''))[0]) : '';
    return filter_var($ip, FILTER_VALIDATE_IP) ? $ip : (string)($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0');
}

/* ---------- Pembatasan laju ---------- */

function throttle_count(string $bucket, string $key, int $windowSeconds): int {
    $since = date('Y-m-d H:i:s', time() - $windowSeconds);
    return (int)q('SELECT COUNT(*) FROM throttle WHERE bucket = ? AND k = ? AND created_at >= ?', [$bucket, hash('sha256', $key), $since])->fetchColumn();
}

function throttle_hit(string $bucket, string $key): void {
    q('INSERT INTO throttle (bucket, k, created_at) VALUES (?, ?, ?)', [$bucket, hash('sha256', $key), now()]);
    if (random_int(1, 50) === 1) q('DELETE FROM throttle WHERE created_at < ?', [date('Y-m-d H:i:s', time() - 86400)]);
}

/* ---------- Sesi dan otorisasi ---------- */

function start_session(): void {
    if (session_status() === PHP_SESSION_ACTIVE) return;
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
    ini_set('session.use_strict_mode', '1');
    ini_set('session.gc_maxlifetime', '28800');
    session_name('sigap_sid');
    session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'secure' => $https, 'httponly' => true, 'samesite' => 'Lax']);
    session_start();
    if (isset($_SESSION['last']) && time() - $_SESSION['last'] > 28800) { $_SESSION = []; session_regenerate_id(true); }
    $_SESSION['last'] = time();
}

function current_user(): ?array {
    start_session();
    if (empty($_SESSION['uid'])) return null;
    $user = q('SELECT * FROM users WHERE id = ?', [(int)$_SESSION['uid']])->fetch();
    return $user ?: null;
}

function require_roles(array $roles): array {
    $user = current_user();
    if (!$user) fail('Sesi berakhir. Silakan masuk kembali.', 401);
    if (empty($user['is_active'])) fail('Akun dinonaktifkan. Hubungi administrator.', 403);
    if (!in_array($user['role'] ?? 'admin', $roles, true)) fail('Anda tidak memiliki izin untuk tindakan ini.', 403);
    if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
        $token = (string)($_SERVER['HTTP_X_CSRF_TOKEN'] ?? '');
        if (!isset($_SESSION['csrf']) || !hash_equals($_SESSION['csrf'], $token)) fail('Token keamanan tidak valid. Muat ulang halaman.', 403);
    }
    return $user;
}

function require_admin(): array { return require_roles(['admin']); }
function require_triage(): array { return require_roles(['admin', 'triage']); }
function require_officer(): array { return require_roles(['officer']); }
function require_verifier(): array { return require_roles(['admin', 'verifier']); }
function require_workspace(): array { return require_roles(['admin', 'triage', 'officer', 'verifier']); }

function csrf_token(): string {
    start_session();
    if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(24));
    return $_SESSION['csrf'];
}

function serve_private_image(?string $path): never {
    if (!$path || !preg_match('/^[a-f0-9]{28}\.jpg$/', $path)) fail('Berkas tidak ditemukan.', 404);
    $file = uploads_dir() . '/' . $path;
    if (!is_file($file)) fail('Berkas tidak ditemukan.', 404);
    header('Content-Type: image/jpeg');
    header('Content-Length: ' . filesize($file));
    header('Cache-Control: private, no-store, max-age=0');
    header('X-Content-Type-Options: nosniff');
    header('Content-Disposition: inline; filename="sigap-private.jpg"');
    readfile($file);
    exit;
}

/* ---------- Foto ---------- */

function uploads_dir(): string { return __DIR__ . '/uploads'; }

function photo_url(?string $path): ?string {
    if (!$path) return null;
    if (str_starts_with($path, 'assets/')) return $path;
    $base = rtrim(str_replace('\\', '/', dirname((string)($_SERVER['SCRIPT_NAME'] ?? '/api/index.php'))), '/');
    return $base . '/uploads/' . $path;
}

function media_url(string $kind, int $id): string {
    $base = rtrim(str_replace('\\', '/', dirname((string)($_SERVER['SCRIPT_NAME'] ?? '/api/index.php'))), '/');
    return $base . '/index.php?r=media/' . rawurlencode($kind) . '&id=' . $id;
}

/** Memvalidasi gambar (data URL), memperkecil ukuran, mengonversi ke JPEG tanpa metadata EXIF, lalu menyimpannya. */
function save_image(mixed $dataUrl, int $maxDim = 1600): string {
    if (!is_string($dataUrl) || !preg_match('#^data:image/(?:jpeg|png|webp);base64,#', substr($dataUrl, 0, 40), $m)) fail('Foto harus berformat JPG atau PNG.', 422);
    $bin = base64_decode(preg_replace('/\s+/', '', substr($dataUrl, strlen($m[0]))) ?? '', true);
    if ($bin === false || $bin === '') fail('Foto tidak dapat dibaca.', 422);
    if (strlen($bin) > MAX_PHOTO_BYTES) fail('Ukuran foto melebihi batas server.', 422);
    $info = @getimagesizefromstring($bin);
    if (!$info || !in_array($info[2], [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP], true)) fail('Berkas bukan gambar yang valid.', 422);
    if ($info[0] * $info[1] > 25000000) fail('Resolusi foto terlalu besar.', 422);
    if (!function_exists('imagecreatefromstring')) fail('Server tidak mendukung pemrosesan gambar (GD).', 500);
    $img = @imagecreatefromstring($bin);
    if (!$img) fail('Foto tidak dapat diproses.', 422);
    $w = imagesx($img); $h = imagesy($img);
    $scale = min(1, $maxDim / max($w, $h));
    $nw = max(1, (int)round($w * $scale)); $nh = max(1, (int)round($h * $scale));
    $canvas = imagecreatetruecolor($nw, $nh);
    imagefill($canvas, 0, 0, imagecolorallocate($canvas, 255, 255, 255));
    imagecopyresampled($canvas, $img, 0, 0, 0, 0, $nw, $nh, $w, $h);
    $name = bin2hex(random_bytes(14)) . '.jpg';
    if (!is_dir(uploads_dir())) @mkdir(uploads_dir(), 0755, true);
    $ok = imagejpeg($canvas, uploads_dir() . '/' . $name, 82);
    imagedestroy($img); imagedestroy($canvas);
    if (!$ok) fail('Foto gagal disimpan di server.', 500);
    return $name;
}

function delete_upload(?string $path): void {
    if ($path && !str_starts_with($path, 'assets/') && preg_match('/^[a-f0-9]{28}\.jpg$/', $path)) @unlink(uploads_dir() . '/' . $path);
}

/* ---------- Format keluaran ---------- */

function id_datetime(string $datetime): string {
    $t = strtotime($datetime);
    return date('j', $t) . ' ' . MONTHS_ID[(int)date('n', $t) - 1] . ' ' . date('Y', $t) . ' · ' . date('H.i', $t);
}

function ticket(int|string $id): string { return 'LPG-' . $id; }

/** Mengambil laporan beserta foto dan riwayat dalam format yang dikonsumsi antarmuka. */
function fetch_reports(string $where = '', array $params = [], int $limit = 1000): array {
    $rows = q("SELECT * FROM reports $where ORDER BY id DESC LIMIT " . (int)$limit, $params)->fetchAll();
    if (!$rows) return [];
    $ids = array_map(fn($r) => (int)$r['id'], $rows);
    $in = implode(',', array_fill(0, count($ids), '?'));
    $photos = []; $history = [];
    foreach (q("SELECT * FROM report_photos WHERE report_id IN ($in) ORDER BY id", $ids)->fetchAll() as $p) $photos[$p['report_id']][] = $p;
    foreach (q("SELECT * FROM report_history WHERE report_id IN ($in) ORDER BY created_at, id", $ids)->fetchAll() as $h) $history[$h['report_id']][] = $h;
    $out = [];
    foreach ($rows as $r) {
        $rid = $r['id'];
        $evidence = [];
        $mine = [];
        foreach ($photos[$rid] ?? [] as $p) {
            if ($p['kind'] === 'reporter') $mine[] = str_starts_with($p['path'], 'assets/') ? $p['path'] : media_url('report-photo', (int)$p['id']);
            else $evidence[$p['kind']] = ['url' => str_starts_with($p['path'], 'assets/') ? $p['path'] : media_url('report-photo', (int)$p['id']), 'date' => id_datetime($p['created_at'])];
        }
        $item = [
            'id' => ticket($rid),
            'title' => $r['title'],
            'description' => $r['description'],
            'address' => $r['address'],
            'category' => $r['category'],
            'region' => $r['region'],
            'anonymous' => (bool)$r['anonymous'],
            'status' => $r['status'],
            'date' => substr($r['created_at'], 0, 10),
            'x' => (int)$r['map_x'],
            'y' => (int)$r['map_y'],
            'photos' => $mine,
            'evidence' => $evidence ?: null,
            'coordinates' => $r['lat'] !== null ? ['lat' => (float)$r['lat'], 'lng' => (float)$r['lng']] : null,
            'history' => array_map(fn($h) => ['title' => $h['title'], 'date' => id_datetime($h['created_at']), 'note' => $h['note']], $history[$rid] ?? []),
        ];
        if ($r['officer_id']) $item['officer'] = $r['officer_id'];
        if ($r['deadline']) $item['deadline'] = $r['deadline'];
        if ($r['assignment_note']) $item['assignmentNote'] = $r['assignment_note'];
        $out[] = $item;
    }
    return $out;
}

function add_history(int $reportId, string $title, string $note, ?string $at = null): void {
    q('INSERT INTO report_history (report_id, title, note, created_at) VALUES (?, ?, ?, ?)', [$reportId, $title, $note, $at ?? now()]);
}

function parse_ticket(mixed $value): int {
    if (!is_string($value) || !preg_match('/^LPG-(\d{1,9})$/', strtoupper(trim($value)), $m)) fail('Format ID tiket tidak sesuai. Contoh: LPG-401.', 422);
    return (int)$m[1];
}

function officer_row(array $o): array {
    return ['id' => $o['id'], 'name' => $o['name'], 'division' => $o['division'], 'active' => (bool)$o['active']];
}

function profile_of(array $u): array {
    return ['name' => $u['name'], 'email' => $u['email'], 'phone' => $u['phone'], 'unit' => $u['unit'], 'region' => $u['region'], 'photo' => ($u['photo'] && str_starts_with($u['photo'], 'assets/')) ? $u['photo'] : ($u['photo'] ? media_url('profile', (int)$u['id']) : null), 'role' => $u['role'] ?? 'admin', 'officerId' => $u['officer_id'] ?? null];
}

function prefs_of(array $u): array {
    $p = $u['prefs'] ? json_decode($u['prefs'], true) : null;
    $p = is_array($p) ? $p : [];
    return ['newReport' => (bool)($p['newReport'] ?? true), 'deadline' => (bool)($p['deadline'] ?? true), 'completed' => (bool)($p['completed'] ?? true)];
}


/** Mengambil kasus yang berhak diakses oleh akun yang sedang aktif. */
function fetch_cases_for(array $user): array {
    $role = $user['role'] ?? 'admin';
    $sql = "SELECT c.*, a.officer_id, o.name AS officer_name,
            (SELECT COUNT(*) FROM case_reports cr WHERE cr.case_id = c.id) AS report_count,
            (SELECT COUNT(*) FROM evidence_files ef WHERE ef.case_id = c.id) AS evidence_count
            FROM cases c
            LEFT JOIN assignments a ON a.case_id = c.id AND a.ended_at IS NULL
            LEFT JOIN officers o ON o.id = a.officer_id";
    $params = [];
    if ($role === 'officer') {
        if (empty($user['officer_id'])) return [];
        $sql .= ' WHERE a.officer_id = ?'; $params[] = $user['officer_id'];
    } elseif ($role === 'verifier') {
        $sql .= " WHERE c.status IN ('Menunggu verifikasi', 'Terverifikasi selesai')";
    }
    $sql .= ' ORDER BY c.updated_at DESC, c.id DESC LIMIT 300';
    $rows = q($sql, $params)->fetchAll();
    if (!$rows) return [];
    $out = [];
    foreach ($rows as $c) {
        $id = (int)$c['id'];
        $linked = q('SELECT r.id, r.title, r.status, r.created_at FROM case_reports cr JOIN reports r ON r.id = cr.report_id WHERE cr.case_id = ? ORDER BY r.id', [$id])->fetchAll();
        $events = q('SELECT event_type, from_status, to_status, note, created_at FROM case_events WHERE case_id = ? ORDER BY id', [$id])->fetchAll();
        $evidence = q('SELECT id, uploaded_by, evidence_type, caption, review_status, created_at, path FROM evidence_files WHERE case_id = ? ORDER BY id DESC', [$id])->fetchAll();
        $verifications = q('SELECT decision, note, created_at FROM verifications WHERE case_id = ? ORDER BY id DESC', [$id])->fetchAll();
        $out[] = [
            'id' => $id, 'code' => $c['case_code'], 'title' => $c['title'], 'category' => $c['category'],
            'region' => $c['region'], 'address' => $role === 'officer' || $role === 'verifier' ? $c['address_private'] : $c['address_private'],
            'description' => $c['description'], 'status' => $c['status'], 'priority' => $c['priority'],
            'officerId' => $c['officer_id'], 'officerName' => $c['officer_name'],
            'reportCount' => (int)$c['report_count'], 'evidenceCount' => (int)$c['evidence_count'],
            'createdAt' => $c['created_at'], 'updatedAt' => $c['updated_at'],
            'reports' => array_map(static fn($r) => ['id' => ticket((int)$r['id']), 'title' => $r['title'], 'status' => $r['status'], 'createdAt' => $r['created_at']], $linked),
            'events' => array_map(static fn($ev) => ['type' => $ev['event_type'], 'from' => $ev['from_status'], 'to' => $ev['to_status'], 'note' => $ev['note'], 'date' => id_datetime($ev['created_at'])], $events),
            'evidence' => array_map(static fn($ev) => ['id' => (int)$ev['id'], 'uploadedBy' => $ev['uploaded_by'] ? (int)$ev['uploaded_by'] : null, 'type' => $ev['evidence_type'], 'caption' => $ev['caption'], 'reviewStatus' => $ev['review_status'], 'date' => id_datetime($ev['created_at']), 'url' => media_url('evidence', (int)$ev['id'])], $evidence),
            'verifications' => array_map(static fn($v) => ['decision' => $v['decision'], 'note' => $v['note'], 'date' => id_datetime($v['created_at'])], $verifications),
        ];
    }
    return $out;
}

/** Rekomendasi laporan serupa bersifat saran; keputusan pengelompokan tetap pada admin triage. */
function fetch_case_suggestions(): array {
    $pending = q("SELECT r.* FROM reports r LEFT JOIN case_reports cr ON cr.report_id = r.id WHERE cr.id IS NULL AND r.status NOT IN ('Ditolak') ORDER BY r.id DESC LIMIT 100")->fetchAll();
    $out = [];
    $since = date('Y-m-d H:i:s', strtotime('-90 days'));
    $cases = q("SELECT c.case_code, c.title, c.category, c.region, c.status, c.updated_at, c.lat, c.lng,
                (SELECT COUNT(*) FROM case_reports cr WHERE cr.case_id = c.id) AS report_count
                FROM cases c WHERE c.updated_at >= ? ORDER BY c.updated_at DESC LIMIT 200", [$since])->fetchAll();
    foreach ($pending as $r) {
        $titleWords = array_values(array_unique(array_filter(preg_split('/[^\pL\pN]+/u', strtolower($r['title'])) ?: [], static fn($w) => mb_strlen($w) >= 4)));
        $matches = [];
        foreach ($cases as $c) {
            $score = 0; $reasons = []; $distanceM = null;
            if ($c['category'] === $r['category']) { $score += 30; $reasons[] = 'kategori sama'; }
            if ($r['lat'] !== null && $r['lng'] !== null && $c['lat'] !== null && $c['lng'] !== null) {
                $lat1 = deg2rad((float)$r['lat']); $lat2 = deg2rad((float)$c['lat']);
                $dLat = $lat2 - $lat1; $dLng = deg2rad((float)$c['lng'] - (float)$r['lng']);
                $a = sin($dLat / 2) ** 2 + cos($lat1) * cos($lat2) * sin($dLng / 2) ** 2;
                $distanceM = 6371000 * 2 * atan2(sqrt($a), sqrt(max(0, 1 - $a)));
                if ($distanceM <= 100) { $score += 40; $reasons[] = 'lokasi sangat dekat (' . (int)round($distanceM) . ' m)'; }
                elseif ($distanceM <= 300) { $score += 30; $reasons[] = 'lokasi berdekatan (' . (int)round($distanceM) . ' m)'; }
                elseif ($distanceM <= 1000) { $score += 20; $reasons[] = 'masih dalam radius 1 km'; }
            } elseif ($c['region'] === $r['region']) { $score += 25; $reasons[] = 'wilayah sama (lokasi presisi tidak tersedia)'; }
            $caseWords = array_values(array_unique(array_filter(preg_split('/[^\pL\pN]+/u', strtolower($c['title'])) ?: [], static fn($w) => mb_strlen($w) >= 4)));
            $shared = array_intersect($titleWords, $caseWords);
            if ($shared) { $score += min(25, count($shared) * 10); $reasons[] = 'kata kunci: ' . implode(', ', array_slice($shared, 0, 3)); }
            if (abs(strtotime($r['created_at']) - strtotime($c['updated_at'])) <= 30 * 86400) { $score += 10; $reasons[] = 'waktu berdekatan'; }
            if ($score >= 45) $matches[] = ['code' => $c['case_code'], 'title' => $c['title'], 'category' => $c['category'], 'region' => $c['region'], 'status' => $c['status'], 'reportCount' => (int)$c['report_count'], 'score' => min(100, $score), 'reason' => implode(' · ', $reasons)];
        }
        usort($matches, static fn($a, $b) => $b['score'] <=> $a['score']);
        $out[] = ['reportId' => ticket((int)$r['id']), 'title' => $r['title'], 'category' => $r['category'], 'region' => $r['region'], 'address' => $r['address'], 'description' => $r['description'], 'status' => $r['status'], 'date' => substr($r['created_at'], 0, 10), 'matches' => array_slice($matches, 0, 5)];
    }
    return $out;
}

function audit_log(?int $actor, string $action, string $type, string|int $id, array $details = []): void {
    q('INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, details_json, created_at) VALUES (?, ?, ?, ?, ?, ?)', [$actor, $action, $type, (string)$id, json_encode($details, JSON_UNESCAPED_UNICODE), now()]);
}

function case_event(int $caseId, ?int $actor, string $type, ?string $from, ?string $to, string $note): void {
    q('INSERT INTO case_events (case_id, actor_id, event_type, from_status, to_status, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [$caseId, $actor, $type, $from, $to, $note, now()]);
}
