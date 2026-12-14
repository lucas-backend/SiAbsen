import { useCallback, useEffect, useRef, useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import { BrowserQRCodeReader, type IScannerControls } from '@zxing/browser';
import {
    ChevronLeft,
    Check,
    Loader2,
    MapPin,
    MapPinOff,
    QrCode,
    RefreshCw,
} from 'lucide-react';
import OutOfRangeAlertModal from '@/components/modal-peringatan';
import StandalonePage from '@/components/standalone-page';
import { useGeolocation } from '@/hooks/use-geolocation';
import type { GeoPosition } from '@/hooks/use-geolocation';
import { ApiError, apiRequest } from '@/lib/api';
import { decodeAttendanceQr } from '@/lib/attendance-qr';
import { formatClock } from '@/lib/format';
import { dashboard } from '@/routes';
import attendance from '@/routes/attendance';
import type { AttendanceRecord } from '@/types';

type ScannerView = 'scan' | 'success' | 'failed';

interface AttendanceStatusProps {
    initialView?: ScannerView;
}

/** Posisi yang lebih tua dari ini diminta ulang saat mengirim scan. */
const POSITION_MAX_AGE_MS = 60_000;

function resultTitle(record: AttendanceRecord): string {
    if (record.already_recorded) {
        if (record.status === 'IZIN') {
            return 'Anda Tercatat Izin';
        }

        if (record.status === 'SAKIT') {
            return 'Anda Tercatat Sakit';
        }

        return 'Sudah Absen';
    }

    return record.status === 'TERLAMBAT' ? 'Absen Terlambat' : 'Absen Berhasil';
}

function resultMessage(record: AttendanceRecord): string {
    if (record.status === 'IZIN' || record.status === 'SAKIT') {
        return 'Pengajuan Anda untuk sesi ini sudah disetujui, jadi Anda tidak perlu scan.';
    }

    const sentences: string[] = [];

    if (record.already_recorded) {
        sentences.push(
            `Anda sudah absen pukul ${formatClock(record.scanned_at)}.`,
        );
    }

    if (record.location_status === 'DI_LUAR_RADIUS') {
        sentences.push(
            `Kehadiran tercatat, tetapi Anda berada ±${record.distance_meters ?? 0} m dari titik kelas (di luar radius).`,
        );
    } else if (record.location_status === 'TIDAK_TERVERIFIKASI') {
        sentences.push(
            'Kehadiran tercatat, tetapi lokasi belum terverifikasi. Aktifkan lokasi lalu scan ulang sebelum sesi berakhir.',
        );
    } else if (!record.already_recorded) {
        sentences.push(
            record.location_status === 'SESUAI'
                ? 'Kehadiran Anda telah tercatat dan lokasinya sesuai.'
                : 'Kehadiran Anda telah tercatat.',
        );
    }

    if (!record.already_recorded && record.status === 'TERLAMBAT') {
        sentences.push(`Anda terlambat ${record.late_minutes ?? 0} menit.`);
    }

    return sentences.join(' ');
}

export default function AttendanceScanner({
    initialView = 'scan',
}: AttendanceStatusProps) {
    const [view, setView] = useState<ScannerView>(initialView);
    const [result, setResult] = useState<AttendanceRecord | null>(null);
    const [failMessage, setFailMessage] = useState('');
    const [cameraError, setCameraError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isScanning, setIsScanning] = useState(false);
    const [restartKey, setRestartKey] = useState(0);
    const [showAlertModal, setShowAlertModal] = useState(false);

    const videoRef = useRef<HTMLVideoElement | null>(null);
    const controlsRef = useRef<IScannerControls | null>(null);
    const readerRef = useRef<BrowserQRCodeReader | null>(null);
    const decodedRef = useRef(false);

    const {
        getPosition,
        error: locationError,
        status: locationStatus,
        isLoading: isLocating,
    } = useGeolocation();
    const positionRef = useRef<{ value: GeoPosition; at: number } | null>(null);
    const locatingRef = useRef<Promise<GeoPosition | null> | null>(null);

    // Satu permintaan lokasi dalam satu waktu; hasilnya dipakai bersama.
    const locate = useCallback((): Promise<GeoPosition | null> => {
        locatingRef.current ??= getPosition().then((value) => {
            positionRef.current = value ? { value, at: Date.now() } : null;
            locatingRef.current = null;

            return value;
        });

        return locatingRef.current;
    }, [getPosition]);

    const recentPosition = useCallback((): Promise<GeoPosition | null> => {
        const cached = positionRef.current;

        return cached && Date.now() - cached.at < POSITION_MAX_AGE_MS
            ? Promise.resolve(cached.value)
            : locate();
    }, [locate]);

    // Minta lokasi sejak halaman dibuka, bersamaan dengan kamera.
    useEffect(() => {
        if (view === 'scan') {
            void locate();
        }
    }, [view, restartKey, locate]);

    const stopScanner = useCallback(() => {
        controlsRef.current?.stop();
        controlsRef.current = null;
        setIsScanning(false);
    }, []);

    const submitScan = useCallback(
        async (text: string) => {
            stopScanner();
            setIsSubmitting(true);

            const parsed = decodeAttendanceQr(text);

            if (!parsed) {
                setFailMessage(
                    'QR tidak dikenali. Pastikan Anda memindai QR kelas yang valid.',
                );
                setView('failed');
                setIsSubmitting(false);

                return;
            }

            const position = await recentPosition();

            try {
                const response = await apiRequest<{ data: AttendanceRecord }>(
                    attendance.scan.store({
                        attendanceSession: parsed.sessionId,
                    }).url,
                    {
                        method: 'POST',
                        body: {
                            qr_payload: parsed.qrPayload,
                            latitude: position?.latitude ?? null,
                            longitude: position?.longitude ?? null,
                        },
                    },
                );

                setResult(response.data);
                setView('success');
            } catch (error) {
                if (error instanceof ApiError) {
                    setFailMessage(
                        error.firstError('scan') ??
                            error.firstError('qr_payload') ??
                            error.message,
                    );
                } else {
                    setFailMessage(
                        'Terjadi kesalahan saat memproses absensi. Coba lagi.',
                    );
                }

                setView('failed');
            } finally {
                setIsSubmitting(false);
            }
        },
        [recentPosition, stopScanner],
    );

    useEffect(() => {
        if (view !== 'scan') {
            return;
        }

        let cancelled = false;

        setCameraError(null);
        decodedRef.current = false;

        const start = async () => {
            if (!videoRef.current || controlsRef.current) {
                return;
            }

            try {
                const reader = readerRef.current ?? new BrowserQRCodeReader();

                readerRef.current = reader;

                const controls = await reader.decodeFromVideoDevice(
                    undefined,
                    videoRef.current,
                    (scanResult) => {
                        if (scanResult && !decodedRef.current) {
                            decodedRef.current = true;
                            void submitScan(scanResult.getText());
                        }
                    },
                );

                if (cancelled) {
                    controls.stop();

                    return;
                }

                controlsRef.current = controls;
                setIsScanning(true);
            } catch (error) {
                if (cancelled) {
                    return;
                }

                const denied =
                    error instanceof DOMException &&
                    (error.name === 'NotAllowedError' ||
                        error.name === 'PermissionDeniedError');

                setCameraError(
                    denied
                        ? 'Izin kamera ditolak. Aktifkan akses kamera lalu coba lagi.'
                        : 'Kamera tidak dapat diakses. Gunakan HTTPS dan pastikan perangkat memiliki kamera.',
                );
            }
        };

        void start();

        return () => {
            cancelled = true;
            stopScanner();
        };
    }, [view, restartKey, submitScan, stopScanner]);

    if (view === 'scan') {
        return (
            <>
                <Head title="Scan QR Absen" />
                <div className="flex min-h-dvh flex-col justify-between bg-[#4a4a4a]">
                    <div className="mx-auto flex w-full max-w-5xl items-center gap-4 px-6 pt-12 text-white md:pt-6">
                        <Link
                            href={dashboard()}
                            aria-label="Kembali"
                            className="-ml-2 flex size-11 items-center justify-center rounded-full text-white hover:bg-white/10"
                        >
                            <ChevronLeft size={28} aria-hidden="true" />
                        </Link>
                        <h1 className="text-lg font-medium">Scan QR Absen</h1>
                    </div>

                    <div className="flex flex-1 flex-col items-center justify-center px-6 py-6">
                        <div className="relative flex aspect-square w-[min(75vw,55dvh,28rem)] flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-white/60 bg-black/40 p-1 text-white">
                            <div className="absolute top-2 left-2 z-10 h-6 w-6 rounded-tl-sm border-t-4 border-l-4 border-teal-400" />
                            <div className="absolute top-2 right-2 z-10 h-6 w-6 rounded-tr-sm border-t-4 border-r-4 border-teal-400" />
                            <div className="absolute bottom-2 left-2 z-10 h-6 w-6 rounded-bl-sm border-b-4 border-l-4 border-teal-400" />
                            <div className="absolute right-2 bottom-2 z-10 h-6 w-6 rounded-br-sm border-r-4 border-b-4 border-teal-400" />

                            <video
                                ref={videoRef}
                                className="h-full w-full rounded-xl object-cover"
                                muted
                                playsInline
                            />

                            {!isScanning && !cameraError && (
                                <div className="absolute inset-0 flex flex-col items-center justify-center">
                                    <Loader2
                                        size={40}
                                        className="animate-spin text-white/70"
                                    />
                                    <p className="mt-2 text-xs text-white/70">
                                        Menyalakan kamera...
                                    </p>
                                </div>
                            )}

                            {cameraError && (
                                <div className="absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
                                    <QrCode
                                        size={48}
                                        className="text-white/40"
                                    />
                                    <p className="mt-3 text-xs text-white/80">
                                        {cameraError}
                                    </p>
                                </div>
                            )}

                            {isSubmitting && (
                                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/60">
                                    <Loader2
                                        size={40}
                                        className="animate-spin text-teal-400"
                                    />
                                    <p className="mt-2 text-xs text-white">
                                        Memproses absensi...
                                    </p>
                                </div>
                            )}
                        </div>

                        {cameraError && (
                            <button
                                type="button"
                                onClick={() => setRestartKey((key) => key + 1)}
                                className="mt-6 flex items-center gap-2 rounded-full border border-white/40 bg-white/10 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-white/20"
                            >
                                <RefreshCw size={14} /> Coba Nyalakan Kamera
                            </button>
                        )}

                        {!cameraError && (
                            <p className="mt-6 text-center text-xs text-white/60">
                                Arahkan kamera ke QR Code kelas
                            </p>
                        )}
                    </div>

                    <div className="mx-auto w-full rounded-t-3xl bg-white p-6 pb-10 md:mb-8 md:max-w-md md:rounded-3xl md:pb-6">
                        <div role="status" aria-live="polite">
                            {locationStatus === 'denied' ||
                            locationStatus === 'unavailable' ? (
                                <div className="flex flex-col items-center gap-3 text-center">
                                    <p className="flex items-start gap-2 text-sm font-medium text-rose-700">
                                        <MapPinOff
                                            size={18}
                                            className="mt-0.5 shrink-0"
                                            aria-hidden="true"
                                        />
                                        {locationError ??
                                            'Lokasi tidak tersedia. Kehadiran akan dicatat tanpa verifikasi lokasi.'}
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => void locate()}
                                        disabled={isLocating}
                                        className="border-brand text-brand min-h-11 rounded-full border px-5 text-sm font-semibold disabled:opacity-60"
                                    >
                                        {isLocating
                                            ? 'Mencari lokasi...'
                                            : 'Aktifkan lokasi'}
                                    </button>
                                </div>
                            ) : locationStatus === 'granted' && !isLocating ? (
                                <p className="flex items-center justify-center gap-2 py-3 text-sm font-semibold text-emerald-700">
                                    <MapPin size={18} aria-hidden="true" />
                                    Lokasi aktif
                                </p>
                            ) : (
                                <p className="flex items-center justify-center gap-2 py-3 text-sm font-medium text-gray-700">
                                    <Loader2
                                        size={18}
                                        className="animate-spin"
                                        aria-hidden="true"
                                    />
                                    Mencari lokasi...
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            </>
        );
    }

    const isSuccess = view === 'success' && result !== null;
    const isOutOfRadius = result?.location_status === 'DI_LUAR_RADIUS';
    const isUnverified =
        isSuccess &&
        result.status !== 'IZIN' &&
        result.status !== 'SAKIT' &&
        result.location_status === 'TIDAK_TERVERIFIKASI';

    const scanAgain = () => {
        setResult(null);
        setFailMessage('');
        setRestartKey((key) => key + 1);
        setView('scan');
    };

    return (
        <>
            <Head title={isSuccess ? resultTitle(result) : 'Absen Gagal'} />
            <StandalonePage className="flex flex-col bg-white md:items-center md:justify-center md:bg-slate-100 md:p-8">
                <div className="flex w-full flex-1 flex-col items-center justify-center px-6 text-center md:max-w-lg md:flex-none md:rounded-3xl md:bg-white md:px-10 md:pt-12 md:shadow-xl">
                    <div className="flex w-full flex-1 flex-col items-center justify-center">
                        {isSuccess ? (
                            <div className="text-brand mb-8">
                                <Check
                                    size={120}
                                    strokeWidth={1}
                                    aria-hidden="true"
                                />
                            </div>
                        ) : (
                            <div
                                aria-hidden="true"
                                className="bg-brand mb-8 flex h-32 w-28 flex-col items-center justify-center rounded-t-full rounded-b-full shadow-lg"
                            >
                                <div className="mb-2 h-12 w-4 rounded-sm bg-white" />
                                <div className="h-4 w-4 rounded-sm bg-white" />
                            </div>
                        )}

                        <h1 className="mb-4 text-4xl font-bold tracking-tight text-black">
                            {isSuccess ? resultTitle(result) : 'Absen Gagal'}
                        </h1>
                        <p
                            role="status"
                            className="mb-8 px-2 text-sm font-semibold text-black"
                        >
                            {isSuccess ? resultMessage(result) : failMessage}
                        </p>

                        {!isSuccess && (
                            <p className="mb-8 px-2 text-sm text-gray-700">
                                Jika masalah berlanjut, minta guru mencatat
                                kehadiran Anda.
                            </p>
                        )}

                        {isSuccess && isOutOfRadius && (
                            <button
                                type="button"
                                onClick={() => setShowAlertModal(true)}
                                className="text-brand mb-4 flex min-h-11 items-center gap-1 text-sm font-semibold underline"
                            >
                                <MapPin size={16} aria-hidden="true" /> Lihat
                                Detail Lokasi
                            </button>
                        )}
                    </div>

                    <div className="w-full space-y-3 pb-10">
                        {(!isSuccess || isUnverified) && (
                            <button
                                type="button"
                                onClick={scanAgain}
                                className="border-brand text-brand w-full rounded-xl border py-3.5 font-semibold transition-transform active:scale-95"
                            >
                                {isSuccess ? 'Scan Ulang' : 'Coba Scan Lagi'}
                            </button>
                        )}
                        <Link
                            href={dashboard()}
                            className="bg-brand text-brand-foreground block w-full rounded-xl py-4 text-center font-semibold shadow-md transition-transform active:scale-95"
                        >
                            Kembali ke Beranda
                        </Link>
                    </div>
                </div>

                {isSuccess && isOutOfRadius && (
                    <OutOfRangeAlertModal
                        isOpen={showAlertModal}
                        onClose={() => setShowAlertModal(false)}
                        message={`Kehadiran tercatat, tetapi lokasi Anda berjarak ±${result.distance_meters ?? 0} m dari titik kelas.`}
                    />
                )}
            </StandalonePage>
        </>
    );
}
