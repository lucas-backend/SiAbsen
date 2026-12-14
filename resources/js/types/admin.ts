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
