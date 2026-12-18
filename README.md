# SIGAP

Dikembangkan oleh **Tim Lagek Teko**.

SIGAP adalah aplikasi web untuk pelaporan dan akuntabilitas penanganan masalah fasilitas publik. Nama produk tetap **SIGAP**. Arah produknya menggunakan pendekatan *case-first*: laporan yang berkaitan dikelompokkan di bawah satu kasus utama, ditugaskan kepada petugas, dilengkapi bukti tindakan, diverifikasi oleh peran berbeda, lalu histori kasus dipakai untuk menandai potensi masalah berulang.

## Alur inti

1. Warga mengirim laporan dengan kategori, wilayah, alamat, uraian, dan foto opsional.
2. Admin triage memeriksa laporan. SIGAP memberi rekomendasi laporan terkait berdasarkan kategori, kedekatan koordinat (hingga 1 km bila tersedia), wilayah (sebagai fallback), kata kunci judul, dan kedekatan waktu. Rekomendasi tidak menggabungkan data secara otomatis.
3. Admin triage membuat kasus utama atau menghubungkan laporan ke kasus yang sudah ada. Nomor laporan asli tetap dipertahankan.
4. Admin triage menetapkan satu petugas penanggung jawab untuk seluruh kasus.
5. Petugas memulai penanganan dan mengunggah foto serta catatan tindakan.
6. Verifikator independen memeriksa checklist, bukti, dan catatan. Kasus dapat disetujui atau dikembalikan untuk revisi. Petugas/pengunggah bukti tidak dapat memverifikasi pekerjaannya sendiri.
7. Kasus hanya berstatus **Terverifikasi selesai** setelah keputusan setuju. Kasus yang sudah diverifikasi dapat dibuka kembali dengan alasan.
8. Dashboard publik menampilkan metrik agregat dan sinyal berulang 90 hari terakhir tanpa membuka identitas, alamat detail, atau file lampiran.

## Peran aplikasi

- `admin`: pengelola penuh, pengaturan akun, data petugas, dan seluruh workflow.
- `triage`: memeriksa laporan, mengelompokkan laporan, membuat kasus, dan menugaskan petugas.
- `officer`: hanya melihat kasus yang ditugaskan kepada akun petugas terkait; dapat memulai tindakan dan mengirim bukti.
- `verifier`: melihat antrean menunggu verifikasi dan kasus terverifikasi yang dapat dibuka kembali dengan alasan; dapat menyetujui atau meminta revisi.
- publik: mengirim laporan, melacak tiket, dan melihat ringkasan agregat.

Akun baru untuk peran triage/petugas/verifikator dibuat oleh admin pada **Manajemen Akses**. Untuk akun petugas, pilih data petugas aktif yang sesuai.

## Struktur proyek

- `index.html`, `styles.css`, `app.js`, `data.js`: antarmuka web responsif.
- `api/index.php`: API PHP, sesi, otorisasi peran, workflow kasus, media privat.
- `api/schema.sql`: skema MySQL untuk instalasi baru, termasuk koordinat privat kasus dan antrean masukan warga.
- `tests/schema.sqlite.sql`: skema SQLite untuk pengujian.
- `api/install.php`: installer pertama kali.
- `api/upgrade.php`: migrasi database SIGAP versi lama, termasuk kolom role untuk akun lama (default admin), penghubung petugas, koordinat privat kasus, dan tabel masukan warga.
- `api/uploads/`: penyimpanan file privat; file disajikan hanya melalui endpoint media terautentikasi.

## Menjalankan secara lokal

Membutuhkan PHP 8+, PDO MySQL atau PDO SQLite, dan ekstensi GD untuk pemrosesan foto. Untuk instalasi lokal, isi `api/config.php`, buat database, lalu jalankan `api/install.php` sesuai langkah pada `api/README.md`.

## Deploy / migrasi

- Instalasi baru: jalankan `api/install.php?key=INSTALL_KEY` sekali, lalu hapus `api/install.php` dari server.
- Instalasi SIGAP lama: backup database dan folder upload, unggah kode baru, jalankan `api/upgrade.php?key=INSTALL_KEY` sekali, lalu hapus `api/upgrade.php` dari server. Data laporan/akun lama dipertahankan; laporan lama perlu diproses admin triage agar menjadi kasus utama dan penugasan lama perlu ditetapkan ulang pada tingkat kasus.
- Gunakan HTTPS, kredensial database yang kuat, dan ubah kata sandi admin setelah setup.

## Batas MVP

- Pilot tetap harus memilih satu wilayah dan satu kategori melalui validasi/wawancara; kategori yang ada saat ini berasal dari data contoh proyek.
- Saran duplikasi menggunakan aturan transparan, berbasis aturan eksplisit dan bukan keputusan otomatis. Koordinat presisi hanya digunakan internal dan tidak dikirim ke dashboard publik.
- Sinyal pengulangan bersifat deskriptif berdasarkan jumlah kasus per kategori/wilayah dalam 90 hari; perlu pemeriksaan manusia.
- Proyek ini bukan integrasi resmi dengan SP4N-LAPOR!, JAKI, atau instansi pemerintah lain.
- Data contoh bersifat simulasi dan tidak membuktikan bahwa layanan publik nyata sudah diperbaiki.

## Konsep dan dokumentasi

Dokumen konsep produk tersedia di `docs/SIGAP-konsep.pdf`. Rincian endpoint, model data, dan aspek keamanan backend ada di `api/README.md`.

## Pengujian

- `php -l` untuk seluruh file PHP.
- `node --check app.js` untuk sintaks JavaScript.
- `python3 tests/migration_test.py` untuk uji simulasi migrasi skema lama tanpa kehilangan akun admin.
- `python3 tests/api_test.py` untuk uji API end-to-end (memerlukan PHP dengan `pdo_sqlite` dan `gd`).
- `python3 tests/e2e.py` untuk uji browser (memerlukan Playwright + Chromium, dan dependensi PHP yang sama).

## Tim

Lagek Teko
