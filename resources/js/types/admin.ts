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
