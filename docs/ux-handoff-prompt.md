# Tugas: selesaikan sisa rencana UX SiAbsen

Kamu melanjutkan pekerjaan sesi sebelumnya di branch `ux-overhaul`. TASK-01 sampai TASK-31 sudah
selesai dan di-commit, tidak ada yang BLOCKED. Kerjakan sisanya secara mandiri. Saya tidak
memantau, jadi jangan berhenti untuk bertanya.

`docs/ux-audit-plan.md` adalah sumber kebenaran. Baca Bagian 4 (Konvensi), teks TASK-32 dan
TASK-33, serta Bagian 6 (Catatan eksekusi) sebelum mulai.

## Yang harus dikerjakan

1. **TASK-32** (sidebar mobile menutup setelah navigasi). Petunjuk dari sesi sebelumnya, belum
   diuji di browser: layout dipasang lewat `layout:` di `resources/js/app.tsx` sehingga bersifat
   persisten, jadi state sheet kemungkinan bertahan setelah pindah halaman. Bila kamu tidak bisa
   memverifikasi di browser, pasang `setOpenMobile(false)` secara defensif dan tandai kriterianya
   "perlu dicek manual di browser".
2. **TASK-33** (buang sisa template dan sapuan konsistensi). Pastikan berkas tidak diimpor sebelum
   dihapus, dan hapus dengan `git rm` (`rm -rf` ditolak oleh izin).
3. **Laporan akhir** di `docs/ux-final-report.md`: task selesai, task BLOCKED beserta alasannya,
   penyimpangan dari rencana, hasil akhir test/type-check/lint/PHPStan, dan daftar "Perlu dicek
   manual di browser". Daftar itu diambil dari kriteria yang masih kosong di rencana (31 kriteria
   dari TASK-01 sampai TASK-31, ditambah yang kamu tandai).
4. Perbarui tabel status di Bagian 6, lalu akhiri dengan ringkasan singkat di chat.

Untuk tiap task: centang kriteria yang benar-benar terbukti, beri catatan bila ada penyimpangan,
lalu commit dengan pesan `TASK-XX: <judul>`.

## Lingkungan

Host Windows tidak punya PHP, Composer, maupun Node. Semua perintah lewat service `dev`:

```sh
docker compose up -d dev
docker compose exec -T dev php artisan wayfinder:generate --with-form   # bila route berubah
docker compose exec -T dev vendor/bin/pint
docker compose exec -T dev node_modules/.bin/vp check --fix
docker compose exec -T dev npm run types:check
docker compose exec -T dev npm run check
docker compose exec -T dev npm run build
docker compose exec -T dev php artisan test
docker compose exec -T dev vendor/bin/phpstan analyse --memory-limit=1G
```

- Build dulu sebelum test: test feature membaca `public/build/manifest.json`.
- `npx` tidak ada di container; pakai `node_modules/.bin/<alat>`.
- Di Git Bash, tambahkan `< /dev/null` pada perintah `exec` agar tidak menunggu input.

Kondisi yang diharapkan sebelum kamu mengubah apa pun: test 136 lulus dan 8 dilewati;
`types:check`, `npm run check`, dan Pint lulus; PHPStan 1 error di
`database/seeders/DatabaseSeeder.php:25` yang sudah ada sebelum pekerjaan UX. Catat error itu di
laporan, jangan diperbaiki kecuali saya minta.

## Aturan

- Jangan mengubah `resources/js/components/ui/`.
- Jangan instal paket baru.
- Jangan membaca, mengubah, atau commit `.env`.
- Jangan menghapus volume `db-data`, dan jangan menjalankan test terhadap service `db`.
- Jangan `git push` kecuali saya minta.
- Gagal setelah 3 kali perbaikan: revert perubahan task itu, tandai "BLOCKED: alasan" di rencana,
  lanjut ke task lain yang tidak bergantung padanya.
