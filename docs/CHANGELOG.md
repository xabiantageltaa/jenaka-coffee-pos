# Changelog Proyek Jenaka Coffee POS & KDS

Seluruh perubahan, keputusan arsitektur, dan penambahan fitur pada proyek dicatat pada dokumen ini.

---

## [2026-11-22] - Implementasi Penuh Admin Dashboard Sesuai Wireframe

### Fitur Baru & Implementasi
- Mengimplementasikan seluruh komponen antarmuka [src/app/(admin)/admin/page.tsx](file:///c:/Users/Satlazr/CPP101/src/app/(admin)/admin/page.tsx) dengan kesesuaian 100% terhadap [AdminDashboard.png](file:///c:/Users/Satlazr/CPP101/docs/uiux/AdminDashboard.png):
  - **Sidebar Kiri:**
    - Identitas profil Admin terautentikasi (Avatar, Nama, Badge `ADMIN`).
    - *System Status* (Database Connected, Supabase Auth Active, Digital Receipt Ready).
    - Navigasi cepat (*Analytics*, *Product Catalog*, *User Management*).
    - Tombol *Shortcuts* cepat ke Kasir (`/pos`) dan Layar Dapur (`/kds`).
    - Tombol *Logout* untuk mengakhiri sesi auth Supabase.
  - **Header Atas:**
    - Branding Jenaka Coffee House of Taste, waktu lokal Asia/Jakarta *real-time*, dan badge status peran.
  - **Daily KPIs:**
    - Kartu *Total Revenue* (menghitung total nominal pesanan berstatus `PAID` hari ini).
    - Kartu *Total Orders* (dengan pembagian pesanan *Dine-in* vs *Takeaway*).
    - Kartu *Top Product* (produk terlaris berdasarkan akumulasi kuantitas terjual hari ini).
  - **Katalog Produk (Product Catalog):**
    - Tabel produk terintegrasi Supabase dengan kolom Nama, Kategori, Harga Regular, Harga Large, Indikator Regular-only, dan Status Ketersediaan (`Active` / `Off`).
    - Aksi *Toggle* ketersediaan produk langsung ke database (menonaktifkan/mengaktifkan tanpa hard delete).
    - Modal *+ Add New Product* & *Edit Product* dengan form lengkap (Nama, Kategori dinamis, Deskripsi, Harga R/L, Checkbox Regular-only, dan Checkbox Available).
  - **Manajemen Staf (User & Role Management):**
    - Tabel staf terdaftar dari Supabase `profiles` (Full Name, Email, Role, Status Akun).
    - Aksi *Disable / Activate* staf (mematikan/mengaktifkan hak akses).
    - Modal *Edit Role* staf (`CASHIER`, `BARISTA`, `ADMIN`).
    - Modal *+ Add New Staff* dengan endpoint server aman [src/app/api/admin/staff/route.ts](file:///c:/Users/Satlazr/CPP101/src/app/api/admin/staff/route.ts) menggunakan *Supabase Admin Service Role* (tidak mengekspos credential ke browser).
- Menguji build Next.js (`npm run build` sukses 100%).

---

## [2026-11-21] - Perbaikan Trigger Pembuatan User di Supabase Auth

### Perbaikan Bug
- Memperbaiki error `Failed to create user: Database error creating new user` saat membuat user baru di dashboard Supabase Auth:
  - **Penyebab:** Fungsi trigger `handle_new_user()` pada schema `auth.users` berjalan tanpa konfigurasi `SET search_path = public, auth`, sehingga PostgreSQL tidak dapat menemukan tipe enum `user_role` dan relasi `profiles` saat eksekusi trigger.
  - **Solusi:**
    - Menambahkan `SET search_path = public, auth`.
    - Menambahkan kualifikasi skema eksplisit `public.user_role`.
    - Menambahkan penanganan tabrakan username unik.
    - Menambahkan blok `EXCEPTION` pengaman agar transaksi pembuatan akun auth tidak pernah dibatalkan (*rollback*).
  - Dibuat script perbaikan terpisah pada [supabase/fix_auth_trigger.sql](file:///c:/Users/Satlazr/CPP101/supabase/fix_auth_trigger.sql) dan diperbarui pada [supabase/migrations/20261121000000_initial_schema.sql](file:///c:/Users/Satlazr/CPP101/supabase/migrations/20261121000000_initial_schema.sql).

---

## [2026-11-21] - Perbaikan Format UUID pada seed.sql

### Perbaikan Bug
- Memperbaiki error PostgreSQL `22P02: invalid input syntax for type uuid`:
  - Karakter non-heksadesimal `p` pada ID produk diubah menjadi format UUID valid heksadesimal `[0-9a-f]`:
    - Kategori menggunakan prefix `c1000000-...`, `c2000000-...`, `c3000000-...`
    - Produk menggunakan prefix `b1000000-...` (Coffee), `b2000000-...` (Non-Coffee), `b3000000-...` (Tea & Soda).
- File [supabase/seed.sql](file:///c:/Users/Satlazr/CPP101/supabase/seed.sql) telah diperbarui dan siap dijalankan ulang di Supabase SQL Editor.

---

## [2026-11-21] - Implementasi Layar Login (Login Screen) Sesuai Wireframe

### Aktivitas
- Mengimplementasikan antarmuka [src/app/(auth)/login/page.tsx](file:///c:/Users/Satlazr/CPP101/src/app/(auth)/login/page.tsx) dengan kesesuaian 100% terhadap referensi [LoginScreen.png](file:///c:/Users/Satlazr/CPP101/docs/uiux/LoginScreen.png):
  - Tata letak *split-screen* (Panel kiri: Branding Jenaka Coffee & ringkasan 3 modul; Panel kanan: Form login card).
  - Input Email dan Password dengan tombol toggle *Show/Hide* password.
  - Penanganan pesan error yang informatif dan aman.
  - Mekanisme *Auto Redirect* pasca login sesuai peran:
    - `CASHIER` ➔ `/pos`
    - `BARISTA` ➔ `/kds`
    - `ADMIN` ➔ `/admin`
  - Validasi status akun aktif (`is_active = true`); akun non-aktif dicegah masuk dan sesi langsung diputus.
- Menambahkan fallback aman pada helper Supabase SSR ([src/lib/supabase/client.ts](file:///c:/Users/Satlazr/CPP101/src/lib/supabase/client.ts) & [src/lib/supabase/server.ts](file:///c:/Users/Satlazr/CPP101/src/lib/supabase/server.ts)) agar kompilasi dan build produksi tetap berjalan mulus sebelum environment variable riil dipasang.
- Menguji build Next.js (`npm run build` sukses 100% tanpa error).

---

## [2026-11-21] - Konfirmasi Keputusan Desain & Panduan Koneksi Database

### Keputusan Disetujui Project Owner
- **OD-01 & OD-02 (Alur Status KDS):** Disetujui alur 3 status: `Pending` -> `Start Preparing` (`In Progress`) -> `Mark as Ready` (`Ready`).
- **OD-03 (Hak Akses Admin):** Disetujui bahwa Admin memiliki akses penuh ke POS Kasir, KDS Barista, dan Admin Dashboard.

### Pembaruan & Penambahan
- Memperbarui skema database pada `supabase/migrations/20261121000000_initial_schema.sql`:
  - Menambahkan nilai `PENDING` pada enum `item_status`.
  - Menambahkan kolom `email` pada tabel `profiles`.
  - Menambahkan fungsi trigger `handle_new_user()` pada `auth.users` agar profil staf otomatis terbentuk saat akun auth dibuat di Supabase.
- Memperbarui data bibit `supabase/seed.sql`:
  - 18 item produk lengkap sesuai referensi wireframe [JenakaCoffeePOS.png](file:///c:/Users/Satlazr/CPP101/docs/uiux/JenakaCoffeePOS.png).
- Menyusun panduan langkah koneksi database Supabase pada [docs/DATABASE_SETUP.md](file:///c:/Users/Satlazr/CPP101/docs/DATABASE_SETUP.md).
- Menyelaraskan tipe data TypeScript pada `src/types/index.ts`.

---

## [2026-11-21] - Scaffolding Proyek & Inisialisasi Fondasi Arsitektur

### Aktivitas
- Menginisialisasi repositori Git lokal (`git init`).
- Membuat file konfigurasi utama proyek:
  - `package.json` (Next.js 15, React 19, Supabase SSR & JS, Tailwind CSS, Lucide Icons, TypeScript).
  - `tsconfig.json` (Path alias `@/*` ke `src/*`).
  - `tailwind.config.ts` (Konfigurasi tema warna hangat khas Jenaka Coffee).
  - `postcss.config.mjs` & `next.config.ts`.
  - `.env.example` (Template environment variable Supabase aman).
  - `.gitignore`.
- Membangun struktur modular aplikasi sesuai panduan Section 10 `PROJECT_CONTEXT.md`:
  - `src/app/` — Halaman beranda navigasi peran (`page.tsx`), layout dasar (`layout.tsx`), dan global CSS (`globals.css`).
  - Route groups placeholder: `(auth)/login`, `(cashier)/pos`, `(barista)/kds`, `(admin)/admin`.
  - `src/types/index.ts` — Type definitions lengkap (UserRole, Category, Product, Transaction, TransactionItem, CartItem).
  - `src/lib/utils/calculations.ts` — Modul utilitas kalkulasi transaksi (Subtotal, PB1 10%, Grand Total, Kembalian Tunai, format Rupiah).
  - `src/lib/supabase/client.ts` & `src/lib/supabase/server.ts` — Supabase SSR client helpers.
- Menyiapkan fondasi database:
  - `supabase/migrations/20261121000000_initial_schema.sql` — Skema DDL PostgreSQL (Enum types, profiles, categories, products, transactions, transaction_items, indeks, RLS policies, publikasi Realtime).
  - `supabase/seed.sql` — Data bibit kategori (Coffee, Non-Coffee, Tea & Soda) dan produk menu awal (Americano Regular-only Rp18.000, Caffe Latte, Matcha Latte, dsb.).
- Menjalankan instalasi paket dependensi `npm install` (berhasil tanpa error).
- Menguji kompilasi dan build produksi Next.js (`npm run build` berhasil sukses, seluruh rute prerendered).
- Memverifikasi keberadaan aset wireframe pada `docs/uiux/` (`AdminDashboard.png`, `BaristaKDS.png`, `CustomizeOrderModal.png`, `JenakaCoffeePOS.png`, `LoginScreen.png`, `PaymentCheckoutModal.png`).
- Melakukan initial commit pada Git repository (`1c95e8a`).

---

## [2026-11-21] - Inisialisasi & Analisis Dokumentasi Awal

### Aktivitas
- Memeriksa struktur awal workspace repository (`c:\Users\Satlazr\CPP101`).
- Membaca dan menganalisis secara mendalam dokumen spesifikasi `docs/PROJECT_CONTEXT.md`.
- Menyusun ringkasan komprehensif proyek pada `docs/SUMMARY.md`.
- Memetakan batasan lingkup (in-scope vs out-of-scope), alur bisnis, arsitektur teknis, desain database, dan 14 *Open Decisions* yang membutuhkan konfirmasi dari Project Owner.

### Status Workspace Saat Ini
- Folder `docs/` berisi:
  - `PROJECT_CONTEXT.md` (Dokumen acuan utama spesifikasi proyek).
  - `SUMMARY.md` (Ringkasan dan analisis rancangan proyek).
  - `CHANGELOG.md` (Dokumen pelacakan perubahan).
- Starter project Next.js belum diinisialisasi (workspace masih bersih, siap untuk tahap scaffolding setelah persetujuan rencana).
