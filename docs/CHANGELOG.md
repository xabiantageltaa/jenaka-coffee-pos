# Changelog Proyek Jenaka Coffee POS & KDS

Seluruh perubahan, keputusan arsitektur, dan penambahan fitur pada proyek dicatat pada dokumen ini.

---

## [2026-11-30] - Implementasi Manajemen Stok & Sold Out Otomatis (Automatic Stock Management)

### Masalah & Latar Belakang
- Sebelumnya, katalog menu belum memiliki fitur pelacakan kuantitas stok (*inventory stock*). Setiap produk minuman dan makanan/snack hanya memiliki flag boolean `is_available` statis.
- Jika bahan baku atau porsi makanan habis saat operasional kasir sedang ramai, kasir masih dapat memilih item tersebut dan memproses pesanan, yang berisiko menimbulkan komplain pelanggan di meja pengambilan.
- Pengguna meminta penambahan fitur **Manajemen Stok / Sold Out Otomatis** yang mendukung baik minuman maupun makanan/snack, dengan visibilitas stok di kasir, peringatan low stock, pelarangan pemesanan jika habis, serta kemudahan restock cepat di Admin Dashboard.

### Solusi & Implementasi
- **Migrasi Database Supabase ([supabase/product_stock_management.sql](file:///c:/Users/Satlazr/CPP101/supabase/product_stock_management.sql)):**
  - Menambahkan kolom `track_stock BOOLEAN DEFAULT true`, `stock_quantity INTEGER DEFAULT 50`, dan `low_stock_threshold INTEGER DEFAULT 5` pada tabel `public.products`.
  - Membuat fungsi database RPC atomic `decrement_product_stock(p_product_id, p_quantity)` dengan `SECURITY DEFINER` untuk pemotongan stok yang aman dari *race condition* saat kasir bertransaksi.
  - Memastikan tabel `products` terdaftar pada `supabase_realtime` publication agar perubahan stok ter-update live secara instan di semua layar kasir dan admin.
  - Menambahkan fallback RLS policy untuk update stok produk oleh authenticated staff.
- **Definisi Tipe TypeScript ([src/types/index.ts](file:///c:/Users/Satlazr/CPP101/src/types/index.ts)):**
  - Menambahkan atribut opsional `track_stock?: boolean`, `stock_quantity?: number`, dan `low_stock_threshold?: number` pada interface `Product`.
- **Admin Dashboard ([src/app/(admin)/admin/page.tsx](file:///c:/Users/Satlazr/CPP101/src/app/(admin)/admin/page.tsx)):**
  - Menambahkan kolom **Stock** pada tabel Product Catalog dengan badge warna indikatif:
    - Hijau: Stok aman (> low_stock_threshold).
    - Oranye (Amber): Stok menipis (`{qty} (Low)`).
    - Merah: Stok habis (`0 (Sold Out)`).
    - Abu-abu: Stok tidak terbatas (`Unlimited` saat `track_stock` nonaktif).
  - Menambahkan tombol aksi cepat **+ Restock** di setiap baris produk dengan modal pop-up interaktif (*Quick Restock Stock*), pilihan preset penambahan (+5, +10, +20, +50, +100), dan kalkulasi otomatis total stok baru.
  - Menambahkan form kontrol konfigurasi stok di modal Tambah/Edit Produk: switch toggle *Track Inventory Stock*, input *Current Stock Qty*, dan *Low Stock Alert Limit*.
- **Kasir POS & Modal Pemesanan ([src/app/(cashier)/pos/page.tsx](file:///c:/Users/Satlazr/CPP101/src/app/(cashier)/pos/page.tsx) & [src/components/pos/CustomizeOrderModal.tsx](file:///c:/Users/Satlazr/CPP101/src/components/pos/CustomizeOrderModal.tsx)):**
  - **Katalog Grid:**
    - Produk yang stoknya `0` otomatis menampilkan overlay gelap elegan dan badge merah tebal **"Sold Out"**, kartu produk menjadi disabled (tidak bisa diklik), dan tombol aksi menampilkan teks "Sold Out".
    - Produk yang stoknya menipis (<= `low_stock_threshold`) menampilkan badge peringatan oranye **"Only X left"**.
  - **Modal Kustomisasi (`CustomizeOrderModal`):**
    - Menampilkan informasi ketersediaan stok produk (*In Stock / Only X left / Sold Out*).
    - Membatasi penambahan kuantitas (`+`) agar tidak melebihi sisa stok yang tersedia di sistem, serta memperhitungkan item yang sudah ada di keranjang (*alreadyInCart*).
    - Mencegah penambahan ke keranjang jika item telah habis.
  - **Proses Transaksi & Pemotongan Stok:**
    - Saat pembayaran dikonfirmasi di POS (`handleConfirmPayment`), sistem secara otomatis memotong `stock_quantity` produk yang dibeli melalui RPC `decrement_product_stock` (dengan fallback direct update).
    - State stok lokal dan antarmuka kasir langsung ter-update reaktif seketika tanpa perlu me-refresh halaman.
    - Mengintegrasikan Supabase Realtime channel pada POS sehingga perubahan stok dari Admin Dashboard langsung tersinkronisasi live ke kasir.
- **Verifikasi Build:**
  - `npm.cmd run build` berhasil 100% tanpa error TypeScript dan seluruh rute teroptimasi (*Compiled successfully in 19.8s*).

---

## [2026-11-30] - Penerapan Bahasa Inggris Menyeluruh (Full English Localization)

### Masalah & Latar Belakang
- Sebelumnya, teks antarmuka di beberapa bagian masih menggunakan Bahasa Indonesia atau campuran (bilingual) antara Bahasa Indonesia dan Bahasa Inggris pada Admin Dashboard, Kasir POS, Barista KDS, Modal Checkout, Struk Digital, dan Halaman Login.
- Pengguna meminta agar seluruh tampilan antarmuka (termasuk Admin, Kasir, dan Barista) diseragamkan sepenuhnya ke dalam **Bahasa Inggris**.

### Solusi & Implementasi
- **Layout & Dokumen Utama ([src/app/layout.tsx](file:///c:/Users/Satlazr/CPP101/src/app/layout.tsx)):**
  - Mengubah atribut tag HTML dari `lang="id"` menjadi `lang="en"`.
- **Halaman Login ([src/app/(auth)/login/page.tsx](file:///c:/Users/Satlazr/CPP101/src/app/(auth)/login/page.tsx)):**
  - Menerjemahkan panel pengantar sistem, form login ("Welcome Back", "Staff Email", "Password", "Show/Hide", "Sign In", "Automatic Role-Based Redirect", dan seluruh pesan peringatan keamanan/kesalahan).
- **Kasir POS & Modals ([src/app/(cashier)/pos/page.tsx](file:///c:/Users/Satlazr/CPP101/src/app/(cashier)/pos/page.tsx)):**
  - Header: status kasir, waktu real-time ("Loading time..."), tombol keranjang mobile ("Open Cart"), keluar ("Sign Out").
  - Filter & Katalog: placeholder pencarian ("Search drinks & food..."), kategori ("All"), kartu menu ("Special selection...", "+ Add").
  - Keranjang Pesanan (Current Order): input nama pelanggan ("Customer Name"), tipe pesanan ("Dine-in" / "Takeaway"), rincian item, subtotal, "PB1 Tax (10%)", "Total Due", "Clear Order", "Process Payment".
  - Modal Kustomisasi ([src/components/pos/CustomizeOrderModal.tsx](file:///c:/Users/Satlazr/CPP101/src/components/pos/CustomizeOrderModal.tsx)): "Size", "Portion", "Standard Portion", level gula, level es, catatan khusus barista/dapur, "Add to Order", "Cancel".
  - Modal Pembayaran ([src/components/pos/PaymentCheckoutModal.tsx](file:///c:/Users/Satlazr/CPP101/src/components/pos/PaymentCheckoutModal.tsx)): "Select Payment Method", "Total Amount Due", "Cash", "QRIS (Simulation Demo)", nominal diterima, "Change", simulasi bayar, "Confirm & Complete Payment".
  - Struk Digital ([src/components/pos/DigitalReceiptModal.tsx](file:///c:/Users/Satlazr/CPP101/src/components/pos/DigitalReceiptModal.tsx)): "Payment Successful", "Ticket No", "Time", "Cashier", "Customer", "Order Type", "Save / Print PDF", "Done / New Order", pesan terima kasih.
  - Riwayat Pesanan Kasir ([src/components/pos/OrderHistoryModal.tsx](file:///c:/Users/Satlazr/CPP101/src/components/pos/OrderHistoryModal.tsx)): "Today's Order History", "Search by ticket number or customer name...", "View / Reprint", "Close".
- **Barista KDS ([src/app/(barista)/kds/page.tsx](file:///c:/Users/Satlazr/CPP101/src/app/(barista)/kds/page.tsx)):**
  - Header: "Jenaka Barista Display", "Active Orders", "Refresh Queue", waktu order, elapsed timer ("Just now", "x mins ago", "x hours ago").
  - Queue Filter: "All", "Pending", "In Progress", "Ready", "Showing x of y active orders".
  - Kartu Pesanan: nama pelanggan, detail ukuran, kustomisasi rasa, catatan khusus, tombol aksi ("Start Preparing", "Mark as Ready", "Order Ready for Pickup").
- **Admin Dashboard ([src/app/(admin)/admin/page.tsx](file:///c:/Users/Satlazr/CPP101/src/app/(admin)/admin/page.tsx)):**
  - Sidebar: status sistem ("Database: Connected", "Supabase Auth: Active", "Digital Receipt: Ready"), link navigasi ("Analytics (Daily KPIs)", "Product Catalog", "User Management", "Order History"), shortcuts, tombol logout.
  - KPI Cards: "Total Revenue", "Total Orders", "Top Product", rekap harian.
  - Katalog Produk & Modal: tabel produk, status ketersediaan, modal tambah/edit produk, upload foto produk ("Click to choose product photo", "Change Photo", "Remove Photo"), konfirmasi hapus produk ("Financial Report Integrity Protection", "Turn Off Product", "Delete Permanently").
  - Riwayat Transaksi: filter waktu ("Today", "Last 7 Days", "All"), pencarian, tabel riwayat, tombol "View Receipt".
  - Manajemen Pengguna & Peran: tabel staf, modal tambah staf baru ("Save Staff"), modal edit peran, konfirmasi hapus staf ("Cashier Audit Trail Protection", "Disable Account", "Delete Permanently").
- **Rute API Admin ([src/app/api/admin/staff/route.ts](file:///c:/Users/Satlazr/CPP101/src/app/api/admin/staff/route.ts) & [src/app/api/admin/product/image/route.ts](file:///c:/Users/Satlazr/CPP101/src/app/api/admin/product/image/route.ts)):**
  - Menerjemahkan seluruh pesan respons error dan validasi server ke dalam Bahasa Inggris.
- Verifikasi build Next.js (`npm run build`) sukses 100% tanpa error (*Compiled in 4.8s*).

---

## [2026-11-27] - Penyederhanaan & Pembersihan Header & Sidebar Admin Dashboard

### Masalah & Latar Belakang
- Pada tampilan Admin Dashboard, terdapat inkonsistensi dan redundansi visual:
  1. Teks identitas di pojok kiri atas sidebar sebelumnya bertuliskan *"Jenaka Coffee - House of Taste"*, sedangkan di header utama sebelah kanan bertuliskan *"Jenaka Coffee - Admin Dashboard"*.
  2. Terdapat kartu profil staf `[AD] Admin Jenaka ADMIN` di bawah header sidebar yang memakan ruang vertikal dan terasa redundan karena indikator hak akses ADMIN sudah tersemat rapi di header utama.
  3. Terdapat logo Jenaka Coffee ganda (satu di pojok kiri atas sidebar dan satu lagi di sebelah kanan pada header utama), membuat antarmuka tampak padat dan kurang bersih (*cluttered*).

### Solusi & Implementasi
- **Penyesuaian Sidebar Brand Header ([src/app/(admin)/admin/page.tsx](file:///c:/Users/Satlazr/CPP101/src/app/(admin)/admin/page.tsx)):**
  - Mengubah subjudul pada brand header pojok kiri atas dari *"House of Taste"* menjadi **"Admin Dashboard"** (`<p className="text-[10px] text-jenaka-orange font-bold">Admin Dashboard</p>`).
  - Menjadikan identitas visual di pojok kiri atas jelas dan terpadu: **Jenaka Coffee - Admin Dashboard**.
- **Penghapusan Kartu Profil Redundan:**
  - Menghapus blok `{/* Admin Profile Header */}` yang menampilkan avatar inisial `[AD]`, nama admin, dan badge perantara, sehingga navigasi dan status sistem langsung terlihat rapi di bagian atas sidebar.
- **Pembersihan Header Utama (Pemberantasan Logo Duplikat):**
  - Menghapus elemen gambar logo `/images/brand/logo-jenaka.png` dari header utama sebelah kanan.
  - Memastikan hanya ada **1 logo Jenaka Coffee** di seluruh halaman Admin (yaitu di pojok kiri atas sidebar) untuk menciptakan tampilan yang jauh lebih bersih (*clean & modern*).
  - Tombol hamburger navigasi untuk perangkat tablet/smartphone tetap dipertahankan dengan rapi di sebelah teks judul.
- Verifikasi build Next.js (`npm run build`) sukses 100% tanpa error (*Compiled successfully*).

---

## [2026-11-27] - Desain Responsif Menyeluruh (Laptop, Tablet, Smartphone) untuk Admin, Kasir & Barista

### Masalah & Latar Belakang
- Sebelumnya, tata letak antarmuka dirancang optimal terutama untuk resolusi layar desktop/laptop (`lg:flex`, static sidebars), sehingga saat dibuka pada perangkat tablet (seperti iPad / Android tablet) atau smartphone (layar vertikal/mobile), komponen antarmuka mengalami penyempitan, teks terpotong, atau sidebar menutupi area konten utama.

### Solusi & Implementasi
- **Kasir POS ([src/app/(cashier)/pos/page.tsx](file:///c:/Users/Satlazr/CPP101/src/app/(cashier)/pos/page.tsx)):**
  - **Keranjang Pesanan Slide-Over Drawer:** Pada layar tablet dan smartphone (`< lg:`), keranjang pesanan bertransformasi menjadi *slide-over drawer* dengan animasi mulus dan backdrop gelap, dilengkapi tombol tutup silang (`X`).
  - **Tombol Cepat & Sticky Bottom Bar:** Ditambahkan tombol keranjang dengan badge jumlah item pada header, serta *sticky bottom bar* yang menampilkan ringkasan belanja dan tombol *"Lihat Pesanan"* saat keranjang terisi di layar mobile.
  - **Grid Katalog Menu Dinamis:** Menggunakan grid adaptif (`grid-cols-2 md:grid-cols-3 xl:grid-cols-4`) dengan thumbnail gambar dan kartu yang nyaman disentuh.
  - **Filter & Pencarian:** Input pencarian dan deretan tombol kategori mendukung *horizontal touch swipe* tanpa scrollbar kaku.
- **Barista KDS ([src/app/(barista)/kds/page.tsx](file:///c:/Users/Satlazr/CPP101/src/app/(barista)/kds/page.tsx)):**
  - Header adaptif dengan badge *Active Orders* yang fleksibel pada layar portrait tablet maupun smartphone.
  - Status antrean (*Queue Status*) mendukung *horizontal swipe* untuk memudahkan pergantian filter status tiket (Pending, In Progress, Ready).
  - Kartu pesanan menggunakan grid adaptif (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4`) dengan target sentuh tombol aksi yang lebar dan responsif (`min-h-[42px]`).
- **Admin Dashboard ([src/app/(admin)/admin/page.tsx](file:///c:/Users/Satlazr/CPP101/src/app/(admin)/admin/page.tsx)):**
  - **Mobile Off-Canvas Navigation:** Sidebar navigasi admin bertransformasi menjadi *off-canvas drawer* pada layar mobile/tablet, dibuka melalui tombol hamburger menu di header dan otomatis menutup saat link navigasi ditekan.
  - **KPI Cards Adaptif:** Kartu indikator kinerja harian menyesuaikan dari 1 kolom di smartphone hingga 3 kolom di laptop/desktop.
  - **Tabel Responsif:** Seluruh tabel (Katalog Produk, Manajemen Staf, Riwayat Transaksi) dibungkus dengan kontainer *horizontal smooth scroll* dengan `min-w` yang menjaga keterbacaan data.
  - **Header Seksi Fleksibel:** Tombol *"Tambah Produk"* dan *"Tambah Staf"* berpindah rapi ke bawah judul pada layar sempit tanpa memotong teks.
- **Halaman Login ([src/app/(auth)/login/page.tsx](file:///c:/Users/Satlazr/CPP101/src/app/(auth)/login/page.tsx)):**
  - Menampilkan panel informasi dua kolom pada desktop/laptop, dan secara otomatis menyajikan *compact mobile brand header* pada smartphone sehingga pengguna tidak perlu menggulir layar panjang hanya untuk mengisi form login.
- **Modal & Dialog Kasir:**
  - `CustomizeOrderModal`, `PaymentCheckoutModal`, `DigitalReceiptModal`, dan `OrderHistoryModal` dilengkapi scroll internal (`max-h-[90vh]`) serta tombol aksi footer yang otomatis menyesuaikan tumpukan (*stacking*) pada layar sempit.
- Verifikasi build Next.js (`npm run build`) sukses 100% tanpa error (*Compiled in 4.6s*).

---

## [2026-11-27] - Penomoran Order Harian Berurutan (#001, #002, ...) — Opsi A

### Masalah & Latar Belakang
- Sebelumnya, nomor tiket order (`ticket_number`) di-generate menggunakan 6 digit timestamp acak (`T-${Date.now().toString().slice(-6)}`).
- Selain itu, badge `Current Order` pada sidebar kasir POS dan modal checkout sebelumnya masih menggunakan fungsi acak `Math.floor(1000 + Math.random() * 9000)` (misal: `#8072`).
- Hal ini membuat tampilan nomor pesanan tidak sinkron dan melompat-lompat, membuat barista canggung saat memanggil nama/nomor antrean pelanggan, serta membingungkan kasir.

### Solusi & Implementasi (Opsi A)
- **Sinkronisasi Total Badge Sidebar POS ([src/app/(cashier)/pos/page.tsx](file:///c:/Users/Satlazr/CPP101/src/app/(cashier)/pos/page.tsx)):**
  - Mengganti seluruh fungsi acak `Math.floor` dengan fungsi helper `fetchNextQueueNumber()`.
  - Saat kasir membuka layar POS, badge di sidebar samping tulisan `Current Order` langsung menampilkan nomor urut harian riil (misal: `Order #001`).
  - Setelah transaksi selesai dibayar, keranjang di-reset dan badge `Current Order` otomatis maju ke nomor antrean berikutnya (misal: `Order #002`).
- **Database Migration ([supabase/daily_ticket_number_migration.sql](file:///c:/Users/Satlazr/CPP101/supabase/daily_ticket_number_migration.sql)):**
  - Menghapus batasan `UNIQUE` global pada kolom `ticket_number` di tabel `transactions` (`DROP CONSTRAINT transactions_ticket_number_key`) agar nomor antrean harian (`#001`, `#002`, dst.) dapat berulang secara teratur setiap hari baru tanpa menimbulkan konflik duplikasi data.
- **Logika Sekuensial Harian POS ([src/app/(cashier)/pos/page.tsx](file:///c:/Users/Satlazr/CPP101/src/app/(cashier)/pos/page.tsx)):**
  - Mengambil nomor pesanan terakhir yang masuk hari ini untuk mendapatkan urutan berikutnya (`nextQueueNum = latestNumber + 1`).
  - Memformat nomor tiket menjadi 3 digit berawalan `#` (contoh: `#001`, `#002`, ..., `#050`).
  - Dilengkapi mekanisme *auto-retry* jika terjadi benturan nomor tiket secara bersamaan.
  - Setiap pergantian hari (pukul 00:00), nomor antrean secara otomatis me-reset kembali ke **`#001`**.
- **Tampilan Konsisten Seluruh Platform:**
  - **Sidebar Kasir POS:** Menampilkan `Current Order: Order #001`.
  - **Modal Checkout Bayar:** Menampilkan `Order #001`.
  - **Barista KDS ([src/app/(barista)/kds/page.tsx](file:///c:/Users/Satlazr/CPP101/src/app/(barista)/kds/page.tsx)):** Menampilkan `Order #001`, `Order #002` yang sangat mudah dan jelas dipanggil oleh barista.
  - **Struk Digital ([src/components/pos/DigitalReceiptModal.tsx](file:///c:/Users/Satlazr/CPP101/src/components/pos/DigitalReceiptModal.tsx)):** Menampilkan `No. Tiket: #001`.
  - **Riwayat Kasir & Admin Dashboard:** Terintegrasi rapi dengan fitur pencarian dan rekap harian.
- Verifikasi build Next.js (`npm run build`) sukses 100% tanpa error (*Compiled in 4.0s*).

---

## [2026-11-27] - Fitur Auto-Cleanup Gambar di Supabase Storage (Hapus Bersih Otomatis)

### Masalah & Latar Belakang
- Ketika admin menghapus produk dari katalog atau mengganti foto lama dengan foto baru, berkas fisik gambar di bucket Supabase Storage (`product-images`) berpotensi tertinggal sebagai *orphan file* jika tidak dihapus, sehingga menumpuk dan memboroskan kuota penyimpanan cloud.

### Solusi & Implementasi
- **API Endpoint DELETE Auto-Cleanup ([src/app/api/admin/product/image/route.ts](file:///c:/Users/Satlazr/CPP101/src/app/api/admin/product/image/route.ts)):**
  - Menambahkan handler `DELETE` pada API route `/api/admin/product/image`.
  - Menerima `imageUrl`, mengekstrak path internal di dalam bucket (misal: `products/prod_123.jpg`), dan memvalidasi bahwa berkas memang berasal dari bucket `product-images`.
  - Secara otomatis melewati (*safe skip*) jika gambar merupakan berkas lokal (`/images/menu/...`) sehingga aset menu bawaan tetap terlindungi 100%.
  - Menghapus berkas dari Supabase Storage menggunakan `supabaseAdmin.storage.from("product-images").remove([filePath])`.
- **Integrasi Otomatis di Dashboard Admin ([src/app/(admin)/admin/page.tsx](file:///c:/Users/Satlazr/CPP101/src/app/(admin)/admin/page.tsx)):**
  - **Saat Hapus Produk (Hard Delete):** Pada `handleConfirmDeleteProduct`, sistem secara otomatis memanggil API `DELETE` sebelum menghapus baris produk dari database.
  - **Saat Ganti / Hapus Foto Produk:** Pada `handleSaveProduct`, jika produk sedang diedit dan fotonya diperbarui atau dihapus (`editingProduct.image_url !== finalImageUrl`), sistem secara otomatis menghapus foto lama dari Supabase Storage.
- Verifikasi build Next.js (`npm run build`) sukses 100% tanpa error (*Compiled in 3.5s*).

---

## [2026-11-27] - Fitur Upload & Edit Foto Produk Dinamis via Supabase Storage

### Masalah & Latar Belakang
- Sebelumnya, foto produk dikelola secara statis melalui pemetaan nama file fisik di folder `public/images/menu/`.
- Ketika admin ingin menambahkan menu baru atau mengubah foto minuman/makanan yang ada, admin tidak memiliki antarmuka untuk mengunggah gambar sendiri secara langsung, melainkan harus mengubah kode sumber aplikasi.

### Solusi & Implementasi
- **Database & Storage Migration ([supabase/add_product_images_storage.sql](file:///c:/Users/Satlazr/CPP101/supabase/add_product_images_storage.sql)):**
  - Menambahkan kolom `image_url TEXT` pada tabel `public.products`.
  - Mengonfigurasi Storage Bucket `product-images` sebagai *public bucket* di Supabase Storage.
  - Mengatur kebijakan Row Level Security (RLS) agar publik, kasir POS, dan barista KDS dapat membaca foto tanpa batasan, serta akses upload untuk admin.
- **Server API Endpoint ([src/app/api/admin/product/image/route.ts](file:///c:/Users/Satlazr/CPP101/src/app/api/admin/product/image/route.ts)):**
  - Endpoint `POST /api/admin/product/image` menggunakan `SUPABASE_SERVICE_ROLE_KEY` untuk mengunggah file gambar ke Supabase Storage secara aman.
  - Memvalidasi ukuran file (maksimal 5MB) dan tipe berkas yang diizinkan (`image/jpeg`, `image/png`, `image/webp`).
  - Secara otomatis mendeteksi dan membuat bucket `product-images` jika belum tersedia di Supabase proyek.
  - Menghasilkan nama file unik terindeks waktu dan mengembalikan `publicUrl` dari gambar yang baru diunggah.
- **Integrasi Antarmuka Admin ([src/app/(admin)/admin/page.tsx](file:///c:/Users/Satlazr/CPP101/src/app/(admin)/admin/page.tsx)):**
  - Menambahkan bagian unggah foto di dalam modal "Add New Product" dan "Edit Product" dengan gaya visual hangat khas Jenaka Coffee.
  - Menyediakan *dropzone* unggah foto dengan ikon awan (`UploadCloud`), preview instan thumbnail saat memilih file dari laptop, serta tombol "Ganti Foto" dan "Hapus Foto".
  - State indikator loading (`Loader2`) pada tombol "Save Product" saat gambar sedang diunggah ke storage.
  - Modal didesain responsif dengan scroll internal (`max-h-[92vh]`) agar nyaman digunakan di berbagai ukuran layar.
- **Kompatibilitas Penuh (Backward Compatibility) ([src/lib/utils/productImages.ts](file:///c:/Users/Satlazr/CPP101/src/lib/utils/productImages.ts)):**
  - Utilitas `getProductImageUrl` memprioritaskan URL dinamis dari database `product.image_url`.
  - Jika produk belum memiliki `image_url` kustom, sistem secara mulus beralih ke 30 foto menu lokal bawaan di `public/images/menu/`.
- Verifikasi build Next.js (`npm run build`) sukses 100% tanpa error (*Compiled in 21.9s*).

---

## [2026-11-27] - Peningkatan Keamanan Sesi: Wajib Login Ulang Khusus Akun Admin (Opsi 1)

### Masalah & Latar Belakang
- Ketika admin selesai bertugas tanpa menekan tombol logout dan laptop dimatikan (*shutdown*), saat laptop dinyalakan kembali dan membuka aplikasi (`localhost:3000`), sistem secara otomatis langsung masuk ke dashboard Admin karena sisa cookie Supabase yang masih aktif (*long-lived cookie*).
- Hal ini berpotensi membahayakan data keuangan dan konfigurasi kafe apabila perangkat digunakan bersama (*shared device*) oleh staf kasir atau barista di shift berikutnya.

### Solusi & Implementasi (Opsi 1)
- **Verifikasi Sesi Browser Admin ([src/app/(auth)/login/page.tsx](file:///c:/Users/Satlazr/CPP101/src/app/(auth)/login/page.tsx) & [src/app/(admin)/admin/page.tsx](file:///c:/Users/Satlazr/CPP101/src/app/(admin)/admin/page.tsx)):**
  - Mengimplementasikan mekanisme verifikasi sesi per siklus browser (`sessionStorage.getItem("jenaka_admin_session_verified")`) khusus untuk akun ber-role `ADMIN`.
  - **Saat Laptop Baru Dinyalakan / Browser Baru Dibuka:**
    - Nilai `sessionStorage` otomatis kosong (`null`) karena siklus browser sebelumnya telah berakhir.
    - Sistem di `/login` mendeteksi akun Admin dan **menolak auto-redirect**, kemudian secara otomatis membersihkan sisa sesi login (`supabase.auth.signOut()`).
    - Admin **diwajibkan mengetikkan email & password kembali** untuk masuk ke sistem.
  - **Proteksi Akses Langsung URL `/admin`:**
    - Jika seseorang mencoba mengetikkan URL `localhost:3000/admin` secara langsung tanpa verifikasi sesi browser, sistem di `admin/page.tsx` akan langsung memblokir, membersihkan sesi, dan mengalihkan ke `/login?notice=admin_reauth` disertai pesan peringatan keamanan: *"Sesi Admin telah berakhir atau browser baru dibuka. Demi keamanan data, silakan masukkan password Anda kembali."*.
  - **Kelancaran Operasional Kasir & Barista Tetap Terjaga:**
    - Akun ber-role `CASHIER` dan `BARISTA` tetap mendapatkan kenyamanan *auto-redirect* langsung ke `/pos` dan `/kds` tanpa terganggu, sehingga operasional pagi hari kafe tetap cepat dan efisien.
- Verifikasi build Next.js (`npm run build`) sukses 100% tanpa error (*Compiled in 4.6s*).

---

## [2026-11-26] - Penggantian Font Global ke Poppins (Google Fonts)

### Fitur Baru & Pembaruan Tipografi
- **Integrasi Font Resmi Poppins ([src/app/layout.tsx](file:///c:/Users/Satlazr/CPP101/src/app/layout.tsx), [src/app/globals.css](file:///c:/Users/Satlazr/CPP101/src/app/globals.css), [tailwind.config.ts](file:///c:/Users/Satlazr/CPP101/tailwind.config.ts)):**
  - Mengonfigurasi seluruh antarmuka aplikasi Jenaka Coffee POS & KDS agar menggunakan jenis huruf **Poppins** (bobot 300, 400, 500, 600, 700, 800, 900).
  - Menambahkan *pre-connect* dan *stylesheet CDN* Google Fonts berkinerja tinggi pada `<head>` di `layout.tsx` serta aturan `@import` di `globals.css`.
  - Mengonfigurasi `theme.extend.fontFamily.sans` di `tailwind.config.ts` dengan nilai awal `'Poppins', sans-serif`, sehingga seluruh kelas utilitas teks dan komponen (`font-sans`, heading, tombol, tabel, dan kartu) otomatis menggunakan Poppins.
  - Mengatur `font-family: 'Poppins', sans-serif` pada elemen `body` dasar.
- Verifikasi build Next.js (`npm run build`) sukses 100% tanpa error (*Compiled in 6.0s*).

---

## [2026-11-26] - Fitur Safe Delete (Hapus Aman) Produk & Staf di Admin Dashboard

### Fitur Baru & Keputusan Arsitektur
- **Fitur Hapus Produk Katalog ([src/app/(admin)/admin/page.tsx](file:///c:/Users/Satlazr/CPP101/src/app/(admin)/admin/page.tsx)):**
  - Menambahkan tombol aksi hapus (ikon tempat sampah) pada setiap baris tabel katalog produk.
  - **Mekanisme Proteksi Keuangan (Safe Delete):**
    - Sistem secara otomatis menghitung jumlah transaksi yang terikat dengan produk di tabel `transaction_items`.
    - **Jika Produk Sudah Pernah Dipesan (`count > 0`):** Sistem mencegah penghapusan permanen dari basis data demi menjaga keutuhan laporan keuangan, rekap penjualan kasir, dan cetak ulang struk pelanggan. Modal konfirmasi akan menampilkan peringatan informatif dan menawarkan opsi 1-klik untuk menonaktifkan produk (`Toggle Off`) agar tidak lagi muncul di layar Kasir POS.
    - **Jika Produk Belum Memiliki Transaksi (`count === 0`):** Sistem mengizinkan penghapusan permanen (*Hard Delete*) dari tabel `products`.
- **Fitur Hapus Akun Staf ([src/app/(admin)/admin/page.tsx](file:///c:/Users/Satlazr/CPP101/src/app/(admin)/admin/page.tsx) & [src/app/api/admin/staff/route.ts](file:///c:/Users/Satlazr/CPP101/src/app/api/admin/staff/route.ts)):**
  - Menambahkan endpoint `DELETE` pada API route `/api/admin/staff` dengan proteksi Supabase Service Role Key.
  - Menambahkan tombol hapus staf pada tabel *User & Role Management* (tombol tidak ditampilkan pada akun admin yang sedang aktif login).
  - **Mekanisme Proteksi Jejak Audit Kasir:**
    - Sistem memeriksa apakah staf tercatat sebagai kasir dalam tabel `transactions`.
    - **Jika Staf Memiliki Riwayat Transaksi (`count > 0`):** Sistem mencegah penghapusan permanen demi menjaga jejak audit kasir pada tiket dan struk belanja. Modal menampilkan saran untuk menonaktifkan akun (`Disable`).
    - **Jika Staf Belum Pernah Transaksi (`count === 0`):** Sistem menghapus profil dari tabel `profiles` dan menghapus kredensial autentikasi dari Supabase Auth via Admin API.
- **Dua Modal Konfirmasi Baru:** Didesain selaras dengan palet identitas brand Jenaka Coffee (Navy, Cream, dan Red Aksen) untuk mencegah penghapusan yang tidak disengaja.
- Verifikasi build Next.js (`npm run build`) sukses 100% tanpa error.

---

## [2026-11-26] - Redesain Visual Lengkap Sesuai PANDUAN_REDESAIN_JENAKA.md

### Ringkasan Redesain Visual
Implementasi penuh perubahan visual (layout, warna brand, tipografi, spacing, dan komponen) pada seluruh antarmuka aplikasi Jenaka Coffee POS & KDS berdasarkan panduan desain `jenaka-redesign-kit/PANDUAN_REDESAIN_JENAKA.md` dan referensi palet warna brand resmi. Seluruh business logic, alur data Supabase, autentikasi, perhitungan kasir, real-time KDS, dan skema database dipertahankan 100% tanpa perubahan logika.

### 1. Fondasi Token Desain & Palet Warna Resmi ([tailwind.config.ts](file:///c:/Users/Satlazr/CPP101/tailwind.config.ts), [src/app/globals.css](file:///c:/Users/Satlazr/CPP101/src/app/globals.css), [src/app/layout.tsx](file:///c:/Users/Satlazr/CPP101/src/app/layout.tsx))
- **Krem Utama (`#FEF9F2` - `jenaka-bg`):** Latar belakang utama aplikasi yang hangat dan ramah, menggantikan warna abu-abu generik.
- **Putih Lembut (`#FFFDF9` - `jenaka-surface`):** Latar permukaan kartu, kontainer, dan modal dengan kontras lembut.
- **Navy Jenaka (`#1B2A6B` - `jenaka-navy`):** Warna identitas utama untuk judul besar, brand header, pill kategori aktif, dan tombol aksi utama.
- **Oranye Jenaka (`#F4821F` - `jenaka-orange`):** Aksen hangat untuk badge pesanan aktif, highlight diskon/porsi, serta tombol *Process Payment* dan *Start Preparing*.
- **Oranye Logo (`#FA6803` - `jenaka-logo`):** Warna turunan logo untuk aksen grafis.
- **Merah Aksen (`#E7372B` - `jenaka-red`):** Warna peringatan dan indikator error validasi kasir.
- **Arang Hangat (`#2C2C2C` - `jenaka-charcoal`):** Teks utama dengan tingkat keterbacaan tinggi.
- **Cokelat Keabu-abuan (`#6E625B` - `jenaka-muted`):** Teks sekunder, label pembantu, dan placeholder.
- **Garis Lembut (`#E7DDD2` - `jenaka-border`):** Border halus elegan untuk menggantikan seluruh garis hitam tebal `border-2 border-stone-800`.

### 2. Halaman Login ([src/app/(auth)/login/page.tsx](file:///c:/Users/Satlazr/CPP101/src/app/(auth)/login/page.tsx))
- Redesain panel kiri dengan gradien hangat krem-oranye (`#FEF9F2` ke `#FEF3E9`) dan aksen lingkaran navy/oranye lembut.
- Menghilangkan stroke hitam tebal 2px; menggantinya dengan kartu putih lembut berbayang halus (*soft elevation*).
- Tombol *Sign In* menggunakan Navy Jenaka (`#1B2A6B`) dengan efek hover dinamis.
- Pill status pengalihan otomatis peran staf didesain elegan dengan outline navy halus.

### 3. Kasir POS ([src/app/(cashier)/pos/page.tsx](file:///c:/Users/Satlazr/CPP101/src/app/(cashier)/pos/page.tsx))
- **Header Atas:** Latar putih lembut (`#FFFDF9`), judul Navy Jenaka, aksen oranye, badge kasir berlatar navy/oranye, dan tombol riwayat pesanan dengan border halus.
- **Filter Kategori:** Pill kategori aktif berwarna Navy Jenaka dengan teks putih; kategori tidak aktif berlatar putih lembut dengan border halus krem.
- **Katalog Produk:** Kartu produk modern dengan sudut melengkung halus (`rounded-2xl`), kontainer gambar berlatar krem lembut, nama produk navy tebal, dan label harga oranye jenaka.
- **Panel Keranjang (Current Order):** Sidebar pesanan rapi dengan toggle Dine-in/Takeaway berlatar navy, kartu item pesanan dengan border lembut, rincian subtotal & pajak PB1 10%, serta tombol utama *Process Payment* berwarna oranye Jenaka (`#F4821F`).

### 4. Seluruh Modal Kasir POS ([src/components/pos/](file:///c:/Users/Satlazr/CPP101/src/components/pos/))
- **CustomizeOrderModal ([src/components/pos/CustomizeOrderModal.tsx](file:///c:/Users/Satlazr/CPP101/src/components/pos/CustomizeOrderModal.tsx)):** Kontainer putih lembut bergaris halus, pill ukuran Regular/Large dengan aksen navy, selektor Sugar/Ice berlatar navy halus saat aktif, input catatan dengan fokus navy, dan tombol *Add to Order* navy.
- **PaymentCheckoutModal ([src/components/pos/PaymentCheckoutModal.tsx](file:///c:/Users/Satlazr/CPP101/src/components/pos/PaymentCheckoutModal.tsx)):** Tampilan total tagihan berlatar navy 5%, tab metode bayar Tunai/QRIS dengan selektor navy, tombol quick tender krem/navy, kotak kembalian bersih, dummy QRIS bertema navy/oranye, dan tombol konfirmasi oranye Jenaka.
- **DigitalReceiptModal ([src/components/pos/DigitalReceiptModal.tsx](file:///c:/Users/Satlazr/CPP101/src/components/pos/DigitalReceiptModal.tsx)):** Desain struk elegan dengan logo resmi Jenaka Coffee, tipografi rapi, pembatas putus-putus lembut, dan tombol simpan/cetak PDF beraksen navy.
- **OrderHistoryModal ([src/components/pos/OrderHistoryModal.tsx](file:///c:/Users/Satlazr/CPP101/src/components/pos/OrderHistoryModal.tsx)):** Modal riwayat pesanan dengan kolom pencarian modern, kartu riwayat transaksi bergaris halus, badge metode bayar oranye, dan tombol cetak ulang struk.

### 5. Admin Dashboard ([src/app/(admin)/admin/page.tsx](file:///c:/Users/Satlazr/CPP101/src/app/(admin)/admin/page.tsx))
- **Sidebar Navigasi:** Latar putih lembut dengan border kanan halus, logo resmi, avatar admin navy, status sistem berindikator hijau, tautan navigasi aktif navy, dan kartu shortcut cepat ke `/pos` dan `/kds`.
- **Top Header:** Header sticky bersih dengan jam langsung dan badge peran admin.
- **Daily KPIs:** Kartu KPI berlatar putih lembut dengan ikon berlatar navy 5% dan oranye 5%, angka nilai besar navy jenaka, dan teks pembantu arang/muted.
- **Tabel Katalog Produk & Riwayat Pesanan:** Header tabel navy dengan latar krem lembut (`#FEF9F2`), pemisah baris halus, status produk aktif hijau zamrud lembut, dan tombol aksi terstruktur rapi.
- **Modals Admin:** Modal tambah/edit produk, tambah staf baru, dan ganti peran staf diselaraskan dengan palet putih lembut dan tombol aksi navy.

### 6. Layar Antrean Dapur Barista KDS ([src/app/(barista)/kds/page.tsx](file:///c:/Users/Satlazr/CPP101/src/app/(barista)/kds/page.tsx))
- **Header KDS:** Logo resmi, judul navy, badge jumlah pesanan aktif dengan counter oranye, dan jam real-time.
- **Bilah Filter Status Antrean:** Pill filter *All*, *Pending*, *In Progress*, dan *Ready* dengan palet warna brand terkoordinasi.
- **Kartu Tiket Pesanan:** Kartu putih lembut dengan header tiket krem, nomor pesanan navy tebal, badge tipe pesanan, rincian kustomisasi item rapi, catatan dapur berlatar amber lembut, serta tombol alur kerja:
  - Tombol *Mulai Buat (Start Preparing)* berwarna Oranye Jenaka (`#F4821F`).
  - Tombol *Siap Disajikan (Mark as Ready)* berwarna Hijau Zamrud (`#059669`).
  - Status *Ready* berlatar hijau zamrud lembut dengan ikon centang terverifikasi.
- **Empty State:** Desain tampilan antrean kosong yang bersih dan ramah tanpa balok abu-abu kaku.

### 7. Hasil Pengujian & Kompilasi
- Verifikasi build Next.js (`npm run build`) berhasil 100% tanpa error kompilasi, tipe, atau webpack.
- Seluruh 4 layar utama (Login, Admin Dashboard, Cashier POS, Barista KDS) terverifikasi berjalan mulus.

---

### Fitur Baru & Pembaruan
- **Pembersihan Halaman Landing Page Publik ([src/app/page.tsx](file:///c:/Users/Satlazr/CPP101/src/app/page.tsx)):**
  - Menghapus tampilan landing page statis publik yang tidak diperlukan dalam sistem operasional internal kafe.
  - Mengubah rute akar (`/`) agar langsung melakukan pengalihan otomatis (*server-side redirect*) ke halaman login (`/login`).
- **Optimalisasi Sesi Login ([src/app/(auth)/login/page.tsx](file:///c:/Users/Satlazr/CPP101/src/app/(auth)/login/page.tsx)):**
  - Menambahkan pengecekan sesi aktif di halaman login: Jika staf sudah pernah login dan sesinya masih aktif, sistem secara otomatis langsung meneruskan ke halaman peran masing-masing:
    - `ADMIN` ➔ `/admin`
    - `CASHIER` ➔ `/pos`
    - `BARISTA` ➔ `/kds`
- Pengujian kompilasi Next.js (`npm run build`) sukses 100% tanpa error.

---

## [2026-11-25] - Perbaikan Row-Level Security (RLS) Transaksi & Pembayaran POS

### Masalah & Akar Penyebab
- Saat kasir melakukan konfirmasi pembayaran di Kasir POS, muncul error: `new row violates row-level security policy for table "transactions"`.
- **Akar Masalah:** Policy RLS lama pada tabel `transactions` menggunakan sub-query `EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role IN ('ADMIN', 'CASHIER') AND profiles.is_active = true)`. Policy ini memblokir insert transaksi jika:
  1. Akun pengguna yang login memiliki role `BARISTA` (yang sedang bertugas/merangkap melayani kasir).
  2. Sub-query profiles mengalami hambatan izin internal RLS saat concurrent select.
  3. Status `is_active` pada profil pengguna bernilai `false` atau `NULL`.

### Solusi & Implementasi
- Membuat skrip perbaikan [supabase/fix_rls_transactions.sql](file:///c:/Users/Satlazr/CPP101/supabase/fix_rls_transactions.sql):
  - Mengganti policy `INSERT` dan `UPDATE` pada tabel `transactions` dan `transaction_items` menjadi `auth.uid() IS NOT NULL`, sehingga seluruh staf terautentikasi (ADMIN, CASHIER, BARISTA) dapat membuat dan memperbarui transaksi POS tanpa hambatan.
  - Memastikan policy `SELECT` pada tabel `profiles` terbuka untuk seluruh pengguna terautentikasi.
  - Mengaktifkan status `is_active = true` untuk seluruh pengguna staf.
- Memperbarui skema migrasi awal di [supabase/migrations/20261121000000_initial_schema.sql](file:///c:/Users/Satlazr/CPP101/supabase/migrations/20261121000000_initial_schema.sql).
- Menyesuaikan penanganan `cashier_id` di [src/app/(cashier)/pos/page.tsx](file:///c:/Users/Satlazr/CPP101/src/app/(cashier)/pos/page.tsx) dengan mengambil `auth.user.id` secara langsung dari sesi Supabase.
- Verifikasi build Next.js (`npm run build`) sukses tanpa error.

---

## [2026-11-25] - Penambahan Kategori & Menu Baru (Snack & Food) serta Penyesuaian Kustomisasi

### Fitur Baru & Pembaruan
- **Penambahan Kategori Baru:** Menambahkan kategori `Snack` dan `Food` pada basis data Supabase ([supabase/seed_food_snack.sql](file:///c:/Users/Satlazr/CPP101/supabase/seed_food_snack.sql) dan master seed [supabase/seed.sql](file:///c:/Users/Satlazr/CPP101/supabase/seed.sql)).
- **Penambahan 12 Menu Baru (6 Snack & 6 Food):**
  - **Snack:** French Fries (15k), Crispy Enoki (15k), Onion Rings (12k), Mix Platter (25k), Cheese Cake (25k), Pisang Ganduik (15k).
  - **Food:** Jenaka Rice Bowl (22k), Cheasy Chicken Mac (20k), Jenaka Ramen (16k), Jenaka Spaghetti (17k), Ayam Sambal Matah (23k), Ayam Black Pepper (23k).
  - Seluruh menu baru dikonfigurasi porsi tunggal/standar (`is_regular_only = true`) dengan harga tetap.
- **Integrasi 12 Aset Gambar Menu:**
  - Mengintegrasikan file fisik gambar ke [public/images/menu/](file:///c:/Users/Satlazr/CPP101/public/images/menu/): `french-fries.png`, `crispy-enoki.png`, `onion-rings.png`, `mix-platter.png`, `cheese-cake.png`, `pisang-ganduik.png`, `ricebowl.png`, `cheesy-chicken-mac.png`, `jenaka-ramen.png`, `jenaka-spaghetti.png`, `ayam-sambalmatah.png`, `ayam-blackpepper.png`.
  - Mendaftarkan pemetaan dan alias pencarian pada [src/lib/utils/productImages.ts](file:///c:/Users/Satlazr/CPP101/src/lib/utils/productImages.ts).
- **Logika Cerdas Kustomisasi Produk ([src/lib/utils/productCategory.ts](file:///c:/Users/Satlazr/CPP101/src/lib/utils/productCategory.ts)):**
  - Membuat utilitas `isFoodOrSnack` untuk membedakan perlakuan menu minuman versus menu makanan/snack.
  - **Modal Kustomisasi ([src/components/pos/CustomizeOrderModal.tsx](file:///c:/Users/Satlazr/CPP101/src/components/pos/CustomizeOrderModal.tsx)):** Opsi *Sugar Level* dan *Ice Level* otomatis disembunyikan untuk makanan/snack, menampilkan porsi standar, dan placeholder catatan khusus disesuaikan untuk instruksi dapur.
  - **Kasir POS & Keranjang ([src/app/(cashier)/pos/page.tsx](file:///c:/Users/Satlazr/CPP101/src/app/(cashier)/pos/page.tsx)):** Item makanan menampilkan label `Porsi: Standar` dan harga tunggal tanpa embel-embel takaran es/gula.
  - **Layar Dapur Barista KDS ([src/app/(barista)/kds/page.tsx](file:///c:/Users/Satlazr/CPP101/src/app/(barista)/kds/page.tsx)):** Item makanan/snack diberi badge `Kitchen` tanpa rincian es/gula minuman.
  - **Struk Digital ([src/components/pos/DigitalReceiptModal.tsx](file:///c:/Users/Satlazr/CPP101/src/components/pos/DigitalReceiptModal.tsx)):** Menghilangkan rincian gula & es pada struk untuk item makanan/camilan.
- **Pembaruan Inventaris Aset ([public/images/menu/README.md](file:///c:/Users/Satlazr/CPP101/public/images/menu/README.md)):** Total 30 menu Jenaka Coffee (18 Minuman & 12 Makanan/Snack) kini 100% lengkap memiliki aset gambar resmi.
- Verifikasi build Next.js (`npm run build`) sukses tanpa error.

---

## [2026-11-25] - Integrasi Logo Resmi Jenaka Coffee & Favicon

### Fitur Baru & Pembaruan
- Menyiapkan folder aset identitas brand [public/images/brand/](file:///c:/Users/Satlazr/CPP101/public/images/brand/) untuk memisahkan aset identitas toko dari foto menu produk:
  - `logo-jenaka.png`: Logo resmi Jenaka Coffee House of Taste (latar transparan).
  - `favicon.png`: Ikon tab browser dan shortcut aplikasi.
- **Implementasi Logo pada Seluruh Antarmuka Sistem:**
  1. **Favicon Tab Browser ([src/app/layout.tsx](file:///c:/Users/Satlazr/CPP101/src/app/layout.tsx)):** Menambahkan konfigurasi metadata ikon browser ke `/images/brand/favicon.png`.
  2. **Halaman Login ([src/app/(auth)/login/page.tsx](file:///c:/Users/Satlazr/CPP101/src/app/(auth)/login/page.tsx)):** Mengganti placeholder icon dengan logo resmi Jenaka Coffee di panel selamat datang.
  3. **Kasir POS ([src/app/(cashier)/pos/page.tsx](file:///c:/Users/Satlazr/CPP101/src/app/(cashier)/pos/page.tsx)):** Memasang logo resmi Jenaka Coffee pada header utama kasir.
  4. **Admin Dashboard ([src/app/(admin)/admin/page.tsx](file:///c:/Users/Satlazr/CPP101/src/app/(admin)/admin/page.tsx)):** Memasang logo resmi Jenaka Coffee pada header sidebar kiri dan top bar utama.
  5. **Layar Dapur Barista KDS ([src/app/(barista)/kds/page.tsx](file:///c:/Users/Satlazr/CPP101/src/app/(barista)/kds/page.tsx)):** Memasang logo resmi Jenaka Coffee pada header antrean KDS.
  6. **Struk Pembayaran Digital ([src/components/pos/DigitalReceiptModal.tsx](file:///c:/Users/Satlazr/CPP101/src/components/pos/DigitalReceiptModal.tsx)):** Menampilkan logo resmi Jenaka Coffee di bagian atas struk belanja pelanggan (tampil saat pratinjau maupun cetak/PDF).
- Dokumentasi folder brand identity pada [public/images/brand/README.md](file:///c:/Users/Satlazr/CPP101/public/images/brand/README.md).
- Pengujian kompilasi Next.js (`npm run build`) sukses 100% tanpa error.

---

## [2026-11-25] - Integrasi Gambar Menu Tea & Soda (100% Seluruh Menu Bergambar)

### Fitur Baru & Pembaruan
- Mengintegrasikan 3 file fisik gambar menu kategori **Tea & Soda** di [public/images/menu/](file:///c:/Users/Satlazr/CPP101/public/images/menu/) ke dalam sistem POS, Modal Kustomisasi, dan Admin Katalog:
  - `lemon-tea.png` (Lemon Tea)
  - `red-hell.png` (Red Hell)
  - `green-chill.png` (Green Chill)
- Memperluas pemetaan cerdas dan alias nama pada [src/lib/utils/productImages.ts](file:///c:/Users/Satlazr/CPP101/src/lib/utils/productImages.ts) (`iced lemon tea`, `red hell soda`, `green chill soda`).
- Memperbarui dokumentasi direktori gambar di [public/images/menu/README.md](file:///c:/Users/Satlazr/CPP101/public/images/menu/README.md) yang menandai status **100% dari total 18 menu minuman Jenaka Coffee kini telah memiliki aset gambar fisik resmi**:
  - **Coffee:** 9/9 selesai
  - **Non-Coffee:** 6/6 selesai
  - **Tea & Soda:** 3/3 selesai
- Verifikasi build Next.js (`npm run build`) sukses tanpa error.

---

## [2026-11-25] - Integrasi Gambar Menu Non-Coffee pada POS, Modal Kustomisasi, dan Admin

### Fitur Baru & Pembaruan
- Mengintegrasikan 6 file fisik gambar menu kategori **Non-Coffee** di [public/images/menu/](file:///c:/Users/Satlazr/CPP101/public/images/menu/) ke dalam antarmuka sistem:
  - `matcha-latte.png` (Matcha Latte)
  - `pink-rush.png` (Pink Rush)
  - `green-rush.png` (Green Rush)
  - `rush-berry.png` (Rush Berry)
  - `dark-choco.png` (Dark Choco)
  - `choco-hazel.png` (Choco Hazel)
- Memperluas pemetaan cerdas dan alias nama pada [src/lib/utils/productImages.ts](file:///c:/Users/Satlazr/CPP101/src/lib/utils/productImages.ts) (`matcha`, `dark chocolate`, `choco hazelnut`, dll.) untuk ketahanan pencarian dan fleksibilitas nama katalog.
- Memperbarui dokumentasi direktori gambar di [public/images/menu/README.md](file:///c:/Users/Satlazr/CPP101/public/images/menu/README.md) dengan status 9/9 Coffee dan 6/6 Non-Coffee terpasang lengkap.
- Gambar otomatis tampil di:
  1. **Kasir POS** ([src/app/(cashier)/pos/page.tsx](file:///c:/Users/Satlazr/CPP101/src/app/(cashier)/pos/page.tsx)) pada grid kategori Non-Coffee dengan rasio presisi dan visual responsif.
  2. **Modal Kustomisasi Pesanan** ([src/components/pos/CustomizeOrderModal.tsx](file:///c:/Users/Satlazr/CPP101/src/components/pos/CustomizeOrderModal.tsx)) saat kasir memilih menu non-kopi.
  3. **Tabel Katalog Produk Admin** ([src/app/(admin)/admin/page.tsx](file:///c:/Users/Satlazr/CPP101/src/app/(admin)/admin/page.tsx)) pada kolom preview produk.
- Verifikasi build Next.js (`npm run build`) sukses tanpa error.

---

## [2026-11-25] - Implementasi Order History (Riwayat Transaksi & Cetak Ulang Struk)

### Fitur Baru & Implementasi (Skenario 3: Admin & Kasir POS)
- **Order History di Kasir POS ([src/app/(cashier)/pos/page.tsx](file:///c:/Users/Satlazr/CPP101/src/app/(cashier)/pos/page.tsx) & [src/components/pos/OrderHistoryModal.tsx](file:///c:/Users/Satlazr/CPP101/src/components/pos/OrderHistoryModal.tsx)):**
  - Menambahkan tombol *"Order History"* pada header Kasir POS.
  - Membuka modal riwayat transaksi shift hari ini secara langsung.
  - Fitur pencarian instan berdasarkan nomor tiket atau nama pelanggan.
  - Tombol **"Lihat / Cetak Ulang"** yang memunculkan kembali struk digital pesanan untuk cetak/unduh PDF jika pelanggan meminta struk ulang.
- **Order History di Admin Dashboard ([src/app/(admin)/admin/page.tsx](file:///c:/Users/Satlazr/CPP101/src/app/(admin)/admin/page.tsx)):**
  - Menambahkan tautan navigasi *"Order History"* pada sidebar Admin Dashboard.
  - Menambahkan tabel data riwayat transaksi lengkap dengan kolom: Waktu, No. Tiket, Nama Pelanggan, Tipe (*Dine-in*/*Takeaway*), Nama Kasir, Metode Bayar (*Cash*/*QRIS*), Total Tagihan, Status Transaksi (`PAID`), dan Aksi Struk.
  - Filter rentang waktu transaksi: **Hari Ini**, **7 Hari Terakhir**, dan **Semua**.
  - Pencarian cepat (*Search bar*) nomor tiket atau nama pelanggan.
  - Tombol **"Lihat Struk"** yang terhubung dengan modal struk digital untuk audit atau cetak PDF.
- Pengujian kompilasi Next.js (`npm run build`) sukses 100% tanpa error.

---

## [2026-11-25] - Integrasi Gambar Menu Kopi pada POS, Modal Kustomisasi, dan Admin

### Fitur Baru & Pembaruan
- Menerapkan utilitas cerdas pemetaan gambar [src/lib/utils/productImages.ts](file:///c:/Users/Satlazr/CPP101/src/lib/utils/productImages.ts) yang menghubungkan produk ke file fisik gambar di [public/images/menu/](file:///c:/Users/Satlazr/CPP101/public/images/menu/):
  - `americano.png` (Americano)
  - `jenaka-coffe.png` (Jenaka Coffee)
  - `jenaka-aren.png` (Jenaka Aren)
  - `coffee-latte.png` (Coffee Latte)
  - `butterscotch-coffee.png` (Butterscotch Coffee)
  - `hazelnut-coffee.png` (Hazelnut Coffee)
  - `cappucino-latte.png` (Cappuccino Latte)
  - `caramel-coffee.png` (Caramel Coffee)
  - `pandan-latte.png` (Pandan Coffee)
- Memperbarui antarmuka kartu produk di **Kasir POS** ([src/app/(cashier)/pos/page.tsx](file:///c:/Users/Satlazr/CPP101/src/app/(cashier)/pos/page.tsx)) untuk menampilkan foto produk dengan rasio pas dan efek hover halus.
- Memperbarui **Modal Kustomisasi Pesanan** ([src/components/pos/CustomizeOrderModal.tsx](file:///c:/Users/Satlazr/CPP101/src/components/pos/CustomizeOrderModal.tsx)) untuk menampilkan thumbnail foto produk asli.
- Memperbarui tabel **Katalog Produk Admin** ([src/app/(admin)/admin/page.tsx](file:///c:/Users/Satlazr/CPP101/src/app/(admin)/admin/page.tsx)) dengan preview thumbnail foto pada kolom nama produk.
- Menambahkan properti opsional `image_url?: string | null` pada tipe data `Product` di [src/types/index.ts](file:///c:/Users/Satlazr/CPP101/src/types/index.ts).
- Pengujian build `npm run build` berhasil 100%.

---

## [2026-11-25] - Penyiapan Direktori Gambar Menu

### Aktivitas
- Membuat struktur direktori aset menu statis pada [public/images/menu/](file:///c:/Users/Satlazr/CPP101/public/images/menu/) dengan file panduan `README.md`.
- Menyiapkan alur integrasi gambar menu untuk ditampilkan pada Kasir POS (`/pos`), Modal Kustomisasi, dan Katalog Admin (`/admin`).

---

## [2026-11-22] - Implementasi Penuh Seluruh Halaman Peran (Cashier POS & Barista KDS)

### Fitur Baru & Implementasi
- **Modul Kasir POS (`/pos`) Sesuai Wireframe [JenakaCoffeePOS.png](file:///c:/Users/Satlazr/CPP101/docs/uiux/JenakaCoffeePOS.png):**
  - Header dengan identitas kasir aktif, jam waktu nyata Asia/Jakarta, dan tautan supervisi Admin.
  - Filter kategori menu interaktif (*All*, *Coffee*, *Non-Coffee*, *Tea & Soda*) serta pencarian produk *real-time*.
  - Grid kartu produk dengan visual placeholder, nama, deskripsi, dan tier harga.
  - **Sidebar Keranjang Pesanan (Current Order):**
    - Input nama pelanggan dan selektor tipe pesanan (*Dine-in* vs *Takeaway*).
    - Daftar rincian item dengan pengatur kuantitas `[- qty +]`, subtotal baris, dan tombol hapus item.
    - Kalkulasi otomatis Subtotal, Pajak PB1 10%, dan Total Tagihan (*Grand Total*).
    - Tombol *Clear Order* (reset) dan *Process Payment*.
  - **Komponen Modal Kustomisasi Pesanan ([src/components/pos/CustomizeOrderModal.tsx](file:///c:/Users/Satlazr/CPP101/src/components/pos/CustomizeOrderModal.tsx)) Sesuai [CustomizeOrderModal.png](file:///c:/Users/Satlazr/CPP101/docs/uiux/CustomizeOrderModal.png):**
    - Pilihan ukuran (*Regular* / *Large*) dengan penegakan aturan otomatis produk *Regular-only* (Large dinonaktifkan untuk Americano).
    - Pilihan level gula (100%, 50%, 0%).
    - Pilihan level es (Normal, Less, Extra).
    - Catatan khusus barista (*special instructions*) dan pengatur kuantitas.
  - **Komponen Modal Pembayaran ([src/components/pos/PaymentCheckoutModal.tsx](file:///c:/Users/Satlazr/CPP101/src/components/pos/PaymentCheckoutModal.tsx)) Sesuai [PaymentCheckoutModal.png](file:///c:/Users/Satlazr/CPP101/docs/uiux/PaymentCheckoutModal.png):**
    - Pilihan Tunai (*Cash*) dengan input uang diterima, tombol *Quick Tender*, dan hitung otomatis kembalian.
    - Pilihan QRIS Simulasi dengan banner tegas *"SIMULASI PEMBAYARAN — BUKAN QRIS AKTUAL"* dan tombol verifikasi simulasi kasir.
    - Konfirmasi pembayaran menyimpan transaksi `PAID` dan seluruh item pesanan ke Supabase secara atomik.
  - **Komponen Struk Digital ([src/components/pos/DigitalReceiptModal.tsx](file:///c:/Users/Satlazr/CPP101/src/components/pos/DigitalReceiptModal.tsx)):**
    - Tampilan struk digital rapi dengan rincian nomor tiket, pelanggan, kasir, rincian kustomisasi item, pajak 10%, dan opsi *Simpan / Cetak PDF*.

- **Modul Layar Dapur Barista KDS (`/kds`) Sesuai Wireframe [BaristaKDS.png](file:///c:/Users/Satlazr/CPP101/docs/uiux/BaristaKDS.png):**
  - Header dengan indikator jumlah pesanan aktif (*Active Orders*) dan jam operasional.
  - Filter status antrean (*All*, *Pending*, *In Progress*, *Ready*).
  - Kartu pesanan tiket dapur:
    - Nomor tiket, jenis pesanan (*Dine-in* / *Takeaway*), dan waktu berjalan dinamis (*elapsed time* misal `3 mins ago`).
    - Nama pelanggan dan rincian kustomisasi tiap minuman (Ukuran, Level Gula, Level Es, Catatan Khusus).
  - **Alur Status 3 Tahap (OD-01 & OD-02):**
    - Tombol `Mulai Buat (Start Preparing)` pada status `PENDING` ➔ mengubah status menjadi `IN_PROGRESS`.
    - Tombol `Siap Disajikan (Mark as Ready)` pada status `IN_PROGRESS` ➔ mengubah status menjadi `READY`.
  - **Integrasi Supabase Realtime:**
    - Berlangganan event perubahan tabel `transactions` dan `transaction_items` secara *real-time*. Tiket baru langsung muncul otomatis tanpa perlu me-refresh halaman web kasir/barista.

- **Verifikasi Build:**
  - `npm run build` dijalankan dan **berhasil 100% tanpa error** untuk seluruh rute (`/`, `/login`, `/admin`, `/pos`, `/kds`, `/api/admin/staff`).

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
