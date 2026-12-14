# SiAbsen

SiAbsen adalah aplikasi absensi sekolah berbasis web. Aplikasi ini mengelola data akademik (jenjang, kelas, mata pelajaran, siswa, guru) dan mencatat kehadiran siswa melalui sesi absensi.

## Teknologi

- **Backend:** Laravel 13 (PHP 8.3+), Eloquent, Laravel Fortify (autentikasi), Inertia.js 3
- **Frontend:** React 19, TypeScript, Tailwind CSS 4, Vite (vite-plus)
- **Database:** PostgreSQL (runtime), SQLite in-memory (test)
- **Testing & Quality:** Pest/PHPUnit, PHPStan (Larastan), Pint, ESLint/Prettier (via `vp check`)

## Menjalankan dengan Docker

Cara ini tidak memerlukan PHP, Composer, Node.js, maupun PostgreSQL di komputer. Cukup [Docker Desktop](https://www.docker.com/products/docker-desktop/) (Windows/macOS) atau Docker Engine beserta Compose v2 (Linux).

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

Terapkan dengan `docker compose up -d --wait`. Variabel `.env` lain (`DB_*`, `APP_*`) milik setup lokal dan tidak dipakai oleh Docker.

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

### Bypass verifikasi lokasi (development)

Agar scan siswa selalu dianggap `SESUAI` tanpa memeriksa lokasi:

```bash
docker compose -f compose.yaml -f compose.dev.yaml up -d --build --wait
```

Untuk mematikannya, jalankan `docker compose up -d --wait`. Pada setup lokal tanpa Docker, isi `ATTENDANCE_BYPASS_LOCATION=true` di `.env`. Bypass hanya berlaku saat `APP_ENV=local`. Catatan absensi yang sudah tersimpan tidak berubah.

### Perintah Docker

| Perintah                                  | Keterangan                               |
| ----------------------------------------- | ---------------------------------------- |
| `docker compose up -d --wait`             | Menyalakan aplikasi                      |
| `docker compose up -d --build --wait`     | Build ulang setelah kode berubah         |
| `docker compose logs -f app`              | Melihat log                              |
| `docker compose exec app php artisan ...` | Menjalankan perintah artisan             |
| `docker compose exec db psql -U siabsen`  | Masuk ke database                        |
| `docker compose down`                     | Mematikan (data tetap tersimpan)         |
| `docker compose down -v`                  | Mematikan dan **menghapus seluruh data** |

Backup database:

```bash
docker compose exec db pg_dump -U siabsen -f /tmp/backup.sql siabsen
docker compose cp db:/tmp/backup.sql ./backup.sql
```

### Catatan

- Stack berjalan dengan `APP_ENV=production`. Kata sandi baru yang diubah lewat Settings wajib minimal 12 karakter berisi huruf besar-kecil, angka, dan simbol.
- Akun hasil seeding memakai password `password`. Ganti sebelum dipakai di luar komputer sendiri.
- Kode di-_copy_ ke dalam image (tanpa hot reload). Untuk pengembangan, pakai setup lokal di bawah.

## Prasyarat (setup lokal tanpa Docker)

Pastikan perangkat sudah memiliki:

- **PHP >= 8.3** beserta ekstensi umum Laravel (`pdo`, `pdo_pgsql`, `mbstring`, `openssl`, `fileinfo`, `tokenizer`, `xml`, `ctype`, `curl`).
- **Composer 2**
- **Node.js >= 22** dan **npm**
- **PostgreSQL** (mis. versi 13 ke atas). Bisa juga memakai SQLite, lihat bagian [Alternatif SQLite](#alternatif-sqlite).
- **Git**

Cek versi:

```bash
php -v
composer -V
node -v
npm -v
psql --version
```

## Setup dari 0

### 1. Clone repository

```bash
git clone https://github.com/lucas-backend/SiAbsen
cd siabsen
```

### 2. Install dependency backend

```bash
composer install
```

### 3. Konfigurasi environment

Salin file environment contoh lalu buat application key.

Windows PowerShell:

```powershell
Copy-Item .env.example .env
php artisan key:generate
```

Linux/macOS:

```bash
cp .env.example .env
php artisan key:generate
```

Buka `.env` dan sesuaikan koneksi database sesuai PostgreSQL lokal:

```dotenv
DB_CONNECTION=pgsql
DB_HOST=127.0.0.1
DB_PORT=5432
DB_DATABASE=siabsen
DB_USERNAME=postgres
DB_PASSWORD=1234
```

### 4. Siapkan database PostgreSQL

Buat database kosong. Laravel migration akan membuat seluruh tabel.

```bash
psql -U postgres -c "CREATE DATABASE siabsen;"
```

Atau lewat shell `psql`:

```sql
CREATE DATABASE siabsen;
```

Pastikan nilai `DB_DATABASE`, `DB_USERNAME`, dan `DB_PASSWORD` pada `.env` cocok dengan database yang dibuat.

### 5. Jalankan migrasi dan seeding

```bash
php artisan migrate
php artisan db:seed
```

`migrate` membuat tabel domain dan tabel internal Laravel. `db:seed` mengisi data contoh seolah aplikasi sudah dipakai enam minggu: jenjang, kelas, mata pelajaran, akun, penugasan, sesi absensi, kehadiran, dan pengajuan izin/sakit sampai hari seeding dijalankan.

### 6. Install dependency frontend dan build aset

```bash
npm install
npm run build
```

`npm run build` menghasilkan aset produksi di `public/build`. Untuk pengembangan, aset bisa dibangun otomatis oleh Vite (lihat bagian [Menjalankan project](#menjalankan-project)).

## Menjalankan project

Cara paling praktis adalah menjalankan seluruh service pengembangan sekaligus:

```bash
composer dev
```

Perintah ini menjalankan server PHP, queue listener, log viewer, dan Vite dev server secara bersamaan.

Alternatif manual dapat dijalankan pada dua terminal terpisah:

```bash
# Terminal 1 - backend
php artisan serve

# Terminal 2 - frontend (hot reload)
npm run dev
```

Buka `http://localhost:8000` di browser.

> Catatan: `composer dev` memakai `php artisan dev`. Di Windows, sub-command `pail` (log viewer) tidak berjalan karena butuh ekstensi `pcntl`; service lain tetap normal.

## Akun default (hasil seeding)

Semua akun memakai password `password`. Semua nama adalah rekaan.

| Peran | Jumlah | Contoh email                                                 |
| ----- | ------ | ------------------------------------------------------------ |
| Admin | 1      | `admin@siabsen.com`                                          |
| Guru  | 22     | `bambang.sutrisno@siabsen.com`, `dewi.anggraini@siabsen.com` |
| Siswa | 242    | `bagas.maulana@siabsen.com`, `angel.kurniawan@siabsen.com`   |

Email guru dan siswa lain mengikuti pola `nama.depan.belakang@siabsen.com`; admin dapat melihat daftarnya di menu pengguna.

## Manajemen akun & kata sandi

- Pendaftaran mandiri (registrasi publik) **tidak tersedia**. Seluruh akun dibuat oleh admin sekolah melalui proses seeding atau pengelolaan internal.
- Pemulihan kata sandi **tidak melalui email**. Pada halaman login, tombol "Lupa kata sandi?" menampilkan instruksi untuk menghubungi TU/admin. Reset kata sandi dilakukan oleh admin.
- Pengguna yang sudah masuk dapat mengubah kata sandinya sendiri melalui **Settings → Security**.

## Perintah umum

| Perintah               | Keterangan                                    |
| ---------------------- | --------------------------------------------- |
| `composer dev`         | Menjalankan seluruh service pengembangan      |
| `npm run dev`          | Vite dev server (hot reload)                  |
| `npm run build`        | Build aset produksi                           |
| `npm run build:ssr`    | Build aset termasuk SSR                       |
| `php artisan test`     | Menjalankan test Pest/PHPUnit                 |
| `composer test`        | Lint check, PHPStan, lalu test                |
| `composer lint`        | Auto-format backend dengan Pint               |
| `composer lint:check`  | Cek format backend tanpa mengubah file        |
| `composer types:check` | Analisis statis PHP dengan PHPStan            |
| `npm run check`        | Lint & format frontend (`vp check`)           |
| `npm run check:fix`    | Perbaiki lint & format frontend               |
| `npm run types:check`  | Type-check TypeScript (`tsc --noEmit`)        |
| `composer ci:check`    | Rangkaian pemeriksaan CI (check, types, test) |

## Alternatif SQLite

Untuk menjalankan tanpa PostgreSQL, ubah `.env` menjadi:

```dotenv
DB_CONNECTION=sqlite
# DB_DATABASE kosongkan atau arahkan ke file sqlite
```

Buat file database lalu jalankan migrasi:

```powershell
New-Item -ItemType File -Path database/database.sqlite -Force
php artisan migrate
php artisan db:seed
```

Suite test otomatis sudah memakai SQLite in-memory (lihat `phpunit.xml`) dan tidak membutuhkan PostgreSQL.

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
