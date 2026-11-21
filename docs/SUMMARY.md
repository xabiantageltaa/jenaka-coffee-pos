# Ringkasan Analisis Proyek: Jenaka Coffee POS & KDS

Dokumen ini merupakan intisari analisis dari acuan utama proyek pada [PROJECT_CONTEXT.md](file:///c:/Users/Satlazr/CPP101/docs/PROJECT_CONTEXT.md).

---

## 1. Ikhtisar Proyek
- **Nama Proyek:** Jenaka Coffee POS & KDS (Point of Sale & Kitchen Display System).
- **Judul Tugas Akhir:** *Rancang Bangun Sistem Informasi Kasir Berbasis Web dengan Fitur Kustomisasi Pesanan dan Barista Display Real-Time pada Jenaka Coffee House of Taste.*
- **Pemilik Proyek (Project Owner):** Xabiant Agelta (CPP400 Project).
- **Tujuan Utama:** Menggantikan pencatatan pesanan manual/kertas dengan alur kasir digital terintegrasi layar dapur (KDS) berbasis *real-time*, kalkulasi transaksi otomatis (pajak 10%, kembalian), kustomisasi minuman yang ketat, serta dashboard admin untuk KPI harian, katalog produk, dan manajemen staf.

---

## 2. Aktor / Pengguna Sistem
1. **Admin / Store Manager:** Mengelola katalog produk & harga, mengelola akun staf & peran (role), serta memantau KPI penjualan harian.
2. **Kasir (Cashier):** Menginput pesanan pelanggan, kustomisasi produk, menghitung pembayaran (Tunai & Simulasi QRIS), mencetak digital receipt, dan meneruskan pesanan ke dapur.
3. **Barista:** Melihat tiket pesanan masuk secara real-time di layar KDS dan memperbarui status progres pembuatan pesanan.
4. **Pelanggan:** Pengguna tidak langsung (nama pelanggan dan tipe pesanan *Dine-in*/*Takeaway* dicatat oleh kasir).

---

## 3. Tech Stack yang Disetujui
| Komponen | Pilihan Teknologi | Status | Catatan |
|---|---|---|---|
| **Web Framework** | Next.js (React) | Disetujui Owner | App Router direkomendasikan |
| **Backend & DB** | Supabase (PostgreSQL) | Disetujui Owner | Hosting database, RPC, dan storage |
| **Autentikasi** | Supabase Auth | Disetujui Owner | Email & Password (bukan username) |
| **Realtime** | Supabase Realtime | Baseline Proposal | Sinkronisasi pesanan KDS via Postgres Changes |
| **Styling** | Tailwind CSS | Baseline Proposal | Tema hangat netral sesuai brand Jenaka Coffee |
| **Bahasa** | TypeScript | Rekomendasi Teknis | Keamanan tipe data end-to-end |
| **UI Library** | Belum ditentukan | *Open Decision* | Jangan pasang library berlebih tanpa persetujuan |

---

## 4. Keputusan Kunci yang Sudah Final (Approved)
1. **Autentikasi Staff:** Hanya menggunakan **Email dan Password** via Supabase Auth. Username hanya identitas tampilan. Tidak ada custom password hashing di tabel aplikasi.
2. **Simulasi QRIS:** **Tidak ada transaksi riil atau integrasi payment gateway**. Menggunakan visual QR dummy dengan label tegas *"SIMULASI PEMBAYARAN — BUKAN QRIS AKTUAL"* dan tombol simulasi sukses kasir.
3. **Struk Digital (Digital Receipt):** Tidak ada printer thermal/printer fisik. Menampilkan receipt digital di layar setelah checkout berhasil, dengan opsi unduh PDF jika dibutuhkan.
4. **Admin Dashboard Tunggal:** Hanya satu halaman Admin yang memuat:
   - KPI Harian (Total Pendapatan, Total Pesanan Dine-in vs Takeaway, Produk Terlaris).
   - Katalog Produk (tambah/edit/toggle status aktif).
   - Manajemen Staf (tambah/edit role/toggle status akun).
   - *Tidak membuat halaman terpisah untuk Advanced Reporting, Analytics, atau Grafik Rumit.*

---

## 5. Modul dan Alur Kerja Utama
1. **Modul Login & Proteksi Rute:**
   - Form Login Email & Password dengan penanganan pesan error yang aman.
   - Proteksi rute berbasis role (Admin, Cashier, Barista) diperkuat melalui Supabase Row Level Security (RLS) dan middleware server.
2. **Modul Cashier POS & Keranjang:**
   - Input nama pelanggan & tipe pesanan (`DINE_IN` / `TAKEAWAY`).
   - Pencarian produk dan filter berdasarkan kategori.
   - Klik produk membuka **Customize Order Modal**.
   - Keranjang pesanan dinamis (ubah kuantitas, hapus item, kosongkan keranjang).
   - Perhitungan otomatis: Subtotal, Pajak 10%, Grand Total.
3. **Modal Kustomisasi Pesanan (Customize Order Modal):**
   - Ukuran: *Regular* dan *Large* (pengecualian: produk dengan flag `is_regular_only = true` seperti Americano tidak bisa memilih Large).
   - Level Gula: Normal (100%), Less (50%), No Sugar (0%).
   - Level Es: Normal, Less, Extra.
   - Catatan Khusus barista & pengatur kuantitas.
4. **Modal Pembayaran & Struk Digital (Checkout Modal):**
   - Ringkasan total tagihan.
   - Pilihan Tunai: Input nominal uang diterima, tombol cepat (Quick Tender), dan perhitungan otomatis kembalian. Validasi uang tidak boleh kurang dari total tagihan.
   - Pilihan QRIS: Tampilan QR dummy berlabel simulasi dan tombol *Simulate Payment Success*.
   - Pasca Bayar: Simpan transaksi dan item secara atomik ke database, status `PAID`, trigger pesanan ke KDS, dan tampilkan Digital Receipt.
5. **Kitchen Display System (KDS):**
   - Tampilan khusus layar barista dengan pembaruan otomatis (Supabase Realtime) tanpa reload halaman.
   - Menampilkan nomor tiket, waktu berjalan (timer/elapsed time), nama pelanggan, tipe pesanan, dan rincian kustomisasi tiap item.
   - Aksi pengubahan status pesanan (misal: *Mark as Ready*).
6. **Admin Dashboard:**
   - KPI Harian dihitung dari data transaksi `PAID` pada hari yang bersangkutan (Asia/Jakarta). Transaksi `CANCELLED` dikecualikan.
   - Manajemen Produk: Tambah, edit harga/nama, batasan Regular-only, dan toggle ketersediaan (hindari hard delete untuk menjaga histori transaksi).
   - Manajemen Staf: Tambah staf baru, ubah role, aktifkan/nonaktifkan akun staf.

---

## 6. Batasan di Luar Lingkup (Out of Scope)
Sistem ini secara tegas **tidak** mencakup:
- Manajemen stok/inventaris bahan baku.
- Presensi/absensi staf.
- Integrasi payment gateway / pembayaran uang asli.
- Integrasi mesin printer thermal fisik.
- Modul sales analytics terpisah / grafik peramalan / analitik perilaku pelanggan.
- Pemesanan online oleh pelanggan mandiri.
- Manajemen multi-cabang (multi-outlet).

---

## 7. Desain Entitas Database (Baseline)
- `users` / `profiles`: Data staf (UUID PK berelasi ke `auth.users`, full_name, username, role: `ADMIN` | `CASHIER` | `BARISTA`, is_active).
- `categories`: Kategori menu (UUID PK, category_name, description).
- `products`: Katalog menu (UUID PK, category_id FK, product_name, price_regular, price_large, is_regular_only, is_available).
- `transactions`: Header transaksi (UUID PK, cashier_id FK, ticket_number, customer_name, order_type: `DINE_IN` | `TAKEAWAY`, subtotal, tax_amount, grand_total, payment_method: `CASH` | `QRIS`, cash_received, change_given, transaction_status: `PAID` | `CANCELLED`, created_at).
- `transaction_items`: Rincian item pesanan (UUID PK, transaction_id FK, product_id FK, size: `REGULAR` | `LARGE`, sugar_level, ice_level, special_notes, quantity, unit_price, subtotal_price, item_status: `IN_PROGRESS` | `READY`, updated_at).

---

## 8. Open Decisions (Memerlukan Konfirmasi Owner)
Terdapat 14 poin keputusan terbuka yang perlu diselaraskan sebelum implementasi modul terkait:
1. **OD-01 (Status KDS):** Penyelarasan filter status (Pending/In Progress/Ready) vs status item di database.
2. **OD-02 (Awal Pengerjaan KDS):** Apakah butuh tombol *Start Preparing* atau otomatis *In Progress*.
3. **OD-03 (Matriks Hak Akses):** Apakah Admin memiliki akses penuh ke POS dan KDS.
4. **OD-04 (Nama Kategori Default):** Kesepakatan nama kategori bibit (Coffee, Non-Coffee, Tea & Soda vs Snacks).
5. **OD-05 (Gambar & Deskripsi Produk):** Penggunaan placeholder statis vs upload media Supabase Storage.
6. **OD-06 (Alur Tambah Staf):** Pembuatan password langsung oleh Admin atau via email invitation link.
7. **OD-07 (Email Staf di Admin):** Kolom email di tabel profil vs query server-side Auth Admin.
8. **OD-08 (Non-aktifkan Staf):** Penegakan pemblokiran login dan pembatalan sesi aktif.
9. **OD-09 (Pembatalan Transaksi PAID):** Kebijakan apakah transaksi yang sudah lunas bisa dibatalkan dan oleh siapa.
10. **OD-10 (Perhitungan Pajak 10%):** Kepastian apakah harga katalog bersifat *tax-exclusive* (subtotal + 10%) atau ada yang *tax-inclusive*.
11. **OD-11 (Label Navigasi Admin):** Menyelaraskan menu navigasi agar tidak membingungkan pengguna ke halaman analytics terpisah.
12. **OD-12 (Tampilan Receipt):** Format modal struk dan kebutuhan tombol export/print PDF.
13. **OD-13 (Metadata Demo QRIS):** Penanda flag khusus di tabel transaksi untuk membedakan simulasi demo.
14. **OD-14 (Nama Tabel Profil Pengguna):** Penamaan tabel publik (`profiles` vs `users`) yang berelasi 1:1 dengan `auth.users`.
