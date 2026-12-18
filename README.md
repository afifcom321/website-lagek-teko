<div align="center">

# SIGAP

### Sistem Informasi Pengaduan dan Akuntabilitas Penanganan Fasilitas Publik

**Pelaporan yang terstruktur. Penanganan yang terlacak. Verifikasi yang akuntabel.**

Dikembangkan oleh **Tim Lagek Teko**

</div>

---

## Tentang SIGAP

**SIGAP** adalah aplikasi web untuk pelaporan dan akuntabilitas penanganan masalah fasilitas publik.

SIGAP menggunakan pendekatan **case-first**: laporan-laporan yang berkaitan dikelompokkan ke dalam satu kasus utama. Setiap kasus memiliki petugas penanggung jawab, bukti tindakan, proses verifikasi independen, serta histori yang dapat digunakan untuk mengenali potensi masalah berulang.

> **Prinsip utama:** laporan tidak otomatis digabungkan dan pekerjaan tidak dinyatakan selesai sebelum diverifikasi oleh peran yang berwenang.

## Daftar Isi

- [Alur Penanganan](#alur-penanganan)
- [Peran Pengguna](#peran-pengguna)
- [Fitur Utama](#fitur-utama)
- [Struktur Proyek](#struktur-proyek)
- [Menjalankan Secara Lokal](#menjalankan-secara-lokal)
- [Instalasi dan Migrasi](#instalasi-dan-migrasi)
- [Pengujian](#pengujian)
- [Batasan MVP](#batasan-mvp)
- [Dokumentasi](#dokumentasi)
- [Tim Pengembang](#tim-pengembang)

## Alur Penanganan

```mermaid
flowchart TD
    A["Warga mengirim laporan"] --> B["Admin triage memeriksa laporan"]
    B --> C{"Ada laporan terkait?"}
    C -->|"Ya"| D["Pilih kasus utama yang sesuai"]
    C -->|"Tidak"| E["Buat kasus utama"]
    D --> F["Tetapkan petugas penanggung jawab"]
    E --> F
    F --> G["Petugas melakukan penanganan"]
    G --> H["Unggah foto dan catatan tindakan"]
    H --> I["Verifikator independen memeriksa bukti"]
    I --> J{"Keputusan verifikasi"}
    J -->|"Minta revisi"| G
    J -->|"Setujui"| K["Terverifikasi selesai"]
    K --> L["Histori dan sinyal masalah berulang"]
```

### Tahapan workflow

1. **Pelaporan warga** — warga mengirim laporan berisi kategori, wilayah, alamat, uraian, dan foto opsional.
2. **Triage laporan** — admin triage memeriksa laporan dan menerima rekomendasi laporan terkait. Rekomendasi mempertimbangkan:
   - kategori laporan;
   - kedekatan koordinat hingga 1 km, jika tersedia;
   - kesamaan wilayah sebagai fallback;
   - kata kunci judul; dan
   - kedekatan waktu laporan.
3. **Pembentukan kasus** — admin triage membuat kasus utama atau menghubungkan laporan ke kasus yang sudah ada. Nomor laporan asli tetap dipertahankan.
4. **Penugasan** — satu petugas penanggung jawab ditetapkan untuk seluruh kasus.
5. **Penanganan** — petugas memulai pekerjaan dan mengunggah foto serta catatan tindakan.
6. **Verifikasi independen** — verifikator memeriksa checklist, bukti, dan catatan. Hasilnya dapat berupa persetujuan atau permintaan revisi.
7. **Penyelesaian** — status **Terverifikasi selesai** hanya diberikan setelah keputusan setuju. Kasus yang sudah diverifikasi dapat dibuka kembali dengan alasan.
8. **Transparansi publik** — dashboard menampilkan metrik agregat dan sinyal masalah berulang 90 hari terakhir tanpa membuka identitas, alamat detail, atau file lampiran.

## Peran Pengguna

| Peran | Hak akses dan tanggung jawab |
|---|---|
| `admin` | Pengelolaan penuh, termasuk akun, data petugas, pengaturan, dan seluruh workflow. |
| `triage` | Memeriksa laporan, mengelompokkan laporan, membuat kasus utama, dan menetapkan petugas. |
| `officer` | Hanya melihat kasus yang ditugaskan kepada akun petugas terkait; dapat memulai penanganan dan mengirim bukti. |
| `verifier` | Melihat antrean verifikasi dan kasus terverifikasi yang dapat dibuka kembali; dapat menyetujui atau meminta revisi. |
| **Publik** | Mengirim laporan, melacak tiket, dan melihat ringkasan agregat. |

**Pengelolaan akun:** akun baru untuk peran triage, petugas, dan verifikator dibuat oleh admin melalui menu **Manajemen Akses**. Untuk akun petugas, admin harus memilih data petugas aktif yang sesuai.

**Pemisahan tugas:** petugas atau pengunggah bukti tidak dapat memverifikasi pekerjaannya sendiri.

## Fitur Utama

- **Pengelompokan berbasis kasus** — beberapa laporan terkait dapat berada di bawah satu kasus utama tanpa menghapus nomor laporan asli.
- **Rekomendasi laporan terkait** — menggunakan aturan yang transparan; rekomendasi tidak melakukan penggabungan otomatis.
- **Penanggung jawab kasus** — satu petugas ditetapkan untuk menangani kasus utama.
- **Bukti penanganan** — petugas mengirim foto dan catatan tindakan.
- **Verifikasi independen** — keputusan persetujuan atau revisi dilakukan oleh peran berbeda.
- **Riwayat kasus** — tindakan dan perubahan status tercatat dalam histori.
- **Sinyal masalah berulang** — ringkasan deskriptif berdasarkan kategori dan wilayah dalam 90 hari terakhir.
- **Privasi publik** — dashboard publik hanya menampilkan data agregat, bukan identitas, alamat presisi, koordinat privat, atau lampiran.

## Struktur Proyek

```text
SIGAP/
├── index.html
├── styles.css
├── app.js
├── data.js
├── README.md
├── SIGAP.pdf
├── api/
│   ├── index.php
│   ├── schema.sql
│   ├── install.php
│   ├── upgrade.php
│   ├── config.php
│   ├── README.md
│   └── uploads/
└── tests/
    ├── schema.sqlite.sql
    ├── migration_test.py
    ├── api_test.py
    └── e2e.py
```

| Komponen | Fungsi |
|---|---|
| `index.html`, `styles.css`, `app.js`, `data.js` | Antarmuka web responsif dan logika sisi klien. |
| `api/index.php` | API PHP, sesi, otorisasi peran, workflow kasus, dan akses media privat. |
| `api/schema.sql` | Skema MySQL untuk instalasi baru, termasuk koordinat privat kasus dan antrean masukan warga. |
| `tests/schema.sqlite.sql` | Skema SQLite untuk pengujian. |
| `api/install.php` | Installer database untuk instalasi pertama. |
| `api/upgrade.php` | Migrasi database dari versi SIGAP sebelumnya. |
| `api/uploads/` | Penyimpanan file privat yang disajikan melalui endpoint media terautentikasi. |

## Menjalankan Secara Lokal

### Persyaratan

- PHP **8.0+**
- PDO MySQL atau PDO SQLite
- Ekstensi PHP **GD** untuk pemrosesan foto
- MySQL atau SQLite

### Langkah singkat

1. Clone atau ekstrak repositori.
2. Siapkan database yang akan digunakan.
3. Sesuaikan konfigurasi pada `api/config.php`.
4. Jalankan server PHP dan ikuti instruksi instalasi pada [`api/README.md`](api/README.md).

Contoh menjalankan server pengembangan PHP dari direktori proyek:

```bash
php -S localhost:8000
```

Kemudian buka `http://localhost:8000` di browser.

> **Catatan:** server bawaan PHP ditujukan untuk pengembangan lokal, bukan deployment produksi.

## Instalasi dan Migrasi

### Instalasi baru

1. Buat database dan siapkan kredensialnya.
2. Isi `api/config.php`, termasuk kredensial database, `INSTALL_KEY`, `ADMIN_EMAIL`, dan `ADMIN_PASSWORD`.
3. Atur `SEED_DEMO_DATA` sesuai kebutuhan.
4. Unggah proyek ke hosting.
5. Jalankan installer satu kali:

   ```text
   https://DOMAIN/api/install.php?key=INSTALL_KEY
   ```

6. Setelah instalasi berhasil, **hapus `api/install.php` dari server**.

### Migrasi dari SIGAP versi lama

1. **Backup database dan folder upload** sebelum memulai.
2. Unggah kode SIGAP versi baru tanpa menghapus database lama.
3. Jalankan migrasi satu kali:

   ```text
   https://DOMAIN/api/upgrade.php?key=INSTALL_KEY
   ```

4. Setelah migrasi berhasil, **hapus `api/upgrade.php` dari server**.
5. Admin triage perlu memproses laporan lama agar menjadi kasus utama dan menetapkan ulang penugasan pada tingkat kasus.

Migrasi mempertahankan data laporan dan akun lama. Akun lama diberi role `admin` secara default jika kolom role belum tersedia. Laporan lama tidak otomatis diubah menjadi kasus utama.

### Checklist keamanan deployment

- Gunakan **HTTPS**.
- Gunakan kredensial database yang kuat.
- Ganti kata sandi admin setelah setup.
- Hapus `install.php` atau `upgrade.php` setelah digunakan.
- Pastikan folder upload tidak dapat diakses langsung dan media hanya disajikan melalui endpoint terautentikasi.

Untuk instruksi backend dan rincian endpoint, lihat [`api/README.md`](api/README.md).

## Pengujian

Jalankan pemeriksaan berikut dari direktori proyek:

| Perintah | Tujuan |
|---|---|
| `php -l` pada file PHP | Memeriksa sintaks PHP. |
| `node --check app.js` | Memeriksa sintaks JavaScript. |
| `python3 tests/migration_test.py` | Menguji simulasi migrasi skema lama tanpa kehilangan akun admin. |
| `python3 tests/isolation_test.py` | Memastikan kegagalan pengujian tidak mengubah upload dan lock yang sudah ada; hanya memerlukan Python. |
| `python3 tests/api_test.py` | Menguji API end-to-end; memerlukan PHP dengan `pdo_sqlite` dan `gd`. |
| `python3 tests/e2e.py` | Menguji alur browser; memerlukan Playwright, Chromium, dan dependensi PHP yang sama. |

Pengujian API dan browser menjalankan salinan aplikasi di direktori sementara. Database, upload, dan `install.lock` pengujian dibersihkan dari direktori tersebut setelah server dihentikan.

## Batasan MVP

- Pilot masih perlu memilih **satu wilayah dan satu kategori** melalui validasi atau wawancara. Kategori yang tersedia saat ini berasal dari data contoh proyek.
- Rekomendasi laporan terkait menggunakan aturan eksplisit dan transparan, bukan keputusan otomatis.
- Koordinat presisi hanya digunakan secara internal dan tidak dikirim ke dashboard publik.
- Sinyal masalah berulang bersifat deskriptif, dihitung dari jumlah kasus per kategori/wilayah dalam 90 hari, dan tetap memerlukan pemeriksaan manusia.
- SIGAP **bukan integrasi resmi** dengan SP4N-LAPOR!, JAKI, atau instansi pemerintah lain.
- Data contoh bersifat simulasi dan tidak membuktikan bahwa layanan publik nyata telah diperbaiki.

## Dokumentasi

- [Panduan backend, instalasi, endpoint, model data, dan keamanan](api/README.md)
- [Dokumen SIGAP](SIGAP.pdf)

## Tim Pengembang

**Lagek Teko**

Dikembangkan oleh **Tim Lagek Teko**.

---

<div align="center">

**SIGAP — Pelaporan tertata, penanganan terlacak, akuntabilitas terjaga.**

</div>
