/** Bentuk JSON `LengthAwarePaginator` Laravel (bagian yang dipakai UI). */
export type Paginated<T> = {
    data: T[];
    current_page: number;
    last_page: number;
    total: number;
};

export type AdminSubject = {
    id: number;
    name: string;
    assignments_count: number;
};

export type SelectOption = {
    value: string;
    label: string;
};

export type AdminUser = {
    id: number;
    name: string;
    email: string;
    role: string;
    role_label: string;
    student_number: string | null;
};

export type AdminUserDetail = AdminUser & {
    phone: string | null;
    birth_date: string | null;
    education_level_id: number | null;
};

export type EducationLevelOption = {
    id: number;
    name: string;
};

export type AdminClass = {
    id: number;
    name: string;
    education_level_id: number;
    education_level_name: string | null;
    latitude: number | null;
    longitude: number | null;
    radius_meters: number | null;
    students_count: number;
};

export type AdminClassMember = {
    id: number;
    student_id: number;
    name: string;
    student_number: string | null;
    academic_year: string | null;
};

export type AdminClassCandidate = {
    id: number;
    name: string;
    student_number: string | null;
    placements: { class_name: string; academic_year: string | null }[];
};

export type AdminAssignment = {
    id: number;
    teacher_name: string | null;
    subject_name: string | null;
    class_name: string | null;
    is_active: boolean;
};
