<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use Carbon\CarbonImmutable;
use Illuminate\Database\Seeder;
use Illuminate\Foundation\Console\QueuedCommand;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Str;

/**
 * Isi tabel internal Laravel. Semuanya tidak berbahaya: sesi login palsu tidak
 * punya cookie, token reset sudah kedaluwarsa, dan job antrean hanya
 * membersihkan token kedaluwarsa bila kelak ada worker.
 */
class SystemTableSeeder extends Seeder
{
    private const USER_AGENTS = [
        'Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Mobile Safari/537.36',
        'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Safari/537.36',
    ];

    public function run(): void
    {
        $now = CarbonImmutable::now();

        $this->loginSessions($now);

        $teacher = DB::table('users')->where('role', UserRole::Teacher->value)->orderBy('id')->first();

        DB::table('password_reset_tokens')->insert([
            'email' => $teacher->email,
            'token' => Hash::make(Str::random(64)),
            'created_at' => $now->subWeeks(3)->toDateTimeString(),
        ]);

        $cache = Cache::store('database');
        $cache->put('school:name', DB::table('school_settings')->value('name'), $now->addDay());
        $cache->put('dashboard:last-seeded-at', $now->toIso8601String(), $now->addWeek());
        DB::table('cache_locks')->insert([
            'key' => 'reports:export',
            'owner' => Str::random(16),
            'expiration' => $now->addMinutes(10)->getTimestamp(),
        ]);

        $this->queueTables($now);
    }

    private function loginSessions(CarbonImmutable $now): void
    {
        $users = DB::table('users')->orderBy('id')->get(['id', 'role']);

        $active = collect([UserRole::Admin, UserRole::Teacher, UserRole::Student])
            ->flatMap(fn (UserRole $role) => $users->where('role', $role->value)->take($role === UserRole::Admin ? 1 : 4));

        foreach ($active->values() as $index => $user) {
            DB::table('sessions')->insert([
                'id' => Str::random(40),
                'user_id' => $user->id,
                'ip_address' => '192.168.1.'.(20 + $index),
                'user_agent' => self::USER_AGENTS[$index % count(self::USER_AGENTS)],
                'payload' => base64_encode(serialize(['_token' => Str::random(40)])),
                'last_activity' => $now->subMinutes(mt_rand(1, 110))->getTimestamp(),
            ]);
        }
    }

    private function queueTables(CarbonImmutable $now): void
    {
        Queue::connection('database')->later($now->addDay(), new QueuedCommand(['auth:clear-resets']));

        $finishedAt = $now->subWeek();

        DB::table('job_batches')->insert([
            'id' => (string) Str::orderedUuid(),
            'name' => 'Pengingat absensi mingguan',
            'total_jobs' => 12,
            'pending_jobs' => 0,
            'failed_jobs' => 1,
            'failed_job_ids' => json_encode([$failedId = (string) Str::uuid()]),
            'options' => serialize([]),
            'cancelled_at' => null,
            'created_at' => $finishedAt->subMinutes(2)->getTimestamp(),
            'finished_at' => $finishedAt->getTimestamp(),
        ]);

        DB::table('failed_jobs')->insert([
            'uuid' => $failedId,
            'connection' => 'database',
            'queue' => 'default',
            'payload' => json_encode(['uuid' => $failedId, 'displayName' => 'Pengingat absensi mingguan', 'data' => []]),
            'exception' => 'RuntimeException: Koneksi ke server email terputus (data contoh).',
            'failed_at' => $finishedAt->toDateTimeString(),
        ]);
    }
}
