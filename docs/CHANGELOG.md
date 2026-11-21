# Changelog Proyek Jenaka Coffee POS & KDS

Seluruh perubahan, keputusan arsitektur, dan penambahan fitur pada proyek dicatat pada dokumen ini.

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
