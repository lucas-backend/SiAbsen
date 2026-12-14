export type AttendanceRecordStatus =
    | 'HADIR'
    | 'TERLAMBAT'
    | 'TIDAK_HADIR'
    | 'IZIN'
    | 'SAKIT';

export type LocationStatus =
    | 'SESUAI'
    | 'DI_LUAR_RADIUS'
    | 'TIDAK_TERVERIFIKASI';

export type AttendanceRecord = {
    id: number;
    session_id: number;
    student_id: number;
    status: AttendanceRecordStatus;
    late_minutes: number | null;
    scanned_at: string;
    latitude: number | null;
    longitude: number | null;
    distance_meters: number | null;
    location_status: LocationStatus | null;
    /** `true` bila kehadiran sesi ini sudah tercatat sebelumnya. */
    already_recorded: boolean;
};

export type AttendanceSession = {
    id: number;
    assignment_id: number;
    class_id: number;
    class_name: string | null;
    subject_name: string | null;
    session_date: string;
    start_at: string;
    end_at: string;
    scan_opens_at: string;
    qr_payload: string;
    created_by: number;
    latitude: number | null;
    longitude: number | null;
};

export type AttendanceParticipant = {
    student_id: number;
    name: string;
    student_number: string | null;
    status: AttendanceRecordStatus;
    late_minutes: number | null;
    scanned_at: string | null;
    location_status: LocationStatus | null;
    distance_meters: number | null;
};

export type TeacherAssignmentOption = {
    id: number;
    class_id: number;
    class_name: string | null;
    subject_id: number;
    subject_name: string | null;
};

export type StudentAttendanceHistoryItem = {
    session_id: number;
    class_name: string | null;
    subject_name: string | null;
    session_date: string;
    start_at: string;
    end_at: string;
    scan_opens_at: string;
    status: AttendanceRecordStatus;
    late_minutes: number | null;
    scanned_at: string | null;
    location_status: LocationStatus | null;
    distance_meters: number | null;
};

export type AttendanceRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type AttendanceRequestItem = {
    id: number;
    session_id: number;
    student_id: number;
    student_name: string | null;
    student_number: string | null;
    class_name: string | null;
    subject_name: string | null;
    session_date: string | null;
    start_at: string | null;
    end_at: string | null;
    requested_status: 'IZIN' | 'SAKIT';
    requested_status_label: string;
    reason: string | null;
    status: AttendanceRequestStatus;
    status_label: string;
    reviewed_by: number | null;
    reviewer_name: string | null;
    reviewed_at: string | null;
    created_at: string | null;
};
