<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use Carbon\CarbonImmutable;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use RuntimeException;

/**
 * Lokasi sekolah, jenjang, kelas, mata pelajaran, akun, penempatan siswa,
 * dan penugasan guru.
 */
class SchoolSeeder extends Seeder
{
    /** Lama aplikasi sudah dipakai sebelum hari ini. */
    public const HISTORY_WEEKS = 6;

    private const LATITUDE = -6.2000000;

    private const LONGITUDE = 106.8166660;

    /** Kelas => [jenjang, tingkat, jumlah siswa, kelompok mapel, kelas tahun lalu]. */
    private const CLASSES = [
        'Kelas 4A' => ['SD', 4, 20, 'SD', null],
        'Kelas 5A' => ['SD', 5, 21, 'SD', 'Kelas 4A'],
        'Kelas 5B' => ['SD', 5, 19, 'SD', 'Kelas 4A'],
        'Kelas 6A' => ['SD', 6, 20, 'SD', 'Kelas 5A'],
        'Kelas 7A' => ['SMP', 7, 22, 'SMP', null],
        'Kelas 7B' => ['SMP', 7, 21, 'SMP', null],
        'Kelas 8A' => ['SMP', 8, 20, 'SMP', 'Kelas 7A'],
        'Kelas 9A' => ['SMP', 9, 20, 'SMP', 'Kelas 8A'],
        'Kelas 10 MIPA 1' => ['SMA', 10, 22, 'MIPA', null],
        'Kelas 10 IPS 1' => ['SMA', 10, 19, 'IPS', null],
        'Kelas 11 MIPA 1' => ['SMA', 11, 20, 'MIPA', 'Kelas 10 MIPA 1'],
        'Kelas 12 MIPA 1' => ['SMA', 12, 18, 'MIPA', 'Kelas 11 MIPA 1'],
    ];

    private const SUBJECTS_BY_GROUP = [
        'SD' => ['Matematika', 'Bahasa Indonesia', 'Bahasa Inggris', 'IPA', 'IPS', 'Pendidikan Agama', 'PPKn', 'PJOK', 'Seni Budaya'],
        'SMP' => ['Matematika', 'Bahasa Indonesia', 'Bahasa Inggris', 'IPA', 'IPS', 'Pendidikan Agama', 'PPKn', 'PJOK', 'Seni Budaya', 'Informatika'],
        'MIPA' => ['Matematika', 'Bahasa Indonesia', 'Bahasa Inggris', 'Fisika', 'Kimia', 'Biologi', 'Sejarah', 'Pendidikan Agama', 'PJOK', 'Informatika'],
        'IPS' => ['Matematika', 'Bahasa Indonesia', 'Bahasa Inggris', 'Ekonomi', 'Sosiologi', 'Geografi', 'Sejarah', 'Pendidikan Agama', 'PJOK', 'Informatika'],
    ];

    /** [nama, gelar, tahun lahir, [mapel => kelompok yang diajar]]. */
    private const TEACHERS = [
        ['Bambang Sutrisno', 'S.Pd.', 1974, ['Matematika' => ['SD']]],
        ['Dewi Anggraini', 'S.Pd.', 1986, ['Matematika' => ['SMP']]],
        ['Hendra Wijaya', 'M.Pd.', 1981, ['Matematika' => ['MIPA', 'IPS']]],
        ['Sri Wahyuni', 'S.Pd.', 1979, ['Bahasa Indonesia' => ['SD']]],
        ['Agus Setiawan', 'S.Pd.', 1988, ['Bahasa Indonesia' => ['SMP', 'MIPA', 'IPS']]],
        ['Maria Christina', 'S.S.', 1990, ['Bahasa Inggris' => ['SD', 'SMP']]],
        ['Rizal Fahlevi', 'M.Pd.', 1987, ['Bahasa Inggris' => ['MIPA', 'IPS']]],
        ['Nur Hidayah', 'S.Pd.', 1984, ['IPA' => ['SD', 'SMP']]],
        ['Yulianto Prabowo', 'S.Pd.', 1976, ['IPS' => ['SD', 'SMP']]],
        ['Ahmad Fauzan', 'S.Ag.', 1983, ['Pendidikan Agama' => ['SD', 'SMP']]],
        ['Laila Rahmawati', 'S.Ag.', 1992, ['Pendidikan Agama' => ['MIPA', 'IPS']]],
        ['Teguh Santoso', 'S.H.', 1978, ['PPKn' => ['SD', 'SMP']]],
        ['Dimas Ardiansyah', 'S.Or.', 1993, ['PJOK' => ['SD', 'SMP']]],
        ['Yohanes Kurniawan', 'S.Pd.', 1989, ['PJOK' => ['MIPA', 'IPS']]],
        ['Ratih Puspitasari', 'S.Sn.', 1994, ['Seni Budaya' => ['SD', 'SMP']]],
        ['Fajar Nugroho', 'S.Kom.', 1991, ['Informatika' => ['SMP', 'MIPA', 'IPS']]],
        ['Indah Permatasari', 'M.Si.', 1985, ['Fisika' => ['MIPA']]],
        ['Wahyu Hidayat', 'S.Si.', 1982, ['Kimia' => ['MIPA']]],
        ['Fitriani Siregar', 'S.Pd.', 1990, ['Biologi' => ['MIPA']]],
        ['Ketut Adnyana', 'S.E.', 1980, ['Ekonomi' => ['IPS'], 'Geografi' => ['IPS']]],
        ['Melati Kusumadewi', 'S.Sos.', 1995, ['Sosiologi' => ['IPS'], 'Sejarah' => ['MIPA', 'IPS']]],
    ];

    /** Guru Seni Budaya sebelumnya, digantikan di tengah semester. */
    private const FORMER_TEACHER = ['Sugeng Riyadi', 'S.Pd.', 1968];

    private const MALE_NAMES = [
        'Aditya', 'Alif', 'Andika', 'Arkan', 'Arya', 'Bagas', 'Bayu', 'Bintang', 'Daffa', 'Danu',
        'Dafa', 'Elang', 'Fadhil', 'Farel', 'Fauzi', 'Galang', 'Gilang', 'Hafiz', 'Ilham', 'Iqbal',
        'Kevin', 'Luthfi', 'Mahesa', 'Nabil', 'Naufal', 'Rafa', 'Raihan', 'Rangga', 'Reza', 'Rizky',
        'Satria', 'Yoga', 'Zaki', 'Zidan', 'Evan', 'Christian', 'Made', 'Vino', 'Damar', 'Krisna',
    ];

    private const FEMALE_NAMES = [
        'Adelia', 'Aisyah', 'Alya', 'Amanda', 'Anindya', 'Aulia', 'Azzahra', 'Bunga', 'Cantika', 'Citra',
        'Dinda', 'Fadila', 'Farah', 'Ghea', 'Hana', 'Intan', 'Kayla', 'Keisha', 'Khansa', 'Larasati',
        'Maharani', 'Nabila', 'Nadia', 'Naila', 'Najwa', 'Nayla', 'Putri', 'Rahma', 'Salsabila', 'Salma',
        'Syifa', 'Tasya', 'Vania', 'Zahra', 'Angel', 'Clarissa', 'Kirana', 'Ayu', 'Mutiara', 'Shafira',
    ];

    private const LAST_NAMES = [
        'Pratama', 'Saputra', 'Ramadhan', 'Hidayat', 'Nugraha', 'Wibowo', 'Firmansyah', 'Kurniawan', 'Setiadi', 'Maulana',
        'Permana', 'Susanto', 'Siregar', 'Nasution', 'Simanjuntak', 'Sitompul', 'Lubis', 'Hutapea', 'Wijayanti', 'Puspita',
        'Lestari', 'Handayani', 'Rahayu', 'Oktaviani', 'Anjani', 'Safitri', 'Utami', 'Pangestu', 'Gunawan', 'Halim',
        'Santika', 'Purnama', 'Aryanto', 'Mahardika', 'Kusuma', 'Febrianto', 'Damayanti', 'Suryani', 'Prasetyo', 'Iskandar',
    ];

    private CarbonImmutable $registeredAt;

    private string $password;

    /** @var array<string, true> */
    private array $emails = [];

    /** @var array<string, true> */
    private array $studentNames = [];

    public function run(): void
    {
        $today = CarbonImmutable::now((string) config('attendance.timezone'))->startOfDay();
        $academicStart = $today->month >= 7 ? $today->year : $today->year - 1;

        // Akun didaftarkan beberapa hari sebelum sesi pertama.
        $this->registeredAt = $today->startOfWeek()->subWeeks(self::HISTORY_WEEKS)->subDays(5)->setTime(9, 0)->utc();
        $this->password = Hash::make('password');

        DB::table('school_settings')->insert([
            'name' => 'Sekolah Pelita Cendekia',
            'latitude' => self::LATITUDE,
            'longitude' => self::LONGITUDE,
            'radius_meters' => 75,
            ...$this->timestamps(),
        ]);

        $levelIds = [];

        foreach (['SD', 'SMP', 'SMA'] as $name) {
            $levelIds[$name] = DB::table('education_levels')->insertGetId(['name' => $name, ...$this->timestamps()]);
        }

        $classIds = $this->createClasses($levelIds);

        $subjectIds = [];

        foreach (array_unique(array_merge(...array_values(self::SUBJECTS_BY_GROUP))) as $name) {
            $subjectIds[$name] = DB::table('subjects')->insertGetId(['name' => $name, ...$this->timestamps()]);
        }

        $this->createUser('Ratna Kusumawardani', UserRole::Admin, '1987-03-14', 'admin@siabsen.com');

        $this->createTeachers($classIds, $subjectIds, $today);
        $this->createStudents($levelIds, $classIds, $academicStart);
    }

    /**
     * Setiap kelas berada di gedung yang sedikit berbeda dari titik sekolah.
     *
     * @param  array<string, int>  $levelIds
     * @return array<string, int>
     */
    private function createClasses(array $levelIds): array
    {
        $classIds = [];
        $buildings = ['SD' => [0.00018, -0.00012], 'SMP' => [-0.00010, 0.00015], 'SMA' => [-0.00014, -0.00016]];

        foreach (self::CLASSES as $name => [$level]) {
            [$latitude, $longitude] = $buildings[$level];

            $classIds[$name] = DB::table('classes')->insertGetId([
                'name' => $name,
                'education_level_id' => $levelIds[$level],
                'latitude' => round(self::LATITUDE + $latitude + mt_rand(-30, 30) / 1000000, 7),
                'longitude' => round(self::LONGITUDE + $longitude + mt_rand(-30, 30) / 1000000, 7),
                'radius_meters' => 50,
                ...$this->timestamps(),
            ]);
        }

        return $classIds;
    }

    /**
     * @param  array<string, int>  $classIds
     * @param  array<string, int>  $subjectIds
     */
    private function createTeachers(array $classIds, array $subjectIds, CarbonImmutable $today): void
    {
        $teacherFor = [];

        foreach (self::TEACHERS as [$name, $degree, $birthYear, $subjects]) {
            $id = $this->createTeacher($name, $degree, $birthYear);

            foreach ($subjects as $subject => $groups) {
                foreach ($groups as $group) {
                    $teacherFor[$group][$subject] = $id;
                }
            }
        }

        [$name, $degree, $birthYear] = self::FORMER_TEACHER;
        $formerId = $this->createTeacher($name, $degree, $birthYear);

        $replacedAt = $today->startOfWeek()->subWeeks(3)->setTime(7, 0)->utc();

        foreach (self::CLASSES as $className => [, , , $group]) {
            foreach (self::SUBJECTS_BY_GROUP[$group] as $subject) {
                $assignment = [
                    'teacher_id' => $teacherFor[$group][$subject]
                        ?? throw new RuntimeException("Belum ada guru {$subject} untuk kelompok {$group}."),
                    'class_id' => $classIds[$className],
                    'subject_id' => $subjectIds[$subject],
                    'is_active' => true,
                    ...$this->timestamps(),
                ];

                if ($subject === 'Seni Budaya') {
                    DB::table('teacher_assignments')->insert([
                        ...$assignment,
                        'teacher_id' => $formerId,
                        'is_active' => false,
                        'updated_at' => $replacedAt->toDateTimeString(),
                    ]);

                    $assignment['created_at'] = $assignment['updated_at'] = $replacedAt->toDateTimeString();
                }

                DB::table('teacher_assignments')->insert($assignment);
            }
        }
    }

    private function createTeacher(string $name, string $degree, int $birthYear): int
    {
        $id = $this->createUser(
            "{$name}, {$degree}",
            UserRole::Teacher,
            $this->birthDate($birthYear),
            $this->email($name),
        );

        DB::table('teacher_profiles')->insert(['user_id' => $id]);

        return $id;
    }

    /**
     * @param  array<string, int>  $levelIds
     * @param  array<string, int>  $classIds
     */
    private function createStudents(array $levelIds, array $classIds, int $academicStart): void
    {
        $year = $academicStart.'/'.($academicStart + 1);
        $previousYear = ($academicStart - 1).'/'.$academicStart;
        $previousEnrolledAt = CarbonImmutable::create($academicStart - 1, 7, 15, 2)->toDateTimeString();
        $previousEndedAt = CarbonImmutable::create($academicStart, 6, 20, 2)->toDateTimeString();
        $numbers = [];

        foreach (self::CLASSES as $className => [$level, $grade, $size, , $previousClass]) {
            for ($i = 0; $i < $size; $i++) {
                $female = $i % 2 === 1;
                $name = $this->studentName($female);
                // Kelas 1 berumur sekitar 7 tahun pada awal tahun ajaran.
                $birthYear = $academicStart - $grade - 6 - mt_rand(0, 1);

                $id = $this->createUser($name, UserRole::Student, $this->birthDate($birthYear), $this->email($name));

                do {
                    $number = sprintf('%03d%07d', $birthYear % 1000, mt_rand(0, 9999999));
                } while (isset($numbers[$number]));

                $numbers[$number] = true;

                DB::table('student_profiles')->insert([
                    'user_id' => $id,
                    'student_number' => $number,
                    'education_level_id' => $levelIds[$level],
                ]);

                if ($previousClass !== null) {
                    DB::table('class_students')->insert([
                        'class_id' => $classIds[$previousClass],
                        'student_id' => $id,
                        'academic_year' => $previousYear,
                        'is_active' => false,
                        'created_at' => $previousEnrolledAt,
                        'updated_at' => $previousEndedAt,
                    ]);
                }

                DB::table('class_students')->insert([
                    'class_id' => $classIds[$className],
                    'student_id' => $id,
                    'academic_year' => $year,
                    'is_active' => true,
                    ...$this->timestamps(),
                ]);
            }
        }
    }

    private function createUser(string $name, UserRole $role, string $birthDate, string $email): int
    {
        $this->emails[$email] = true;

        return DB::table('users')->insertGetId([
            'name' => $name,
            'email' => $email,
            'email_verified_at' => $this->registeredAt->toDateTimeString(),
            'password' => $this->password,
            'role' => $role->value,
            'phone' => ['0812', '0813', '0821', '0852', '0857', '0878', '0896'][mt_rand(0, 6)].sprintf('%08d', mt_rand(0, 99999999)),
            'birth_date' => $birthDate,
            'remember_token' => Str::random(10),
            ...$this->timestamps(),
        ]);
    }

    private function studentName(bool $female): string
    {
        $first = $female ? self::FEMALE_NAMES : self::MALE_NAMES;

        do {
            $name = $first[mt_rand(0, count($first) - 1)].' '.self::LAST_NAMES[mt_rand(0, count(self::LAST_NAMES) - 1)];
        } while (isset($this->studentNames[$name]));

        $this->studentNames[$name] = true;

        return $name;
    }

    private function email(string $name): string
    {
        $local = Str::slug($name, '.');
        $email = "{$local}@siabsen.com";

        for ($i = 2; isset($this->emails[$email]); $i++) {
            $email = "{$local}{$i}@siabsen.com";
        }

        return $email;
    }

    private function birthDate(int $year): string
    {
        return sprintf('%04d-%02d-%02d', $year, mt_rand(1, 12), mt_rand(1, 28));
    }

    /** @return array{created_at: string, updated_at: string} */
    private function timestamps(): array
    {
        $at = $this->registeredAt->toDateTimeString();

        return ['created_at' => $at, 'updated_at' => $at];
    }
}
