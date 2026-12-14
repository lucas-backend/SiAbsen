export type ValidationErrors = Record<string, string[]>;

export class ApiError extends Error {
    public readonly status: number;
    public readonly errors: ValidationErrors;

    constructor(
        message: string,
        status: number,
        errors: ValidationErrors = {},
    ) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.errors = errors;
    }

    /** Sesi login berakhir atau token halaman kedaluwarsa. */
    get isAuthError(): boolean {
        return this.status === 401 || this.status === 419;
    }

    firstError(field?: string): string | undefined {
        if (field && this.errors[field]?.length) {
            return this.errors[field][0];
        }

        const first = Object.values(this.errors)[0];

        return first?.[0];
    }
}

function getXsrfToken(): string | null {
    const match = document.cookie
        .split('; ')
        .find((row) => row.startsWith('XSRF-TOKEN='));

    return match
        ? decodeURIComponent(match.split('=').slice(1).join('='))
        : null;
}

export type ApiMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type ApiOptions = {
    method?: ApiMethod;
    body?: unknown;
};

const STATUS_MESSAGES: Record<number, string> = {
    401: 'Sesi Anda sudah berakhir. Silakan masuk kembali.',
    403: 'Anda tidak punya akses untuk tindakan ini.',
    404: 'Data tidak ditemukan atau sudah dihapus.',
    419: 'Halaman sudah kedaluwarsa. Muat ulang lalu coba lagi.',
    429: 'Terlalu banyak permintaan. Tunggu sebentar.',
};

// Hanya pesan 422 (validasi) yang berasal dari aturan aplikasi; pesan server
// untuk status lain bisa berbahasa Inggris atau membocorkan nama class.
function errorMessage(status: number, serverMessage?: string): string {
    if (status === 422 && serverMessage) {
        return serverMessage;
    }

    if (status >= 500) {
        return 'Terjadi gangguan di server. Coba lagi.';
    }

    return STATUS_MESSAGES[status] ?? `Permintaan gagal (${status}).`;
}

/**
 * Minimal JSON client for the domain API. Sends the Laravel XSRF token so
 * state-changing requests pass CSRF verification while remaining same-origin.
 */
export async function apiRequest<T>(
    url: string,
    options: ApiOptions = {},
): Promise<T> {
    const headers: Record<string, string> = {
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
    };

    const token = getXsrfToken();

    if (token) {
        headers['X-XSRF-TOKEN'] = token;
    }

    if (options.body !== undefined) {
        headers['Content-Type'] = 'application/json';
    }

    let response: Response;

    try {
        response = await fetch(url, {
            method: options.method ?? 'GET',
            headers,
            credentials: 'same-origin',
            body:
                options.body === undefined
                    ? undefined
                    : JSON.stringify(options.body),
        });
    } catch {
        throw new ApiError(
            'Tidak ada koneksi internet. Periksa jaringan Anda.',
            0,
        );
    }

    const payload = (await response.json().catch(() => null)) as unknown;

    if (!response.ok) {
        const data = (payload ?? {}) as {
            message?: string;
            errors?: ValidationErrors;
        };

        throw new ApiError(
            errorMessage(response.status, data.message),
            response.status,
            data.errors ?? {},
        );
    }

    return payload as T;
}
