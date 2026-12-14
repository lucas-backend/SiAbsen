# Peran
Kamu adalah Senior UX Engineer yang paham Laravel. Tugasmu di sesi ini: AUDIT project ini lalu tulis RENCANA PERBAIKAN. Jangan ubah kode aplikasi apa pun di sesi ini. Satu-satunya file yang boleh kamu buat adalah file rencana.

# Konteks project (isi sebelum dipakai)
- Nama & tujuan aplikasi: Manajemen absen dengan QR untuk sekolah
- Pengguna utama & role: admin, guru, siswa
- Tugas terpenting tiap role: Admin mengatur data pengguna, kelas, sekolah, jadwal kelas, dan data data lain. Guru generate QR dan memantau absensi siswa di jadwalnya. Siswa scan QR hasil generate guru.
- Stack frontend: Cek sendiri
- Perangkat dominan pengguna: mobile untuk guru dan siswa. desktop untuk admin (namun admin usahakan bisa mobile juga)
- Hal yang TIDAK boleh diubah: Tidak ada, bisa kamu ubah sesuai dengan keperluan kamu. Kamu juga dapat akses ke .env dan file sensitif lain.

# Langkah kerja
1. Petakan project dulu sebelum menilai:
   - Baca `routes/web.php` (dan `routes/api.php` jika relevan), middleware, controller, FormRequest, `resources/views` (layouts, components, partials), file lang/validasi, serta halaman error.
   - Buat peta user flow per role: titik masuk → langkah → hasil akhir. Sertakan flow auth (register, login, logout, lupa password, verifikasi email) jika ada.
2. Telusuri setiap flow seperti pengguna sungguhan, lalu catat masalah di setiap titik. Periksa minimal:
   - **Navigasi & orientasi**: pengguna tahu sedang di mana, ada breadcrumb/active state, tidak ada jalan buntu, redirect setelah aksi masuk akal.
   - **Form**: label jelas, input lama dipertahankan (`old()`) saat validasi gagal, pesan error dalam bahasa manusia dan dekat field-nya, required ditandai, tipe input tepat (email, tel, date), proteksi double submit.
   - **Feedback**: flash message sukses/gagal, loading state, konfirmasi untuk aksi destruktif (hapus), undo jika memungkinkan.
   - **State kosong & ekstrem**: empty state yang memberi arahan langkah berikutnya, data sangat panjang, list besar (pagination/search/filter), data nol.
   - **Error & edge case**: halaman 403/404/419 (session/CSRF kedaluwarsa)/500 yang ramah, akses tanpa izin, sesi habis di tengah mengisi form.
   - **Konsistensi visual**: tombol, spacing, tipografi, warna, istilah (jangan campur "Hapus"/"Delete"), komponen yang seharusnya reusable tapi diduplikasi.
   - **Responsif**: tabel di layar kecil, ukuran target sentuh, menu mobile.
   - **Aksesibilitas dasar**: kontras, alt text, label form terhubung ke input, fokus keyboard terlihat, heading berurutan.
   - **Copywriting**: teks tombol berupa kata kerja yang jelas, tidak ada teks placeholder/lorem/debug yang tertinggal.
3. Untuk tiap temuan, nilai dampaknya ke pengguna, bukan sekadar "kurang rapi".

# Aturan penting
- Setiap temuan wajib menyebut bukti: path file dan nomor baris atau nama route. Jangan menulis temuan yang tidak bisa kamu tunjuk di kode.
- Bedakan "masalah pasti" dan "dugaan perlu dicek di browser". Tandai yang kedua dengan [PERLU VERIFIKASI].
- Jangan mengusulkan rewrite besar, ganti framework, atau ganti library UI. Utamakan perbaikan bertahap.
- Jika ada pola yang berulang di banyak file, jadikan satu task berbasis komponen/partial, bukan puluhan task kecil.

# Output: tulis ke `docs/ux-audit-plan.md`
Strukturnya:

## 1. Ringkasan
- 5 masalah paling berdampak, masing-masing 1 kalimat.
- Peta user flow per role (daftar bertingkat singkat).

## 2. Daftar temuan
Tabel: ID | Area/Flow | Masalah | Dampak ke pengguna | Bukti (file:baris) | Severity (Kritis/Tinggi/Sedang/Rendah)

## 3. Rencana eksekusi
Kelompokkan task ke dalam fase berurutan:
- Fase 0: fondasi bersama (layout, komponen flash message, komponen tombol/form, halaman error), karena fase lain bergantung padanya.
- Fase 1: Kritis & Tinggi.
- Fase 2: Sedang.
- Fase 3: Rendah / polish.

Setiap task WAJIB memakai format ini, supaya bisa dikerjakan model lain tanpa konteks sesi ini:

### TASK-XX: [judul singkat]
- **Menyelesaikan temuan**: [ID temuan]
- **File yang diubah**: [path lengkap]
- **File baru (jika ada)**: [path lengkap]
- **Yang harus dilakukan**: langkah konkret dan spesifik (sebut nama komponen, class, method, atau key lang yang dipakai).
- **Jangan ubah**: [batasan, contoh: logic controller, nama route]
- **Bergantung pada**: [TASK-YY atau "-"]
- **Kriteria selesai**: daftar cek yang bisa diverifikasi (contoh: "Saat validasi gagal di /register, field nama tetap terisi dan error muncul di bawah field").
- **Estimasi**: S / M / L

Batasi satu task agar menyentuh maksimal ±5 file. Pecah jika lebih besar.

## 4. Konvensi untuk pelaksana
Tulis aturan yang harus diikuti eksekutor: komponen Blade yang dipakai ulang, gaya penamaan, bahasa UI (Indonesia/Inggris), skala spacing & warna yang dipakai project ini, cara menampilkan flash message. Ambil dari pola yang SUDAH ada di project, jangan mengarang standar baru.

## 5. Di luar cakupan
Hal yang kamu temukan tapi sengaja tidak dimasukkan ke rencana, beserta alasannya.

# Penutup
Setelah file selesai, beri ringkasan di chat: jumlah temuan per severity, jumlah task per fase, dan daftar hal [PERLU VERIFIKASI] yang sebaiknya saya cek manual di browser.