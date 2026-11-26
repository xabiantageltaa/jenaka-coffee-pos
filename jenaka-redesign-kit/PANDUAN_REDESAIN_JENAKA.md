# Panduan Redesign Visual — Jenaka Coffee POS

> **Tujuan dokumen:** menjadi arahan kerja Antigravity untuk merombak **tampilan visual dan tata letak** aplikasi Jenaka Coffee yang sudah ada. Fitur dan perilaku aplikasi saat ini sudah dianggap memuaskan dan wajib dipertahankan.
>
> **Ruang lingkup:** UI/UX, tata letak, warna, tipografi, jarak, ukuran, komponen visual, dan responsivitas. Bukan pengembangan fitur baru atau perubahan sistem.

---

## 1. Instruksi utama untuk Antigravity

Baca dokumen ini sampai selesai dan periksa seluruh gambar di folder `referensi/` sebelum mengubah kode.

Lakukan **redesign visual pada aplikasi yang sudah ada**, bukan membuat aplikasi baru. Jadikan kode dan perilaku aplikasi saat ini sebagai sumber kebenaran untuk semua fitur, alur kerja, data, dan interaksi.

**Batasan paling penting:** jangan menghapus, mengganti, menyederhanakan, atau mengubah cara kerja fitur yang sudah tersedia. Fokus pada presentasi visual dan susunan elemen di layar.

Sebelum implementasi, audit struktur proyek dan identifikasi halaman, komponen, stylesheet, serta bagian kode yang mengatur tampilan. Setelah itu, langsung kerjakan redesign secara bertahap. Jangan berhenti hanya pada proposal atau mockup kecuali ditemukan kendala teknis yang benar-benar menghalangi implementasi.

## 2. Cara membaca berkas referensi

Folder `referensi/` berisi lima gambar:

| Berkas | Fungsi referensi |
|---|---|
| `01-referensi-palet-warna.png` | **Acuan warna saja.** Jangan menyalin layout, susunan konten, atau desain halaman pada gambar ini. |
| `02-login-saat-ini.png` | Dokumentasi tampilan login saat ini dan elemen yang harus tetap tersedia. |
| `03-admin-dashboard-saat-ini.png` | Dokumentasi dashboard admin saat ini. |
| `04-cashier-pos-saat-ini.png` | Dokumentasi halaman kasir POS saat ini. |
| `05-barista-kds-saat-ini.png` | Dokumentasi halaman Barista/Kitchen Display System saat ini. |

Urutan prioritas ketika mengambil keputusan:

1. **Kode aplikasi yang sudah berjalan** menentukan fitur, alur, data, dan perilaku yang harus dipertahankan.
2. **Screenshot aplikasi saat ini** membantu mengenali susunan halaman dan elemen yang sudah ada.
3. **Screenshot palet warna** hanya menentukan arah warna brand. Gambar itu bukan template layout.
4. Arahan visual dalam dokumen ini menentukan cara memperbarui tampilan tanpa mengubah fungsi.

## 3. Tujuan visual baru

Bangun tampilan yang terasa seperti sistem kasir milik brand coffee shop yang memiliki identitas kuat: hangat, ramah, rapi, modern, sedikit playful, dan profesional untuk dipakai operasional sehari-hari.

Hindari kesan antarmuka hasil template AI atau dashboard SaaS generik. Desain harus terasa dirancang dengan sengaja, memiliki hierarki visual yang jelas, dan konsisten dari halaman login sampai POS dan KDS.

Karakter yang dituju:

- **Hangat:** latar krem menjadi warna dasar, bukan putih dingin atau abu-abu dominan.
- **Berkarakter:** navy dan oranye menjadi identitas visual utama Jenaka.
- **Rapi:** jarak, ukuran, dan alignment konsisten.
- **Fungsional:** informasi operasional mudah dipindai dengan cepat.
- **Tidak berlebihan:** ornamen, bayangan, garis tebal, dan bentuk dekoratif hanya dipakai bila memiliki tujuan.

Jangan membuat semua bagian menjadi kartu. Gunakan kombinasi area datar, panel, tabel, pembatas halus, dan kartu hanya untuk informasi yang memang perlu dikelompokkan.

## 4. Sistem warna Jenaka Coffee

Gunakan palet berikut sebagai token warna bersama di seluruh aplikasi. Nilai warna utama diambil dari gambar referensi; warna netral pendukung dapat disesuaikan tipis untuk menjaga keterbacaan dan konsistensi.

| Token | Nilai | Fungsi |
|---|---|---|
| Krem utama | `#FEF9F2` | Latar utama aplikasi. |
| Navy Jenaka | `#1B2A6B` | Warna identitas utama, heading penting, navigasi aktif, dan tombol utama. |
| Oranye Jenaka | `#F4821F` | Aksen brand, tombol aksi yang perlu menonjol, indikator aktif, dan highlight. |
| Oranye logo | `#FA6803` | Menjaga warna logo/aset brand tetap sesuai aslinya; gunakan seperlunya. |
| Merah aksen | `#E7372B` | Aksen sekunder yang sangat terbatas, misalnya penanda perhatian atau detail grafis. Jangan jadikan warna dominan. |
| Arang hangat | `#2C2C2C` | Teks utama atau ikon gelap bila navy tidak sesuai konteks. |
| Cokelat keabu-abuan | `#6E625B` | Teks sekunder dan keterangan. |
| Putih lembut | `#FFFDF9` | Permukaan form, panel, tabel, atau area konten di atas latar krem. |
| Garis lembut | `#E7DDD2` | Border, pemisah tabel, dan garis pembatas halus. |

### Aturan penggunaan warna

- Jadikan krem dan putih lembut sebagai dasar mayoritas halaman.
- Gunakan navy sebagai warna identitas utama untuk navigasi, judul penting, dan aksi primer.
- Gunakan oranye sebagai aksen yang terarah; jangan mewarnai semua tombol dan semua kartu dengan oranye.
- Gunakan merah hanya untuk kondisi yang memang perlu perhatian. Status berhasil, aktif, dan informasi biasa jangan semuanya diberi warna merah.
- Logo harus memakai aset logo yang sudah ada. Jangan menggambar ulang, mengubah proporsi, atau mengganti warna logo.
- Jangan memakai hitam pekat sebagai warna dominan untuk seluruh tombol, border, atau latar.
- Pastikan teks dan kontrol tetap memiliki kontras yang cukup. Jika kombinasi warna brand kurang terbaca, gunakan variasi gelap/terang yang masih sejalan dengan palet.

## 5. Aturan desain bersama

### 5.1 Tata letak dan jarak

- Buat hierarki yang jelas antara navigasi, judul halaman, informasi utama, dan tindakan.
- Gunakan sistem jarak yang konsisten. Hindari jarak antarkomponen yang berubah-ubah tanpa alasan.
- Kurangi ruang kosong yang tidak memiliki fungsi, tetapi jangan memadatkan semua konten.
- Hindari panel besar yang hanya berisi sedikit informasi jika dapat disusun lebih ringkas.
- Gunakan alignment dan lebar konten yang konsisten ant halaman.

### 5.2 Bentuk komponen

- Hindari border hitam tebal yang mengelilingi hampir setiap kartu atau panel seperti tampilan saat ini.
- Gunakan border tipis berwarna netral dan pemisah halus.
- Gunakan sudut membulat secara moderat dan konsisten. Tidak semua elemen harus berbentuk kapsul/pill.
- Gunakan bayangan ringan hanya untuk membedakan lapisan yang memang perlu, bukan sebagai dekorasi di semua elemen.
- Bedakan tombol primer, sekunder, dan tindakan berisiko secara visual.

### 5.3 Tipografi

- Pertahankan identitas yang tegas dan ramah, tetapi kurangi penggunaan huruf tebal berlebihan.
- Buat ukuran dan ketebalan judul, label, isi, keterangan, serta angka memiliki hierarki yang konsisten.
- Angka transaksi, harga, jumlah pesanan, dan KPI harus mudah dibaca sekilas.
- Gunakan font yang sudah tersedia di proyek bila kualitasnya memadai. Jangan menambah dependensi font atau ikon hanya untuk kosmetik tanpa kebutuhan.
- Hindari terlalu banyak gaya huruf, huruf kapital penuh, dan teks kecil yang sulit dibaca.

### 5.4 Ikon dan gambar produk

- Gunakan satu gaya ikon yang konsisten dan familiar.
- Jangan mencampur ikon outline, solid, dan emoji secara acak.
- Pertahankan gambar produk yang sudah digunakan. Jangan mengganti gambar produk dengan gambar stok atau gambar hasil generasi.
- Samakan rasio dan perlakuan gambar produk agar katalog terlihat rapi.

### 5.5 Konsistensi dan responsivitas

- Terapkan token dan komponen visual bersama supaya Login, Admin, POS, dan KDS terasa bagian dari satu aplikasi.
- Prioritaskan resolusi desktop seperti screenshot referensi, tanpa merusak tampilan pada layar lebih kecil.
- Pada lebar layar terbatas, atur ulang kolom dan panel secara terencana. Jangan sekadar mengecilkan semua elemen.
- Jangan menimbulkan scroll horizontal yang tidak diperlukan.

## 6. Arahan redesign per halaman

## 6.1 Halaman Login

**Elemen dan fungsi yang wajib tetap ada:** logo Jenaka, nama brand, keterangan sistem POS dan KDS, ringkasan/tautan Cashier POS, Barista KDS, Admin Dashboard, input email, input password, tombol tampil/sembunyikan password, tombol masuk, serta pilihan/arah otomatis menuju Cashier, Barista, dan Admin.

**Arahan visual:**

- Buat halaman login terasa lebih hangat dan memiliki identitas brand yang kuat.
- Pertahankan susunan dua area brand dan form jika tetap menjadi komposisi paling efektif, tetapi perbaiki proporsi, alignment, dan pemanfaatan ruang.
- Panel brand harus memiliki komposisi yang seimbang; jangan membiarkan area besar kosong tanpa tujuan.
- Tampilkan logo dan nama Jenaka dengan ukuran yang proporsional. Jangan mendominasi seluruh halaman dengan teks besar.
- Jadikan form login fokus utama di sisi form, dengan bidang input yang bersih, label terbaca, dan tombol primer navy/oranye sesuai sistem warna.
- Tampilkan pilihan akses Cashier, Barista, dan Admin sebagai kontrol yang jelas dan mudah dipahami, bukan elemen tambahan yang tampak seperti debug menu.
- Hilangkan border hitam tebal pada panel form. Gunakan permukaan putih lembut dan pembatas halus.
- Pastikan tampilan tetap nyaman pada laptop dan layar yang lebih kecil.

**Jangan mengubah** proses autentikasi, validasi, sesi, hak akses, maupun tujuan redirect setelah login.

## 6.2 Admin Dashboard

**Elemen dan fungsi yang wajib tetap ada:** identitas admin, status sistem (Database, Supabase Auth, Digital Receipt, dan status lain yang memang ada di kode), navigasi Analytics/KPI Harian, Product Catalog, User Management, Order History, shortcut POS dan KDS, Daily KPIs, tabel katalog produk, aksi tambah/edit/aktif-nonaktif, serta seluruh informasi dan fungsi lain yang sudah tersedia.

**Arahan visual:**

- Rapikan sidebar agar tidak terasa berat. Gunakan navy atau warna netral brand dengan status aktif yang jelas.
- Buat header halaman lebih ringkas dan konsisten; informasi akun, tanggal/jam, dan identitas halaman tetap tersedia.
- Susun KPI sebagai ringkasan yang mudah dipindai. Beri penekanan pada nilai, bukan ikon besar atau border tebal.
- Perbarui tabel katalog agar lebih ringan: header tabel tegas, garis antarbaris halus, jarak nyaman, dan aksi mudah ditemukan.
- Pertahankan seluruh kolom, nilai, status, serta tombol aksi yang sudah ada. Jangan menyembunyikan kolom hanya demi tampilan lebih minimalis.
- Gunakan oranye untuk penekanan yang relevan dan navy untuk navigasi/aksi utama.
- Buat halaman tetap efisien untuk penggunaan admin sehari-hari, terutama ketika data tabel panjang.

## 6.3 Cashier POS

**Elemen dan fungsi yang wajib tetap ada:** header POS, informasi kasir, navigasi ke halaman terkait, pencarian produk, filter kategori (All, Coffee, Food, Non-Coffee, Snack, Tea & Soda atau kategori yang tersedia di aplikasi), katalog produk, gambar dan detail produk, harga, pilihan ukuran/varian yang tersedia, panel Current Order, nama pelanggan, pilihan Dine-in/Takeaway, daftar item, subtotal, pajak, total, Clear Order, dan Process Payment.

**Arahan visual:**

- Pertahankan konsep kerja utama: katalog produk sebagai area terbesar dan keranjang/current order sebagai panel terpisah yang selalu mudah dijangkau.
- Rapikan proporsi area katalog dan panel pesanan. Panel pesanan jangan terlalu sempit, dan katalog jangan kehilangan ruang untuk menampilkan produk.
- Buat pencarian dan kategori mudah ditemukan di bagian atas area katalog.
- Buat kartu produk lebih ringan dan rapi. Hindari border hitam tebal, gunakan gambar yang konsisten, nama produk yang mudah dibaca, deskripsi secukupnya, dan harga yang jelas.
- Bedakan produk terpilih atau interaksi tambah produk dengan indikator yang jelas menggunakan navy/oranye.
- Susun panel pesanan dengan hierarki yang baik: data pelanggan dan tipe order, daftar item, ringkasan biaya, lalu tombol aksi.
- Total pembayaran harus menjadi informasi paling mudah dipindai pada panel pesanan.
- Tombol Process Payment harus terlihat sebagai aksi utama; Clear Order menjadi aksi sekunder dan tidak boleh lebih menonjol.
- Pertahankan perilaku panel, kalkulasi, pilihan harga/ukuran, dan seluruh proses transaksi persis seperti aplikasi saat ini.

**Catatan operasional:** POS adalah layar kerja kasir. Kecepatan menemukan produk, membaca harga, dan memproses pesanan lebih penting daripada dekorasi.

## 6.4 Barista KDS

**Elemen dan fungsi yang wajib tetap ada:** identitas Barista/KDS, jumlah pesanan aktif, waktu/jam, tombol refresh bila tersedia, navigasi Admin dan POS, tombol keluar, filter status antrean (All, Pending, In Progress, Ready), jumlah pada setiap status, serta kartu/detail pesanan dan aksi perubahan status yang sudah tersedia.

**Arahan visual:**

- Buat tampilan KDS lebih operasional dan mudah dibaca dari jarak kerja.
- Pertahankan filter status dan angka antreannya, tetapi susun lebih jelas dan jadikan status pesanan mudah dibedakan.
- Saat ada pesanan, tampilkan informasi penting dalam urutan yang mudah dipindai: nomor pesanan, waktu, item, jumlah, catatan, dan status—sesuai informasi yang memang tersedia sekarang.
- Gunakan warna status secara konsisten dan tidak berlebihan. Warna status harus membantu membedakan antrean, bukan sekadar dekorasi.
- Ketika antrean kosong, gunakan empty state yang lebih rapi, ringkas, dan memiliki sentuhan identitas Jenaka. Hindari ilustrasi abu-abu yang terlalu besar di tengah ruang kosong.
- Jangan menambahkan data pesanan palsu untuk membuat layar terlihat ramai.
- Jangan mengubah pembaruan real-time, filter, transisi status, atau hubungan pesanan dengan POS.

## 7. Hal yang harus dihindari

Jangan menerapkan pola-pola berikut:

- Mengubah aplikasi menjadi dashboard SaaS generik.
- Menggunakan gradient secara acak atau sebagai latar semua bagian.
- Membuat semua elemen menjadi kartu dengan radius besar.
- Menambahkan shadow tebal di hampir setiap komponen.
- Memakai border hitam tebal untuk seluruh kartu, panel, dan tabel.
- Menggunakan terlalu banyak warna aksen sekaligus.
- Memenuhi halaman dengan ornamen, blob, dekorasi, atau ilustrasi yang tidak membantu pengguna.
- Membuat tipografi terlalu besar atau terlalu tebal pada semua bagian.
- Mengganti logo, foto produk, atau aset brand yang sudah ada.
- Menghapus teks, label, kolom, tombol, status, atau informasi karena dianggap kurang estetis.
- Menambahkan fitur, menu, halaman, grafik, atau alur baru yang tidak diminta.

## 8. Batasan teknis — wajib dipatuhi

Perubahan harus terbatas pada lapisan presentasi selama memungkinkan, seperti komponen UI, class/style, CSS, tata letak, dan komponen visual bersama.

**Dilarang mengubah tanpa alasan yang benar-benar diperlukan dan tanpa persetujuan:**

- Skema database, tabel, kolom, relasi, maupun migration.
- Supabase configuration, authentication, session, policy, dan hak akses.
- API endpoint, query, server action, business logic, dan validasi bisnis.
- Logika perhitungan subtotal, pajak, diskon, total, dan pembayaran.
- Logika pembuatan pesanan, nomor order, serta riwayat transaksi.
- Mekanisme sinkronisasi/realtime POS ke KDS.
- Routing, URL, proteksi halaman, dan aturan redirect.
- Struktur data produk, pengguna, transaksi, dan pesanan.
- Nama field atau kontrak data yang digunakan antarkomponen.

Ketentuan tambahan:

1. Jangan menghapus komponen atau elemen yang tampak tidak aktif sebelum memeriksa fungsi dan dependensinya.
2. Jangan mengganti data nyata dengan data dummy.
3. Jangan mengubah nama route, fungsi, event handler, atau kontrak props hanya untuk merapikan kode.
4. Jangan memasang library baru jika CSS dan dependensi yang tersedia sudah cukup.
5. Jika perubahan visual membutuhkan pemindahan komponen, pertahankan state, props, event handler, dan perilaku aslinya.
6. Jika ternyata perubahan tidak dapat dilakukan tanpa menyentuh logika atau backend, hentikan bagian tersebut dan jelaskan kendalanya. Jangan mengambil keputusan yang berisiko merusak fitur.

## 9. Urutan pelaksanaan

Kerjakan secara berurutan:

### Tahap 1 — Audit tampilan dan struktur proyek

- Temukan seluruh halaman Login, Admin Dashboard, Cashier POS, dan Barista KDS.
- Identifikasi komponen bersama, token warna, stylesheet global, font, dan sistem ikon yang digunakan.
- Catat interaksi serta elemen pada setiap halaman yang wajib dipertahankan.
- Periksa apakah ada style yang saling bertabrakan atau aturan khusus untuk ukuran layar tertentu.

### Tahap 2 — Terapkan sistem visual bersama

- Buat atau rapikan token warna berdasarkan bagian 4.
- Samakan tipografi, skala jarak, border, radius, tombol, input, dan pola komponen.
- Pastikan perubahan token tidak merusak status atau keterbacaan komponen.

### Tahap 3 — Redesign halaman satu per satu

Urutan yang disarankan:

1. Login.
2. Admin Dashboard.
3. Cashier POS.
4. Barista KDS.

Periksa hasil setiap halaman sebelum melanjutkan. Jangan mengubah alur dan fungsi saat memperbaiki layout.

### Tahap 4 — Pemeriksaan akhir

- Jalankan aplikasi menggunakan perintah proyek yang sudah tersedia.
- Periksa setiap halaman pada resolusi desktop dan ukuran layar lebih kecil.
- Periksa overflow, scroll, alignment, keterbacaan, dan konsistensi warna.
- Pastikan seluruh kontrol masih berfungsi dan tidak ada elemen yang hilang.
- Perbaiki masalah visual tanpa mengubah business logic.

## 10. Daftar pemeriksaan hasil akhir

Tandai setiap item setelah benar-benar diperiksa:

- [ ] Login dapat digunakan seperti sebelumnya.
- [ ] Tampilkan/sembunyikan password tetap berfungsi.
- [ ] Redirect Admin, Cashier, dan Barista tetap benar.
- [ ] Navigasi Admin dan seluruh halaman tetap dapat dibuka.
- [ ] Status koneksi sistem tetap tampil berdasarkan kondisi sebenarnya.
- [ ] KPI tetap mengambil dan menampilkan data yang benar.
- [ ] Tambah, edit, dan aktif/nonaktif produk tetap berfungsi.
- [ ] Manajemen pengguna tetap berfungsi.
- [ ] Riwayat pesanan dan laporan tetap dapat dibuka.
- [ ] Pencarian dan filter kategori POS tetap berfungsi.
- [ ] Penambahan produk ke keranjang tetap berfungsi.
- [ ] Nama pelanggan dan pilihan Dine-in/Takeaway tetap berfungsi.
- [ ] Kalkulasi subtotal, pajak, dan total tidak berubah.
- [ ] Clear Order dan Process Payment tetap berfungsi.
- [ ] Pesanan yang berhasil dibayar tetap masuk ke KDS.
- [ ] Pembaruan pesanan di KDS tetap real-time.
- [ ] Filter All, Pending, In Progress, dan Ready tetap berfungsi.
- [ ] Perubahan status pesanan KDS tetap berfungsi.
- [ ] Tidak ada route, menu, informasi, atau fungsi lama yang hilang.
- [ ] Palet warna dan komponen konsisten di semua halaman.
- [ ] Tampilan tidak mengalami overflow yang tidak diperlukan.

## 11. Laporan setelah implementasi

Setelah redesign selesai, sampaikan ringkasan berikut:

1. Halaman dan komponen visual yang telah diperbarui.
2. File yang diubah.
3. Sistem warna dan pola komponen yang diterapkan.
4. Hasil pemeriksaan fungsi pada Login, Admin, POS, dan KDS.
5. Tes yang berhasil dijalankan dan tes yang belum dapat dilakukan.
6. Jika ada bagian yang tidak dapat diubah tanpa menyentuh logika aplikasi, jelaskan secara spesifik.

**Definisi selesai:** tampilan Login, Admin Dashboard, Cashier POS, dan Barista KDS sudah memiliki identitas visual Jenaka Coffee yang konsisten, layout lebih matang, dan tetap memiliki seluruh fitur serta perilaku yang sama seperti sebelum redesign.

---

## Prompt singkat untuk memulai Antigravity

Salin instruksi berikut setelah folder ini tersedia di workspace proyek:

> Baca `PANDUAN_REDESAIN_JENAKA.md` sampai selesai dan periksa semua gambar di folder `referensi/`. Saya hanya meminta redesign tampilan visual, layout, dan color palette pada aplikasi Jenaka Coffee yang sudah ada. Semua fitur saat ini sudah sesuai dan wajib dipertahankan. Audit proyek terlebih dahulu, lalu implementasikan redesign langsung secara bertahap sesuai panduan. Jangan mengubah database, Supabase, autentikasi, API, business logic, perhitungan transaksi, alur POS-KDS, routing, hak akses, atau fungsi apa pun. Jangan membuat fitur baru dan jangan menghapus elemen yang sudah ada. Setelah selesai, lakukan pemeriksaan pada Login, Admin Dashboard, Cashier POS, dan Barista KDS serta laporkan file yang diubah dan hasil pengujiannya.
