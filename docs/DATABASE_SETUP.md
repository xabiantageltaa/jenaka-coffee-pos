# Panduan Langkah Koneksi Database Supabase

Dokumen ini memandu langkah demi langkah (*step-by-step*) untuk mengkoneksikan proyek **Jenaka Coffee POS & KDS** ke database Supabase Anda.

---

## Langkah 1: Siapkan Environment Variable (`.env.local`)
Buat file baru bernama `.env.local` pada root project (sejajar dengan `package.json` dan `.gitignore`), lalu salin dan isi nilainya dari dashboard Supabase Anda:

```env
# URL Project Supabase Anda (Buka: Project Settings > API > Project URL)
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxxxxxxxxxx.supabase.co

# Anon Public Key (Buka: Project Settings > API > Project API Keys > anon/public)
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Service Role Secret Key (Buka: Project Settings > API > Project API Keys > service_role)
# PENTING: Hanya untuk operasi backend/server terproteksi (jangan pernah dibagikan ke publik)
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

---

## Langkah 2: Jalankan DDL Skema Database (`initial_schema.sql`)
1. Buka dashboard proyek Supabase Anda: [supabase.com/dashboard](https://supabase.com/dashboard).
2. Masuk ke menu **SQL Editor** pada navigasi sebelah kiri.
3. Klik **New query**.
4. Salin seluruh isi file [supabase/migrations/20261121000000_initial_schema.sql](file:///c:/Users/Satlazr/CPP101/supabase/migrations/20261121000000_initial_schema.sql) dan tempel (*paste*) ke SQL Editor.
5. Klik tombol **Run** (atau tekan `Ctrl + Enter`).
6. Pastikan muncul pesan `Success. No rows returned`.

> **Hasil:** Tabel `profiles`, `categories`, `products`, `transactions`, `transaction_items`, trigger otomatis profil (dengan `search_path = public, auth`), indeks, RLS policies, dan publikasi Realtime untuk KDS telah aktif.

> **Catatan Jika Mengalami Error "Database error creating new user":**
> Cukup jalankan script perbaikan trigger khusus pada [supabase/fix_auth_trigger.sql](file:///c:/Users/Satlazr/CPP101/supabase/fix_auth_trigger.sql) di SQL Editor Supabase Anda.

---

## Langkah 3: Jalankan Data Bibit Menu (`seed.sql`)
1. Di **SQL Editor** Supabase, buka tab query baru (*New query*).
2. Salin seluruh isi file [supabase/seed.sql](file:///c:/Users/Satlazr/CPP101/supabase/seed.sql) dan tempel (*paste*).
3. Klik tombol **Run**.
4. Pastikan muncul pesan `Success. No rows returned`.

> **Hasil:** 3 kategori (`Coffee`, `Non-Coffee`, `Tea & Soda`) serta 18 produk menu lengkap sesuai wireframe resmi Jenaka Coffee telah terisi ke database.

---

## Langkah 4: Membuat Akun Pengguna Awal (Staff Demo)
Untuk dapat menguji login sesuai peran masing-masing, buat 3 akun di **Supabase Dashboard > Authentication > Users > Add user > Create user**:

1. **Akun Kasir (Cashier):**
   - **Email:** `cashier@jenaka.com`
   - **Password:** `cashier123` (atau password pilihan Anda)
   - *Auto Confirm User:* Centang (Yes)
   
2. **Akun Barista:**
   - **Email:** `barista@jenaka.com`
   - **Password:** `barista123`
   - *Auto Confirm User:* Centang (Yes)

3. **Akun Admin:**
   - **Email:** `admin@jenaka.com`
   - **Password:** `admin123`
   - *Auto Confirm User:* Centang (Yes)

### Langkah Tambahan: Atur Peran Akun di SQL Editor
Karena trigger otomatis menetapkan role default `CASHIER`, jalankan perintah SQL berikut di **SQL Editor** untuk menetapkan role Admin dan Barista:

```sql
-- Atur akun Admin
UPDATE public.profiles
SET role = 'ADMIN', full_name = 'Admin Jenaka'
WHERE email = 'admin@jenaka.com';

-- Atur akun Barista
UPDATE public.profiles
SET role = 'BARISTA', full_name = 'Barista Jenaka'
WHERE email = 'barista@jenaka.com';

-- Atur nama lengkap akun Kasir
UPDATE public.profiles
SET full_name = 'Alex Santoso'
WHERE email = 'cashier@jenaka.com';
```

---

## Langkah 5: Verifikasi
Jalankan server pengembangan di terminal lokal Anda:
```bash
npm run dev
```
Buka browser di `http://localhost:3000` dan coba masuk melalui halaman `/login`.
