# Laporan akhir perbaikan UX SiAbsen

Tanggal: 14 Desember 2026. Branch: `ux-overhaul`. Acuan: [rencana](ux-audit-plan.md).

## Ringkasan

- 33 dari 33 task selesai dikerjakan, tidak ada yang BLOCKED.
- Belum ada satu pun yang dicoba di browser atau perangkat nyata. 32 kriteria masih menunggu
  pengecekan manual (daftarnya di bagian akhir).
- Satu error PHPStan lama, yang saat laporan ini ditulis masih ada, sudah hilang di `cd89638`.

## Hasil pengecekan akhir

| Pengecekan                         | Sebelum perubahan               | Sesudah               |
| ---------------------------------- | ------------------------------- | --------------------- |
| `php artisan test` (SQLite)        | 62 lulus, 8 dilewati (\*)       | 136 lulus, 8 dilewati |
| `php artisan test` (PostgreSQL 17) | tidak dijalankan                | 136 lulus, 8 dilewati |
| `npm run types:check`              | lulus                           | lulus                 |
| `npm run check` (lint dan format)  | gagal format, 5 berkas non-kode | lulus                 |
| `npm run build`                    | lulus                           | lulus                 |
| Pint                               | lulus                           | lulus                 |
| PHPStan                            | 1 error                         | 1 error yang sama     |

(\*) Sebelum build pertama, 5 test gagal hanya karena manifest Vite belum ada.

- 8 test yang dilewati menguji fitur Fortify yang tidak diaktifkan (reset kata sandi dan
  autentikasi dua faktor).
- Error PHPStan pada tabel ada di `database/seeders/DatabaseSeeder.php:25`
  (`nullsafe.neverNull`), sudah ada sejak sebelum pekerjaan UX. Seeder itu kemudian ditulis ulang
  di `cd89638`, dan PHPStan sekarang lulus tanpa error.
- CI (`.github/workflows/tests.yml`) hanya berjalan untuk push ke `main` dan pull request, jadi
  belum pernah berjalan untuk branch ini. CI memakai PostgreSQL 18, sedangkan pengecekan di sini
  memakai 17 di container sementara.
- Project belum punya test runner frontend. Perubahan tampilan hanya diperiksa lewat type-check,
  lint, dan build.

## Task yang selesai

"Selesai" berarti sudah diimplementasikan dan lulus pengecekan otomatis.

| Task    | Judul                                                  | Commit    |
| ------- | ------------------------------------------------------ | --------- |
| TASK-01 | Token warna brand dan kerangka halaman mobile          | `5b212ec` |
| TASK-02 | Helper format dan badge status tunggal                 | `85b1c90` |
| TASK-03 | Locale Indonesia untuk validasi dan auth               | `af7727e` |
| TASK-04 | Halaman error ramah untuk Inertia                      | `c6e735b` |
| TASK-05 | Pesan error manusiawi di klien API                     | `f38b1fa` |
| TASK-06 | Komponen field form dan dialog bersama                 | `93728a1` |
| TASK-07 | Navigasi sidebar sesuai role                           | `7ac8e50` |
| TASK-08 | Scan memeriksa keanggotaan dan bisa memperbaiki lokasi | `3143934` |
| TASK-09 | Perbaiki halaman scan dan pesan hasilnya               | `e944d3b` |
| TASK-10 | Hapus fitur hapus akun mandiri                         | `b433a33` |
| TASK-11 | API sesi dan riwayat memuat konteks lengkap            | `d4124ac` |
| TASK-12 | Dashboard sesuai role dan benar-benar "hari ini"       | `576b96f` |
| TASK-13 | Tutup, batalkan, dan cegah sesi ganda (server)         | `f551543` |
| TASK-14 | Pemilih sesi dan status QR di halaman guru             | `52c064e` |
| TASK-15 | Status pengajuan izin dan pencegahan duplikat (server) | `009c68b` |
| TASK-16 | Form izin yang jelas dan daftar pengajuan saya         | `8400609` |
| TASK-17 | Halaman persetujuan izin                               | `d5653ac` |
| TASK-18 | Pagination dan periode default rekap (server)          | `445486d` |
| TASK-19 | UI rekap yang cepat dan bisa dipulihkan                | `ea0c32a` |
| TASK-20 | Fondasi area admin dan CRUD mata pelajaran             | `60abe27` |
| TASK-21 | Kelola pengguna (server)                               | `6eac0de` |
| TASK-22 | Kelola pengguna (UI)                                   | `aef8dbd` |
| TASK-23 | Kelola jenjang dan kelas                               | `d48fdec` |
| TASK-24 | Penempatan siswa ke kelas                              | `7e3555a` |
| TASK-25 | Penugasan guru dan lokasi sekolah                      | `e66fa02` |
| TASK-26 | Hitungan status yang adil di rekap dan monitor         | `87e60a1` |
| TASK-27 | Form buka sesi dan monitor guru                        | `039f1d6` |
| TASK-28 | Halaman riwayat kehadiran siswa                        | `e3e1003` |
| TASK-29 | Halaman login                                          | `6330561` |
| TASK-30 | Settings berbahasa Indonesia                           | `cdf5baf` |
| TASK-31 | Rekap dan pencarian di layar kecil                     | `ec45abb` |
| TASK-32 | Sidebar mobile menutup setelah navigasi                | `cf81744` |
| TASK-33 | Buang sisa template dan sapuan konsistensi akhir       | `e507a23` |

Di luar task: dua error PHPStan yang muncul dari TASK-04 dan TASK-12 diperbaiki di `f9ef8d0`.

## Task BLOCKED

Tidak ada.

## Penyimpangan dari rencana

### Penyiapan

- `compose.yaml` mendapat service `dev` (profile `dev`, source di-mount) karena host tidak punya
  PHP maupun Node.
- `CLAUDE.md` dan `.claude/settings.json` ada di mesin lokal tetapi diabaikan git.
- Formatter merapikan ulang `compose.yaml`, `compose.dev.yaml`, `README.md`, dan rencana.
- `.env` lokal hanya diubah pada baris `APP_LOCALE=id` (TASK-03).

### Perubahan yang memengaruhi perilaku

- TASK-13: waktu sesi kini dikonversi ke zona waktu aplikasi sebelum disimpan. Sebelumnya masukan
  tanpa zona tersimpan sebagai jam Jakarta sehingga perbandingan waktu meleset 7 jam. Data sesi
  lama tidak diubah.
- TASK-14: pemilih sesi punya kelompok tambahan "Mendatang".
- TASK-17: teks dialog konfirmasi menyesuaikan keputusan (setuju atau tolak).
- TASK-19: URL filter dijaga dengan `router.replace`, bukan `history.replaceState`.
- TASK-21: pengguna yang punya catatan kehadiran atau pernah membuka sesi tidak bisa dihapus.
  Reset kata sandi juga mengganti `remember_token`.
- TASK-26: kolom Waktu Absen di CSV berisi "-" bila tidak ada waktu.

### Di luar daftar berkas task

- TASK-06: hook `use-return-focus.ts` agar fokus kembali setelah dialog ditutup.
- TASK-22: halaman form pengguna mendapat route `create` dan `edit`.
- TASK-31: pencarian nama memakai `whereLike` agar tidak peka huruf besar/kecil di PostgreSQL.
- TASK-32: sidebar HP juga ditutup dari tautan Pengaturan di menu pengguna.
- TASK-33: `formatMonth` dipindah ke `lib/format.ts` dan tipe `AuthLayoutProps` dihapus.

Rincian lain ada di baris "Catatan eksekusi" tiap task di rencana.

## Perlu ditindaklanjuti

- Pemindai QR menyuruh siswa meminta guru mencatat kehadiran (mengikuti teks rencana), padahal
  fitur catat manual belum ada.
- Penugasan yang dinonaktifkan hilang dari pilihan, tetapi server belum menolak pembukaan sesi
  lewat permintaan langsung (TASK-25).
- Saat kenaikan kelas, penempatan tahun ajaran sebelumnya tetap aktif. Admin harus mengeluarkan
  siswa dari kelas lama (TASK-24).
- `components/alert-error.tsx`, `components/text-link.tsx`, dan `hooks/use-clipboard.ts` tidak
  diimpor di mana pun. Tidak dihapus karena tidak ada dalam daftar TASK-33.
- Hal yang sejak awal di luar cakupan, termasuk izin sebelum sesi dibuka (F-41), ada di Bagian 5
  rencana.

## Perlu dicek manual di browser

Sebelum mulai:

- Jalankan `docker compose up -d --build`. Service `app` memakai image produksi, jadi perubahan
  baru terlihat setelah image dibangun ulang.
- Kamera dan GPS hanya diizinkan browser di `localhost` atau HTTPS. Membuka aplikasi dari HP lewat
  alamat IP biasa (HTTP) tidak cukup untuk menguji pemindaian.
- Selain daftar di bawah, lihat sekilas tiap halaman dalam mode gelap dan pada lebar 360px.

### Umum dan halaman masuk

- [ ] TASK-05: Dalam mode offline muncul pesan koneksi berbahasa Indonesia.
- [ ] TASK-06: Esc menutup modal dan fokus kembali ke tombol pembukanya.
- [ ] TASK-12: Dalam mode offline muncul pesan error dan "Coba lagi", bukan "Belum ada jadwal".
- [ ] TASK-29: Login gagal: email tetap terisi dan error ada di bawah field email.
- [ ] TASK-29: Pengelola kata sandi browser menawarkan isi otomatis.

### Siswa (di HP)

- [ ] TASK-09: Browser meminta izin lokasi sebelum QR dipindai.
- [ ] TASK-09: Scan kedua menampilkan "Sudah Absen".
- [ ] TASK-16: Dengan sistem bermode gelap, teks pilihan sesi terbaca.
- [ ] TASK-16: Mengirim tanpa alasan memunculkan error di bawah field alasan dan pilihan sesi tetap tersimpan.
- [ ] TASK-16: Pengajuan baru langsung muncul berstatus "Menunggu".
- [ ] TASK-28: Siswa bisa melihat sesi ke-6 dan lebih lama.
- [ ] TASK-28: Sesi yang masih berjalan bertanda "Belum Absen", bukan "Tidak Hadir".

### Guru

- [ ] TASK-14: Guru bisa berpindah ke sesi kemarin dan melihat monitornya.
- [ ] TASK-14: QR tidak tampil setelah sesi berakhir.
- [ ] TASK-14: QR tampil dan bertanda aktif 10 menit sebelum jam mulai.
- [ ] TASK-14: QR tidak hilang saat menekan muat ulang.
- [ ] TASK-17: Di mode gelap, nama siswa terbaca jelas.
- [ ] TASK-17: Satu ketukan pada "Tolak" belum mengubah data.
- [ ] TASK-19: Refresh halaman mempertahankan filter dan halaman.
- [ ] TASK-19: Rentang tanggal terbalik menampilkan pesan spesifik di dekat field.
- [ ] TASK-19: Mengganti filter cepat berturut-turut selalu berakhir dengan data filter terakhir.
- [ ] TASK-27: Waktu selesai sebelum mulai memunculkan error di bawah field "Selesai".
- [ ] TASK-27: Saat jaringan diputus, peringatan muncul dalam ±10 detik.
- [ ] TASK-31: Pada lebar 360px, nama dan status terlihat tanpa menggeser.
- [ ] TASK-31: Pencarian "Siswa 1" memfilter daftar siswa di kelas terpilih.

### Admin

- [ ] TASK-20: Nama duplikat menampilkan error di bawah field dan isian tetap ada.
- [ ] TASK-22: Admin bisa mencari siswa berdasarkan NIS dan mereset kata sandinya dalam maksimal 4 ketukan.
- [ ] TASK-22: Saat validasi gagal, semua isian selain kata sandi tetap ada.
- [ ] TASK-22: Tidak ada scroll horizontal halaman pada lebar 360px.

### Pengaturan dan navigasi HP

- [ ] TASK-30: Tidak ada teks Inggris di ketiga halaman, menu pengguna, dan toast-nya.
- [ ] TASK-30: Syarat kata sandi terlihat sebelum form dikirim.
- [ ] TASK-32: Di HP, mengetuk menu menutup sidebar dan menampilkan halaman tujuan.
