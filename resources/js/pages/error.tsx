import { Head, Link } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { dashboard } from '@/routes';

// Halaman ini tidak boleh membaca `auth`: pada 404 tanpa route, middleware web
// tidak berjalan sehingga shared props tidak tersedia.
const MESSAGES: Record<number, { title: string; description: string }> = {
    403: {
        title: 'Anda tidak punya akses ke halaman ini',
        description:
            'Akun Anda tidak diizinkan membuka halaman ini. Hubungi petugas sekolah bila menurut Anda ini keliru.',
    },
    404: {
        title: 'Halaman tidak ditemukan',
        description:
            'Alamat yang dibuka salah, atau datanya sudah dipindahkan atau dihapus.',
    },
    429: {
        title: 'Terlalu banyak permintaan',
        description: 'Tunggu sebentar, lalu coba lagi.',
    },
    500: {
        title: 'Terjadi gangguan di server',
        description: 'Coba lagi beberapa saat lagi.',
    },
    503: {
        title: 'Aplikasi sedang dalam pemeliharaan',
        description: 'Silakan kembali beberapa saat lagi.',
    },
};

export default function ErrorPage({ status }: { status: number }) {
    const { title, description } = MESSAGES[status] ?? MESSAGES[500];

    return (
        <>
            <Head title={title} />
            <main className="bg-background text-foreground flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
                <p className="text-muted-foreground text-sm font-semibold">
                    Kesalahan {status}
                </p>
                <h1 className="max-w-md text-2xl font-bold">{title}</h1>
                <p className="text-muted-foreground max-w-md text-sm">
                    {description}
                </p>
                <Button asChild size="lg" className="mt-2">
                    <Link href={dashboard()}>Kembali ke Beranda</Link>
                </Button>
            </main>
        </>
    );
}
