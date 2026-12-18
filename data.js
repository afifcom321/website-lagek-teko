'use strict';

// SIGAP - Data contoh (simulasi) untuk demonstrasi antarmuka. Bukan data layanan publik nyata.
const SIGAP = {
  categories: ['Jalan & trotoar', 'Drainase', 'Penerangan', 'Sampah', 'Lainnya'],
  regions: ['Tebet', 'Pancoran', 'Setiabudi', 'Mampang'],
  statuses: ['Pending', 'Diproses', 'Selesai', 'Ditolak'],
  divisions: ['Bina Marga', 'Drainase', 'Penerangan Jalan', 'Kebersihan'],
  reports: [
    { id: 'LPG-406', title: 'Lampu jalan padam', category: 'Penerangan', region: 'Setiabudi', date: '2026-12-17', status: 'Pending', x: 76, y: 28 },
    { id: 'LPG-405', title: 'Saluran tersumbat', category: 'Drainase', region: 'Pancoran', date: '2026-12-16', status: 'Diproses', officer: 'PTG-022', x: 29, y: 67 },
    { id: 'LPG-404', title: 'Sampah menumpuk', category: 'Sampah', region: 'Mampang', date: '2026-12-16', status: 'Diproses', x: 22, y: 43 },
    { id: 'LPG-403', title: 'Trotoar rusak', category: 'Jalan & trotoar', region: 'Tebet', date: '2026-12-15', status: 'Pending', x: 39, y: 28 },
    { id: 'LPG-402', title: 'Laporan duplikat', category: 'Drainase', region: 'Tebet', date: '2026-12-13', status: 'Ditolak', x: 61, y: 39 },
    { id: 'LPG-401', title: 'Lubang di Jalan Tebet Raya', category: 'Jalan & trotoar', region: 'Tebet', date: '2026-12-12', status: 'Selesai', officer: 'PTG-014', address: 'Jl. Tebet Raya, Jakarta Selatan', description: 'Lubang di jalur kiri dekat persimpangan mengganggu pengendara, terutama saat hujan.', x: 54, y: 61,
      history: [
        { title: 'Diterima', date: '12 Des 2026 · 08.42', note: 'Laporan warga tercatat di sistem SIGAP.' },
        { title: 'Diverifikasi', date: '12 Des 2026 · 10.15', note: 'Lokasi dan foto diverifikasi oleh admin.' },
        { title: 'Diproses', date: '13 Des 2026 · 09.30', note: 'Tim lapangan mulai menambal lubang.' },
        { title: 'Selesai', date: '14 Des 2026 · 14.20', note: 'Permukaan jalan kembali aman dilalui.' }
      ] },
    { id: 'LPG-400', title: 'Lampu taman padam', category: 'Penerangan', region: 'Setiabudi', date: '2026-12-11', status: 'Selesai', x: 80, y: 54 },
    { id: 'LPG-399', title: 'Genangan dekat pasar', category: 'Drainase', region: 'Tebet', date: '2026-12-10', status: 'Diproses', x: 65, y: 78 }
  ],
  officers: [
    { id: 'PTG-014', name: 'Dimas Saputra', division: 'Bina Marga', active: true },
    { id: 'PTG-022', name: 'Nadia Putri', division: 'Drainase', active: true },
    { id: 'PTG-008', name: 'Rizky Ramadhan', division: 'Penerangan Jalan', active: true },
    { id: 'PTG-019', name: 'Siti Maharani', division: 'Kebersihan', active: true },
    { id: 'PTG-011', name: 'Fajar Hidayat', division: 'Bina Marga', active: false },
    { id: 'PTG-024', name: 'Maya Wulandari', division: 'Drainase', active: true },
    { id: 'PTG-017', name: 'Ari Wibowo', division: 'Kebersihan', active: true }
  ],
  profile: { name: 'Ayu Pratama', email: 'ayu.pratama@sigap.go.id', phone: '+62 812 3456 7890', unit: 'Layanan Publik', region: 'Jakarta Selatan' },
  schedule: [
    { day: '19', title: 'Pembersihan saluran air', note: 'Tebet · Tim Drainase', status: 'Terjadwal' },
    { day: '21', title: 'Inspeksi penerangan jalan', note: 'Pancoran · Tim PJU', status: 'Terjadwal' },
    { day: '23', title: 'Perataan trotoar', note: 'Setiabudi · Tim Bina Marga', status: 'Persiapan' }
  ]
};
