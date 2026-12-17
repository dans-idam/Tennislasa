# Tennislasa

Dashboard komunitas tenis menggunakan Tailwind CSS 4, Vite, dan Lucide.

## Menjalankan

```sh
npm install
npm run dev
```

Build produksi: `npm run build`. Pengujian model: `node --test src/model.test.js`.

## Fitur

- Pemasukan bulan dan tahun berjalan dari pembayaran Lunas, berdasarkan tanggal pembayaran.
- Jadwal per tanggal, kapasitas pemain, lokasi, jam, dan iuran.
- Peserta dipilih dari Data pemain; pendaftaran ganda dalam satu sesi dicegah.
- Status Hadir tersedia pada tanggal sesi dan setelahnya.
- Peringkat dihitung dari jumlah sesi yang ditandai Hadir.
- CRUD dan pencarian pemain. Penghapusan pemain mempertahankan riwayat sesi dan pembayaran.
- Pengaturan kosong sesuai spesifikasi.

Data utama disimpan di SQLite pada `data/tennislasa.sqlite`, dibaca lewat API lokal pada server Vite. Gunakan Node.js 24 atau lebih baru. Server hanya mendengarkan komputer ini di `http://127.0.0.1:5173/` (port tetap). Safari, Chrome, dan browser Codex memakai database yang sama. Server harus tetap berjalan; mulai ulang dengan `npm run dev` dari folder proyek.

Data localStorage lama otomatis dimigrasikan saat browser yang menyimpannya membuka aplikasi. Salinan lama tetap berada di browser dan payload impor dicadangkan di tabel `browser_imports`. Impor berulang tidak menggandakan data; data server yang sudah ada tidak ditimpa. Database, jurnal SQLite, dan cadangan berada di direktori `data/` yang diabaikan Git dan tidak disajikan oleh Vite.

Pembaruan menggunakan nomor revisi untuk mencegah perubahan dari browser lama menimpa data terbaru. Halaman mengecek perubahan setiap 3 detik saat tidak sedang mengisi formulir. Bila konflik terjadi, buka kembali formulir dari data terbaru. Tidak ada sinkronisasi internet atau publikasi otomatis.

Untuk mencadangkan, hentikan server lalu salin seluruh folder `data/`. Menghapus data browser tidak menghapus database. `npm run build` hanya membuat frontend; hasil `dist/` membutuhkan API lokal ini dan tidak dapat berdiri sendiri di hosting statis. Zona waktu hari berjalan: Asia/Jakarta.

Pengujian lengkap: `node --test src/model.test.js server/database.test.js`.

Penghapusan jadwal atau peserta menghapus pembayaran dan kehadiran terkait dari total. Perubahan iuran sesi hanya berlaku untuk peserta yang ditambahkan setelahnya. Nominal peserta lama dapat diedit melalui tombol pembayaran.


## Jadwal berulang

Menu Jadwal menyediakan agenda bulanan dan pembuatan sesi sekali, harian, mingguan (pilih hari), bulanan, atau tahunan. Atur interval dan tanggal akhir; pratinjau menunjukkan jumlah sesi. Maksimal 1.000 sesi per seri dan rentang 20 tahun. Minggu pengulangan dimulai Senin. Tanggal akhir termasuk dalam rentang. Tanggal 29–31 yang tidak tersedia menggunakan hari terakhir bulan itu, tanpa menggeser patokan sesi berikutnya.

Sesi dibuat langsung di database, masing-masing dengan peserta dan pembayaran terpisah. Edit berlaku untuk satu sesi. Penghapusan dapat mencakup satu sesi atau sesi tersebut dan seluruh sesi setelahnya dalam seri.

Tes: `node --test src/*.test.js server/*.test.js`.
