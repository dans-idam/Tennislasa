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

Gunakan Node.js 24 atau lebih baru. Tanpa konfigurasi Supabase, mode lokal menyimpan data di SQLite pada `data/tennislasa.sqlite` melalui server Vite di `http://127.0.0.1:5173/`. Safari, Chrome, dan browser lain di komputer yang sama memakai database yang sama. Server harus tetap berjalan.

Untuk menghubungkan Supabase, isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY` berdasarkan proyek Supabase. Skema dan Row Level Security ada di `supabase/migrations/`. Di Vercel, tambahkan kedua variabel sebagai environment variables untuk Production, Preview, dan Development. Dengan konfigurasi ini, aplikasi meminta pengguna masuk atau membuat akun Supabase; tiap akun hanya dapat mengakses data miliknya. Gunakan akun yang sama di perangkat yang ingin disinkronkan.

Untuk konfirmasi email Supabase, tambahkan `https://tennislasa.vercel.app/**` ke Authentication → URL Configuration → Redirect URLs. `Site URL` dapat diisi `https://tennislasa.vercel.app`. Jika memakai alias domain Vercel lain, ganti URL tersebut sesuai alamat aktif.

Data pada SQLite lokal tidak otomatis disalin ke Supabase. Database dan environment file tetap diabaikan Git; jangan memasukkan `service_role` key ke aplikasi browser.

Data localStorage lama otomatis dimigrasikan saat browser yang menyimpannya membuka aplikasi dalam mode lokal. Database, jurnal SQLite, dan cadangan berada di direktori `data/` yang diabaikan Git dan tidak disajikan oleh Vite.

Pembaruan menggunakan nomor revisi untuk mencegah perubahan dari browser lama menimpa data terbaru. Halaman mengecek perubahan setiap 3 detik saat tidak sedang mengisi formulir. Bila konflik terjadi, buka kembali formulir dari data terbaru. Tidak ada sinkronisasi internet atau publikasi otomatis.

Untuk mencadangkan mode lokal, hentikan server lalu salin seluruh folder `data/`. Pada mode Supabase, data tersimpan di cloud dan bisa dipakai lintas perangkat setelah masuk ke akun yang sama. Zona waktu hari berjalan: Asia/Jakarta.

Pengujian lengkap: `node --test src/model.test.js server/database.test.js`.

Penghapusan jadwal atau peserta menghapus pembayaran dan kehadiran terkait dari total. Perubahan iuran sesi hanya berlaku untuk peserta yang ditambahkan setelahnya. Nominal peserta lama dapat diedit melalui tombol pembayaran.


## Jadwal berulang

Menu Jadwal menyediakan agenda bulanan dan pembuatan sesi sekali, harian, mingguan (pilih hari), bulanan, atau tahunan. Atur interval dan tanggal akhir; pratinjau menunjukkan jumlah sesi. Maksimal 1.000 sesi per seri dan rentang 20 tahun. Minggu pengulangan dimulai Senin. Tanggal akhir termasuk dalam rentang. Tanggal 29–31 yang tidak tersedia menggunakan hari terakhir bulan itu, tanpa menggeser patokan sesi berikutnya.

Sesi dibuat langsung di database, masing-masing dengan peserta dan pembayaran terpisah. Edit berlaku untuk satu sesi. Penghapusan dapat mencakup satu sesi atau sesi tersebut dan seluruh sesi setelahnya dalam seri.

Tes: `node --test src/*.test.js server/*.test.js`.
