<?php
// Konfigurasi pengujian (SQLite sementara). Tidak untuk produksi.
define('DB_DRIVER', 'sqlite'); define('DB_HOST', ''); define('DB_USER', ''); define('DB_PASS', '');
define('DB_NAME', getenv('SIGAP_TEST_DB') ?: sys_get_temp_dir() . '/sigap-test.sqlite');
define('INSTALL_KEY', 'kunci-uji-1234567'); define('ADMIN_NAME', 'Ayu Pratama'); define('ADMIN_EMAIL', 'ayu@example.com');
define('ADMIN_PASSWORD', 'PasswordUji2026!'); define('SEED_DEMO_DATA', true); define('TIMEZONE', 'Asia/Jakarta');
define('ALLOW_DEMO_RESET', true); define('DEBUG', true); define('CLIENT_IP_HEADER', '');
define('REPORT_LIMIT_PER_HOUR', 5); define('LOGIN_MAX_ATTEMPTS', 5);
