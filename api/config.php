<?php
/**
 * SIGAP - Konfigurasi backend.
 * Sesuaikan nilai berikut dengan layanan hosting (MySQL) yang digunakan.
 * Jangan menyimpan kredensial asli pada repositori publik.
 * Berkas ini hanya berisi define() dan tidak menghasilkan keluaran.
 */

// --- Database ---
define('DB_DRIVER', 'mysql');
define('DB_HOST', 'localhost');   // host MySQL dari penyedia hosting
define('DB_NAME', 'if0_XXXXXXXX_sigap');         // nama database (termasuk prefix bila ada)
define('DB_USER', 'if0_XXXXXXXX');               // pengguna database
define('DB_PASS', 'GANTI_PASSWORD_DATABASE');    // kata sandi database

// --- Instalasi (hanya dipakai install.php) ---
define('INSTALL_KEY', 'GANTI_KUNCI_INSTALL_ACAK');       // kunci instalasi acak, minimal 12 karakter
define('ADMIN_NAME', 'Ayu Pratama');
define('ADMIN_EMAIL', 'admin@contoh.go.id');
define('ADMIN_PASSWORD', 'GANTI_PASSWORD_ADMIN');         // minimal 10 karakter
define('SEED_DEMO_DATA', true);                           // true = memuat contoh laporan dan petugas

// --- Perilaku aplikasi ---
define('TIMEZONE', 'Asia/Jakarta');
define('ALLOW_DEMO_RESET', false);   // true = mengaktifkan "Reset data demo" di Pengaturan (menghapus seluruh data)
define('DEBUG', false);              // true = tampilkan detail galat teknis pada respons API
define('CLIENT_IP_HEADER', '');      // kosong = REMOTE_ADDR; isi 'HTTP_X_FORWARDED_FOR' bila berada di belakang proxy tepercaya
define('REPORT_LIMIT_PER_HOUR', 5);  // batas laporan baru per IP per jam
define('LOGIN_MAX_ATTEMPTS', 5);     // batas gagal login per IP dan email dalam 15 menit
