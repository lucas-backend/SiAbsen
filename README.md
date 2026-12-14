# SiAbsen

SiAbsen adalah aplikasi absensi sekolah berbasis web. Aplikasi ini mengelola data akademik (jenjang, kelas, mata pelajaran, siswa, guru) dan mencatat kehadiran siswa melalui sesi absensi.

## Teknologi

- **Backend:** Laravel 13 (PHP 8.3+), Eloquent, Laravel Fortify (autentikasi), Inertia.js 3
- **Frontend:** React 19, TypeScript, Tailwind CSS 4, Vite (vite-plus)
- **Database:** PostgreSQL (runtime), SQLite in-memory (test)
- **Testing & Quality:** Pest/PHPUnit, PHPStan (Larastan), Pint, ESLint/Prettier (via `vp check`)

## Setup dengan Docker

Docker adalah cara setup untuk pengembangan maupun menjalankan aplikasi. PHP, Composer, Node.js, dan PostgreSQL **tidak perlu** dipasang di komputer; semuanya berjalan di dalam container.

Yang perlu dipasang:

- **Git**
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (Windows/macOS), atau Docker Engine beserta Compose v2 (Linux)

### Mulai cepat

```bash
git clone https://github.com/lucas-backend/SiAbsen
cd SiAbsen

# 1. Build image dan jalankan aplikasi + database
docker compose up -d --build --wait

# 2. Isi data contoh (cukup sekali)
docker compose run --rm --build seed
```

Buka `http://localhost:8000`, lalu masuk dengan salah satu [akun default](#akun-default-hasil-seeding), misalnya `admin@siabsen.com` / `password`.

Build pertama memakan waktu beberapa menit. Migrasi database dijalankan otomatis setiap container aplikasi dinyalakan, dan application key dibuat sendiri pada saat pertama kali.

Langkah 2 diperlukan karena aplikasi tidak menyediakan pendaftaran akun: tanpa seeding, belum ada akun untuk login. Bila dijalankan lagi pada database yang sudah berisi akun, seeding dilewati. Untuk mengulang dari kosong: `docker compose down -v`, lalu jalankan kedua langkah di atas.

### Akun default (hasil seeding)

Semua akun memakai password `password`. Semua nama adalah rekaan.

| Peran | Jumlah | Contoh email                                                 |
| ----- | ------ | ------------------------------------------------------------ |
| Admin | 1      | `admin@siabsen.com`                                          |
| Guru  | 22     | `bambang.sutrisno@siabsen.com`, `dewi.anggraini@siabsen.com` |
| Siswa | 242    | `bagas.maulana@siabsen.com`, `angel.kurniawan@siabsen.com`   |

Email guru dan siswa lain mengikuti pola `nama.depan.belakang@siabsen.com`; admin dapat melihat daftarnya di menu pengguna.

### Isi stack

| Service | Keterangan                                                    |
| ------- | ------------------------------------------------------------- |
| `app`   | Laravel + aset React hasil build, dilayani FrankenPHP (Caddy) |
| `db`    | PostgreSQL 17, hanya bisa diakses dari dalam jaringan Docker  |
| `seed`  | Container sekali jalan untuk mengisi data contoh              |

Data disimpan di volume Docker (database, application key, dan sertifikat HTTPS), sehingga tetap ada setelah container dimatikan.

### Konfigurasi

Semua nilai punya default. Untuk mengubahnya, tambahkan baris berikut ke file `.env` di root proyek (buat jika belum ada):

```dotenv
DOCKER_PORT=8000
DOCKER_HTTPS_PORT=8443
# DOCKER_HTTPS_HOST=192.168.1.10   (IP komputer, untuk akses dari HP)
DOCKER_APP_URL=http://localhost:8000
DOCKER_DB_PASSWORD=siabsen
DOCKER_TIMEZONE=Asia/Jakarta
# DOCKER_APP_KEY=base64:...   (opsional; jika kosong dibuat otomatis)
```

Terapkan dengan `docker compose up -d --wait`. Variabel tanpa awalan `DOCKER_` (mis. `DB_*`, `APP_*`) tidak dipakai oleh Docker, dan file `.env` tidak wajib ada.

`DOCKER_DB_PASSWORD` hanya berlaku saat database pertama kali dibuat. Tentukan sebelum menjalankan stack, terutama bila server bisa diakses orang lain.

### Scan QR dan lokasi dari HP

Browser hanya mengizinkan kamera dan GPS pada `localhost` atau halaman **HTTPS**. Karena itu, `http://192.168.x.x:8000` tidak bisa dipakai untuk memindai dari HP.

1. Cari IP komputer (`ipconfig` di Windows, `ip a` di Linux). HP dan komputer harus berada di jaringan yang sama.
2. Tambahkan ke `.env`, ganti dengan IP Anda:

    ```dotenv
    DOCKER_HTTPS_HOST=192.168.1.10
    ```

3. Jalankan `docker compose up -d --wait`.
4. Di HP, buka `https://192.168.1.10:8443` (tanpa `:8443` bila `DOCKER_HTTPS_PORT=443`). Jangan pakai `localhost` di HP, karena itu menunjuk ke HP itu sendiri. IP komputer bisa berubah saat pindah jaringan; perbarui nilainya bila itu terjadi.

Sertifikatnya ditandatangani sendiri, sehingga browser akan menampilkan peringatan. Pilih **Lanjutan → Lanjutkan ke situs**. Bila kamera masih ditolak (umumnya di iPhone), pasang sertifikat root di HP:

```bash
docker compose cp app:/data/caddy/pki/authorities/local/root.crt ./siabsen-root.crt
```

Jika halaman tidak terbuka dari HP, izinkan Docker pada Windows Firewall.

Untuk server sungguhan, gunakan domain dengan sertifikat resmi.

### Catatan keamanan

- Stack berjalan dengan `APP_ENV=production`. Kata sandi baru yang diubah lewat Settings wajib minimal 12 karakter berisi huruf besar-kecil, angka, dan simbol.
- Akun hasil seeding memakai password `password`. Ganti sebelum dipakai di luar komputer sendiri.

## Pengembangan

Source di folder proyek di-_mount_ ke service `dev`. Di sanalah artisan, Composer, NPM, test, dan pemeriksaan kode dijalankan. Container ini tidak ikut menyala pada `docker compose up` biasa.

```bash
# Nyalakan container pengembangan (tambahkan --build setelah Dockerfile berubah)
docker compose up -d dev

# Build aset. Lakukan sebelum test: test feature membaca public/build/manifest.json
docker compose exec dev npm run build

docker compose exec dev php artisan test
```

Service `dev` tidak membutuhkan database: test memakai SQLite in-memory (lihat `phpunit.xml`).

| Keperluan                       | Perintah                                                               |
| ------------------------------- | ---------------------------------------------------------------------- |
| Artisan (mis. `make:migration`) | `docker compose exec dev php artisan <perintah>`                       |
| Composer                        | `docker compose exec dev composer <perintah>`                          |
| NPM                             | `docker compose exec dev npm <perintah>`                               |
| Test                            | `docker compose exec dev php artisan test`                             |
| Format PHP (Pint)               | `docker compose exec dev composer lint`                                |
| Analisis statis PHP (PHPStan)   | `docker compose exec dev vendor/bin/phpstan analyse --memory-limit=1G` |
| Lint & format frontend          | `docker compose exec dev npm run check`                                |
| Perbaiki format frontend        | `docker compose exec dev npm run check:fix`                            |
| Type-check TypeScript           | `docker compose exec dev npm run types:check`                          |
| Generate Wayfinder              | `docker compose exec dev php artisan wayfinder:generate --with-form`   |

`vendor` dan `node_modules` milik service `dev` disimpan di volume Docker, bukan di folder proyek. Setelah `composer.lock` atau `package-lock.json` berubah (mis. sehabis `git pull`), perbarui isinya:

```bash
docker compose exec dev composer install
docker compose exec dev npm ci
```

### Melihat perubahan di browser

Service `app` memakai salinan kode di dalam image, tanpa hot reload. Build ulang untuk melihat perubahan; migrasi baru ikut dijalankan saat container menyala:

```bash
docker compose -f compose.yaml -f compose.dev.yaml up -d --build --wait
```

`compose.dev.yaml` menjalankan aplikasi dengan `APP_ENV=local` dan melewati verifikasi lokasi, sehingga scan siswa selalu dianggap `SESUAI`. Bypass hanya berlaku saat `APP_ENV=local`, dan catatan absensi yang sudah tersimpan tidak berubah. Untuk mematikannya, jalankan `docker compose up -d --wait`. Jangan pakai override ini di server sekolah.

## Perintah Docker

| Perintah                                  | Keterangan                               |
| ----------------------------------------- | ---------------------------------------- |
| `docker compose up -d --wait`             | Menyalakan aplikasi                      |
| `docker compose up -d --build --wait`     | Build ulang setelah kode berubah         |
| `docker compose logs -f app`              | Melihat log                              |
| `docker compose exec app php artisan ...` | Menjalankan perintah artisan             |
| `docker compose exec db psql -U siabsen`  | Masuk ke database                        |
| `docker compose down`                     | Mematikan (data tetap tersimpan)         |
| `docker compose down -v`                  | Mematikan dan **menghapus seluruh data** |
| `docker compose --profile dev down`       | Mematikan termasuk container `dev`       |

Backup database:

```bash
docker compose exec db pg_dump -U siabsen -f /tmp/backup.sql siabsen
docker compose cp db:/tmp/backup.sql ./backup.sql
```

## Manajemen akun & kata sandi

- Pendaftaran mandiri (registrasi publik) **tidak tersedia**. Seluruh akun dibuat oleh admin sekolah melalui proses seeding atau pengelolaan internal.
- Pemulihan kata sandi **tidak melalui email**. Pada halaman login, tombol "Lupa kata sandi?" menampilkan instruksi untuk menghubungi TU/admin. Reset kata sandi dilakukan oleh admin.
- Pengguna yang sudah masuk dapat mengubah kata sandinya sendiri melalui **Settings → Security**.

## Struktur proyek

```
app/               Kode aplikasi (Actions, Http, Models, Providers)
bootstrap/         Bootstrap Laravel
config/            Konfigurasi aplikasi
database/          Migration, factory, dan seeder
resources/js/      Sumber frontend React + TypeScript
resources/css/     Sumber CSS Tailwind
routes/            Definisi route (web, settings, console)
tests/             Test Unit dan Feature
.docs/             Dokumentasi database
```

## Dokumentasi tambahan

- [`.docs/DATABASE.md`](.docs/DATABASE.md) - spesifikasi skema PostgreSQL, aturan integritas absensi, dan konvensi database.
- [`.docs/QUERY.sql`](.docs/QUERY.sql) - DDL transaksional untuk 10 tabel domain (referensi integrasi PostgreSQL).
- [`docs/akun-testing.md`](docs/akun-testing.md) - akun per skenario dan alur uji manual.
