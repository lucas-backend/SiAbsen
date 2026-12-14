import { Plus } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Button } from '@/components/ui/button';
import { encodeAttendanceQr } from '@/lib/attendance-qr';
import type { SessionWindow } from '@/lib/session-window';
import { cn } from '@/lib/utils';
import type { AttendanceSession } from '@/types';

type SessionQrCardProps = {
    session: AttendanceSession | null;
    state: SessionWindow;
    onCreate: () => void;
    className?: string;
};

/** QR hanya tampil selama server masih menerima scan untuk sesi ini. */
export default function SessionQrCard({
    session,
    state,
    onCreate,
    className,
}: SessionQrCardProps) {
    return (
        <div
            className={cn(
                'flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-gray-100 bg-white p-8 shadow-sm lg:min-h-[32rem]',
                className,
            )}
        >
            {session && state.active ? (
                <div className="w-full max-w-[14.5rem] rounded-2xl bg-white p-3 shadow-inner ring-1 ring-slate-200 md:max-w-[min(22rem,60vh)] lg:max-w-[min(28rem,65vh)]">
                    <QRCodeSVG
                        value={encodeAttendanceQr({
                            sessionId: session.id,
                            qrPayload: session.qr_payload,
                        })}
                        size={208}
                        marginSize={2}
                        level="M"
                        title="QR absensi kelas"
                        className="h-auto w-full"
                    />
                </div>
            ) : (
                <div className="text-center text-gray-600">
                    <h2 className="text-lg font-bold text-gray-900">
                        {session ? state.label : 'Belum ada sesi absensi'}
                    </h2>
                    <p className="mt-1 text-sm">
                        {state.phase === 'upcoming' &&
                            'QR akan tampil setelah scan dibuka.'}
                        {state.phase === 'ended' &&
                            'QR sesi ini sudah tidak berlaku.'}
                        {state.phase === 'none' &&
                            'Buka sesi baru untuk menampilkan QR.'}
                    </p>
                    <Button
                        type="button"
                        className="bg-brand text-brand-foreground hover:bg-brand/90 mt-4 min-h-11"
                        onClick={onCreate}
                    >
                        <Plus size={18} aria-hidden="true" /> Buka Sesi Baru
                    </Button>
                </div>
            )}
        </div>
    );
}
