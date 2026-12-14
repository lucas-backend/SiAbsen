<?php

namespace Database\Seeders;

use App\Enums\AttendanceRequestStatus;
use App\Enums\AttendanceStatus;
use App\Enums\UserRole;
use App\Services\GeofenceService;
use Carbon\CarbonImmutable;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;
use stdClass;

/**
 * Riwayat sesi absensi, pemindaian siswa, dan pengajuan izin/sakit mengikuti
 * jadwal mingguan sampai saat seeder dijalankan. `TIDAK_HADIR` tidak disimpan;
 * aplikasi menghitungnya saat dibaca.
 */
class AttendanceSeeder extends Seeder
{
    /** Dua pertemuan per hari, dalam waktu sekolah. */
    private const SLOTS = [[[7, 0], [8, 30]], [[9, 30], [11, 0]]];

    private const LESSONS_PER_WEEK = 10;

    /** Libur nasional bertanggal tetap (bulan-hari). */
    private const HOLIDAYS = ['01-01', '05-01', '06-01', '08-17', '12-25'];

    /**
     * Kebiasaan siswa: [porsi siswa, peluang terlambat, peluang alpa], dalam persen.
     */
    private const HABITS = [
        [66, 2, 1],
        [22, 7, 4],
        [8, 27, 4],
        [4, 9, 20],
    ];

    private const REASONS = [
        'SAKIT' => [
            'Demam sejak semalam, disarankan istirahat di rumah.',
            'Flu dan batuk, khawatir menular ke teman.',
            'Sakit perut dan diare sejak pagi.',
            'Sakit gigi, hari ini ke dokter gigi.',
            'Gejala tipes, sedang berobat ke puskesmas.',
            'Pusing dan mual, belum bisa berangkat.',
        ],
        'IZIN' => [
            'Menghadiri pernikahan saudara di luar kota.',
            'Ada acara keluarga yang tidak bisa ditinggalkan.',
            'Mengurus perpanjangan paspor bersama orang tua.',
            'Mengikuti lomba tingkat kota mewakili sekolah.',
            'Kakek meninggal dunia, pulang ke kampung.',
            'Kontrol rutin ke rumah sakit.',
        ],
    ];

    private CarbonImmutable $now;

    private int $adminId;

    /** @var array<int, array<int, array{int, int, int}>> */
    private array $students = [];

    /**
     * Hari ketika siswa berhalangan: [student_id][tanggal] => [status, alasan].
     *
     * @var array<int, array<string, array{string, string}>>
     */
    private array $absences = [];

    public function run(GeofenceService $geofence): void
    {
        $this->now = CarbonImmutable::now();
        $this->adminId = (int) DB::table('users')->where('role', UserRole::Admin->value)->value('id');

        $days = $this->schoolDays();
        $classes = DB::table('classes')->orderBy('id')->get()->keyBy('id');

        $this->prepareStudents($days);

        $timetable = $this->buildTimetable();
        $former = DB::table('teacher_assignments')->where('is_active', false)->get()->keyBy('class_id');

        foreach ($days as $day) {
            $records = [];
            $requests = [];

            foreach ($timetable[$day->dayOfWeekIso] ?? [] as $lesson) {
                [$slot, $assignment] = $lesson;

                $replacement = $former->get($assignment->class_id);

                if ($replacement !== null
                    && $replacement->subject_id === $assignment->subject_id
                    && $day->format('Y-m-d') < substr((string) $assignment->created_at, 0, 10)) {
                    $assignment = $replacement;
                }

                [[$startHour, $startMinute], [$endHour, $endMinute]] = self::SLOTS[$slot];
                $startAt = $day->setTime($startHour, $startMinute)->utc();
                $endAt = $day->setTime($endHour, $endMinute)->utc();

                // Sesi baru dibuat guru saat pelajaran akan mulai. Sesekali guru tidak membuka sesi.
                if ($startAt->subMinutes(15)->greaterThan($this->now) || mt_rand(1, 100) <= 2) {
                    continue;
                }

                $class = $classes[$assignment->class_id];
                $openedAt = $startAt->subMinutes(mt_rand(1, 10))->min($this->now);

                $sessionId = DB::table('attendance_sessions')->insertGetId([
                    'assignment_id' => $assignment->id,
                    'class_id' => $class->id,
                    'session_date' => $day->toDateString(),
                    'start_at' => $startAt->toDateTimeString(),
                    'end_at' => $endAt->toDateTimeString(),
                    'qr_payload' => (string) Str::uuid(),
                    'created_by' => $assignment->teacher_id,
                    'latitude' => $class->latitude,
                    'longitude' => $class->longitude,
                    'created_at' => $openedAt->toDateTimeString(),
                    'updated_at' => $openedAt->toDateTimeString(),
                ]);

                foreach ($this->students[$class->id] as [$studentId, $lateChance, $absentChance]) {
                    $absence = $this->absences[$studentId][$day->toDateString()] ?? null;

                    if ($absence !== null) {
                        [$request, $record] = $this->leave($sessionId, $studentId, $assignment->teacher_id, $startAt, ...$absence);

                        if ($request !== null) {
                            $requests[] = $request;
                        }

                        if ($record !== null) {
                            $records[] = $record;
                        }

                        continue;
                    }

                    $record = $this->scan($geofence, $class, $sessionId, $studentId, $startAt, $lateChance, $absentChance);

                    if ($record !== null) {
                        $records[] = $record;
                    }
                }
            }

            foreach (array_chunk($records, 500) as $chunk) {
                DB::table('attendance_records')->insert($chunk);
            }

            foreach (array_chunk($requests, 500) as $chunk) {
                DB::table('attendance_requests')->insert($chunk);
            }
        }
    }

    /**
     * Hari sekolah sejak aplikasi dipakai sampai hari ini, dalam waktu sekolah.
     *
     * @return array<int, CarbonImmutable>
     */
    private function schoolDays(): array
    {
        $today = $this->now->setTimezone((string) config('attendance.timezone'))->startOfDay();
        $days = [];

        for ($day = $today->startOfWeek()->subWeeks(SchoolSeeder::HISTORY_WEEKS); $day <= $today; $day = $day->addDay()) {
            if ($day->isWeekday() && ! in_array($day->format('m-d'), self::HOLIDAYS, true)) {
                $days[] = $day;
            }
        }

        return $days;
    }

    /**
     * Tetapkan kebiasaan tiap siswa serta hari-hari mereka sakit atau izin.
     *
     * @param  array<int, CarbonImmutable>  $days
     */
    private function prepareStudents(array $days): void
    {
        $members = DB::table('class_students')->where('is_active', true)->orderBy('id')->get(['class_id', 'student_id']);

        foreach ($members as $member) {
            $roll = mt_rand(1, 100);

            foreach (self::HABITS as [$share, $lateChance, $absentChance]) {
                if (($roll -= $share) <= 0) {
                    break;
                }
            }

            $this->students[$member->class_id][] = [$member->student_id, $lateChance, $absentChance];

            if (mt_rand(1, 100) <= 40) {
                $this->absence($member->student_id, $days, mt_rand(0, count($days) - 1), mt_rand(1, 3), 'SAKIT');
            }

            if (mt_rand(1, 100) <= 22) {
                $this->absence($member->student_id, $days, mt_rand(0, count($days) - 1), 1, 'IZIN');
            }
        }

        // Beberapa siswa berhalangan pada hari sekolah terakhir agar guru punya
        // pengajuan yang menunggu ditinjau.
        foreach ($this->students as $classStudents) {
            [$studentId] = $classStudents[mt_rand(0, count($classStudents) - 1)];

            if (mt_rand(1, 100) <= 60) {
                $this->absence($studentId, $days, count($days) - 1, 1, mt_rand(0, 1) === 0 ? 'SAKIT' : 'IZIN');
            }
        }
    }

    /**
     * @param  array<int, CarbonImmutable>  $days
     */
    private function absence(int $studentId, array $days, int $from, int $length, string $status): void
    {
        $reason = self::REASONS[$status][mt_rand(0, count(self::REASONS[$status]) - 1)];

        foreach (array_slice($days, $from, $length) as $day) {
            $this->absences[$studentId][$day->toDateString()] = [$status, $reason];
        }
    }

    /**
     * Jadwal mingguan tanpa guru yang mengajar dua kelas pada jam yang sama.
     *
     * Ini pewarnaan sisi graf bipartit kelas-guru dengan jam sebagai warna:
     * selalu ada solusi selama beban kelas dan guru tidak melebihi jumlah jam.
     *
     * @return array<int, array<int, array{int, stdClass}>> [hari ISO => [slot, penugasan]]
     */
    private function buildTimetable(): array
    {
        $byClass = DB::table('teacher_assignments')
            ->join('subjects', 'subjects.id', '=', 'teacher_assignments.subject_id')
            ->where('is_active', true)
            ->orderBy('teacher_assignments.id')
            ->get(['teacher_assignments.*', 'subjects.name as subject_name'])
            ->groupBy('class_id');

        // [simpul][jam] => [simpul lawan, penugasan]; simpul "c.." kelas, "t.." guru.
        $used = [];

        foreach ($byClass as $classId => $assignments) {
            $lessons = $assignments->all();

            // Jam tersisa diisi pertemuan kedua mapel inti.
            foreach (['Matematika', 'Bahasa Indonesia'] as $core) {
                if (count($lessons) < self::LESSONS_PER_WEEK) {
                    $lessons[] = $assignments->firstWhere('subject_name', $core);
                }
            }

            shuffle($lessons);

            foreach ($lessons as $lesson) {
                $class = "c{$classId}";
                $teacher = "t{$lesson->teacher_id}";
                $freeAtClass = $this->freeSlot($used[$class] ?? []);
                $freeAtTeacher = $this->freeSlot($used[$teacher] ?? []);

                if (isset($used[$teacher][$freeAtClass])) {
                    $this->swapSlots($used, $teacher, $freeAtClass, $freeAtTeacher);
                }

                $used[$class][$freeAtClass] = [$teacher, $lesson];
                $used[$teacher][$freeAtClass] = [$class, $lesson];
            }
        }

        $timetable = [];

        foreach ($byClass->keys() as $classId) {
            foreach ($used["c{$classId}"] as $position => [, $lesson]) {
                $timetable[intdiv($position, 2) + 1][] = [$position % 2, $lesson];
            }
        }

        return $timetable;
    }

    /** @param array<int, mixed> $taken */
    private function freeSlot(array $taken): int
    {
        for ($slot = 0; $slot < self::LESSONS_PER_WEEK; $slot++) {
            if (! isset($taken[$slot])) {
                return $slot;
            }
        }

        throw new RuntimeException('Beban mengajar melebihi jumlah jam pelajaran.');
    }

    /**
     * Tukar jam `$wanted` dan `$other` sepanjang rantai yang berawal di `$start`,
     * sehingga `$wanted` menjadi kosong di sana.
     *
     * @param  array<string, array<int, array{string, stdClass}>>  $used
     */
    private function swapSlots(array &$used, string $start, int $wanted, int $other): void
    {
        $chain = [];

        for ($node = $start, $slot = $wanted; isset($used[$node][$slot]); $slot = $slot === $wanted ? $other : $wanted) {
            [$next, $lesson] = $used[$node][$slot];
            $chain[] = [$node, $next, $slot, $lesson];
            $node = $next;
        }

        foreach ($chain as [$from, $to, $slot]) {
            unset($used[$from][$slot], $used[$to][$slot]);
        }

        foreach ($chain as [$from, $to, $slot, $lesson]) {
            $swapped = $slot === $wanted ? $other : $wanted;
            $used[$from][$swapped] = [$to, $lesson];
            $used[$to][$swapped] = [$from, $lesson];
        }
    }

    /**
     * Pemindaian QR oleh siswa, atau `null` bila siswa alpa atau belum absen.
     *
     * @return array<string, mixed>|null
     */
    private function scan(
        GeofenceService $geofence,
        stdClass $class,
        int $sessionId,
        int $studentId,
        CarbonImmutable $startAt,
        int $lateChance,
        int $absentChance,
    ): ?array {
        $roll = mt_rand(1, 100);

        if ($roll <= $absentChance) {
            return null;
        }

        $late = $roll <= $absentChance + $lateChance;
        $tolerance = (int) config('attendance.late_tolerance_minutes', 15);

        $secondsAfterStart = match (true) {
            $late => mt_rand(($tolerance + 1) * 60, ($tolerance + 30) * 60),
            mt_rand(1, 100) <= 75 => mt_rand(-10 * 60, 3 * 60),
            default => mt_rand(3 * 60, $tolerance * 60),
        };

        $scannedAt = $startAt->addSeconds($secondsAfterStart);

        if ($scannedAt->greaterThan($this->now)) {
            return null;
        }

        [$latitude, $longitude] = $this->position((float) $class->latitude, (float) $class->longitude);

        $location = $geofence->classify(
            $latitude,
            $longitude,
            (float) $class->latitude,
            (float) $class->longitude,
            (int) $class->radius_meters,
        );

        return [
            'session_id' => $sessionId,
            'student_id' => $studentId,
            'scanned_at' => $scannedAt->toDateTimeString(),
            'status' => ($late ? AttendanceStatus::Terlambat : AttendanceStatus::Hadir)->value,
            'late_minutes' => $late ? intdiv($secondsAfterStart, 60) : 0,
            'latitude' => $latitude,
            'longitude' => $longitude,
            'distance_meters' => $location['distance_meters'],
            'location_status' => $location['status']->value,
            'created_at' => $scannedAt->toDateTimeString(),
            'updated_at' => $scannedAt->toDateTimeString(),
        ];
    }

    /**
     * Posisi ponsel: umumnya di sekitar kelas, sesekali jauh atau tanpa GPS.
     *
     * @return array{float|null, float|null}
     */
    private function position(float $latitude, float $longitude): array
    {
        $roll = mt_rand(1, 100);

        if ($roll <= 2) {
            return [null, null];
        }

        $meters = $roll <= 5 ? mt_rand(70, 350) : mt_rand(2, 35);
        $angle = deg2rad(mt_rand(0, 359));
        $degreesPerMeter = 1 / 111320;

        return [
            round($latitude + cos($angle) * $meters * $degreesPerMeter, 7),
            round($longitude + sin($angle) * $meters * $degreesPerMeter / cos(deg2rad($latitude)), 7),
        ];
    }

    /**
     * Pengajuan izin/sakit beserta catatan kehadirannya bila disetujui, sama
     * seperti alur peninjauan di `AttendanceService::reviewRequest()`.
     *
     * @return array{array<string, mixed>|null, array<string, mixed>|null}
     */
    private function leave(
        int $sessionId,
        int $studentId,
        int $teacherId,
        CarbonImmutable $startAt,
        string $requestedStatus,
        string $reason,
    ): array {
        $submittedAt = $startAt->addMinutes(mt_rand(-50, 40))->min($this->now->subMinutes(mt_rand(1, 20)));
        $reviewedAt = $submittedAt->addMinutes(mt_rand(30, 26 * 60));

        // Belum sempat ditinjau: pengajuan baru, dan sebagian dari dua hari terakhir.
        $pending = $reviewedAt->greaterThan($this->now)
            || ($submittedAt->greaterThan($this->now->subDays(2)) && mt_rand(1, 100) <= 50);

        $status = match (true) {
            $pending => AttendanceRequestStatus::Pending,
            mt_rand(1, 100) <= ($requestedStatus === 'IZIN' ? 10 : 3) => AttendanceRequestStatus::Rejected,
            default => AttendanceRequestStatus::Approved,
        };

        $reviewedBy = $pending ? null : (mt_rand(1, 100) <= 8 ? $this->adminId : $teacherId);
        $reviewed = $pending ? null : $reviewedAt->toDateTimeString();

        $request = [
            'session_id' => $sessionId,
            'student_id' => $studentId,
            'requested_status' => $requestedStatus,
            'reason' => $reason,
            'status' => $status->value,
            'reviewed_by' => $reviewedBy,
            'reviewed_at' => $reviewed,
            'created_at' => $submittedAt->toDateTimeString(),
            'updated_at' => $reviewed ?? $submittedAt->toDateTimeString(),
        ];

        $record = $status !== AttendanceRequestStatus::Approved ? null : [
            'session_id' => $sessionId,
            'student_id' => $studentId,
            'scanned_at' => $reviewed,
            'status' => $requestedStatus,
            'late_minutes' => null,
            'latitude' => null,
            'longitude' => null,
            'distance_meters' => null,
            'location_status' => null,
            'created_at' => $reviewed,
            'updated_at' => $reviewed,
        ];

        return [$request, $record];
    }
}
