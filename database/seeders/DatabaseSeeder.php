<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Data contoh seolah-olah sekolah sudah memakai SiAbsen selama beberapa minggu.
 * Semua nama adalah rekaan. Semua akun memakai kata sandi `password`.
 */
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Aman dijalankan ulang: lewati bila database sudah berisi akun.
        if (User::query()->exists()) {
            $this->command->warn('Database sudah berisi data, seeding dilewati.');

            return;
        }

        // Benih tetap agar nama dan akun yang dihasilkan selalu sama.
        mt_srand(2026);

        DB::transaction(function (): void {
            $this->call([
                SchoolSeeder::class,
                AttendanceSeeder::class,
                SystemTableSeeder::class,
            ]);
        });
    }
}
