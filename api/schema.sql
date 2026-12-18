CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  email VARCHAR(120) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  phone VARCHAR(25) NOT NULL DEFAULT '',
  role VARCHAR(24) NOT NULL DEFAULT 'admin',
  officer_id VARCHAR(12) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  unit VARCHAR(80) NOT NULL DEFAULT '',
  region VARCHAR(80) NOT NULL DEFAULT '',
  photo VARCHAR(120) NULL,
  prefs TEXT NULL,
  notifications_read_at DATETIME NULL,
  created_at DATETIME NOT NULL,
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS officers (
  id VARCHAR(12) NOT NULL PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  division VARCHAR(40) NOT NULL,
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS reports (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(120) NOT NULL,
  description TEXT NOT NULL,
  address VARCHAR(200) NOT NULL,
  category VARCHAR(40) NOT NULL,
  region VARCHAR(40) NOT NULL,
  anonymous TINYINT(1) NOT NULL DEFAULT 0,
  status VARCHAR(20) NOT NULL DEFAULT 'Pending',
  lat DECIMAL(9,6) NULL,
  lng DECIMAL(9,6) NULL,
  map_x TINYINT UNSIGNED NOT NULL DEFAULT 50,
  map_y TINYINT UNSIGNED NOT NULL DEFAULT 50,
  officer_id VARCHAR(12) NULL,
  deadline DATE NULL,
  assignment_note VARCHAR(1000) NULL,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  KEY idx_reports_status (status),
  KEY idx_reports_created (created_at),
  KEY idx_reports_region (region)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS report_photos (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  report_id INT UNSIGNED NOT NULL,
  kind VARCHAR(10) NOT NULL DEFAULT 'reporter',
  path VARCHAR(120) NOT NULL,
  created_at DATETIME NOT NULL,
  KEY idx_photos_report (report_id),
  CONSTRAINT fk_photos_report FOREIGN KEY (report_id) REFERENCES reports (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS report_history (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  report_id INT UNSIGNED NOT NULL,
  title VARCHAR(40) NOT NULL,
  note VARCHAR(1000) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL,
  KEY idx_history_report (report_id),
  CONSTRAINT fk_history_report FOREIGN KEY (report_id) REFERENCES reports (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS throttle (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  bucket VARCHAR(20) NOT NULL,
  k CHAR(64) NOT NULL,
  created_at DATETIME NOT NULL,
  KEY idx_throttle (bucket, k, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- SIGAP: struktur kasus utama dan pemisahan tugas untuk alur kerja MVP.
CREATE TABLE IF NOT EXISTS cases (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  case_code VARCHAR(24) NOT NULL UNIQUE,
  title VARCHAR(160) NOT NULL,
  category VARCHAR(40) NOT NULL,
  region VARCHAR(80) NOT NULL,
  address_private VARCHAR(200) NOT NULL,
  lat DECIMAL(9,6) NULL,
  lng DECIMAL(9,6) NULL,
  description TEXT NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'Diterima',
  priority VARCHAR(16) NOT NULL DEFAULT 'Normal',
  created_by INT UNSIGNED NULL,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  INDEX idx_cases_status (status),
  INDEX idx_cases_category_region (category, region),
  CONSTRAINT fk_cases_creator FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS case_reports (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  case_id INT UNSIGNED NOT NULL,
  report_id INT UNSIGNED NOT NULL,
  linked_by INT UNSIGNED NULL,
  linked_at DATETIME NOT NULL,
  UNIQUE KEY uq_case_report (case_id, report_id),
  UNIQUE KEY uq_report_case (report_id),
  CONSTRAINT fk_case_reports_case FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
  CONSTRAINT fk_case_reports_report FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE,
  CONSTRAINT fk_case_reports_user FOREIGN KEY (linked_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS assignments (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  case_id INT UNSIGNED NOT NULL,
  officer_id VARCHAR(12) NOT NULL,
  assigned_by INT UNSIGNED NULL,
  reason VARCHAR(1000) NOT NULL DEFAULT '',
  assigned_at DATETIME NOT NULL,
  ended_at DATETIME NULL,
  INDEX idx_assignments_case (case_id),
  CONSTRAINT fk_assignments_case FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
  CONSTRAINT fk_assignments_officer FOREIGN KEY (officer_id) REFERENCES officers(id),
  CONSTRAINT fk_assignments_user FOREIGN KEY (assigned_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS case_events (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  case_id INT UNSIGNED NOT NULL,
  actor_id INT UNSIGNED NULL,
  event_type VARCHAR(40) NOT NULL,
  from_status VARCHAR(32) NULL,
  to_status VARCHAR(32) NULL,
  note TEXT NOT NULL,
  created_at DATETIME NOT NULL,
  INDEX idx_case_events_case (case_id, created_at),
  CONSTRAINT fk_case_events_case FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
  CONSTRAINT fk_case_events_actor FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS evidence_files (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  case_id INT UNSIGNED NOT NULL,
  uploaded_by INT UNSIGNED NULL,
  path VARCHAR(120) NOT NULL,
  evidence_type VARCHAR(24) NOT NULL DEFAULT 'after',
  caption VARCHAR(1000) NOT NULL DEFAULT '',
  review_status VARCHAR(24) NOT NULL DEFAULT 'Menunggu',
  created_at DATETIME NOT NULL,
  INDEX idx_evidence_case (case_id),
  CONSTRAINT fk_evidence_case FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
  CONSTRAINT fk_evidence_user FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS verifications (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  case_id INT UNSIGNED NOT NULL,
  verifier_id INT UNSIGNED NULL,
  decision VARCHAR(24) NOT NULL,
  checklist_json TEXT NULL,
  note VARCHAR(1000) NOT NULL,
  created_at DATETIME NOT NULL,
  INDEX idx_verifications_case (case_id),
  CONSTRAINT fk_verifications_case FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
  CONSTRAINT fk_verifications_user FOREIGN KEY (verifier_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  actor_id INT UNSIGNED NULL,
  action VARCHAR(64) NOT NULL,
  entity_type VARCHAR(32) NOT NULL,
  entity_id VARCHAR(32) NOT NULL,
  details_json TEXT NULL,
  created_at DATETIME NOT NULL,
  INDEX idx_audit_entity (entity_type, entity_id),
  CONSTRAINT fk_audit_actor FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- Masukan dan permintaan peninjauan dari pelapor; tidak mengubah status kasus.
CREATE TABLE IF NOT EXISTS report_feedback (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  report_id INT UNSIGNED NOT NULL,
  feedback_type VARCHAR(24) NOT NULL,
  message VARCHAR(1000) NOT NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'Belum ditinjau',
  review_note VARCHAR(1000) NULL,
  reviewed_by INT UNSIGNED NULL,
  reviewed_at DATETIME NULL,
  created_at DATETIME NOT NULL,
  INDEX idx_feedback_status (status),
  INDEX idx_feedback_report (report_id),
  CONSTRAINT fk_feedback_report FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE,
  CONSTRAINT fk_feedback_reviewer FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
