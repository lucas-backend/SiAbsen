# Akun testing SiAbsen

Akun dari data seeding untuk lingkungan lokal. Semua nama rekaan. **Jangan dipakai di server sekolah.**

- Alamat: <http://localhost> (port mengikuti `DOCKER_PORT`; bawaannya <http://localhost:8000>)
- Kata sandi semua akun: `password`

Angka pada tabel skenario adalah keadaan saat seeding, 14 Desember 2026. Angkanya berubah setelah aplikasi dipakai untuk uji coba.

## Mulai cepat

| Peran | Email                          | Nama                                    |
| ----- | ------------------------------ | --------------------------------------- |
| Admin | `admin@siabsen.com`            | Ratna Kusumawardani                     |
| Guru  | `bambang.sutrisno@siabsen.com` | Bambang Sutrisno, S.Pd. (Matematika SD) |
| Siswa | `made.saputra@siabsen.com`     | Made Saputra (Kelas 4A)                 |

## Akun per skenario

### Guru

| Untuk menguji                  | Email                           | Keadaan                                     |
| ------------------------------ | ------------------------------- | ------------------------------------------- |
| Meninjau izin/sakit            | `yulianto.prabowo@siabsen.com`  | 5 pengajuan menunggu                        |
| Meninjau izin/sakit (cadangan) | `ahmad.fauzan@siabsen.com`      | 4 pengajuan menunggu                        |
| Guru yang baru menggantikan    | `ratih.puspitasari@siabsen.com` | Seni Budaya, 4 pengajuan menunggu           |
| Guru yang sudah digantikan     | `sugeng.riyadi@siabsen.com`     | Hanya riwayat lama, tidak bisa membuka sesi |

### Siswa

| Untuk menguji            | Email                         | Kelas    | Keadaan                     |
| ------------------------ | ----------------------------- | -------- | --------------------------- |
| Kehadiran penuh          | `made.saputra@siabsen.com`    | 4A       | Hadir 61 dari 61 sesi       |
| Sering terlambat         | `ayu.puspita@siabsen.com`     | 7B       | Terlambat 23 dari 61 sesi   |
| Sering alpa              | `najwa.purnama@siabsen.com`   | 9A       | Tidak hadir 17 dari 62 sesi |
| Pengajuan masih menunggu | `nadia.santika@siabsen.com`   | 10 IPS 1 | 2 pengajuan menunggu        |
| Pengajuan ditolak        | `amanda.prasetyo@siabsen.com` | 5B       | 2 pengajuan ditolak         |

## Alur uji

### Izin dan sakit

1. Masuk sebagai siswa, buka `/student/permission`, lalu ajukan izin untuk sesi yang tidak dihadiri.
2. Masuk sebagai guru mata pelajaran sesi tersebut, buka `/attendance/requests/review`, lalu setujui atau tolak.
3. Periksa hasilnya di `/student/history` (siswa) atau `/reports` (guru).

### Absensi dengan QR

Pemindaian hanya lewat kamera, jadi siapkan dua perangkat: komputer untuk guru dan HP untuk siswa. Kamera dan lokasi di HP butuh HTTPS; atur `DOCKER_HTTPS_HOST` seperti dijelaskan di [README](../README.md).

1. Titik lokasi data seeding adalah titik dummy. Agar hasilnya "Sesuai", masuk sebagai admin, buka `/admin/classes`, lalu ubah lokasi Kelas 4A ke posisi Anda. Tanpa langkah ini absensi tetap tercatat, tetapi "Di Luar Radius".
2. Masuk sebagai `bambang.sutrisno@siabsen.com`, buka `/teacher/class`, lalu buka sesi untuk Kelas 4A.
3. Di HP, masuk sebagai `made.saputra@siabsen.com`, buka `/student/scan`, lalu pindai QR di layar guru.

Pemindaian dibuka 15 menit sebelum sesi mulai. Lewat dari 15 menit setelah mulai, statusnya "Terlambat".

### Pengelolaan data (admin)

| Menu                          | Alamat               |
| ----------------------------- | -------------------- |
| Pengguna dan reset kata sandi | `/admin/users`       |
| Kelas dan penempatan siswa    | `/admin/classes`     |
| Mata pelajaran                | `/admin/subjects`    |
| Penugasan guru                | `/admin/assignments` |
| Lokasi sekolah                | `/admin/school`      |
| Rekap dan ekspor CSV          | `/reports`           |

## Daftar akun

### Admin

| Nama                | Email               |
| ------------------- | ------------------- |
| Ratna Kusumawardani | `admin@siabsen.com` |

### Guru (22)

| Nama                      | Email                           | Mata pelajaran              | Kelas                                                     |
| ------------------------- | ------------------------------- | --------------------------- | --------------------------------------------------------- |
| Bambang Sutrisno, S.Pd.   | `bambang.sutrisno@siabsen.com`  | Matematika                  | 4A, 5A, 5B, 6A                                            |
| Dewi Anggraini, S.Pd.     | `dewi.anggraini@siabsen.com`    | Matematika                  | 7A, 7B, 8A, 9A                                            |
| Hendra Wijaya, M.Pd.      | `hendra.wijaya@siabsen.com`     | Matematika                  | 10 IPS 1, 10 MIPA 1, 11 MIPA 1, 12 MIPA 1                 |
| Sri Wahyuni, S.Pd.        | `sri.wahyuni@siabsen.com`       | Bahasa Indonesia            | 4A, 5A, 5B, 6A                                            |
| Agus Setiawan, S.Pd.      | `agus.setiawan@siabsen.com`     | Bahasa Indonesia            | 10 IPS 1, 10 MIPA 1, 11 MIPA 1, 12 MIPA 1, 7A, 7B, 8A, 9A |
| Maria Christina, S.S.     | `maria.christina@siabsen.com`   | Bahasa Inggris              | 4A, 5A, 5B, 6A, 7A, 7B, 8A, 9A                            |
| Rizal Fahlevi, M.Pd.      | `rizal.fahlevi@siabsen.com`     | Bahasa Inggris              | 10 IPS 1, 10 MIPA 1, 11 MIPA 1, 12 MIPA 1                 |
| Nur Hidayah, S.Pd.        | `nur.hidayah@siabsen.com`       | IPA                         | 4A, 5A, 5B, 6A, 7A, 7B, 8A, 9A                            |
| Yulianto Prabowo, S.Pd.   | `yulianto.prabowo@siabsen.com`  | IPS                         | 4A, 5A, 5B, 6A, 7A, 7B, 8A, 9A                            |
| Ahmad Fauzan, S.Ag.       | `ahmad.fauzan@siabsen.com`      | Pendidikan Agama            | 4A, 5A, 5B, 6A, 7A, 7B, 8A, 9A                            |
| Laila Rahmawati, S.Ag.    | `laila.rahmawati@siabsen.com`   | Pendidikan Agama            | 10 IPS 1, 10 MIPA 1, 11 MIPA 1, 12 MIPA 1                 |
| Teguh Santoso, S.H.       | `teguh.santoso@siabsen.com`     | PPKn                        | 4A, 5A, 5B, 6A, 7A, 7B, 8A, 9A                            |
| Dimas Ardiansyah, S.Or.   | `dimas.ardiansyah@siabsen.com`  | PJOK                        | 4A, 5A, 5B, 6A, 7A, 7B, 8A, 9A                            |
| Yohanes Kurniawan, S.Pd.  | `yohanes.kurniawan@siabsen.com` | PJOK                        | 10 IPS 1, 10 MIPA 1, 11 MIPA 1, 12 MIPA 1                 |
| Ratih Puspitasari, S.Sn.  | `ratih.puspitasari@siabsen.com` | Seni Budaya                 | 4A, 5A, 5B, 6A, 7A, 7B, 8A, 9A                            |
| Fajar Nugroho, S.Kom.     | `fajar.nugroho@siabsen.com`     | Informatika                 | 10 IPS 1, 10 MIPA 1, 11 MIPA 1, 12 MIPA 1, 7A, 7B, 8A, 9A |
| Indah Permatasari, M.Si.  | `indah.permatasari@siabsen.com` | Fisika                      | 10 MIPA 1, 11 MIPA 1, 12 MIPA 1                           |
| Wahyu Hidayat, S.Si.      | `wahyu.hidayat@siabsen.com`     | Kimia                       | 10 MIPA 1, 11 MIPA 1, 12 MIPA 1                           |
| Fitriani Siregar, S.Pd.   | `fitriani.siregar@siabsen.com`  | Biologi                     | 10 MIPA 1, 11 MIPA 1, 12 MIPA 1                           |
| Ketut Adnyana, S.E.       | `ketut.adnyana@siabsen.com`     | Ekonomi, Geografi           | 10 IPS 1                                                  |
| Melati Kusumadewi, S.Sos. | `melati.kusumadewi@siabsen.com` | Sejarah, Sosiologi          | 10 IPS 1, 10 MIPA 1, 11 MIPA 1, 12 MIPA 1                 |
| Sugeng Riyadi, S.Pd.      | `sugeng.riyadi@siabsen.com`     | (tidak ada penugasan aktif) | -                                                         |

### Siswa (242)

#### Kelas 4A (20)

| Nama              | Email                           | NIS        |
| ----------------- | ------------------------------- | ---------- |
| Arkan Anjani      | `arkan.anjani@siabsen.com`      | 0155744422 |
| Arkan Kurniawan   | `arkan.kurniawan@siabsen.com`   | 0153763910 |
| Bintang Saputra   | `bintang.saputra@siabsen.com`   | 0150783604 |
| Bunga Siregar     | `bunga.siregar@siabsen.com`     | 0150169700 |
| Citra Saputra     | `citra.saputra@siabsen.com`     | 0165142164 |
| Clarissa Nasution | `clarissa.nasution@siabsen.com` | 0156886179 |
| Clarissa Ramadhan | `clarissa.ramadhan@siabsen.com` | 0168609574 |
| Danu Oktaviani    | `danu.oktaviani@siabsen.com`    | 0151190086 |
| Dinda Nasution    | `dinda.nasution@siabsen.com`    | 0150606875 |
| Dinda Safitri     | `dinda.safitri@siabsen.com`     | 0158896090 |
| Evan Hutapea      | `evan.hutapea@siabsen.com`      | 0157000928 |
| Fadila Santika    | `fadila.santika@siabsen.com`    | 0152048591 |
| Farah Prasetyo    | `farah.prasetyo@siabsen.com`    | 0160787452 |
| Fauzi Aryanto     | `fauzi.aryanto@siabsen.com`     | 0166928176 |
| Ilham Oktaviani   | `ilham.oktaviani@siabsen.com`   | 0161582811 |
| Made Saputra      | `made.saputra@siabsen.com`      | 0151816421 |
| Rahma Aryanto     | `rahma.aryanto@siabsen.com`     | 0169867166 |
| Rahma Rahayu      | `rahma.rahayu@siabsen.com`      | 0163760616 |
| Vino Simanjuntak  | `vino.simanjuntak@siabsen.com`  | 0165179979 |
| Zaki Nugraha      | `zaki.nugraha@siabsen.com`      | 0153989291 |

#### Kelas 5A (21)

| Nama             | Email                          | NIS        |
| ---------------- | ------------------------------ | ---------- |
| Aditya Damayanti | `aditya.damayanti@siabsen.com` | 0151022968 |
| Azzahra Suryani  | `azzahra.suryani@siabsen.com`  | 0140934613 |
| Danu Simanjuntak | `danu.simanjuntak@siabsen.com` | 0149822857 |
| Evan Setiadi     | `evan.setiadi@siabsen.com`     | 0143433693 |
| Evan Wijayanti   | `evan.wijayanti@siabsen.com`   | 0155360574 |
| Ghea Firmansyah  | `ghea.firmansyah@siabsen.com`  | 0156744107 |
| Ghea Mahardika   | `ghea.mahardika@siabsen.com`   | 0155162387 |
| Gilang Gunawan   | `gilang.gunawan@siabsen.com`   | 0146105358 |
| Iqbal Maulana    | `iqbal.maulana@siabsen.com`    | 0144215622 |
| Kevin Hidayat    | `kevin.hidayat@siabsen.com`    | 0143794098 |
| Khansa Puspita   | `khansa.puspita@siabsen.com`   | 0143891039 |
| Nabila Utami     | `nabila.utami@siabsen.com`     | 0158072362 |
| Nadia Saputra    | `nadia.saputra@siabsen.com`    | 0149523653 |
| Rafa Pratama     | `rafa.pratama@siabsen.com`     | 0149001850 |
| Rafa Siregar     | `rafa.siregar@siabsen.com`     | 0158652398 |
| Rahma Utami      | `rahma.utami@siabsen.com`      | 0140570346 |
| Syifa Aryanto    | `syifa.aryanto@siabsen.com`    | 0140559098 |
| Syifa Firmansyah | `syifa.firmansyah@siabsen.com` | 0154783598 |
| Syifa Maulana    | `syifa.maulana@siabsen.com`    | 0150008775 |
| Zaki Firmansyah  | `zaki.firmansyah@siabsen.com`  | 0150206685 |
| Zidan Damayanti  | `zidan.damayanti@siabsen.com`  | 0143395640 |

#### Kelas 5B (19)

| Nama              | Email                           | NIS        |
| ----------------- | ------------------------------- | ---------- |
| Adelia Pratama    | `adelia.pratama@siabsen.com`    | 0144215587 |
| Aditya Wibowo     | `aditya.wibowo@siabsen.com`     | 0158514246 |
| Alif Permana      | `alif.permana@siabsen.com`      | 0148713592 |
| Amanda Prasetyo   | `amanda.prasetyo@siabsen.com`   | 0150694949 |
| Bagas Handayani   | `bagas.handayani@siabsen.com`   | 0148855853 |
| Dinda Puspita     | `dinda.puspita@siabsen.com`     | 0159402668 |
| Ghea Puspita      | `ghea.puspita@siabsen.com`      | 0152331508 |
| Iqbal Nasution    | `iqbal.nasution@siabsen.com`    | 0142977242 |
| Kevin Ramadhan    | `kevin.ramadhan@siabsen.com`    | 0141926666 |
| Khansa Kusuma     | `khansa.kusuma@siabsen.com`     | 0152369251 |
| Kirana Iskandar   | `kirana.iskandar@siabsen.com`   | 0147052592 |
| Krisna Purnama    | `krisna.purnama@siabsen.com`    | 0147973493 |
| Luthfi Pratama    | `luthfi.pratama@siabsen.com`    | 0158494101 |
| Najwa Hidayat     | `najwa.hidayat@siabsen.com`     | 0141457556 |
| Najwa Rahayu      | `najwa.rahayu@siabsen.com`      | 0155435156 |
| Rangga Santika    | `rangga.santika@siabsen.com`    | 0154120781 |
| Salsabila Hidayat | `salsabila.hidayat@siabsen.com` | 0146459422 |
| Vino Utami        | `vino.utami@siabsen.com`        | 0143410944 |
| Zidan Prasetyo    | `zidan.prasetyo@siabsen.com`    | 0142681242 |

#### Kelas 6A (20)

| Nama              | Email                           | NIS        |
| ----------------- | ------------------------------- | ---------- |
| Aisyah Lestari    | `aisyah.lestari@siabsen.com`    | 0145354268 |
| Aisyah Maulana    | `aisyah.maulana@siabsen.com`    | 0138833465 |
| Amanda Permana    | `amanda.permana@siabsen.com`    | 0140281190 |
| Azzahra Kurniawan | `azzahra.kurniawan@siabsen.com` | 0148145551 |
| Bayu Damayanti    | `bayu.damayanti@siabsen.com`    | 0147988287 |
| Bintang Pangestu  | `bintang.pangestu@siabsen.com`  | 0137713402 |
| Cantika Handayani | `cantika.handayani@siabsen.com` | 0148923114 |
| Christian Hutapea | `christian.hutapea@siabsen.com` | 0136348011 |
| Evan Aryanto      | `evan.aryanto@siabsen.com`      | 0147508869 |
| Evan Maulana      | `evan.maulana@siabsen.com`      | 0134899547 |
| Galang Safitri    | `galang.safitri@siabsen.com`    | 0133616473 |
| Intan Anjani      | `intan.anjani@siabsen.com`      | 0139053918 |
| Intan Hidayat     | `intan.hidayat@siabsen.com`     | 0134068644 |
| Khansa Susanto    | `khansa.susanto@siabsen.com`    | 0130687880 |
| Krisna Firmansyah | `krisna.firmansyah@siabsen.com` | 0149145653 |
| Mutiara Kurniawan | `mutiara.kurniawan@siabsen.com` | 0144754173 |
| Nabila Handayani  | `nabila.handayani@siabsen.com`  | 0146929174 |
| Rafa Puspita      | `rafa.puspita@siabsen.com`      | 0146413750 |
| Rizky Mahardika   | `rizky.mahardika@siabsen.com`   | 0131545225 |
| Satria Anjani     | `satria.anjani@siabsen.com`     | 0148209115 |

#### Kelas 7A (22)

| Nama              | Email                           | NIS        |
| ----------------- | ------------------------------- | ---------- |
| Aditya Nugraha    | `aditya.nugraha@siabsen.com`    | 0123298697 |
| Amanda Wijayanti  | `amanda.wijayanti@siabsen.com`  | 0135117954 |
| Angel Prasetyo    | `angel.prasetyo@siabsen.com`    | 0127844634 |
| Arkan Lubis       | `arkan.lubis@siabsen.com`       | 0134454221 |
| Aulia Wibowo      | `aulia.wibowo@siabsen.com`      | 0123643136 |
| Ayu Kurniawan     | `ayu.kurniawan@siabsen.com`     | 0129951218 |
| Azzahra Puspita   | `azzahra.puspita@siabsen.com`   | 0136236248 |
| Bunga Wibowo      | `bunga.wibowo@siabsen.com`      | 0131838287 |
| Damar Setiadi     | `damar.setiadi@siabsen.com`     | 0121057699 |
| Danu Siregar      | `danu.siregar@siabsen.com`      | 0134012965 |
| Dinda Rahayu      | `dinda.rahayu@siabsen.com`      | 0139920580 |
| Evan Lestari      | `evan.lestari@siabsen.com`      | 0121476043 |
| Galang Firmansyah | `galang.firmansyah@siabsen.com` | 0137558160 |
| Galang Rahayu     | `galang.rahayu@siabsen.com`     | 0121474556 |
| Naila Handayani   | `naila.handayani@siabsen.com`   | 0137877685 |
| Naila Pangestu    | `naila.pangestu@siabsen.com`    | 0131656047 |
| Naufal Kusuma     | `naufal.kusuma@siabsen.com`     | 0132284832 |
| Rizky Nasution    | `rizky.nasution@siabsen.com`    | 0138928996 |
| Rizky Nugraha     | `rizky.nugraha@siabsen.com`     | 0131222687 |
| Salsabila Safitri | `salsabila.safitri@siabsen.com` | 0122341522 |
| Satria Rahayu     | `satria.rahayu@siabsen.com`     | 0138976419 |
| Zahra Gunawan     | `zahra.gunawan@siabsen.com`     | 0132484193 |

#### Kelas 7B (21)

| Nama                | Email                             | NIS        |
| ------------------- | --------------------------------- | ---------- |
| Arkan Prasetyo      | `arkan.prasetyo@siabsen.com`      | 0133658378 |
| Arya Suryani        | `arya.suryani@siabsen.com`        | 0135405133 |
| Arya Utami          | `arya.utami@siabsen.com`          | 0126733341 |
| Ayu Puspita         | `ayu.puspita@siabsen.com`         | 0137389136 |
| Christian Wijayanti | `christian.wijayanti@siabsen.com` | 0130632864 |
| Citra Nasution      | `citra.nasution@siabsen.com`      | 0139525190 |
| Citra Permana       | `citra.permana@siabsen.com`       | 0127614042 |
| Daffa Utami         | `daffa.utami@siabsen.com`         | 0134335771 |
| Elang Damayanti     | `elang.damayanti@siabsen.com`     | 0132286691 |
| Kevin Saputra       | `kevin.saputra@siabsen.com`       | 0128453222 |
| Larasati Febrianto  | `larasati.febrianto@siabsen.com`  | 0130370981 |
| Made Prasetyo       | `made.prasetyo@siabsen.com`       | 0131216293 |
| Nabil Handayani     | `nabil.handayani@siabsen.com`     | 0131419358 |
| Nabila Aryanto      | `nabila.aryanto@siabsen.com`      | 0129147322 |
| Nabila Firmansyah   | `nabila.firmansyah@siabsen.com`   | 0130153670 |
| Nadia Sitompul      | `nadia.sitompul@siabsen.com`      | 0132649177 |
| Naila Aryanto       | `naila.aryanto@siabsen.com`       | 0137604771 |
| Reza Febrianto      | `reza.febrianto@siabsen.com`      | 0133848177 |
| Salma Rahayu        | `salma.rahayu@siabsen.com`        | 0122724292 |
| Vino Rahayu         | `vino.rahayu@siabsen.com`         | 0136582087 |
| Zahra Oktaviani     | `zahra.oktaviani@siabsen.com`     | 0121316166 |

#### Kelas 8A (20)

| Nama               | Email                            | NIS        |
| ------------------ | -------------------------------- | ---------- |
| Aditya Santika     | `aditya.santika@siabsen.com`     | 0117769520 |
| Aulia Handayani    | `aulia.handayani@siabsen.com`    | 0128351782 |
| Bayu Ramadhan      | `bayu.ramadhan@siabsen.com`      | 0123359796 |
| Dinda Permana      | `dinda.permana@siabsen.com`      | 0121603980 |
| Elang Wibowo       | `elang.wibowo@siabsen.com`       | 0123214937 |
| Fauzi Pangestu     | `fauzi.pangestu@siabsen.com`     | 0126512636 |
| Ilham Mahardika    | `ilham.mahardika@siabsen.com`    | 0119023442 |
| Iqbal Prasetyo     | `iqbal.prasetyo@siabsen.com`     | 0117916979 |
| Keisha Nasution    | `keisha.nasution@siabsen.com`    | 0113046035 |
| Kirana Pangestu    | `kirana.pangestu@siabsen.com`    | 0125687000 |
| Larasati Kurniawan | `larasati.kurniawan@siabsen.com` | 0115080017 |
| Larasati Pratama   | `larasati.pratama@siabsen.com`   | 0127710399 |
| Maharani Handayani | `maharani.handayani@siabsen.com` | 0113230490 |
| Nabil Permana      | `nabil.permana@siabsen.com`      | 0123632189 |
| Putri Saputra      | `putri.saputra@siabsen.com`      | 0122538200 |
| Rizky Rahayu       | `rizky.rahayu@siabsen.com`       | 0122911835 |
| Tasya Nugraha      | `tasya.nugraha@siabsen.com`      | 0122263640 |
| Vino Permana       | `vino.permana@siabsen.com`       | 0126867178 |
| Yoga Puspita       | `yoga.puspita@siabsen.com`       | 0110450437 |
| Zahra Utami        | `zahra.utami@siabsen.com`        | 0116242907 |

#### Kelas 9A (20)

| Nama             | Email                          | NIS        |
| ---------------- | ------------------------------ | ---------- |
| Angel Kurniawan  | `angel.kurniawan@siabsen.com`  | 0106393266 |
| Angel Oktaviani  | `angel.oktaviani@siabsen.com`  | 0102981843 |
| Arya Hidayat     | `arya.hidayat@siabsen.com`     | 0104378511 |
| Aulia Ramadhan   | `aulia.ramadhan@siabsen.com`   | 0118822738 |
| Ayu Oktaviani    | `ayu.oktaviani@siabsen.com`    | 0116174808 |
| Bagas Maulana    | `bagas.maulana@siabsen.com`    | 0103699568 |
| Bintang Nasution | `bintang.nasution@siabsen.com` | 0106829390 |
| Clarissa Susanto | `clarissa.susanto@siabsen.com` | 0112181191 |
| Elang Pangestu   | `elang.pangestu@siabsen.com`   | 0115809947 |
| Evan Iskandar    | `evan.iskandar@siabsen.com`    | 0113973893 |
| Evan Permana     | `evan.permana@siabsen.com`     | 0114227460 |
| Intan Nasution   | `intan.nasution@siabsen.com`   | 0109110732 |
| Keisha Gunawan   | `keisha.gunawan@siabsen.com`   | 0103892755 |
| Larasati Setiadi | `larasati.setiadi@siabsen.com` | 0115356119 |
| Luthfi Puspita   | `luthfi.puspita@siabsen.com`   | 0109334839 |
| Najwa Purnama    | `najwa.purnama@siabsen.com`    | 0103440996 |
| Nayla Oktaviani  | `nayla.oktaviani@siabsen.com`  | 0108979314 |
| Rizky Wijayanti  | `rizky.wijayanti@siabsen.com`  | 0105745914 |
| Satria Santika   | `satria.santika@siabsen.com`   | 0100212333 |
| Satria Utami     | `satria.utami@siabsen.com`     | 0108812686 |

#### Kelas 10 MIPA 1 (22)

| Nama                 | Email                              | NIS        |
| -------------------- | ---------------------------------- | ---------- |
| Aisyah Saputra       | `aisyah.saputra@siabsen.com`       | 0105863999 |
| Anindya Handayani    | `anindya.handayani@siabsen.com`    | 0108319277 |
| Anindya Prasetyo     | `anindya.prasetyo@siabsen.com`     | 0092257155 |
| Arkan Wibowo         | `arkan.wibowo@siabsen.com`         | 0091869335 |
| Bintang Wijayanti    | `bintang.wijayanti@siabsen.com`    | 0105352122 |
| Christian Firmansyah | `christian.firmansyah@siabsen.com` | 0109387327 |
| Dafa Halim           | `dafa.halim@siabsen.com`           | 0102709801 |
| Evan Hidayat         | `evan.hidayat@siabsen.com`         | 0102225030 |
| Fadhil Suryani       | `fadhil.suryani@siabsen.com`       | 0109293048 |
| Fadila Sitompul      | `fadila.sitompul@siabsen.com`      | 0095720850 |
| Ghea Sitompul        | `ghea.sitompul@siabsen.com`        | 0104818497 |
| Gilang Maulana       | `gilang.maulana@siabsen.com`       | 0101774530 |
| Hana Iskandar        | `hana.iskandar@siabsen.com`        | 0106706067 |
| Hana Siregar         | `hana.siregar@siabsen.com`         | 0106631104 |
| Keisha Susanto       | `keisha.susanto@siabsen.com`       | 0106357527 |
| Nadia Simanjuntak    | `nadia.simanjuntak@siabsen.com`    | 0096830427 |
| Raihan Oktaviani     | `raihan.oktaviani@siabsen.com`     | 0093014146 |
| Raihan Suryani       | `raihan.suryani@siabsen.com`       | 0107480226 |
| Rizky Oktaviani      | `rizky.oktaviani@siabsen.com`      | 0095595376 |
| Shafira Maulana      | `shafira.maulana@siabsen.com`      | 0098435546 |
| Vania Aryanto        | `vania.aryanto@siabsen.com`        | 0107620247 |
| Yoga Hutapea         | `yoga.hutapea@siabsen.com`         | 0101379651 |

#### Kelas 10 IPS 1 (19)

| Nama            | Email                         | NIS        |
| --------------- | ----------------------------- | ---------- |
| Adelia Purnama  | `adelia.purnama@siabsen.com`  | 0108746387 |
| Aditya Utami    | `aditya.utami@siabsen.com`    | 0090799156 |
| Aisyah Iskandar | `aisyah.iskandar@siabsen.com` | 0095778909 |
| Angel Gunawan   | `angel.gunawan@siabsen.com`   | 0092083779 |
| Bagas Suryani   | `bagas.suryani@siabsen.com`   | 0095311796 |
| Bayu Siregar    | `bayu.siregar@siabsen.com`    | 0107668536 |
| Dafa Lubis      | `dafa.lubis@siabsen.com`      | 0107799448 |
| Fauzi Nugraha   | `fauzi.nugraha@siabsen.com`   | 0109645194 |
| Ghea Kusuma     | `ghea.kusuma@siabsen.com`     | 0094980979 |
| Hafiz Maulana   | `hafiz.maulana@siabsen.com`   | 0099140961 |
| Hana Firmansyah | `hana.firmansyah@siabsen.com` | 0097900529 |
| Hana Kurniawan  | `hana.kurniawan@siabsen.com`  | 0102885627 |
| Iqbal Nugraha   | `iqbal.nugraha@siabsen.com`   | 0099983823 |
| Krisna Iskandar | `krisna.iskandar@siabsen.com` | 0105405760 |
| Nadia Santika   | `nadia.santika@siabsen.com`   | 0095781950 |
| Nayla Handayani | `nayla.handayani@siabsen.com` | 0103261087 |
| Rizky Ramadhan  | `rizky.ramadhan@siabsen.com`  | 0104304644 |
| Salma Pangestu  | `salma.pangestu@siabsen.com`  | 0091803578 |
| Zidan Puspita   | `zidan.puspita@siabsen.com`   | 0095275892 |

#### Kelas 11 MIPA 1 (20)

| Nama               | Email                            | NIS        |
| ------------------ | -------------------------------- | ---------- |
| Aditya Rahayu      | `aditya.rahayu@siabsen.com`      | 0089500693 |
| Amanda Wibowo      | `amanda.wibowo@siabsen.com`      | 0086930772 |
| Andika Ramadhan    | `andika.ramadhan@siabsen.com`    | 0082607709 |
| Bunga Safitri      | `bunga.safitri@siabsen.com`      | 0097310379 |
| Cantika Susanto    | `cantika.susanto@siabsen.com`    | 0092741516 |
| Daffa Lestari      | `daffa.lestari@siabsen.com`      | 0086823633 |
| Daffa Wibowo       | `daffa.wibowo@siabsen.com`       | 0080605637 |
| Fadila Prasetyo    | `fadila.prasetyo@siabsen.com`    | 0094664284 |
| Ghea Nugraha       | `ghea.nugraha@siabsen.com`       | 0082202117 |
| Ghea Rahayu        | `ghea.rahayu@siabsen.com`        | 0099657206 |
| Hafiz Setiadi      | `hafiz.setiadi@siabsen.com`      | 0099714217 |
| Hafiz Sitompul     | `hafiz.sitompul@siabsen.com`     | 0097265451 |
| Krisna Simanjuntak | `krisna.simanjuntak@siabsen.com` | 0097493811 |
| Luthfi Kurniawan   | `luthfi.kurniawan@siabsen.com`   | 0098344708 |
| Najwa Siregar      | `najwa.siregar@siabsen.com`      | 0087434857 |
| Reza Utami         | `reza.utami@siabsen.com`         | 0097439040 |
| Salma Lestari      | `salma.lestari@siabsen.com`      | 0096374725 |
| Satria Oktaviani   | `satria.oktaviani@siabsen.com`   | 0086692254 |
| Shafira Purnama    | `shafira.purnama@siabsen.com`    | 0089644640 |
| Tasya Halim        | `tasya.halim@siabsen.com`        | 0088568824 |

#### Kelas 12 MIPA 1 (18)

| Nama               | Email                            | NIS        |
| ------------------ | -------------------------------- | ---------- |
| Aisyah Simanjuntak | `aisyah.simanjuntak@siabsen.com` | 0086232247 |
| Anindya Suryani    | `anindya.suryani@siabsen.com`    | 0087213824 |
| Bayu Maulana       | `bayu.maulana@siabsen.com`       | 0080162177 |
| Damar Ramadhan     | `damar.ramadhan@siabsen.com`     | 0076190612 |
| Fadhil Rahayu      | `fadhil.rahayu@siabsen.com`      | 0074665889 |
| Fadila Hutapea     | `fadila.hutapea@siabsen.com`     | 0073020243 |
| Fauzi Halim        | `fauzi.halim@siabsen.com`        | 0071955134 |
| Iqbal Lestari      | `iqbal.lestari@siabsen.com`      | 0089819380 |
| Khansa Rahayu      | `khansa.rahayu@siabsen.com`      | 0076091018 |
| Mahesa Gunawan     | `mahesa.gunawan@siabsen.com`     | 0088830105 |
| Mutiara Santika    | `mutiara.santika@siabsen.com`    | 0071116685 |
| Nayla Iskandar     | `nayla.iskandar@siabsen.com`     | 0084180919 |
| Nayla Wibowo       | `nayla.wibowo@siabsen.com`       | 0088493375 |
| Putri Iskandar     | `putri.iskandar@siabsen.com`     | 0071483939 |
| Raihan Halim       | `raihan.halim@siabsen.com`       | 0071547937 |
| Raihan Utami       | `raihan.utami@siabsen.com`       | 0088601476 |
| Satria Saputra     | `satria.saputra@siabsen.com`     | 0076838695 |
| Syifa Wibowo       | `syifa.wibowo@siabsen.com`       | 0079412629 |

## Memulihkan data

Perubahan selama uji coba bisa dibuang dengan mengulang dari database kosong. **Perintah ini menghapus seluruh data aplikasi.**

```sh
docker compose exec -T db dropdb -U siabsen --force siabsen
docker compose exec -T db createdb -U siabsen siabsen
docker compose exec -T app php artisan migrate --force
docker compose run --rm --build seed
```

Akun dan email yang dihasilkan sama, tetapi tanggal sesi mengikuti hari seeding dijalankan, sehingga angka pada tabel skenario bisa berbeda.
