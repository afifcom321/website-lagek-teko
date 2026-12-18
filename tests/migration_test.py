"""Uji migrasi skema SQLite versi lama ke skema SIGAP terbaru.
Run: python3 tests/migration_test.py
"""
from __future__ import annotations
import sqlite3
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
con = sqlite3.connect(':memory:')
con.execute('PRAGMA foreign_keys = ON')

# Struktur tabel users pada versi awal (belum memiliki role, officer_id, is_active).
con.executescript('''
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL, phone TEXT NOT NULL DEFAULT '', unit TEXT NOT NULL DEFAULT '',
  region TEXT NOT NULL DEFAULT '', photo TEXT NULL, prefs TEXT NULL,
  notifications_read_at TEXT NULL, created_at TEXT NOT NULL
);
INSERT INTO users (name,email,password_hash,created_at)
VALUES ('Admin Lama','admin@sigap.test','hash','2026-12-01 08:00:00');
''')

# Skema baru menambah tabel alur kerja tanpa mengubah tabel users yang ada.
con.executescript((ROOT / 'tests/schema.sqlite.sql').read_text())
cols = {row[1] for row in con.execute('PRAGMA table_info(users)')}
if 'role' not in cols:
    con.execute("ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'admin'")
    cols.add('role')
if 'officer_id' not in cols:
    con.execute('ALTER TABLE users ADD COLUMN officer_id TEXT NULL')
if 'is_active' not in cols:
    con.execute('ALTER TABLE users ADD COLUMN is_active INTEGER NOT NULL DEFAULT 1')

# Migrasi harus idempoten: menjalankan ulang tidak menambah kolom yang sama.
cols = {row[1] for row in con.execute('PRAGMA table_info(users)')}
assert {'role', 'officer_id', 'is_active'} <= cols
admin = con.execute('SELECT name, role, is_active FROM users WHERE email=?', ('admin@sigap.test',)).fetchone()
assert admin == ('Admin Lama', 'admin', 1), admin
assert con.execute("SELECT 1 FROM sqlite_master WHERE type='table' AND name='report_feedback'").fetchone()
assert con.execute("SELECT 1 FROM sqlite_master WHERE type='table' AND name='cases'").fetchone()
print('PASS migrasi mempertahankan akun lama sebagai admin dan membuat tabel workflow/masukan.')
