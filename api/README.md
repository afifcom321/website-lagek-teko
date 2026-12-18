# Backend SIGAP (PHP + MySQL)

Dikembangkan oleh Tim Lagek Teko.

API menggunakan PHP 8 tanpa framework. Frontend dan backend sebaiknya berada pada satu domain. Membutuhkan `pdo_mysql` dan `gd` pada server produksi. `pdo_sqlite` dipakai untuk pengujian lokal.

## Instalasi baru

1. Buat database MySQL dan catat host, nama database, username, dan password dari panel hosting.
2. Isi `api/config.php`: kredensial DB, `INSTALL_KEY` acak minimal 12 karakter, `ADMIN_EMAIL`, dan `ADMIN_PASSWORD` minimal 10 karakter.
3. Atur `SEED_DEMO_DATA` sesuai kebutuhan. Gunakan `false` bila tidak ingin memasukkan data contoh.
4. Unggah proyek ke `htdocs/`.
5. Jalankan `https://DOMAIN/api/install.php?key=INSTALL_KEY` sekali.
6. Setelah berhasil, hapus `api/install.php` dari server.

## Migrasi instalasi SIGAP yang sudah ada

Unggah versi terbaru tanpa menghapus database. Jalankan `https://DOMAIN/api/upgrade.php?key=INSTALL_KEY` sekali untuk membuat tabel workflow, antrean masukan warga, serta menambahkan kolom `role` (akun lama ditetapkan sebagai admin), `officer_id`, `is_active`, dan koordinat privat kasus bila belum ada. Data laporan dan akun lama dipertahankan, tetapi laporan lama tidak otomatis menjadi kasus utama. Admin triage perlu mengelompokkannya setelah migrasi; penugasan lama perlu ditetapkan ulang pada tingkat kasus. Setelah sukses, hapus `api/upgrade.php` dari server.

## Pengujian instalasi dan migrasi

Jalankan `python3 tests/migration_test.py` dari direktori proyek untuk SQLite, atau tambahkan `--mysql` untuk memakai MySQL. PHP harus tersedia di PATH dengan ekstensi PDO sesuai database.

Mode MySQL membaca `SIGAP_TEST_MYSQL_HOST` (default `127.0.0.1`), `SIGAP_TEST_MYSQL_USER` (default `root`), dan `SIGAP_TEST_MYSQL_PASS` (default kosong). Untuk port khusus, gunakan host seperti `127.0.0.1;port=3307`. Akun pengujian memerlukan izin membuat dan menghapus database. Tes membuat database bernama acak `sigap_test_*` dan menghapus hanya database tersebut saat selesai.

Kedua mode menjalankan `install.php` dan `upgrade.php` dari salinan sementara, memeriksa 14 tabel, mempertahankan akun/laporan/kasus lama, mengulang upgrade, dan menguji skema rusak, kosong, atau hilang. Upload serta `install.lock` aplikasi asli tidak digunakan.

## Endpoint inti

| Metode | Rute | Akses | Kegunaan |
|---|---|---|---|
| GET | `ping` | Publik | Cek koneksi API/database |
| POST | `reports` | Publik | Membuat laporan warga |
| POST | `public/feedback` | Publik dengan ID tiket | Mengirim masukan/permintaan peninjauan; tidak mengubah status kasus |
| GET | `public/track&id=LPG-401` | Publik | Melacak laporan tanpa alamat rinci/lampiran |
| GET | `public/stats` | Publik | Statistik agregat, median waktu, rasio bukti, rasio dibuka kembali, dan sinyal pengulangan |
| POST | `auth/login` | Publik | Masuk dengan email dan kata sandi |
| GET | `auth/me` | Sesi | Status sesi dan token CSRF |
| POST | `auth/logout` | Sesi | Mengakhiri sesi |
| GET | `admin/bootstrap` | Admin/triage/petugas/verifikator | Data workspace sesuai role |
| POST | `admin/triage/link` | Admin/triage | Buat kasus atau hubungkan laporan ke kasus; laporan baru pada kasus selesai membuka kasus kembali |
| POST | `admin/feedback/review` | Admin/triage | Meninjau antrean masukan warga dan mencatat hasilnya |
| POST | `admin/cases/assign` | Admin/triage | Menetapkan petugas pada kasus utama |
| POST | `officer/cases/start` | Petugas yang ditugaskan | Memulai penanganan |
| POST | `officer/cases/evidence` | Petugas yang ditugaskan | Mengirim bukti dan masuk antrean verifikasi |
| POST | `verifier/cases/decision` | Admin/verifikator | Setujui, minta revisi, atau buka kembali kasus |
| POST | `admin/users` | Admin | Membuat akun pengguna sesuai role |
| POST | `admin/users/status` | Admin | Mengaktifkan/menonaktifkan akun |
| GET | `media/report-photo&id=...` | Pengguna berwenang | Menayangkan foto laporan privat |
| GET | `media/evidence&id=...` | Pengguna berwenang | Menayangkan bukti privat |
| GET | `media/profile&id=...` | Pemilik akun/admin | Menayangkan foto profil |
| POST | `admin/officers` | Admin | Mengelola daftar petugas |
| POST | `admin/profile` | Semua role login | Mengubah profil sendiri |
| POST | `admin/password` | Semua role login | Mengganti kata sandi sendiri |
| POST | `admin/preferences` | Semua role login | Preferensi notifikasi akun |
| POST | `admin/reset` | Admin | Reset data demo bila diaktifkan di config |

Semua POST terautentikasi membutuhkan header `X-CSRF-Token`. Endpoint lama `admin/reports/assign` dan `admin/reports/status` dinonaktifkan untuk mencegah penugasan/penutupan kasus di luar workflow kasus utama.

## Pencocokan laporan serupa dan masalah berulang

Rekomendasi triage memakai kategori, kedekatan koordinat bila kedua laporan memiliki koordinat (ambang 100 m, 300 m, dan 1 km), wilayah jika koordinat tidak tersedia, kata kunci judul, dan waktu. Kasus hanya dapat dihubungkan setelah admin triage memilihnya; kategori wajib sama, dan lokasi harus berada di wilayah yang sama atau berjarak maksimal 1 km. Koordinat disimpan pada kolom privat `cases.lat/lng` dan tidak pernah dikirim ke endpoint publik.

Sinyal masalah berulang menghitung kasus berbeda berdasarkan kategori dan wilayah dalam jendela 90 hari. Ini indikator deskriptif untuk pemeriksaan manusia, bukan model prediktif maupun bukti akar masalah.

## Model data workflow

- `reports`: laporan asli dan nomor LPG.
- `cases`: satu kasus utama dengan kode SIG.
- `case_reports`: relasi banyak laporan ke satu kasus, tanpa menghapus laporan asli.
- `assignments`: riwayat penanggung jawab kasus.
- `case_events`: timeline tindakan/status kasus.
- `evidence_files`: metadata bukti privat.
- `verifications`: keputusan, checklist, alasan, dan verifikator.
- `audit_logs`: catatan aksi sensitif.
- `report_feedback`: pesan privat warga, status peninjauan, catatan petugas, dan waktu keputusan.

## Keamanan

- Password memakai `password_hash`/`password_verify`.
- Sesi memakai cookie `HttpOnly`, `SameSite=Lax`, dan `Secure` saat HTTPS; sesi diperbarui saat login.
- POST menggunakan token CSRF dan pemeriksaan Origin.
- Hak akses dicek ulang pada API, bukan hanya disembunyikan di antarmuka.
- Petugas hanya dapat mengakses kasus yang ditugaskan kepada ID petugas yang terhubung ke akunnya.
- Verifikator melihat antrean menunggu verifikasi dan kasus terverifikasi untuk keputusan buka kembali. Verifikator tidak dapat memverifikasi bukti yang diunggahnya sendiri atau kasus yang menjadi tugas petugas yang terhubung ke akun tersebut.
- Persetujuan akhir mensyaratkan semua kriteria checklist bernilai benar. Keputusan revisi menyimpan tiap kriteria sebagai boolean dan alasan tertulis.
- Foto laporan dan bukti disimpan di `api/uploads/`; akses langsung direktori ditolak oleh `.htaccess`. Gambar disajikan melalui endpoint media dengan pemeriksaan role.
- Data publik tidak memuat alamat presisi, identitas, koordinat, isi masukan warga, catatan internal, atau lampiran mentah. Masukan warga hanya dapat dibaca admin/triage; hasil tinjauannya tidak mengubah status laporan/kasus otomatis dan dibatasi tiga kiriman per tiket per hari per alamat IP.

## Definisi metrik

- Respons awal: selisih waktu laporan dibuat hingga dikaitkan ke kasus.
- Waktu verifikasi: selisih waktu kasus dibuat hingga persetujuan terbaru.
- Rasio bukti diterima: kasus dengan minimal satu bukti disetujui dibagi kasus yang pernah mengirim bukti.
- Rasio dibuka kembali: kasus yang pernah dibuka kembali dibagi kasus yang pernah disetujui.

Setiap metrik disertai ukuran sampel; tanda "-" berarti belum ada sampel yang memenuhi syarat.
