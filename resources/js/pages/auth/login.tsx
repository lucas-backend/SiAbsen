import { Head, useForm } from '@inertiajs/react';
import React, { useEffect, useState, useSyncExternalStore } from 'react';
import FormField from '@/components/form-field';
import PasswordInput from '@/components/password-input';
import StandalonePage from '@/components/standalone-page';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { login } from '@/routes';

const SPLASH_KEY = 'siabsen.splash-shown';
const SPLASH_DURATION = 800;

/** Splash hanya sekali per sesi browser dan tidak untuk yang mengurangi gerak. */
function shouldShowSplash(): boolean {
    try {
        return (
            window.sessionStorage.getItem(SPLASH_KEY) === null &&
            !window.matchMedia('(prefers-reduced-motion: reduce)').matches
        );
    } catch {
        return false;
    }
}

const subscribeNothing = () => () => {};

const inputClass = 'h-auto rounded-xl border-gray-200 bg-white py-4';
const errorClass = '[&_[role=alert]]:text-rose-600!';

export default function Login({ status }: { status?: string }) {
    const wantsSplash = useSyncExternalStore(
        subscribeNothing,
        shouldShowSplash,
        () => false,
    );
    const [splashDone, setSplashDone] = useState(false);
    const showSplash = wantsSplash && !splashDone;

    const finishSplash = () => {
        try {
            window.sessionStorage.setItem(SPLASH_KEY, '1');
        } catch {
            // Penyimpanan diblokir: splash cukup dilewati.
        }

        setSplashDone(true);
    };

    const { data, setData, post, processing, errors } = useForm({
        email: '',
        password: '',
        remember: true,
    });

    useEffect(() => {
        if (!showSplash) {
            return;
        }

        const timer = setTimeout(finishSplash, SPLASH_DURATION);

        return () => clearTimeout(timer);
    }, [showSplash]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        post(login().url);
    };

    if (showSplash) {
        return (
            <>
                <Head title="Masuk" />
                <button
                    type="button"
                    onClick={finishSplash}
                    aria-label="Lewati layar pembuka"
                    className="bg-brand flex min-h-dvh w-full cursor-pointer flex-col items-center justify-center select-none"
                >
                    <span className="animate-pulse text-3xl font-medium tracking-wide text-white italic">
                        SiAbsen
                    </span>
                </button>
            </>
        );
    }

    return (
        <>
            <Head title="Masuk" />
            <StandalonePage className="flex flex-col md:items-center md:justify-center md:bg-slate-100 md:p-8 lg:items-stretch lg:bg-slate-50 lg:p-0">
                <div className="flex w-full flex-1 flex-col bg-slate-50 md:max-w-md md:flex-none md:overflow-hidden md:rounded-3xl md:shadow-2xl lg:grid lg:max-w-none lg:flex-1 lg:grid-cols-2 lg:rounded-none lg:shadow-none">
                    {/* Header Biru */}
                    <div className="bg-brand relative overflow-hidden rounded-br-[100px] px-6 pt-12 pb-8 lg:flex lg:flex-col lg:justify-center lg:rounded-br-[160px] lg:px-16 xl:px-24">
                        <div className="absolute top-0 right-0 -mt-10 -mr-10 h-48 w-48 rounded-full bg-white/5 blur-sm"></div>
                        <p className="mb-8 text-center text-xl font-medium text-white italic lg:text-left lg:text-3xl">
                            SiAbsen
                        </p>
                        <p className="text-sm text-blue-100">
                            Selamat datang di SiAbsen
                        </p>
                        <h1 className="mt-1 text-2xl font-bold text-white lg:text-4xl">
                            Masuk Ke Akun Anda
                        </h1>
                    </div>

                    <div className="flex flex-1 flex-col lg:justify-center">
                        <div className="lg:mx-auto lg:w-full lg:max-w-md">
                            {status && (
                                <div
                                    role="status"
                                    className="mx-6 mt-4 rounded-xl bg-emerald-50 p-3 text-sm font-medium text-emerald-700"
                                >
                                    {status}
                                </div>
                            )}

                            <form
                                onSubmit={handleSubmit}
                                className="mt-10 space-y-5 px-6"
                            >
                                <FormField
                                    id="email"
                                    label="Email sekolah"
                                    error={errors.email}
                                    className={errorClass}
                                >
                                    {(control) => (
                                        <Input
                                            {...control}
                                            type="email"
                                            name="email"
                                            autoComplete="username"
                                            autoFocus
                                            required
                                            value={data.email}
                                            onChange={(e) =>
                                                setData('email', e.target.value)
                                            }
                                            placeholder="nama@sekolah.sch.id"
                                            className={`${inputClass} px-4`}
                                        />
                                    )}
                                </FormField>

                                <FormField
                                    id="password"
                                    label="Kata sandi"
                                    error={errors.password}
                                    className={errorClass}
                                >
                                    {(control) => (
                                        <PasswordInput
                                            {...control}
                                            name="password"
                                            autoComplete="current-password"
                                            required
                                            value={data.password}
                                            onChange={(e) =>
                                                setData(
                                                    'password',
                                                    e.target.value,
                                                )
                                            }
                                            className={`${inputClass} pr-12 pl-4`}
                                        />
                                    )}
                                </FormField>

                                <div className="flex justify-end">
                                    <Dialog>
                                        <DialogTrigger asChild>
                                            <button
                                                type="button"
                                                className="text-brand min-h-11 text-sm font-semibold hover:underline"
                                            >
                                                Lupa kata sandi?
                                            </button>
                                        </DialogTrigger>
                                        <DialogContent className="max-w-sm [&>button]:hidden">
                                            <DialogHeader>
                                                <DialogTitle>
                                                    Lupa kata sandi?
                                                </DialogTitle>
                                                <DialogDescription>
                                                    Hubungi Tata Usaha (TU) atau
                                                    admin sekolah untuk mengatur
                                                    ulang kata sandi Anda.
                                                </DialogDescription>
                                            </DialogHeader>
                                            <DialogFooter>
                                                <DialogClose asChild>
                                                    <Button type="button">
                                                        Mengerti
                                                    </Button>
                                                </DialogClose>
                                            </DialogFooter>
                                        </DialogContent>
                                    </Dialog>
                                </div>

                                <Button
                                    type="submit"
                                    disabled={processing}
                                    className="bg-brand text-brand-foreground hover:bg-brand/90 h-auto w-full rounded-xl py-4 font-semibold shadow-md"
                                >
                                    {processing ? 'Memproses...' : 'Masuk'}
                                </Button>
                            </form>
                        </div>

                        <div className="mt-auto py-6 text-center text-xs text-gray-600 lg:mt-12">
                            SiAbsen &copy; {new Date().getFullYear()}
                        </div>
                    </div>
                </div>
            </StandalonePage>
        </>
    );
}
