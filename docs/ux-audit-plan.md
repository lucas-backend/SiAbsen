# Audit UX & Rencana Perbaikan SiAbsen

> Disusun dari pembacaan kode, tanpa menjalankan aplikasi (`vendor/` dan `node_modules/` tidak terpasang saat audit). Temuan bertanda **[PERLU VERIFIKASI]** bergantung pada perilaku browser atau library dan harus dicek dulu sebelum dikerjakan.
>
> Nomor baris mengacu pada working tree saat audit, termasuk perubahan yang **belum di-commit** di `main`. Commit perubahan itu dulu sebelum mulai. Bila baris sudah bergeser, cari berdasarkan potongan teksnya.

**Stack:** Laravel 13 + Fortify, Inertia v3 + React 19 + TypeScript, Tailwind v4, shadcn/ui (Radix), Sonner, Wayfinder. Tidak ada view Blade selain `resources/views/app.blade.php`, sehingga "komponen" di dokumen ini berarti komponen React.

---

## 1. Ringkasan

### 5 masalah paling berdampak

1. **Admin tidak bisa menjalankan tugas utamanya**: tidak ada satu pun halaman untuk mengelola pengguna, kelas, penugasan guru, atau data sekolah (F-01).
2. **Siswa bisa melihat "Absen Berhasil" padahal guru tetap melihatnya tidak hadir**, karena scan tidak memeriksa keanggotaan kelas (F-02).
3. **"Delete account" memutus sesi lalu gagal dengan error 500** untuk guru/siswa yang punya data, dan bisa menghapus permanen akun admin (F-03).
4. **Setelah scan, siswa menerima informasi yang salah**: teks placeholder "coba anunya dianukan lagi", jarak yang keliru, dan saran mengaktifkan GPS yang tidak berpengaruh (F-07, F-08, F-09).
5. **Guru tidak bisa memilih, menutup, atau membatalkan sesi**, sehingga salah buka sesi tidak dapat diperbaiki dan ikut tercatat di rekap (F-10, F-11).

### Peta user flow per role

- **Auth (semua role)**
    - `/` atau `/login` → splash 2 detik → form login → `/dashboard`
    - Lupa kata sandi → modal "hubungi TU" → **buntu**: admin tidak punya UI untuk mereset (F-01)
    - Registrasi dan verifikasi email: sengaja tidak ada (`config/fortify.php:143`, `README.md:256`)
    - Logout → ikon di dashboard, atau menu pengguna di sidebar → `/`
- **Siswa**
    - Dashboard → "Scan QR Absensi" → izin kamera → scan → izin lokasi → hasil berhasil/gagal → dashboard
    - Dashboard → "+ Buat Izin" → pilih sesi, jenis, alasan → kirim → dashboard → **buntu**: status pengajuan tidak bisa dilihat (F-14)
    - Dashboard → "Tampilan Guru" → **403** (F-04)
    - Ubah kata sandi → **tidak ada tautan menuju Settings** (F-13)
- **Guru**
    - Dashboard → "Generate QR Code" → `/teacher/class` → "Buka Sesi" → pilih mapel dan waktu → QR tampil → "Monitor Live"
    - Dashboard → "Rekap Absensi" → filter → ekspor CSV, atau "Pencarian Bertingkat" → rekap per kelas/siswa
    - Dashboard → "Persetujuan Izin" → setujui/tolak
    - Dashboard → "Halaman Scan QR" → **403** (F-04)
- **Admin**
    - Alur sama dengan guru, tetapi untuk semua kelas
    - Kelola pengguna, kelas, jadwal, sekolah → **tidak ada** (F-01)

---

## 2. Daftar temuan

Singkatan path: `pages/` = `resources/js/pages/`, `components/` = `resources/js/components/`.

| ID   | Area/Flow            | Masalah                                                                                                                                                                                                                                                                                   | Dampak ke pengguna                                                                                                                                              | Bukti (file:baris)                                                                                                                                                                                                                                              | Severity |
| ---- | -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| F-01 | Admin                | Tidak ada route, controller, atau halaman untuk mengelola pengguna, kelas, mapel, penempatan siswa, penugasan guru, dan lokasi sekolah. Data hanya masuk lewat seeder.                                                                                                                    | Admin tidak bisa menambah siswa baru, mereset kata sandi, atau mengatur titik lokasi tanpa akses database.                                                      | `routes/web.php:14-45`; `components/app-sidebar.tsx:20-32`; `README.md:256-257`                                                                                                                                                                                 | Kritis   |
| F-02 | Siswa: scan          | Endpoint scan tidak memeriksa apakah siswa anggota aktif kelas tersebut, sedangkan daftar hadir hanya memuat siswa aktif.                                                                                                                                                                 | Siswa kelas lain (atau belum ditempatkan) melihat "Absen Berhasil", tetapi guru tidak pernah melihatnya. Admin yang mencoba scan juga tercatat sebagai peserta. | `app/Services/AttendanceService.php:86-145` dan `191-209`; `app/Http/Requests/Attendance/StoreAttendanceScanRequest.php:15`                                                                                                                                     | Kritis   |
| F-03 | Settings: hapus akun | `Auth::logout()` dijalankan sebelum `$user->delete()`, sementara FK siswa/guru memakai `restrict`.                                                                                                                                                                                        | Guru/siswa yang punya data ter-logout lalu mendapat error 500 dan akunnya tetap ada. Admin tanpa data terkait bisa menghapus akunnya sendiri secara permanen.   | `app/Http/Controllers/Settings/ProfileController.php:53-55`; `database/migrations/2026_09_25_000006_create_class_students_table.php:18-21`; `database/migrations/2026_09_25_000007_create_teacher_assignments_table.php:14-17`; `pages/settings/profile.tsx:93` | Kritis   |
| F-04 | Dashboard            | Tautan "Halaman Scan QR" dan "Tampilan Guru" tampil untuk semua role.                                                                                                                                                                                                                     | Siswa yang menekan "Tampilan Guru" dan guru yang menekan "Halaman Scan QR" selalu mendapat 403.                                                                 | `pages/dashboard.tsx:278-291`; `routes/web.php:19-20,38-39`; `app/Http/Middleware/EnsureRole.php:36`                                                                                                                                                            | Tinggi   |
| F-05 | Error                | Tidak ada halaman 403/404/419/429/500 dan handler exception tidak menangani request Inertia.                                                                                                                                                                                              | Pengguna melihat halaman bawaan berbahasa Inggris tanpa jalan kembali. Bentuk tampilannya pada navigasi Inertia (modal) [PERLU VERIFIKASI].                     | `bootstrap/app.php:31-35`; folder `resources/views/errors` tidak ada                                                                                                                                                                                            | Tinggi   |
| F-06 | Semua form           | Locale `en` dan folder `lang/` tidak ada.                                                                                                                                                                                                                                                 | Error validasi, gagal login, dan batas percobaan muncul dalam bahasa Inggris. `<html lang="en">` membuat pembaca layar salah melafalkan teks Indonesia.         | `config/app.php:81-83`; `.env.example` (`APP_LOCALE`); `resources/views/app.blade.php:2`                                                                                                                                                                        | Tinggi   |
| F-07 | Siswa: scan gagal    | Teks placeholder tertinggal: "Absen diluar jangkauan / coba anunya dianukan lagi". Muncul pada **semua** jenis kegagalan lewat "Lihat Peringatan Geofence".                                                                                                                               | Siswa yang gagal karena sesi berakhir atau QR salah diberi tahu bahwa ia di luar jangkauan, dengan kalimat tanpa arti.                                          | `components/modal-peringatan.tsx:15`; `pages/student/scanner.tsx:365-373,400-408`                                                                                                                                                                               | Tinggi   |
| F-08 | Siswa: hasil scan    | Beberapa pernyataan tidak benar: "Percobaan absensi ini telah dicatat" (tidak ada pencatatan), "±X m di luar radius" (X adalah jarak dari titik pusat), dan modal "berada 0 meter" saat lokasi tidak terverifikasi.                                                                       | Siswa mengira punya bukti percobaan, atau menerima jarak yang keliru saat berdebat dengan guru.                                                                 | `pages/student/scanner.tsx:347-351,298-301,403-407`; `app/Services/GeofenceService.php:48-53`                                                                                                                                                                   | Tinggi   |
| F-09 | Siswa: lokasi        | Izin lokasi baru diminta setelah QR terbaca (timeout 10 detik). Bila ditolak, absen langsung tersimpan "Tidak Terverifikasi" dan scan ulang tidak memperbaruinya, walau pesan menyarankan "Aktifkan GPS untuk verifikasi".                                                                | Siswa tertahan di "Memproses absensi...", lalu mendapat catatan lokasi buruk yang tidak bisa diperbaiki.                                                        | `pages/student/scanner.tsx:73,304-306`; `resources/js/hooks/use-geolocation.ts:77-81`; `app/Services/AttendanceService.php:130-144`                                                                                                                             | Tinggi   |
| F-10 | Guru: sesi           | Tidak ada pemilih sesi. Halaman otomatis memilih sesi aktif pertama atau sesi terbaru, dan `setSelectedSessionId` lain hanya dipanggil setelah membuat sesi.                                                                                                                              | Guru tidak bisa membuka kembali sesi sebelumnya; admin dengan banyak sesi paralel hanya melihat satu.                                                           | `pages/teacher/class-view.tsx:130-148,303,368-480`                                                                                                                                                                                                              | Tinggi   |
| F-11 | Guru: sesi           | Tidak ada aksi menutup/membatalkan sesi. Membuka sesi identik (menit sama) melanggar unique index tanpa ditangani, sedangkan sesi yang tumpang tindih diterima tanpa peringatan.                                                                                                          | Salah pilih mapel atau jam tidak bisa dikoreksi dan seluruh kelas tercatat tidak hadir di rekap. Sesi kembar menghasilkan error 500.                            | `routes/web.php:22-24`; `app/Services/AttendanceService.php:56-66`; `database/migrations/2026_09_25_000008_create_attendance_sessions_table.php:25-28`                                                                                                          | Tinggi   |
| F-12 | Guru: QR             | QR tetap tampil penuh saat sesi berakhir. Sebaliknya, label "Nonaktif / Dibuka dalam…" muncul walau server sudah menerima scan sejak 15 menit sebelum mulai.                                                                                                                              | Siswa memindai QR yang pasti ditolak, atau guru menunda padahal absensi sudah bisa berjalan.                                                                    | `pages/teacher/class-view.tsx:246-266,404-419`; `app/Services/AttendanceService.php:100-114`; `config/attendance.php:54-56`                                                                                                                                     | Tinggi   |
| F-13 | Siswa: navigasi      | Dashboard dan halaman siswa tidak memakai layout ber-sidebar, dan dashboard tidak punya tautan ke Settings.                                                                                                                                                                               | Siswa tidak bisa menemukan halaman ganti kata sandi, padahal kata sandi awal ditentukan pihak sekolah. Guru hanya bisa lewat halaman rekap/izin.                | `resources/js/app.tsx:16-21`; `pages/dashboard.tsx:196-209`; `components/user-menu-content.tsx:39`                                                                                                                                                              | Tinggi   |
| F-14 | Siswa: izin          | Siswa tidak bisa melihat status pengajuannya, dan pengajuan ganda untuk sesi yang sama diterima.                                                                                                                                                                                          | Siswa tidak tahu izinnya disetujui atau ditolak, lalu mengirim ulang; guru menerima duplikat.                                                                   | `routes/web.php:27`; `app/Http/Controllers/AttendanceRequestController.php:76-101`; `pages/student/permission.tsx:100-102`                                                                                                                                      | Tinggi   |
| F-15 | Siswa: izin          | Pilihan sesi hanya berisi tanggal, tanpa jam atau mapel. Sesi pertama terpilih otomatis, dan sesi lama atau yang sudah "Hadir" tetap bisa dipilih.                                                                                                                                        | Dengan beberapa pelajaran sehari, siswa tidak bisa membedakan sesi dan mudah mengajukan izin untuk sesi yang salah.                                             | `pages/student/permission.tsx:48-52,193-200`; `app/Services/AttendanceService.php:230-240`                                                                                                                                                                      | Tinggi   |
| F-16 | Mode gelap           | Warna terang ditulis langsung tanpa pasangan mode gelap, padahal default mengikuti sistem. `<select>` izin berlatar putih mewarisi teks hampir putih (kontras ±1,04:1); nama siswa di persetujuan `text-gray-900` di atas kartu gelap (±1,12:1); judul `#1E3A8A` di latar gelap (±1,9:1). | Di HP bermode gelap, pilihan sesi dan nama pengaju izin nyaris tidak terbaca.                                                                                   | `pages/student/permission.tsx:182`; `pages/attendance/requests.tsx:138,188,213`; `pages/reports/index.tsx:281,452`; `resources/css/app.css:100-133,140-142`; `app/Http/Middleware/HandleAppearance.php:19`                                                      | Tinggi   |
| F-17 | Dashboard            | "Jadwal Hari Ini" menampilkan 5 sesi terbaru dari tanggal mana pun.                                                                                                                                                                                                                       | Siswa/guru membaca sesi minggu lalu sebagai jadwal hari ini.                                                                                                    | `pages/dashboard.tsx:107,127,145,315-317`                                                                                                                                                                                                                       | Tinggi   |
| F-18 | Navigasi             | Sidebar hanya memuat Dashboard dan Persetujuan Izin. Rekap dan Kelas/QR tidak ada, sementara "Repository" dan "Documentation" GitHub tampil ke pengguna sekolah.                                                                                                                          | Guru/admin harus bolak-balik ke dashboard, dan bisa terlempar ke halaman pengembang.                                                                            | `components/app-sidebar.tsx:20-53`; `components/nav-main.tsx:17`                                                                                                                                                                                                | Tinggi   |
| F-19 | Rekap                | Tanpa periode default dan tanpa pagination: pembukaan pertama memuat semua baris semua sesi. Tiap perubahan filter memicu request baru tanpa membatalkan yang lama.                                                                                                                       | Halaman makin lambat seiring waktu, terutama di HP, dan hasil filter lama bisa menimpa yang baru.                                                               | `pages/reports/index.tsx:250-269,484`; `app/Services/ReportService.php:45-90`                                                                                                                                                                                   | Tinggi   |
| F-20 | Siswa: scan ulang    | Scan kedua, atau scan setelah izin disetujui, tetap menampilkan "Absen Berhasil" seperti absen baru.                                                                                                                                                                                      | Siswa yang berstatus Izin mengira statusnya berubah menjadi Hadir.                                                                                              | `pages/student/scanner.tsx:90-91,290-313`; `app/Http/Controllers/AttendanceScanController.php:39-41`                                                                                                                                                            | Sedang   |
| F-21 | Dashboard            | Tidak ada loading state dan kegagalan memuat disembunyikan; keduanya tampil sebagai "Belum ada jadwal absensi." Data juga hanya dimuat sekali.                                                                                                                                            | Saat jaringan buruk siswa mengira tidak ada kelas. Sesi yang baru dibuka guru tidak muncul sebelum halaman dimuat ulang.                                        | `pages/dashboard.tsx:91-123,328-331`                                                                                                                                                                                                                            | Sedang   |
| F-22 | Guru: persetujuan    | Setujui/Tolak langsung berlaku tanpa konfirmasi atau pembatalan, dan persetujuan menimpa catatan kehadiran yang ada.                                                                                                                                                                      | Salah ketuk di HP mengubah kehadiran siswa secara permanen.                                                                                                     | `pages/attendance/requests.tsx:226-248`; `app/Services/AttendanceService.php:256-289`                                                                                                                                                                           | Sedang   |
| F-23 | Guru: persetujuan    | Angka di tab status dihitung dari data yang sudah terfilter.                                                                                                                                                                                                                              | Di tab "Menunggu", tab "Disetujui" dan "Ditolak" selalu menampilkan 0.                                                                                          | `pages/attendance/requests.tsx:57-63,122-130`                                                                                                                                                                                                                   | Sedang   |
| F-24 | Sesi habis / API     | Klien API meneruskan pesan server apa adanya untuk 401, 404, 419, dan 5xx. Polling monitor menelan semua error.                                                                                                                                                                           | Muncul "Unauthenticated.", "CSRF token mismatch.", atau nama class PHP. Monitor guru bisa berhenti diperbarui tanpa tanda.                                      | `resources/js/lib/api.ts:81-92`; `pages/teacher/class-view.tsx:176-178`                                                                                                                                                                                         | Sedang   |
| F-25 | Rekap                | Tanggal akhir sebelum tanggal awal hanya menghasilkan "Gagal memuat rekap absensi."; tombol ekspor tetap aktif.                                                                                                                                                                           | Pengguna mengira sistem rusak, bukan tanggalnya yang salah.                                                                                                     | `pages/reports/index.tsx:260-261,295-299`; `app/Http/Controllers/AttendanceReportController.php:145`                                                                                                                                                            | Sedang   |
| F-26 | Rekap                | Filter tidak disimpan ke URL. Nilai awal `null` dari server juga menimpa string kosong dan lolos dari `toQuery`; efeknya pada request pertama [PERLU VERIFIKASI].                                                                                                                         | Refresh atau tombol kembali menghilangkan filter, dan hasil tidak bisa dibagikan.                                                                               | `pages/reports/index.tsx:38-42,102-105`; `app/Http/Controllers/AttendanceReportController.php:181-186`                                                                                                                                                          | Sedang   |
| F-27 | Siswa: riwayat       | API mengirim seluruh riwayat, tetapi UI hanya menampilkan 5 item berjudul "Sesi Absensi" tanpa mapel/kelas.                                                                                                                                                                               | Siswa tidak bisa memeriksa kehadirannya sendiri, padahal itu kewenangan yang direncanakan.                                                                      | `pages/dashboard.tsx:127-132`; `.docs/RANCANGAN.md:50,519`                                                                                                                                                                                                      | Sedang   |
| F-28 | Status               | Sesi yang masih berlangsung atau belum mulai sudah dihitung `TIDAK_HADIR` di rekap. Di UI, status yang sama disebut "Belum", "Belum Hadir", "Bolos", dan "Tidak Hadir".                                                                                                                   | Persentase kehadiran turun palsu selama jam pelajaran, dan siswa yang sekadar belum scan dilabeli "Bolos".                                                      | `app/Services/ReportService.php:79`; `pages/dashboard.tsx:62`; `pages/teacher/class-view.tsx:78,444,587`                                                                                                                                                        | Sedang   |
| F-29 | Rekap / monitor      | Izin yang disetujui menyimpan waktu peninjauan sebagai `scanned_at`, lalu ditampilkan sebagai waktu absen.                                                                                                                                                                                | Rekap memperlihatkan siswa sakit seolah-olah "absen" pada jam tertentu.                                                                                         | `app/Services/AttendanceService.php:280`; `app/Services/ReportService.php:223`; `pages/teacher/class-view.tsx:653-659`                                                                                                                                          | Sedang   |
| F-30 | Form                 | Label tidak terhubung ke input di login, buka sesi, dan izin; textarea alasan tanpa label; login tanpa `name`/`autoComplete`. Error form izin/sesi dikumpulkan di satu tempat.                                                                                                            | Mengetuk label tidak memfokuskan input, pembaca layar tidak menyebut nama field, dan pengelola kata sandi bisa gagal mengisi.                                   | `pages/auth/login.tsx:90-125`; `pages/teacher/class-view.tsx:492-548,552-556`; `pages/student/permission.tsx:173-239`                                                                                                                                           | Sedang   |
| F-31 | Settings             | Seluruh teks berbahasa Inggris, dan syarat kata sandi (12 karakter + simbol di produksi) tidak diberitahukan di muka.                                                                                                                                                                     | Bahasa campur; pengguna harus menebak syarat lewat error berulang.                                                                                              | `resources/js/layouts/settings/layout.tsx:13-39`; `pages/settings/profile.tsx:21-85`; `pages/settings/security.tsx:22-115`; `components/appearance-tabs.tsx:15-17`; `components/user-menu-content.tsx:44`; `app/Providers/AppServiceProvider.php:70-78`         | Sedang   |
| F-32 | Auth                 | `/` merender login tanpa memeriksa status masuk.                                                                                                                                                                                                                                          | Pengguna yang sudah login dan membuka alamat utama diminta login lagi.                                                                                          | `routes/web.php:12`                                                                                                                                                                                                                                             | Sedang   |
| F-33 | Auth                 | Splash 2 detik muncul setiap membuka login dan hanya bisa dilewati dengan klik.                                                                                                                                                                                                           | Menunda alur harian yang dikejar waktu; pengguna keyboard tidak bisa melewatinya.                                                                               | `pages/auth/login.tsx:25-55`                                                                                                                                                                                                                                    | Sedang   |
| F-34 | Modal                | Dua modal dibuat manual: tanpa `role="dialog"`, fokus terkunci, atau tombol Esc. Tombol tutupnya di luar kartu.                                                                                                                                                                           | Pengguna keyboard/pembaca layar bisa tersesat di balik modal.                                                                                                   | `pages/auth/login.tsx:173-192`; `components/modal-peringatan.tsx:19-47`                                                                                                                                                                                         | Sedang   |
| F-35 | Target sentuh        | Tombol kembali hanya ikon tanpa nama aksesibel. Area logout ±26px, muat ulang 18px, ikon mata 20px, padahal minimum nyaman 44px.                                                                                                                                                          | Sering salah ketuk di HP; pembaca layar hanya menyebut "tautan".                                                                                                | `pages/teacher/class-view.tsx:324-351`; `pages/student/scanner.tsx:184-189`; `pages/student/permission.tsx:123-128`; `pages/dashboard.tsx:201-208`; `pages/auth/login.tsx:126-138`                                                                              | Sedang   |
| F-36 | Kontras              | Teks kecil 10–12px berkontras rendah: `gray-400` di putih (2,6:1), `rose-500` di `slate-50` (3,6:1), `teal-600` di `slate-50` (3,5:1).                                                                                                                                                    | Jam pelajaran, pesan error, dan empty state sulit dibaca, terutama di bawah sinar matahari.                                                                     | `pages/dashboard.tsx:329,360,370`; `pages/auth/login.tsx:104,140,166`; `pages/teacher/class-view.tsx:416,684`                                                                                                                                                   | Sedang   |
| F-37 | Rekap mobile         | Tabel 8 kolom hanya mengandalkan scroll horizontal; nama siswa di kolom ke-5.                                                                                                                                                                                                             | Di HP guru melihat tanggal dan kelas, tetapi harus menggeser untuk tahu siapa dan statusnya apa.                                                                | `pages/reports/index.tsx:469-482`                                                                                                                                                                                                                               | Sedang   |
| F-38 | Orientasi            | Halaman rekap, pencarian, dan persetujuan tidak mengisi breadcrumb.                                                                                                                                                                                                                       | Header atas kosong dan pengguna kehilangan petunjuk posisi.                                                                                                     | `pages/reports/index.tsx:97`; `pages/reports/search.tsx:18`; `pages/attendance/requests.tsx:44`; `components/app-sidebar-header.tsx:14`                                                                                                                         | Sedang   |
| F-39 | Guru: buka sesi      | Penugasan pertama terpilih otomatis dan waktu default dihitung saat halaman dibuka, bukan saat form dibuka.                                                                                                                                                                               | Guru mudah membuka sesi untuk kelas yang salah atau dengan jam mulai yang sudah lewat.                                                                          | `pages/teacher/class-view.tsx:101-104,208-212`                                                                                                                                                                                                                  | Sedang   |
| F-40 | Guru: QR             | UI menjamin "Screenshot tidak dapat digunakan", padahal isi QR tetap sama selama sesi. Token mentah juga ditampilkan.                                                                                                                                                                     | Guru mendapat rasa aman palsu; foto QR yang dibagikan tetap diterima server.                                                                                    | `pages/teacher/class-view.tsx:416-418,433-437`; `app/Services/AttendanceService.php:62,93`                                                                                                                                                                      | Sedang   |
| F-41 | Siswa: izin          | Izin hanya bisa diajukan untuk sesi yang sudah dibuka guru.                                                                                                                                                                                                                               | Siswa yang sakit besok tidak bisa mengabari lebih dulu.                                                                                                         | `app/Http/Requests/Attendance/StoreAttendanceRequestRequest.php:28`; `pages/student/permission.tsx:187-192`                                                                                                                                                     | Sedang   |
| F-42 | Judul tab            | Judul memuat " - SiAbsen" dua kali karena app sudah menambahkannya.                                                                                                                                                                                                                       | Tab tampil "Rekap Absensi - SiAbsen - SiAbsen".                                                                                                                 | `resources/js/app.tsx:11`; `pages/reports/index.tsx:276`; `pages/dashboard.tsx:190`                                                                                                                                                                             | Rendah   |
| F-43 | Login: teks          | Placeholder berupa alamat yang tampak milik orang sungguhan, "Selamat datang user!", tombol "Login", dan pesan modal berejaan salah.                                                                                                                                                      | Kesan belum selesai; alamat email seseorang mungkin terekspos.                                                                                                  | `pages/auth/login.tsx:69,99,161,180`                                                                                                                                                                                                                            | Rendah   |
| F-44 | Konsistensi          | Format tanggal/jam dan warna status diduplikasi di 5 halaman dengan hasil berbeda (Izin abu-abu vs biru); `#1E3A8A` ditulis langsung di 9 file.                                                                                                                                           | Status yang sama berwarna beda antarhalaman sehingga sulit dikenali cepat.                                                                                      | `pages/dashboard.tsx:27-64`; `pages/teacher/class-view.tsx:35-80`; `pages/reports/index.tsx:44-87`; `pages/attendance/requests.tsx:20-42`; `pages/student/permission.tsx:12-19`                                                                                 | Rendah   |
| F-45 | Dashboard            | Kartu sesi siswa menampilkan tanggal mentah `2026-12-14`, dan menampilkan judul "Sesi Absensi" saat tidak ada sesi.                                                                                                                                                                       | Format tidak konsisten dan membingungkan.                                                                                                                       | `pages/dashboard.tsx:173-177`                                                                                                                                                                                                                                   | Rendah   |
| F-46 | Scanner              | Kotak "Scan QR Absensi" di bawah kamera tampak seperti tombol tetapi hanya `div`.                                                                                                                                                                                                         | Siswa mengetuknya dan mengira aplikasi macet.                                                                                                                   | `pages/student/scanner.tsx:262-268`                                                                                                                                                                                                                             | Rendah   |
| F-47 | Heading              | Urutan heading melompat (h1 → h3), dan h1 halaman izin berisi nama siswa, bukan judul halaman.                                                                                                                                                                                            | Navigasi per-heading pembaca layar tidak mencerminkan isi.                                                                                                      | `pages/teacher/class-view.tsx:338,371`; `pages/student/permission.tsx:133,163`                                                                                                                                                                                  | Rendah   |
| F-48 | Persetujuan          | Mapel dan jam sesi tidak tampil walau relasinya sudah dimuat.                                                                                                                                                                                                                             | Guru yang mengajar dua mapel di kelas sama harus menebak sesi yang dimaksud.                                                                                    | `app/Http/Controllers/AttendanceRequestController.php:36,121-138`; `pages/attendance/requests.tsx:208-211`                                                                                                                                                      | Rendah   |
| F-49 | Guru: muat ulang     | Tombol muat ulang mengganti seluruh halaman, termasuk QR, dengan spinner.                                                                                                                                                                                                                 | QR hilang sesaat dari proyektor ketika siswa sedang memindai.                                                                                                   | `pages/teacher/class-view.tsx:115-116,346,356-362`                                                                                                                                                                                                              | Rendah   |
| F-50 | Sisa template        | Halaman Laravel "Welcome" dan layout header/auth tidak dipakai.                                                                                                                                                                                                                           | Tidak berdampak langsung, tetapi berisi teks Inggris yang bisa tak sengaja dipakai ulang.                                                                       | `pages/welcome.tsx`; `components/app-header.tsx`; `resources/js/layouts/auth-layout.tsx`; `resources/js/layouts/auth/`                                                                                                                                          | Rendah   |
| F-51 | Sidebar mobile       | Tidak ada kode yang menutup sheet sidebar setelah tautan diketuk. Apakah sheet tetap terbuka [PERLU VERIFIKASI].                                                                                                                                                                          | Menu bisa menutupi halaman tujuan di HP.                                                                                                                        | `components/nav-main.tsx:26-29`; `components/ui/sidebar.tsx:162,181`                                                                                                                                                                                            | Rendah   |

---

## 3. Rencana eksekusi

Aturan untuk semua task:

- Baca Bagian 4 lebih dulu.
- Setelah mengubah route atau controller, jalankan `php artisan wayfinder:generate --with-form` (atau `npm run dev`/`build`) agar `@/routes` dan `@/actions` diperbarui. Jangan edit file hasil generate.
- Sebelum menutup task, jalankan `php artisan test`, `npm run types:check`, dan `npm run check`.

### Fase 0: fondasi bersama

### TASK-01: Token warna brand dan kerangka halaman mobile

- **Menyelesaikan temuan**: F-16, F-35 (fondasinya)
- **File yang diubah**: `resources/css/app.css`
- **File baru (jika ada)**: `resources/js/components/standalone-page.tsx`, `resources/js/components/page-header.tsx`
- **Yang harus dilakukan**:
    1. Di `@theme` tambahkan `--color-brand: var(--brand)`, `--color-brand-foreground: var(--brand-foreground)`, `--color-brand-surface: var(--brand-surface)`.
    2. Di `:root`: `--brand: #1E3A8A; --brand-foreground: #ffffff; --brand-surface: #254BA0`. Di `.dark`: `--brand: #8EA8F0; --brand-foreground: #0a0a0a; --brand-surface: #1c3a82`.
    3. Ubah selector `:root` menjadi `:root, .light` dan tambahkan `color-scheme: light`. Ini memungkinkan satu area tetap terang di dalam `html.dark`.
    4. `StandalonePage`: pembungkus `<div className="light min-h-dvh bg-slate-50 text-foreground ...">` dengan prop `className` dan `children`. Dipakai halaman yang memang berdesain terang (dashboard, guru, siswa, login).
    5. `PageHeader`: header biru dengan props `title` (dirender `h1`), `eyebrow?`, `backHref?`, `actions?`. Tautan kembali memakai `ChevronLeft`, `aria-label="Kembali"`, kelas `size-11`. Ambil tampilan dari `pages/teacher/class-view.tsx:322-353`.
- **Jangan ubah**: nilai token yang sudah ada; file di `components/ui/`.
- **Bergantung pada**: -
- **Kriteria selesai**:
    - [x] `bg-brand` dan `text-brand` menghasilkan warna di mode terang dan gelap.
    - [x] Elemen `text-foreground` di dalam `StandalonePage` tetap gelap walau `html` ber-class `dark`.
    - [x] Tombol kembali `PageHeader` berukuran minimal 44×44px dan bernama aksesibel "Kembali".
- **Estimasi**: M
- **Catatan eksekusi**: Token warna dipindah ke blok `@theme inline`; tanpa `inline`, `.light` di elemen turunan tidak mengubah `text-foreground`. Diverifikasi lewat CSS hasil build (`.text-foreground{color:var(--foreground)}`); cek visual mode gelap masuk daftar manual.

### TASK-02: Helper format dan badge status tunggal

- **Menyelesaikan temuan**: F-44, F-28 (istilah)
- **File yang diubah**: -
- **File baru (jika ada)**: `resources/js/lib/format.ts`, `resources/js/lib/attendance-status.ts`, `resources/js/components/status-badge.tsx`
- **Yang harus dilakukan**:
    1. `format.ts`: ekspor `formatDate`, `formatLongDate`, `formatClock`, `formatRange(start, end)`, `formatDuration(ms)`, semuanya `id-ID`. Pindahkan implementasinya dari halaman yang ada. Nilai `null` menghasilkan `'-'`.
    2. `attendance-status.ts`: `attendanceStatusMeta(status, { ended = true })` mengembalikan `{ label, className }`. Warna mengikuti `pages/reports/index.tsx:44-57` (Hadir emerald, Terlambat amber, Izin sky, Sakit violet, Tidak Hadir rose). Bila `TIDAK_HADIR` dan `ended === false`, label **"Belum Absen"** dengan `bg-gray-200 text-gray-700`.
    3. Tambahkan `requestStatusMeta` (Menunggu/Disetujui/Ditolak) dan `locationStatusMeta` dengan label sama seperti enum PHP.
    4. `StatusBadge`: `<span>` dengan `rounded-md px-2 py-1 text-xs font-bold`.
    5. Jangan mengganti pemakaian di halaman; itu dilakukan task masing-masing halaman.
- **Jangan ubah**: enum PHP dan nilai status di database.
- **Bergantung pada**: -
- **Kriteria selesai**:
    - [x] Kelima status, tiga status pengajuan, dan tiga status lokasi punya label Indonesia.
    - [x] `attendanceStatusMeta('TIDAK_HADIR', { ended: false }).label` bernilai "Belum Absen".
- **Estimasi**: S

### TASK-03: Locale Indonesia untuk validasi dan auth

- **Menyelesaikan temuan**: F-06
- **File yang diubah**: `config/app.php`, `.env.example`, `.env` (lokal, tidak di-commit)
- **File baru (jika ada)**: `lang/id/validation.php`, `lang/id/auth.php`, `lang/id/passwords.php`, `lang/id/pagination.php`, `lang/id.json`
- **Yang harus dilakukan**:
    1. Default `locale` menjadi `env('APP_LOCALE', 'id')`; `fallback_locale` tetap `en`. Set `APP_LOCALE=id` di `.env.example` dan `.env`. Cek juga `compose.yaml` dan `docker/` bila menetapkan `APP_LOCALE`.
    2. Jalankan `php artisan lang:publish` untuk mendapat key lengkap, terjemahkan ke `lang/id`, lalu hapus `lang/en` bila tidak diubah.
    3. Isi `attributes` di `validation.php`: `name` → nama, `email` → email, `password` → kata sandi, `current_password` → kata sandi saat ini, `reason` → alasan, `session_id` → sesi absensi, `requested_status` → jenis pengajuan, `assignment_id` → mata pelajaran, `start_at` → waktu mulai, `end_at` → waktu selesai, `date_from` → tanggal awal, `date_to` → tanggal akhir.
    4. `auth.failed`: "Email atau kata sandi salah." `auth.throttle`: "Terlalu banyak percobaan masuk. Coba lagi dalam :seconds detik."
    5. `lang/id.json`: "Profile updated.", "Password updated.", aturan `Password` (letters, mixed, numbers, symbols, uncompromised), dan "(and :count more error)" beserta bentuk jamaknya.
- **Jangan ubah**: aturan validasi; jangan menambah paket Composer.
- **Bergantung pada**: -
- **Kriteria selesai**:
    - [x] Login salah menampilkan "Email atau kata sandi salah."
    - [x] `<html lang="id">` terlihat di sumber halaman.
    - [x] Mengosongkan nama di profil menampilkan pesan berbahasa Indonesia.
- **Estimasi**: M
- **Catatan eksekusi**: Diverifikasi dengan `tests/Feature/LocaleTest.php` (tambahan). `compose.yaml` dan `docker/` tidak menetapkan `APP_LOCALE`.

### TASK-04: Halaman error ramah untuk Inertia

- **Menyelesaikan temuan**: F-05
- **File yang diubah**: `bootstrap/app.php`, `resources/js/app.tsx`
- **File baru (jika ada)**: `resources/js/pages/error.tsx`, `tests/Feature/ErrorPageTest.php`
- **Yang harus dilakukan**:
    1. Di `withExceptions`, tambahkan `$exceptions->respond(function (Response $response, Throwable $exception, Request $request) { ... })`. Kembalikan `$response` apa adanya bila `$request->expectsJson()`.
    2. Status 419: `Inertia::flash('toast', ['type' => 'warning', 'message' => 'Sesi Anda sudah kedaluwarsa. Silakan coba lagi.'])` lalu `return back()`.
    3. Status 429 dengan header `X-Inertia` pada route `login.store`: `back()->withErrors(['email' => __('auth.throttle', ['seconds' => $response->headers->get('Retry-After', 60)])])`. Request tanpa header itu tetap 429, karena diuji di `tests/Feature/Auth/AuthenticationTest.php:66`.
    4. Status 403, 404, 429, 503: render `Inertia::render('error', ['status' => $status])->toResponse($request)->setStatusCode($status)`. Status 500 sama, tetapi hanya bila `! app()->hasDebugModeEnabled()`.
    5. `error.tsx`: judul, penjelasan, dan tombol per status. 403 "Anda tidak punya akses ke halaman ini", 404 "Halaman tidak ditemukan", 500 "Terjadi gangguan di server". Tombol "Kembali ke Beranda" → `/dashboard`.
    6. Halaman error tidak boleh membaca `auth`: pada 404 tanpa route, middleware web tidak berjalan sehingga prop itu tidak ada. Tambahkan `case name === 'error': return null;` di `app.tsx`.
- **Jangan ubah**: `shouldRenderJsonWhen`; respons JSON untuk `apiRequest`.
- **Bergantung pada**: TASK-01, TASK-03
- **Kriteria selesai**:
    - [x] Siswa membuka `/teacher/class`: status 403, halaman Indonesia dengan tombol ke beranda.
    - [x] `/alamat-ngawur`: status 404 dengan halaman yang sama gayanya, untuk tamu maupun pengguna masuk.
    - [x] Enam kali login salah lewat UI: pesan batas percobaan muncul di bawah field email.
    - [x] Request JSON ke route terlarang tetap menerima JSON 403.
- **Estimasi**: M

### TASK-05: Pesan error manusiawi di klien API

- **Menyelesaikan temuan**: F-24 (bagian pesan)
- **File yang diubah**: `resources/js/lib/api.ts`
- **File baru (jika ada)**: -
- **Yang harus dilakukan**:
    1. Saat `!response.ok`, tentukan pesan menurut status. Hanya 422 yang memakai pesan server.
        - 401: "Sesi Anda sudah berakhir. Silakan masuk kembali."
        - 403: "Anda tidak punya akses untuk tindakan ini."
        - 404: "Data tidak ditemukan atau sudah dihapus."
        - 419: "Halaman sudah kedaluwarsa. Muat ulang lalu coba lagi."
        - 429: "Terlalu banyak permintaan. Tunggu sebentar."
        - ≥500: "Terjadi gangguan di server. Coba lagi."
    2. Bungkus `fetch` dengan try/catch; kegagalan jaringan melempar `ApiError` berstatus 0: "Tidak ada koneksi internet. Periksa jaringan Anda."
    3. Tambahkan getter `isAuthError` (401 atau 419) di `ApiError`.
- **Jangan ubah**: signature `apiRequest` dan `firstError`; jangan redirect otomatis karena isian form bisa hilang.
- **Bergantung pada**: -
- **Kriteria selesai**:
    - [x] QR dengan `session_id` yang tidak ada tidak lagi menampilkan "App\Models\...".
    - [ ] Dalam mode offline muncul pesan koneksi berbahasa Indonesia. _(perlu dicek manual di browser)_
- **Estimasi**: S

### TASK-06: Komponen field form dan dialog bersama

- **Menyelesaikan temuan**: F-34, F-30 (fondasinya)
- **File yang diubah**: `resources/js/components/modal-peringatan.tsx`, `resources/js/components/password-input.tsx`, `resources/js/components/input-error.tsx`
- **File baru (jika ada)**: `resources/js/components/form-field.tsx`, `resources/js/components/confirm-dialog.tsx`
- **Yang harus dilakukan**:
    1. `FormField`: props `id`, `label`, `required?`, `hint?`, `error?`, dan `children` berupa fungsi yang menerima `{ id, 'aria-invalid', 'aria-describedby' }`. Memakai `Label` dan `InputError`. Bila `required`, tampilkan `*` dengan `aria-hidden` dan teks `sr-only` "(wajib)".
    2. `InputError`: tambahkan `role="alert"`.
    3. `ConfirmDialog`: berbasis `components/ui/dialog.tsx`. Props `open`, `onOpenChange`, `title`, `description`, `confirmLabel`, `destructive?`, `processing?`, `onConfirm`. Tombol batal bertuliskan "Batal".
    4. `modal-peringatan.tsx`: bangun ulang di atas `Dialog` dengan ikon yang sama dan tombol "Mengerti" di dalam kartu. `message` menjadi **wajib**; hapus teks default.
    5. `password-input.tsx`: `aria-label` "Tampilkan kata sandi"/"Sembunyikan kata sandi", hapus `tabIndex={-1}`.
- **Jangan ubah**: isi `components/ui/`; nama default export `OutOfRangeAlertModal`. Untuk sementara beri `message` di pemakaian `pages/student/scanner.tsx:277-280,400-408` agar type-check lolos.
- **Bergantung pada**: -
- **Kriteria selesai**:
    - [ ] Esc menutup modal dan fokus kembali ke tombol pembukanya. _(perlu dicek manual di browser)_
    - [x] `grep -rn "dianukan" resources/js` tidak menghasilkan apa pun.
    - [x] Mengetuk label `FormField` memfokuskan input.
- **Estimasi**: M
- **Catatan eksekusi**: Fokus dikembalikan lewat hook tambahan `use-return-focus.ts`, karena dialog terkontrol tanpa `DialogTrigger` tidak mengembalikan fokus sendiri. Tombol X bawaan `Dialog` disembunyikan (labelnya "Close").

### TASK-07: Navigasi sidebar sesuai role

- **Menyelesaikan temuan**: F-18
- **File yang diubah**: `resources/js/components/app-sidebar.tsx`, `resources/js/components/nav-main.tsx`
- **File baru (jika ada)**: -
- **Yang harus dilakukan**:
    1. Menu guru dan admin: "Beranda" (`dashboard()`), "Kelas & QR" (`teacher.class()`), "Rekap Absensi" (`reports.index()`), "Persetujuan Izin" (`attendance.requests.review.page()`).
    2. Menu siswa: "Beranda", "Scan QR" (`student.scan()`), "Ajukan Izin" (`student.permission()`).
    3. Hapus `footerNavItems` dan pemakaian `NavFooter`.
    4. `NavMain` menerima prop `label` (default "Menu") menggantikan "Platform", agar bisa dipakai untuk beberapa grup. Aktifkan item juga pada halaman anak memakai `isCurrentOrParentUrl`, kecuali untuk "Beranda".
- **Jangan ubah**: nama route; `components/ui/sidebar.tsx`.
- **Bergantung pada**: -
- **Kriteria selesai**:
    - [x] Dari `/reports`, guru bisa ke Kelas & QR tanpa melewati dashboard.
    - [x] `/reports/search` menandai "Rekap Absensi" sebagai aktif.
    - [x] Tidak ada tautan GitHub di sidebar.
- **Estimasi**: S

### Fase 1: Kritis & Tinggi

### TASK-08: Scan memeriksa keanggotaan dan bisa memperbaiki lokasi

- **Menyelesaikan temuan**: F-02, F-09 (bagian server), F-20 (bagian server)
- **File yang diubah**: `app/Services/AttendanceService.php`, `app/Http/Controllers/AttendanceScanController.php`, `app/Http/Requests/Attendance/StoreAttendanceScanRequest.php`, `resources/js/types/attendance.ts`, `tests/Feature/Attendance/AttendanceScanTest.php`
- **File baru (jika ada)**: -
- **Yang harus dilakukan**:
    1. Di `scan()`, setelah pemeriksaan QR, tolak bila tidak ada `ClassStudent` aktif untuk `class_id` sesi dan siswa tersebut: `ValidationException::withMessages(['scan' => 'Anda tidak terdaftar di kelas ini. Hubungi guru atau TU.'])`. Contoh query ada di `AttendanceRequestController::store`.
    2. `StoreAttendanceScanRequest::authorize()` hanya mengizinkan `isStudent()`.
    3. Bila record sudah ada dengan `location_status` `TIDAK_TERVERIFIKASI` dan koordinat baru tersedia, perbarui **hanya** `latitude`, `longitude`, `distance_meters`, `location_status`. Jangan sentuh `scanned_at`, `status`, `late_minutes`.
    4. Tambahkan `already_recorded: bool` (`! $record->wasRecentlyCreated`) ke `transform()` dan ke tipe `AttendanceRecord`.
- **Jangan ubah**: aturan jendela waktu, toleransi terlambat, dan sifat idempoten (tetap satu record per siswa per sesi).
- **Bergantung pada**: -
- **Kriteria selesai**:
    - [x] Test baru: siswa kelas lain menerima 422 pada key `scan` dan tidak ada record tersimpan.
    - [x] Test baru: scan kedua dengan koordinat memperbarui lokasi tanpa mengubah `scanned_at`.
    - [x] Test baru: admin yang mencoba scan ditolak.
    - [x] Semua test scan lama lulus.
- **Estimasi**: M

### TASK-09: Perbaiki halaman scan dan pesan hasilnya

- **Menyelesaikan temuan**: F-07, F-08, F-09, F-20, F-46, F-42 (halaman ini)
- **File yang diubah**: `resources/js/pages/student/scanner.tsx`
- **File baru (jika ada)**: -
- **Yang harus dilakukan**:
    1. Panggil `getPosition()` saat halaman dibuka, bersamaan dengan kamera. Saat submit, gunakan posisi itu bila berumur < 60 detik; bila tidak, minta ulang. Simpan promise di `ref` agar tidak terjadi dua permintaan.
    2. Ganti kotak palsu di baris 262-268 dengan indikator lokasi: "Mencari lokasi...", "Lokasi aktif", atau peringatan plus tombol "Aktifkan lokasi". Tampilkan untuk status `denied` **dan** `unavailable`.
    3. Pesan hasil:
        - Di luar radius: "Kehadiran tercatat, tetapi Anda berada ±X m dari titik kelas (di luar radius)."
        - Tidak terverifikasi: "Kehadiran tercatat, tetapi lokasi belum terverifikasi. Aktifkan lokasi lalu scan ulang sebelum sesi berakhir." Sediakan tombol "Scan Ulang".
        - `already_recorded` dengan status Izin/Sakit: judul "Anda Tercatat Izin"/"Anda Tercatat Sakit".
        - `already_recorded` lainnya: judul "Sudah Absen", sertakan jam dari `scanned_at`.
        - Normal: "Kehadiran Anda telah tercatat." Sebut lokasi hanya bila `location_status === 'SESUAI'`.
    4. Hapus kotak "Percobaan absensi ini telah dicatat…" dan tombol "Lihat Peringatan Geofence". Ganti dengan: "Jika masalah berlanjut, minta guru mencatat kehadiran Anda."
    5. Modal lokasi hanya tersedia untuk `DI_LUAR_RADIUS`.
    6. Pakai `StandalonePage` untuk tampilan hasil, `aria-label="Kembali"` pada tautan kembali, dan hapus " - SiAbsen" dari `Head`.
- **Jangan ubah**: `lib/attendance-qr.ts`; siklus hidup kamera (`controlsRef`, `decodedRef`, `restartKey`).
- **Bergantung pada**: TASK-01, TASK-05, TASK-06, TASK-08
- **Kriteria selesai**:
    - [ ] Browser meminta izin lokasi sebelum QR dipindai. _(perlu dicek manual di browser)_
    - [x] Scan pada sesi berakhir hanya menampilkan alasan "berakhir", tanpa menyinggung jangkauan.
    - [x] Tidak ada teks "0 meter" saat lokasi tidak terverifikasi.
    - [ ] Scan kedua menampilkan "Sudah Absen". _(perlu dicek manual di browser)_
- **Estimasi**: M
- **Catatan eksekusi**: Kamera, izin lokasi, dan tampilan hasil belum dicoba di perangkat nyata.

### TASK-10: Hapus fitur hapus akun mandiri

- **Menyelesaikan temuan**: F-03
- **File yang diubah**: `resources/js/pages/settings/profile.tsx`, `routes/settings.php`, `app/Http/Controllers/Settings/ProfileController.php`, `tests/Feature/Settings/ProfileUpdateTest.php`
- **File baru (jika ada)**: - (hapus `resources/js/components/delete-user.tsx` dan `app/Http/Requests/Settings/ProfileDeleteRequest.php`)
- **Yang harus dilakukan**:
    1. Hapus `<DeleteUser />`, route `profile.destroy`, dan method `destroy` beserta import yang tidak terpakai. Akun dikelola sekolah (`README.md:256`).
    2. Ganti dua test penghapusan akun dengan satu test: `DELETE /settings/profile` menghasilkan 405.
- **Jangan ubah**: `profile.edit` dan `profile.update`.
- **Bergantung pada**: -
- **Kriteria selesai**:
    - [x] Halaman profil tidak punya bagian hapus akun.
    - [x] `php artisan route:list --name=profile` hanya memuat edit dan update.
- **Estimasi**: S

### TASK-11: API sesi dan riwayat memuat konteks lengkap

- **Menyelesaikan temuan**: F-15, F-17, F-12, F-27 (bagian server)
- **File yang diubah**: `app/Services/AttendanceService.php`, `app/Http/Controllers/AttendanceSessionController.php`, `app/Http/Controllers/StudentAttendanceController.php`, `resources/js/types/attendance.ts`, `tests/Feature/Attendance/AttendanceSessionTest.php`
- **File baru (jika ada)**: -
- **Yang harus dilakukan**:
    1. `studentHistory(User $student, ?string $date = null)`: muat `schoolClass` dan `assignment.subject`, tambahkan `class_name`, `subject_name`, `scan_opens_at`, dan filter `onDate` bila `$date` diisi.
    2. `StudentAttendanceController@index`: validasi `date` (`nullable|date_format:Y-m-d`) dan teruskan.
    3. `AttendanceSessionController::transform()`: tambahkan `subject_name` dan `scan_opens_at` (`start_at` dikurangi `attendance.scan_window.opens_before_minutes`). Muat relasinya juga setelah `store`, yang saat ini mengembalikan `class_name` null.
    4. Validasi `date` di `index` dengan aturan yang sama.
    5. Perbarui tipe `AttendanceSession` dan `StudentAttendanceHistoryItem`.
- **Jangan ubah**: key respons yang sudah ada.
- **Bergantung pada**: -
- **Kriteria selesai**:
    - [x] `GET /attendance/me?date=YYYY-MM-DD` hanya mengembalikan sesi tanggal itu, lengkap dengan mapel dan kelas.
    - [x] `POST /attendance/sessions` mengembalikan `class_name` dan `subject_name` terisi.
- **Estimasi**: M

### TASK-12: Dashboard sesuai role dan benar-benar "hari ini"

- **Menyelesaikan temuan**: F-04, F-13, F-17, F-21, F-45, F-36, F-35, F-42 (halaman ini)
- **File yang diubah**: `resources/js/pages/dashboard.tsx`
- **File baru (jika ada)**: -
- **Yang harus dilakukan**:
    1. Tautan cepat per role. Siswa: "Ajukan Izin". Guru/admin: "Rekap Absensi", "Persetujuan Izin". Hapus "Halaman Scan QR" dan "Tampilan Guru" karena aksi utamanya sudah ada di kartu.
    2. Muat data dengan `?date=` tanggal hari ini zona Asia/Jakarta: `new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date())`. Tampilkan semua sesi hari itu, urut naik menurut `start_at`.
    3. Tambahkan state `isLoading` (pakai `components/ui/skeleton.tsx`) dan `error` dengan tombol "Coba lagi". Muat ulang tiap 60 detik dan saat `visibilitychange` menjadi terlihat.
    4. Empty state siswa: "Belum ada sesi hari ini. Sesi muncul setelah guru membukanya." Guru: "Belum ada sesi hari ini." plus tautan "Buka Sesi".
    5. Tombol utama siswa tetap "Scan QR Absensi"; guru menjadi "Buka QR Kelas".
    6. Saat tidak ada sesi aktif, judul kartu "Tidak ada sesi berlangsung" dan kotak Sisa Waktu disembunyikan. Sesi dianggap aktif sejak `scan_opens_at`. Judul sesi memakai `subject_name` dan `class_name`.
    7. Header: tambahkan tautan ikon "Pengaturan akun" ke `edit()` dari `@/routes/profile` di samping logout. Keduanya `size-11` dengan `aria-label`.
    8. Pakai `StandalonePage`, helper TASK-02, ganti `text-gray-400` → `text-gray-600`, `text-teal-600` → `text-teal-700`, teks 10px → `text-xs`.
- **Jangan ubah**: route `dashboard`, gaya visual header biru.
- **Bergantung pada**: TASK-01, TASK-02, TASK-05, TASK-11
- **Kriteria selesai**:
    - [x] Tidak ada tautan di dashboard siswa atau guru yang berujung 403.
    - [x] Sesi kemarin tidak muncul di "Jadwal Hari Ini".
    - [ ] Dalam mode offline muncul pesan error dan "Coba lagi", bukan "Belum ada jadwal". _(perlu dicek manual di browser)_
    - [x] Siswa bisa mencapai halaman ganti kata sandi dari dashboard.
- **Estimasi**: L

### TASK-13: Tutup, batalkan, dan cegah sesi ganda (server)

- **Menyelesaikan temuan**: F-11
- **File yang diubah**: `app/Services/AttendanceService.php`, `app/Http/Controllers/AttendanceSessionController.php`, `routes/web.php`, `tests/Feature/Attendance/AttendanceSessionTest.php`
- **File baru (jika ada)**: -
- **Yang harus dilakukan**:
    1. `PATCH attendance/sessions/{attendanceSession}/close` → `close()`, nama `attendance.sessions.close`. `Gate::authorize('update', ...)`. Hanya bila `start_at < now < end_at`; set `end_at = now`. Selain itu 422 dengan pesan Indonesia.
    2. `DELETE attendance/sessions/{attendanceSession}` → `destroy()`, nama `attendance.sessions.destroy`. `Gate::authorize('delete', ...)`. Tolak dengan 422 bila ada `AttendanceRecord` **atau** `AttendanceRequest`: "Sesi sudah berisi data kehadiran atau izin dan tidak bisa dibatalkan. Tutup sesi sebagai gantinya."
    3. Di `openSession()`, tolak bila `assignment_id` sama punya sesi yang beririsan (`start_at < endAt` dan `end_at > startAt`): key `start_at`, "Sudah ada sesi untuk mata pelajaran ini pada rentang waktu tersebut."
    4. Tangkap `UniqueConstraintViolationException` saat `create` dan ubah menjadi pesan yang sama (kasus dua klik bersamaan).
- **Jangan ubah**: policy dan migration.
- **Bergantung pada**: TASK-11
- **Kriteria selesai**:
    - [x] Test: membuka sesi beririsan menghasilkan 422, bukan 500.
    - [x] Test: sesi kosong bisa dihapus; sesi berisi record atau pengajuan ditolak 422.
    - [x] Test: guru lain menerima 403 pada kedua aksi.
- **Estimasi**: M
- **Catatan eksekusi**: Aturan domain ditaruh di AttendanceService (closeSession, cancelSession). Selain cek tumpang tindih, waktu sesi kini dikonversi ke zona aplikasi (UTC) sebelum disimpan, karena masukan tanpa "Z" sebelumnya tersimpan sebagai jam Jakarta dan membuat perbandingan meleset 7 jam. Jalur UniqueConstraintViolationException hanya terpicu saat balapan dua permintaan, jadi tidak diuji.

### TASK-14: Pemilih sesi dan status QR di halaman guru

- **Menyelesaikan temuan**: F-10, F-11, F-12, F-40, F-49, F-16, F-35, F-42, F-47 (halaman ini)
- **File yang diubah**: `resources/js/pages/teacher/class-view.tsx`
- **File baru (jika ada)**: `resources/js/components/teacher/session-picker.tsx`, `resources/js/components/teacher/session-qr-card.tsx`
- **Yang harus dilakukan**:
    1. `SessionPicker`: `<select>` berlabel "Sesi", opsi "Matematika – Kelas 7A, 14 Des 2026 08:00-10:00", dikelompokkan `<optgroup>` "Hari ini" dan "Sebelumnya". Tampil di tab QR dan Monitor.
    2. Empat keadaan `windowState`: sebelum `scan_opens_at` ("Scan dibuka dalam …"), `scan_opens_at` s/d `start_at` ("Scan sudah dibuka", aktif), berlangsung ("Sisa waktu …", aktif), berakhir ("Sesi berakhir").
    3. `SessionQrCard`: bila belum dibuka atau berakhir, ganti QR dengan pesan keadaan dan tombol "Buka Sesi Baru". Hapus tampilan TOKEN.
    4. Ganti kotak peringatan dengan: "QR ini berlaku selama sesi berlangsung, satu kali per siswa. Periksa status lokasi di Monitor untuk menemukan absen dari luar kelas."
    5. Tombol "Tutup Sesi" saat berlangsung dan "Batalkan Sesi" saat belum ada yang hadir. Keduanya lewat `ConfirmDialog` dan toast hasil.
    6. `loadSessions({ silent: true })` untuk tombol muat ulang: ikon berputar, konten tetap tampil.
    7. Pakai `PageHeader` dan `StandalonePage`; judul kartu `h2`; judul tab "Kelas & QR".
- **Jangan ubah**: `encodeAttendanceQr`, interval polling 5 detik.
- **Bergantung pada**: TASK-01, TASK-02, TASK-05, TASK-06, TASK-13
- **Kriteria selesai**:
    - [ ] Guru bisa berpindah ke sesi kemarin dan melihat monitornya. _(perlu dicek manual di browser)_
    - [ ] QR tidak tampil setelah sesi berakhir. _(perlu dicek manual di browser)_
    - [ ] QR tampil dan bertanda aktif 10 menit sebelum jam mulai. _(perlu dicek manual di browser)_
    - [ ] QR tidak hilang saat menekan muat ulang. _(perlu dicek manual di browser)_
- **Estimasi**: L
- **Catatan eksekusi**: Keempat kriteria sudah diimplementasikan tetapi hanya bisa dibuktikan di browser (tidak ada test runner frontend). Logika keadaan sesi ada di lib/session-window.ts. Pemilih sesi punya grup tambahan "Mendatang" untuk sesi bertanggal setelah hari ini. todayInSchool() dipindah ke lib/format.ts agar dipakai bersama Beranda. Filter "Bolos" dan daftar peserta dibiarkan untuk TASK-27.

### TASK-15: Status pengajuan izin dan pencegahan duplikat (server)

- **Menyelesaikan temuan**: F-14, F-48
- **File yang diubah**: `app/Http/Controllers/AttendanceRequestController.php`, `routes/web.php`, `resources/js/types/attendance.ts`, `tests/Feature/Attendance/AttendanceRequestTest.php`
- **File baru (jika ada)**: -
- **Yang harus dilakukan**:
    1. Di grup `role:STUDENT`, tambahkan `GET attendance/requests/me` → `mine()`, nama `attendance.requests.mine`. Kembalikan pengajuan milik pengguna yang login saja, terbaru dulu.
    2. Di `store()`, setelah pemeriksaan kelas, tolak dengan 422 key `session_id` bila: ada pengajuan `PENDING` atau `APPROVED` untuk sesi itu ("Anda sudah mengajukan izin untuk sesi ini."), atau ada `AttendanceRecord` berstatus HADIR/TERLAMBAT ("Anda sudah tercatat hadir di sesi ini.").
    3. `transform()`: tambahkan `subject_name`, `start_at`, `end_at`. Muat `session.schoolClass` dan `session.assignment.subject` di `index`, `mine`, `store`, `review`.
- **Jangan ubah**: route `attendance.requests.index`; jangan tambah unique index (pengajuan ulang setelah ditolak harus bisa).
- **Bergantung pada**: -
- **Kriteria selesai**:
    - [x] Test: pengajuan kedua saat yang pertama menunggu ditolak 422; setelah ditolak guru, diterima.
    - [x] Test: siswa hanya melihat pengajuannya sendiri di `mine`.
- **Estimasi**: M

### TASK-16: Form izin yang jelas dan daftar pengajuan saya

- **Menyelesaikan temuan**: F-14, F-15, F-16, F-30, F-42, F-47 (halaman ini)
- **File yang diubah**: `resources/js/pages/student/permission.tsx`
- **File baru (jika ada)**: `resources/js/components/student/my-requests-list.tsx`
- **Yang harus dilakukan**:
    1. Opsi sesi: "Senin, 14 Des 2026 · 08:00-10:00 · Matematika". Nilai awal kosong dengan opsi "Pilih sesi". Sembunyikan sesi yang statusnya bukan `TIDAK_HADIR` atau sudah punya pengajuan menunggu/disetujui.
    2. Pakai `FormField` untuk sesi dan alasan. Simpan error per field: `session_id` dan `reason`. Textarea diberi `maxLength={1000}`, penghitung karakter, dan ring fokus.
    3. Jenis izin: `<fieldset>` dengan `<legend>` "Jenis pengajuan", tombol ber-`aria-pressed`.
    4. Setelah terkirim, hapus redirect otomatis 1,2 detik. Tampilkan konfirmasi, tombol "Kembali ke Beranda", dan daftar pengajuan yang sudah diperbarui.
    5. `MyRequestsList` di bawah form: data `attendance.requests.mine`, isi mapel, waktu, jenis, `StatusBadge`. Empty state: "Belum ada pengajuan."
    6. `StandalonePage` + `PageHeader` dengan `title="Ajukan Izin"`, `eyebrow={user.name}`. Tombol kirim "Kirim Pengajuan". Catatan surat: "Serahkan surat izin atau surat dokter ke sekolah."
- **Jangan ubah**: payload `attendance.requests.store`.
- **Bergantung pada**: TASK-01, TASK-02, TASK-06, TASK-11, TASK-15
- **Kriteria selesai**:
    - [ ] Dengan sistem bermode gelap, teks pilihan sesi terbaca. _(perlu dicek manual di browser)_
    - [x] Dua sesi di hari yang sama bisa dibedakan.
    - [ ] Mengirim tanpa alasan memunculkan error di bawah field alasan dan pilihan sesi tetap tersimpan. _(perlu dicek manual di browser)_
    - [ ] Pengajuan baru langsung muncul berstatus "Menunggu". _(perlu dicek manual di browser)_
- **Estimasi**: L
- **Catatan eksekusi**: Kartu nama/email di atas form dihapus karena nama sudah ada di header. Daftar sesi dimuat ulang bila server menolak session_id.

### TASK-17: Halaman persetujuan izin

- **Menyelesaikan temuan**: F-16, F-22, F-23, F-38, F-42, F-48 (halaman ini)
- **File yang diubah**: `resources/js/pages/attendance/requests.tsx`, `app/Http/Controllers/AttendanceRequestController.php`, `tests/Feature/Attendance/AttendanceRequestTest.php`
- **File baru (jika ada)**: -
- **Yang harus dilakukan**:
    1. `index()` menambahkan `meta.counts` per status, dihitung dari query yang sudah dibatasi hak akses tetapi sebelum filter status. UI memakai angka itu dan memperbaruinya setelah peninjauan.
    2. Setujui dan Tolak membuka `ConfirmDialog` berisi nama, jenis, mapel, dan tanggal: "Keputusan ini tidak bisa diubah. Status kehadiran siswa akan menjadi Izin."
    3. Tampilkan `subject_name` dan jam sesi di baris keterangan.
    4. Ganti warna tetap: `text-gray-900` → `text-foreground`, `text-gray-700`/`text-gray-600` → `text-muted-foreground`, `#1E3A8A` → `brand`, `hover:bg-gray-50` → `hover:bg-accent`. Tombol filter diberi `aria-pressed`.
    5. Tambahkan `AttendanceRequestsPage.layout = { breadcrumbs: [...] }` mengikuti pola `pages/settings/profile.tsx:98-105`.
    6. Empty state tab Menunggu: "Tidak ada pengajuan yang perlu ditinjau." Hapus " - SiAbsen" dari `Head`.
- **Jangan ubah**: `AttendanceService::reviewRequest`.
- **Bergantung pada**: TASK-01, TASK-02, TASK-06, TASK-15
- **Kriteria selesai**:
    - [x] Di tab Menunggu, angka Disetujui/Ditolak sesuai jumlah sebenarnya.
    - [ ] Di mode gelap, nama siswa terbaca jelas. _(perlu dicek manual di browser)_
    - [ ] Satu ketukan pada "Tolak" belum mengubah data. _(perlu dicek manual di browser)_
- **Estimasi**: M
- **Catatan eksekusi**: Teks dialog menyesuaikan keputusan: untuk persetujuan menyebut jenis yang diajukan (Izin/Sakit), untuk penolakan "Status kehadiran siswa tidak berubah", karena kalimat pada rencana hanya benar untuk persetujuan Izin.

### TASK-18: Pagination dan periode default rekap (server)

- **Menyelesaikan temuan**: F-19, F-26 (bagian server)
- **File yang diubah**: `app/Services/ReportService.php`, `app/Http/Controllers/AttendanceReportController.php`, `resources/js/types/reports.ts`, `tests/Feature/Reports/AttendanceReportTest.php`
- **File baru (jika ada)**: -
- **Yang harus dilakukan**:
    1. `data()` menerima `page` (`nullable|integer|min:1`), memotong `rows` 50 per halaman, dan menambahkan `meta: { page, per_page, last_page, total }`. `summary` tetap dihitung dari **seluruh** baris.
    2. `index()`: bila URL tidak memuat filter tanggal sama sekali, isi `date_from` dengan 30 hari lalu dan `date_to` hari ini (zona `attendance.timezone`).
    3. `filtersFromRequest()` mengembalikan `''`, bukan `null`.
    4. Urutkan terbaru dulu di layar. Beri parameter pada `sessionsQuery` agar urutan CSV tetap menaik.
- **Jangan ubah**: isi dan kolom CSV; ekspor tetap memuat semua baris sesuai filter. Pemotongan dilakukan di memori, jangan menulis ulang query.
- **Bergantung pada**: -
- **Kriteria selesai**:
    - [x] Test: 60 baris menghasilkan 50 di halaman 1, 10 di halaman 2, dan `summary.total` 60 di keduanya.
    - [x] Test ekspor lama lulus tanpa perubahan.
- **Estimasi**: M
- **Catatan eksekusi**: meta diletakkan sejajar dengan data (seperti meta.counts di pengajuan izin). Nomor halaman yang melewati halaman terakhir dijepit ke halaman terakhir.

### TASK-19: UI rekap yang cepat dan bisa dipulihkan

- **Menyelesaikan temuan**: F-19, F-25, F-26, F-38, F-16, F-42 (halaman ini)
- **File yang diubah**: `resources/js/pages/reports/index.tsx`
- **File baru (jika ada)**: `resources/js/components/pagination.tsx`
- **Yang harus dilakukan**:
    1. `loadReport` mengabaikan respons usang memakai nomor urut di `ref`. Tunda 300 ms setelah perubahan filter. Saat memuat ulang, pertahankan tabel lama dengan `opacity-60`.
    2. Simpan filter dan halaman ke URL memakai `window.history.replaceState(window.history.state, '', url)`. Bila itu mengganggu riwayat Inertia, gunakan `router.replace` milik Inertia. Filter berubah → kembali ke halaman 1.
    3. Bila `date_to < date_from`: jangan kirim request, tampilkan "Tanggal akhir harus sama dengan atau setelah tanggal awal." di bawah field "Sampai", dan nonaktifkan Ekspor. Untuk 422 lain, tampilkan `firstError()`.
    4. Tombol "Atur Ulang Filter", tombol "Coba lagi" pada error, dan Ekspor nonaktif saat tidak ada data.
    5. `Pagination`: "Sebelumnya", "Berikutnya", "Halaman X dari Y".
    6. Empty state: "Tidak ada data untuk filter ini. Coba perluas rentang tanggal."
    7. Pakai helper TASK-02, token `brand`, breadcrumbs, dan hapus " - SiAbsen" dari `Head`.
- **Jangan ubah**: urutan filter bertingkat dan aturan reset di `updateFilter`.
- **Bergantung pada**: TASK-01, TASK-02, TASK-05, TASK-18
- **Kriteria selesai**:
    - [ ] Refresh halaman mempertahankan filter dan halaman. _(perlu dicek manual di browser)_
    - [ ] Rentang tanggal terbalik menampilkan pesan spesifik di dekat field. _(perlu dicek manual di browser)_
    - [ ] Mengganti filter cepat berturut-turut selalu berakhir dengan data filter terakhir. _(perlu dicek manual di browser)_
- **Estimasi**: L
- **Catatan eksekusi**: Langsung memakai router.replace (client-side visit) alih-alih history.replaceState, supaya URL dan props filter di riwayat Inertia tetap selaras; perlu dibuktikan di browser. "Atur Ulang Filter" memuat ulang halaman rekap sehingga kembali ke periode 30 hari.

### TASK-20: Fondasi area admin dan CRUD mata pelajaran

- **Menyelesaikan temuan**: F-01
- **File yang diubah**: `routes/web.php` (tambah `require`), `resources/js/components/app-sidebar.tsx`
- **File baru (jika ada)**: `routes/admin.php`, `app/Http/Controllers/Admin/SubjectController.php`, `app/Http/Requests/Admin/SubjectRequest.php`, `resources/js/pages/admin/subjects.tsx`, `tests/Feature/Admin/SubjectTest.php`
- **Yang harus dilakukan**:
    1. `routes/admin.php`: grup `['auth', 'verified', 'role:ADMIN']`, prefix `admin`, nama `admin.`. `EnsureRole` sudah meloloskan admin dan menolak role lain.
    2. Controller berbasis Inertia seperti `ProfileController`: `index` merender daftar terpaginasi 20 dengan pencarian `q`; `store`/`update`/`destroy` mengembalikan `back()` plus `Inertia::flash('toast', ...)`.
    3. `destroy`: bila masih dipakai `teacher_assignments`, jangan hapus; kirim toast error "Mata pelajaran masih dipakai N penugasan."
    4. Halaman: tabel, pencarian, tombol "Tambah Mata Pelajaran", form dalam `Dialog` memakai `<Form>` Inertia dan `FormField`, hapus lewat `ConfirmDialog`, breadcrumb, empty state dengan tombol tambah.
    5. Sidebar admin: grup `NavMain` kedua berlabel "Kelola Data", dimulai dengan "Mata Pelajaran".
    6. Halaman ini menjadi **contoh pola** bagi TASK-21 s/d TASK-25.
- **Jangan ubah**: skema tabel; endpoint JSON yang ada.
- **Bergantung pada**: TASK-03, TASK-04, TASK-06, TASK-07, TASK-19 (komponen `Pagination`)
- **Kriteria selesai**:
    - [x] Guru dan siswa menerima 403 di semua route `admin.*` (ada test).
    - [ ] Nama duplikat menampilkan error di bawah field dan isian tetap ada. _(perlu dicek manual di browser)_
    - [x] Menghapus mapel yang dipakai menampilkan alasan, bukan 500.
- **Estimasi**: L
- **Catatan eksekusi**: Halaman melewati batas (setelah menghapus baris terakhir) dialihkan ke halaman terakhir. Tipe paginator ada di types/admin.ts untuk dipakai TASK-21 s/d 25.

### TASK-21: Kelola pengguna (server)

- **Menyelesaikan temuan**: F-01
- **File yang diubah**: `routes/admin.php`
- **File baru (jika ada)**: `app/Http/Controllers/Admin/UserController.php`, `app/Http/Requests/Admin/UserRequest.php`, `tests/Feature/Admin/UserTest.php`
- **Yang harus dilakukan**:
    1. `index` (20 per halaman, filter `q` pada nama/email/NIS dan `role`), `store`, `update`, `destroy`, serta `PUT admin/users/{user}/password` bernama `admin.users.password`.
    2. Validasi: `name`, `email` unik, `role` dari `UserRole`, `phone`, `birth_date`; untuk STUDENT wajib `student_number` (unik) dan `education_level_id`. Pakai trait `ProfileValidationRules` dan `PasswordValidationRules`.
    3. `store`/`update` dalam `DB::transaction`, sekaligus membuat `StudentProfile` atau `TeacherProfile`. Role tidak bisa diubah setelah akun dibuat.
    4. `destroy`: tolak penghapusan diri sendiri, admin terakhir, dan pengguna yang punya `classStudents`, `teacherAssignments`, `attendanceRecords`, atau sesi. Sertakan alasannya di toast.
- **Jangan ubah**: `ProfileController`, Fortify.
- **Bergantung pada**: TASK-20
- **Kriteria selesai**:
    - [x] Test: membuat siswa menghasilkan `users` dan `student_profiles`; kegagalan salah satunya membatalkan keduanya.
    - [x] Test: pengguna bisa login dengan kata sandi hasil reset admin.
    - [x] Test: admin terakhir tidak bisa dihapus.
- **Estimasi**: M
- **Catatan eksekusi**: Penghapusan juga ditolak untuk pengguna yang punya catatan kehadiran atau pernah membuka sesi (semua foreign key restrict ke users). Reset kata sandi sekaligus mengganti remember_token. Halaman admin/users/index dan form dibuat di TASK-22.

### TASK-22: Kelola pengguna (UI)

- **Menyelesaikan temuan**: F-01
- **File yang diubah**: `resources/js/components/app-sidebar.tsx`
- **File baru (jika ada)**: `resources/js/pages/admin/users/index.tsx`, `resources/js/pages/admin/users/form.tsx`, `resources/js/components/admin/reset-password-dialog.tsx`
- **Yang harus dilakukan**:
    1. Daftar: pencarian, filter role, kolom nama/email/peran/NIS. Di bawah `md`, tampil sebagai kartu.
    2. Form buat/ubah di halaman sendiri; field NIS dan jenjang muncul hanya untuk peran Siswa. Input memakai `type="email"`, `type="tel"`, `type="date"`.
    3. `ResetPasswordDialog` memakai `PasswordInput`, menampilkan syarat kata sandi, dan toast "Kata sandi [nama] sudah diganti. Sampaikan langsung kepada pengguna."
    4. Tambahkan "Pengguna" sebagai item pertama grup "Kelola Data".
- **Jangan ubah**: controller dari TASK-21, kecuali menambah prop yang kurang.
- **Bergantung pada**: TASK-21
- **Kriteria selesai**:
    - [ ] Admin bisa mencari siswa berdasarkan NIS dan mereset kata sandinya dalam maksimal 4 ketukan. _(perlu dicek manual di browser)_
    - [ ] Saat validasi gagal, semua isian selain kata sandi tetap ada. _(perlu dicek manual di browser)_
    - [ ] Tidak ada scroll horizontal halaman pada lebar 360px. _(perlu dicek manual di browser)_
- **Estimasi**: L
- **Catatan eksekusi**: Controller TASK-21 ditambah create/edit (merender halaman form), route keduanya, dan prop passwordHint yang diturunkan dari Password::defaults().

### TASK-23: Kelola jenjang dan kelas

- **Menyelesaikan temuan**: F-01
- **File yang diubah**: `routes/admin.php`, `resources/js/components/app-sidebar.tsx`
- **File baru (jika ada)**: `app/Http/Controllers/Admin/SchoolClassController.php`, `app/Http/Controllers/Admin/EducationLevelController.php`, `app/Http/Requests/Admin/SchoolClassRequest.php`, `resources/js/pages/admin/classes/index.tsx`, `tests/Feature/Admin/SchoolClassTest.php`
- **Yang harus dilakukan**:
    1. Kelas: nama (unik per jenjang), jenjang, lokasi opsional (`latitude`, `longitude`, `radius_meters`). Lintang dan bujur harus diisi keduanya atau tidak sama sekali.
    2. Lokasi: tombol "Gunakan lokasi saya sekarang" (hook `useGeolocation`) dan petunjuk "Kosongkan untuk memakai lokasi sekolah."
    3. Daftar menampilkan jumlah siswa aktif (`withCount`), filter jenjang, dan pencarian.
    4. Jenjang dikelola lewat dialog di halaman yang sama (validasi inline di controller).
    5. Hapus ditolak dengan alasan bila masih punya siswa, penugasan, atau sesi.
- **Jangan ubah**: `GeofenceService`.
- **Bergantung pada**: TASK-20
- **Kriteria selesai**:
    - [x] Nama kelas sama di jenjang berbeda diterima; di jenjang sama ditolak dengan pesan di field nama.
    - [x] Menghapus kelas berisi siswa tidak menghasilkan 500.
- **Estimasi**: L

### TASK-24: Penempatan siswa ke kelas

- **Menyelesaikan temuan**: F-01
- **File yang diubah**: `routes/admin.php`, `resources/js/pages/admin/classes/index.tsx` (tautan ke detail)
- **File baru (jika ada)**: `app/Http/Controllers/Admin/ClassStudentController.php`, `resources/js/pages/admin/classes/show.tsx`, `tests/Feature/Admin/ClassStudentTest.php`
- **Yang harus dilakukan**:
    1. Halaman detail kelas: daftar siswa aktif, pencarian siswa, tambah beberapa siswa sekaligus, dan field tahun ajaran (format `2026/2027`).
    2. Bila siswa masih aktif di kelas lain pada tahun ajaran itu, tampilkan konfirmasi "Pindahkan dari Kelas 7A?". Pemindahan menonaktifkan baris lama dan membuat baris baru dalam satu transaksi.
    3. "Keluarkan dari kelas" mengisi `is_active = false`, bukan menghapus baris, agar riwayat tetap ada.
- **Jangan ubah**: index unik di migration.
- **Bergantung pada**: TASK-21, TASK-23
- **Kriteria selesai**:
    - [x] Siswa yang baru ditempatkan bisa langsung scan di kelas itu.
    - [x] Test: pemindahan menyisakan tepat satu penempatan aktif per tahun ajaran.
- **Estimasi**: L
- **Catatan eksekusi**: Baris lama tanpa tahun ajaran dianggap berlaku untuk tahun mana pun. Penempatan aktif di tahun ajaran lain tidak diubah (sesuai rencana), sehingga saat kenaikan kelas admin perlu mengeluarkan siswa dari kelas tahun lalu. Daftar kandidat dibatasi 20 hasil; pilihan bertahan antar pencarian.

### TASK-25: Penugasan guru dan lokasi sekolah

- **Menyelesaikan temuan**: F-01
- **File yang diubah**: `routes/admin.php`, `resources/js/components/app-sidebar.tsx`
- **File baru (jika ada)**: `app/Http/Controllers/Admin/TeacherAssignmentController.php`, `app/Http/Controllers/Admin/SchoolSettingController.php`, `resources/js/pages/admin/assignments.tsx`, `resources/js/pages/admin/school.tsx`, `tests/Feature/Admin/AssignmentAndSchoolTest.php`
- **Yang harus dilakukan**:
    1. Penugasan: pilih guru, mapel, kelas. Kombinasi aktif yang sama ditolak dengan pesan di form. Aksi "Nonaktifkan"/"Aktifkan", bukan hapus.
    2. Daftar punya filter guru dan kelas. Nama menu "Penugasan Mengajar", bukan "Jadwal", karena tabel belum menyimpan hari dan jam (lihat Bagian 5).
    3. Sekolah: satu form nama, lintang, bujur, radius; `updateOrCreate` pada baris pertama. Tombol "Gunakan lokasi saya sekarang" dan tautan "Lihat di peta".
- **Jangan ubah**: skema `teacher_assignments` dan `school_settings`.
- **Bergantung pada**: TASK-21, TASK-23
- **Kriteria selesai**:
    - [x] Penugasan baru langsung muncul di pilihan "Buka Sesi" guru tersebut.
    - [x] Penugasan yang dinonaktifkan hilang dari pilihan, tetapi sesi lamanya tetap ada di rekap.
    - [x] Perubahan radius sekolah dipakai pada scan berikutnya untuk kelas tanpa lokasi sendiri.
- **Estimasi**: L
- **Catatan eksekusi**: Penugasan yang dinonaktifkan hilang dari daftar pilihan; server belum menolak pembukaan sesi lewat permintaan langsung untuk penugasan nonaktif (di luar lingkup task).

### Fase 2: Sedang

### TASK-26: Hitungan status yang adil di rekap dan monitor

- **Menyelesaikan temuan**: F-28, F-29
- **File yang diubah**: `app/Services/ReportService.php`, `app/Services/AttendanceService.php`, `tests/Feature/Reports/AttendanceReportTest.php`, `tests/Feature/Attendance/AttendanceRequestTest.php`
- **File baru (jika ada)**: -
- **Yang harus dilakukan**:
    1. `ReportService::rows()`: lewati siswa tanpa record bila `session->end_at` masih di masa depan. Siswa yang sudah absen tetap dihitung.
    2. `transformRow()`, `sessionSummary()`, dan `studentHistory()`: kembalikan `scanned_at = null` bila status Izin atau Sakit. Kolom database tidak diubah karena wajib diisi.
- **Jangan ubah**: rumus `persentase_kehadiran`; isi tabel.
- **Bergantung pada**: TASK-11, TASK-18
- **Kriteria selesai**:
    - [x] Test: sesi yang sedang berlangsung tidak menambah `tidak_hadir`; setelah berakhir, menambah.
    - [x] Baris Izin menampilkan "-" di kolom Waktu, juga di CSV.
- **Estimasi**: M
- **Catatan eksekusi**: AttendanceRecord::attendedAt() dipakai ketiga tempat. Kolom "Waktu Absen" di CSV kini berisi "-" untuk baris tanpa waktu (termasuk Tidak Hadir), sesuai kriteria; kolom lain tidak berubah.

### TASK-27: Form buka sesi dan monitor guru

- **Menyelesaikan temuan**: F-24, F-28, F-30, F-36, F-39
- **File yang diubah**: `resources/js/pages/teacher/class-view.tsx`
- **File baru (jika ada)**: `resources/js/components/teacher/create-session-form.tsx`, `resources/js/components/teacher/participant-list.tsx`
- **Yang harus dilakukan**:
    1. `CreateSessionForm` dalam `Dialog`: `FormField` untuk mapel, mulai, selesai. Mapel tanpa pilihan otomatis kecuali hanya ada satu. Waktu dihitung saat form dibuka. Error per field (`assignment_id`, `start_at`, `end_at`).
    2. Tanpa penugasan: ganti form dengan "Anda belum punya penugasan mengajar. Hubungi admin sekolah."
    3. `ParticipantList`: filter "Bolos" menjadi "Belum Absen" selama sesi berjalan dan "Tidak Hadir" setelah berakhir. Pakai `StatusBadge`. Ikon di luar radius diberi teks "Di luar radius, ±X m".
    4. Polling: simpan waktu pembaruan terakhir. Setelah 2 kegagalan beruntun tampilkan "Data belum diperbarui sejak 08:12. Mencoba lagi..."; bila `isAuthError`, hentikan polling dan tampilkan tautan "Masuk kembali".
    5. Istilah "murid" menjadi "siswa"; `text-gray-400` → `text-gray-600`; teks 10px → `text-xs`.
- **Jangan ubah**: payload `attendance.sessions.store`.
- **Bergantung pada**: TASK-06, TASK-14
- **Kriteria selesai**:
    - [ ] Waktu selesai sebelum mulai memunculkan error di bawah field "Selesai". _(perlu dicek manual di browser)_
    - [ ] Saat jaringan diputus, peringatan muncul dalam ±10 detik. _(perlu dicek manual di browser)_
    - [x] Kata "Bolos" tidak ada lagi di UI.
- **Estimasi**: L
- **Catatan eksekusi**: Label statistik "Belum Hadir" di tab QR ikut menjadi "Belum Absen"/"Tidak Hadir". Keadaan polling disimpan per sesi; saat login berakhir polling berhenti dan "Muat ulang" tetap bisa mencoba lagi.

### TASK-28: Halaman riwayat kehadiran siswa

- **Menyelesaikan temuan**: F-27
- **File yang diubah**: `routes/web.php`, `resources/js/pages/dashboard.tsx`, `resources/js/components/app-sidebar.tsx`
- **File baru (jika ada)**: `resources/js/pages/student/history.tsx`
- **Yang harus dilakukan**:
    1. Route `Route::inertia('student/history', 'student/history')->name('student.history')` di grup `role:STUDENT`.
    2. Data dari `attendance.me`. Ringkasan jumlah per status, filter bulan, dan daftar (mapel, kelas, tanggal, jam, `StatusBadge`). Tampilkan 20 item dengan tombol "Tampilkan lebih banyak".
    3. Loading, error dengan "Coba lagi", dan empty state "Belum ada riwayat kehadiran."
    4. Tautan "Riwayat Kehadiran" di dashboard siswa dan sidebar siswa.
- **Jangan ubah**: endpoint `attendance.me`.
- **Bergantung pada**: TASK-02, TASK-07, TASK-11, TASK-12
- **Kriteria selesai**:
    - [ ] Siswa bisa melihat sesi ke-6 dan lebih lama. _(perlu dicek manual di browser)_
    - [ ] Sesi yang masih berjalan bertanda "Belum Absen", bukan "Tidak Hadir". _(perlu dicek manual di browser)_
- **Estimasi**: M
- **Catatan eksekusi**: Ringkasan tidak menghitung sesi yang belum berakhir sebagai Tidak Hadir.

### TASK-29: Halaman login

- **Menyelesaikan temuan**: F-30, F-32, F-33, F-34, F-35, F-36, F-42, F-43 (halaman ini)
- **File yang diubah**: `resources/js/pages/auth/login.tsx`, `routes/web.php`, `tests/Feature/ExampleTest.php`
- **File baru (jika ada)**: -
- **Yang harus dilakukan**:
    1. `/` mengarahkan pengguna masuk ke `dashboard`, dan tamu tetap melihat `auth/login`. Pertahankan nama route `home`. Tambahkan test untuk keduanya.
    2. Splash hanya sekali per sesi browser (`sessionStorage`), maksimal 800 ms, dan dilewati bila `prefers-reduced-motion`.
    3. `FormField` + `PasswordInput`, dengan `name`, `autoComplete="username"`/`"current-password"`, dan `autoFocus` pada email.
    4. Teks: "Selamat datang di SiAbsen", placeholder `nama@sekolah.sch.id`, tombol "Masuk" / "Memproses...". Label huruf biasa: "Email sekolah", "Kata sandi".
    5. Modal lupa sandi memakai `Dialog`: judul "Lupa kata sandi?", isi "Hubungi Tata Usaha (TU) atau admin sekolah untuk mengatur ulang kata sandi Anda.", tombol "Mengerti".
    6. `StandalonePage`; error `text-rose-600`; teks kaki `text-gray-600`.
- **Jangan ubah**: alur Fortify, `remember: true`, dan tata letak dua kolom di desktop.
- **Bergantung pada**: TASK-01, TASK-03, TASK-06
- **Kriteria selesai**:
    - [x] Pengguna masuk yang membuka `/` tiba di dashboard.
    - [ ] Login gagal: email tetap terisi dan error ada di bawah field email. _(perlu dicek manual di browser)_
    - [ ] Pengelola kata sandi browser menawarkan isi otomatis. _(perlu dicek manual di browser)_
- **Estimasi**: M
- **Catatan eksekusi**: Splash memakai useSyncExternalStore agar aman bila halaman dirender di server. Rute / mengirim status sesi ke halaman login.

### TASK-30: Settings berbahasa Indonesia

- **Menyelesaikan temuan**: F-31
- **File yang diubah**: `resources/js/layouts/settings/layout.tsx`, `resources/js/pages/settings/profile.tsx`, `resources/js/pages/settings/security.tsx`, `resources/js/pages/settings/appearance.tsx`, `resources/js/components/appearance-tabs.tsx`, `resources/js/components/user-menu-content.tsx`
- **File baru (jika ada)**: -
- **Yang harus dilakukan**:
    1. Istilah: Settings → Pengaturan, Profile → Profil, Security → Keamanan, Appearance → Tampilan, Save → Simpan, Log out → Keluar, Light/Dark/System → Terang/Gelap/Ikuti sistem. Terjemahkan juga breadcrumb, `Head`, deskripsi, label, placeholder, dan `aria-label`.
    2. Tampilkan syarat kata sandi sebagai `hint` di bawah "Kata sandi baru", diturunkan dari prop `passwordRules` yang sudah dikirim (contoh: "Minimal 12 karakter, berisi huruf besar, huruf kecil, angka, dan simbol."). Bila kosong, tampilkan "Minimal 8 karakter."
    3. Tombol tampilan diberi `type="button"` dan `aria-pressed`.
- **Jangan ubah**: nama route, atribut `data-test`.
- **Bergantung pada**: TASK-03, TASK-06, TASK-10
- **Kriteria selesai**:
    - [ ] Tidak ada teks Inggris di ketiga halaman, menu pengguna, dan toast-nya. _(perlu dicek manual di browser)_
    - [ ] Syarat kata sandi terlihat sebelum form dikirim. _(perlu dicek manual di browser)_
- **Estimasi**: M
- **Catatan eksekusi**: Kalimat syarat kata sandi ada di lib/password-rules.ts. Toast profil dan kata sandi sudah diterjemahkan lewat lang/id.json. Teks sr-only tombol sidebar berasal dari components/ui sehingga tidak diubah.

### TASK-31: Rekap dan pencarian di layar kecil

- **Menyelesaikan temuan**: F-16, F-37, F-38, F-42
- **File yang diubah**: `resources/js/pages/reports/index.tsx`, `resources/js/pages/reports/search.tsx`
- **File baru (jika ada)**: `resources/js/components/reports/report-row-card.tsx`
- **Yang harus dilakukan**:
    1. Di bawah `md`, tampilkan baris rekap sebagai kartu: nama dan status di atas, lalu kelas, mapel, tanggal, waktu, lokasi. Tabel `hidden md:block`.
    2. Di bawah `md`, filter dilipat dalam `components/ui/collapsible.tsx` dengan tombol "Filter (n aktif)".
    3. Tautan peta: `aria-label="Lihat lokasi [nama] di peta"`, area sentuh minimal 44px di kartu.
    4. `search.tsx`: token `brand`, breadcrumbs (Rekap Absensi → Pencarian), hapus " - SiAbsen", tambah kotak pencarian nama (endpoint `academic.search` sudah mendukung `q`), dan tampilkan error saat gagal memuat (kini `catch` mengosongkan daftar).
- **Jangan ubah**: struktur data `ReportRow`.
- **Bergantung pada**: TASK-19
- **Kriteria selesai**:
    - [ ] Pada lebar 360px, nama dan status terlihat tanpa menggeser. _(perlu dicek manual di browser)_
    - [ ] Pencarian "Siswa 1" memfilter daftar siswa di kelas terpilih. _(perlu dicek manual di browser)_
- **Estimasi**: M
- **Catatan eksekusi**: Kartu rekap, badge, dan tautan lokasi ada di components/reports/report-row-card.tsx. Di luar daftar file task: AcademicSearchController memakai whereLike agar pencarian nama tidak peka huruf besar/kecil di PostgreSQL. Periode (dari/sampai) dihitung sebagai satu filter aktif.

### Fase 3: Rendah / polish

### TASK-32: Sidebar mobile menutup setelah navigasi

- **Menyelesaikan temuan**: F-51
- **File yang diubah**: `resources/js/components/nav-main.tsx`
- **File baru (jika ada)**: -
- **Yang harus dilakukan**: Verifikasi dulu di lebar < 768px. Bila sheet tetap terbuka, panggil `setOpenMobile(false)` dari `useSidebar()` pada `onClick` tautan. Bila sudah menutup sendiri, tutup task tanpa perubahan.
- **Jangan ubah**: `components/ui/sidebar.tsx`.
- **Bergantung pada**: TASK-07
- **Kriteria selesai**:
    - [ ] Di HP, mengetuk menu menutup sidebar dan menampilkan halaman tujuan. _(perlu dicek manual di browser)_
- **Estimasi**: S
- **Catatan eksekusi**: Tidak diverifikasi di browser. Layout persisten membuat state sheet bertahan, jadi setOpenMobile(false) dipasang di nav-main.tsx dan, di luar daftar file task, pada tautan Pengaturan di menu pengguna (nav-user.tsx, user-menu-content.tsx).

### TASK-33: Buang sisa template dan sapuan konsistensi akhir

- **Menyelesaikan temuan**: F-42, F-44, F-50
- **File yang diubah**: `resources/js/app.tsx` (hapus `case 'welcome'`), lalu halaman yang masih lolos dari grep di bawah
- **File baru (jika ada)**: -
- **Yang harus dilakukan**:
    1. Pastikan tidak diimpor, lalu hapus `pages/welcome.tsx`, `components/app-header.tsx`, `components/nav-footer.tsx`, `layouts/app/app-header-layout.tsx`, `layouts/auth-layout.tsx`, `layouts/auth/`.
    2. Jalankan `grep -rnE "#1E3A8A|#254BA0| - SiAbsen|text-gray-400" resources/js/pages resources/js/components`. Ganti sisanya dengan token `brand`/`brand-surface`, helper TASK-02, atau kelas berkontras cukup.
    3. Hapus fungsi format/status lokal yang sudah digantikan helper.
- **Jangan ubah**: `components/ui/`.
- **Bergantung pada**: semua task Fase 1 dan 2
- **Kriteria selesai**:
    - [x] Grep di atas kosong, kecuali pemakaian dekoratif yang disengaja.
    - [x] `npm run build` dan `npm run types:check` lulus.
- **Estimasi**: M

---

- **Catatan eksekusi**: Grep sudah kosong sejak task sebelumnya. formatMonth dipindah dari history.tsx ke lib/format.ts dan tipe AuthLayoutProps yang yatim dihapus. Warna dekoratif di dashboard.tsx dan scanner.tsx dibiarkan. alert-error.tsx, text-link.tsx, dan hooks/use-clipboard.ts juga tidak diimpor, tetapi tidak ada dalam daftar task sehingga tidak dihapus.

## 4. Konvensi untuk pelaksana

Diambil dari pola yang sudah ada di project. Item bertanda _(baru)_ dibuat di Fase 0.

**Bahasa dan istilah**

- Bahasa UI: **Indonesia**, sapaan "Anda". Nama route, class, variabel, dan kolom database berbahasa Inggris.
- Gunakan satu istilah: Siswa (bukan murid), Guru, Mata Pelajaran, Kelas, Sesi, Rekap Absensi, Izin, Hapus, Simpan, Batal, Ubah, Masuk, Keluar, Kata sandi, Beranda.
- Label status: Hadir, Terlambat, Izin, Sakit, Tidak Hadir (`app/Enums/AttendanceStatus.php`), ditambah "Belum Absen" selama sesi belum berakhir.
- Tombol memakai kata kerja spesifik ("Buka Sesi", "Kirim Pengajuan"), bukan "OK" atau "Submit".

**Komponen yang dipakai ulang**

- Tombol: `Button` dari `@/components/ui/button`. Halaman mobile memakai tombol besar `rounded-xl py-4 font-semibold`.
- Form: `Label`, `Input`, `InputError`, `PasswordInput`, dan `FormField` _(baru)_.
- Dialog: `@/components/ui/dialog`; konfirmasi lewat `ConfirmDialog` _(baru)_. Jangan membuat overlay `fixed inset-0` sendiri.
- Halaman mobile tanpa sidebar: `StandalonePage` + `PageHeader` _(baru)_. Halaman ber-sidebar memakai `AppLayout` otomatis dari `app.tsx`.
- Ikon: `lucide-react`. Tombol berisi ikon saja wajib punya `aria-label`.
- Jangan mengedit `resources/js/components/ui/` (hasil generate shadcn, dikecualikan dari lint).

**Penamaan dan struktur**

- File: kebab-case (`page-header.tsx`). Komponen: PascalCase, default export untuk halaman.
- Halaman Inertia: `resources/js/pages/<area>/<nama>.tsx`. Controller pengaturan ada di namespace `Settings`; admin mengikuti dengan `Admin`.
- URL selalu dari Wayfinder (`@/routes/...`, `@/actions/...`), bukan string manual.
- Breadcrumb: `Halaman.layout = { breadcrumbs: [...] }`.
- `<Head title="Rekap Absensi" />` tanpa " - SiAbsen".

**Warna, tipografi, spacing**

- Brand `#1E3A8A` → `brand`; kartu biru `#254BA0` → `brand-surface`.
- Status: emerald, amber, sky, violet, rose dengan pola `bg-*-100 text-*-700`.
- Halaman ber-sidebar memakai token (`bg-card`, `text-muted-foreground`, `border`) agar mode gelap berfungsi.
- Radius: kartu `rounded-xl`, kartu besar `rounded-2xl`, badge `rounded-md`, filter `rounded-full`.
- Spacing: halaman `p-4 md:p-6`, antarblok `gap-6`, dalam kartu `p-4`, halaman mobile `px-5`.
- Teks minimum `text-xs`. Target sentuh di HP minimal 44px (`size-11`). Kontras teks minimal 4,5:1.

**Feedback**

- Aksi lewat Inertia: `Inertia::flash('toast', ['type' => 'success', 'message' => '...'])`, ditampilkan otomatis oleh `useFlashToast`.
- Aksi lewat `apiRequest`: `toast.success()`/`toast.error()` dari `sonner`.
- Error validasi tampil di bawah field, bukan di toast.
- Setiap pemuatan data punya empat keadaan: memuat, gagal (dengan "Coba lagi"), kosong (dengan arahan), berisi.
- Nonaktifkan tombol selama proses dan ubah teksnya ("Menyimpan...").

**Backend**

- Endpoint domain absensi mengembalikan JSON `{ data: ... }`. Halaman pengaturan dan admin memakai Inertia + redirect.
- Aturan domain berada di `app/Services`. Penolakan aturan memakai `ValidationException::withMessages`.
- Setiap perubahan perilaku server disertai test Pest.

---

## 5. Di luar cakupan

| Hal                                                | Alasan                                                                                                                                                                                                   |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Jadwal pelajaran per hari dan jam**              | `teacher_assignments` hanya menyimpan guru, kelas, dan mapel. Jadwal mingguan butuh tabel baru dan keputusan produk: apakah sesi dibuka otomatis dari jadwal. TASK-25 mengelola penugasannya lebih dulu. |
| **Izin sebelum sesi dibuka (F-41)**                | `attendance_requests.session_id` wajib diisi. Pengajuan per tanggal bergantung pada keputusan jadwal di atas. Temuan ini sengaja belum punya task.                                                       |
| **QR yang berganti otomatis**                      | Cara efektif mencegah berbagi foto QR, tetapi mengubah protokol scan. TASK-14 hanya meluruskan klaim yang salah di UI.                                                                                   |
| **Unggah surat izin**                              | Kolom `evidence_path` ada tetapi belum dipakai. Perlu keputusan penyimpanan, batas ukuran, dan privasi dokumen kesehatan.                                                                                |
| **Guru mencatat atau mengoreksi kehadiran manual** | Berguna saat HP siswa bermasalah, tetapi butuh aturan audit siapa mengubah apa. Disarankan sebagai fitur berikutnya.                                                                                     |
| **Menonaktifkan akun**                             | Tabel `users` tidak punya kolom status. Untuk saat ini admin hanya bisa menghapus akun tanpa data terkait.                                                                                               |
| **Impor siswa dari Excel/CSV**                     | Penting untuk sekolah besar, tetapi sebaiknya menyusul setelah TASK-21 s/d TASK-24 stabil.                                                                                                               |
| **Monitor lewat WebSocket**                        | Polling 5 detik cukup untuk skala sekarang; tidak perlu infrastruktur tambahan.                                                                                                                          |
| **Menulis ulang agregasi rekap di SQL**            | Pagination dan periode default sudah mengurangi dampak bagi pengguna. Kerjakan bila rentang 30 hari masih terasa lambat.                                                                                 |
| **Mode gelap penuh di halaman mobile**             | Desainnya memang terang. TASK-01 menjaganya tetap terbaca tanpa merancang ulang.                                                                                                                         |

---

## 6. Catatan eksekusi

### Status per 14 Desember 2026

| Task           | Status                                         |
| -------------- | ---------------------------------------------- |
| TASK-01 s/d 33 | Selesai, satu commit per task di `ux-overhaul` |
| Laporan akhir  | [ux-final-report.md](ux-final-report.md)       |
| Task BLOCKED   | Tidak ada                                      |

Hasil pengecekan terakhir (setelah TASK-33): Pint lulus, `types:check` lulus, `npm run check`
lulus, build lulus, `php artisan test` 136 lulus dan 8 dilewati (SQLite dan PostgreSQL 17),
PHPStan 1 error.

Error PHPStan itu hilang di `cd89638` (seeder ditulis ulang). Setelah commit tersebut: PHPStan
tanpa error dan `php artisan test` di SQLite 136 lulus, 8 dilewati.

Kriteria yang masih kosong di atas dan bertanda _(perlu dicek manual di browser)_ belum diuji di
browser. Daftarnya ada di laporan akhir.

### Baseline sebelum perubahan

- `php artisan test`: 5 gagal karena manifest Vite belum ada. Setelah build: 62 lulus, 8 dilewati.
- `npm run types:check` dan Pint lulus. `npm run check` gagal hanya karena format 5 berkas
  non-kode.
- PHPStan: 1 error di `database/seeders/DatabaseSeeder.php:25` (`nullsafe.neverNull`). Error ini
  sudah ada sejak sebelum pekerjaan UX dan baru hilang di `cd89638`.

### Penyiapan

- `compose.yaml` mendapat service `dev` (profile `dev`, source di-mount) karena host tidak punya
  PHP maupun Node.
- `CLAUDE.md` dan `.claude/settings.json` ada di mesin lokal tetapi diabaikan git.
- `vp fmt` memformat ulang `compose.yaml`, `compose.dev.yaml`, `README.md`, dan dokumen ini.
- `.env` lokal hanya diubah pada baris `APP_LOCALE=id` (TASK-03).

### Penyimpangan dan hal yang perlu diketahui

Rincian per task ada di baris "Catatan eksekusi" masing-masing.

- Service `app` memakai image produksi, jadi perubahan baru terlihat setelah
  `docker compose up -d --build`.
- Test per task dijalankan di SQLite; PostgreSQL hanya dicek sekali di akhir.
- Project belum punya test runner frontend.
- Teks pemindai menyuruh siswa minta guru mencatat kehadiran (mengikuti rencana), padahal fitur
  catat manual belum ada.
- TASK-13: waktu sesi dikonversi ke zona waktu aplikasi.
- TASK-14: ada kelompok tambahan "Mendatang".
- TASK-24: penempatan kelas tahun ajaran sebelumnya tetap aktif; admin harus mengeluarkannya saat
  kenaikan kelas.
- TASK-25: server belum menolak pembukaan sesi untuk penugasan nonaktif lewat permintaan langsung.
- TASK-26: kolom Waktu Absen di CSV berisi "-" bila tidak ada waktu.
- Dua error PHPStan yang muncul dari TASK-04 dan TASK-12 sudah diperbaiki setelah TASK-31.
