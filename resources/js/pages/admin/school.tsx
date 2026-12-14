import { useState } from 'react';
import { Form, Head } from '@inertiajs/react';
import { ExternalLink, MapPin } from 'lucide-react';
import SchoolSettingController from '@/actions/App/Http/Controllers/Admin/SchoolSettingController';
import FormField from '@/components/form-field';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useGeolocation } from '@/hooks/use-geolocation';
import school from '@/routes/admin/school';

type PageProps = {
    school: {
        name: string;
        latitude: number | null;
        longitude: number | null;
        radius_meters: number | null;
    } | null;
    defaultRadius: number;
};

export default function AdminSchool({
    school: current,
    defaultRadius,
}: PageProps) {
    const [latitude, setLatitude] = useState(String(current?.latitude ?? ''));
    const [longitude, setLongitude] = useState(
        String(current?.longitude ?? ''),
    );
    const [locationFailed, setLocationFailed] = useState(false);
    const { getPosition, isLoading: isLocating } = useGeolocation();

    const useMyLocation = async () => {
        const position = await getPosition();

        setLocationFailed(position === null);

        if (position) {
            setLatitude(position.latitude.toFixed(7));
            setLongitude(position.longitude.toFixed(7));
        }
    };

    const mapUrl =
        latitude && longitude
            ? `https://www.google.com/maps?q=${encodeURIComponent(latitude)},${encodeURIComponent(longitude)}`
            : null;

    return (
        <>
            <Head title="Sekolah" />

            <div className="flex w-full max-w-xl flex-1 flex-col gap-6 p-4 md:p-6">
                <div>
                    <h1 className="text-brand text-xl font-bold">
                        Lokasi Sekolah
                    </h1>
                    <p className="text-muted-foreground text-sm">
                        Dipakai untuk memeriksa lokasi absen di kelas yang tidak
                        punya lokasi sendiri.
                    </p>
                </div>

                <Form
                    {...SchoolSettingController.update.form()}
                    options={{ preserveScroll: true }}
                    className="space-y-4"
                >
                    {({ processing, errors }) => (
                        <>
                            <FormField
                                id="name"
                                label="Nama sekolah"
                                required
                                error={errors.name}
                            >
                                {(control) => (
                                    <Input
                                        {...control}
                                        name="name"
                                        defaultValue={current?.name ?? ''}
                                        maxLength={150}
                                        required
                                        className="min-h-11"
                                    />
                                )}
                            </FormField>

                            <div className="grid grid-cols-2 gap-3">
                                <FormField
                                    id="latitude"
                                    label="Lintang"
                                    required
                                    error={errors.latitude}
                                >
                                    {(control) => (
                                        <Input
                                            {...control}
                                            type="number"
                                            step="any"
                                            name="latitude"
                                            value={latitude}
                                            onChange={(event) =>
                                                setLatitude(event.target.value)
                                            }
                                            required
                                            className="min-h-11"
                                        />
                                    )}
                                </FormField>
                                <FormField
                                    id="longitude"
                                    label="Bujur"
                                    required
                                    error={errors.longitude}
                                >
                                    {(control) => (
                                        <Input
                                            {...control}
                                            type="number"
                                            step="any"
                                            name="longitude"
                                            value={longitude}
                                            onChange={(event) =>
                                                setLongitude(event.target.value)
                                            }
                                            required
                                            className="min-h-11"
                                        />
                                    )}
                                </FormField>
                            </div>

                            <div className="flex flex-wrap items-center gap-3">
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="min-h-11"
                                    disabled={isLocating}
                                    onClick={() => void useMyLocation()}
                                >
                                    <MapPin aria-hidden="true" />
                                    {isLocating
                                        ? 'Mencari lokasi...'
                                        : 'Gunakan lokasi saya sekarang'}
                                </Button>
                                {mapUrl && (
                                    <a
                                        href={mapUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="text-brand inline-flex min-h-11 items-center gap-1 text-sm font-medium underline"
                                    >
                                        Lihat di peta
                                        <ExternalLink
                                            size={14}
                                            aria-hidden="true"
                                        />
                                    </a>
                                )}
                            </div>
                            {locationFailed && (
                                <InputError message="Lokasi tidak bisa diambil. Periksa izin lokasi, atau isi manual." />
                            )}

                            <FormField
                                id="radius_meters"
                                label="Radius (meter)"
                                required
                                error={errors.radius_meters}
                            >
                                {(control) => (
                                    <Input
                                        {...control}
                                        type="number"
                                        min={1}
                                        name="radius_meters"
                                        defaultValue={
                                            current?.radius_meters ??
                                            defaultRadius
                                        }
                                        required
                                        className="min-h-11"
                                    />
                                )}
                            </FormField>

                            <Button
                                type="submit"
                                className="min-h-11"
                                disabled={processing}
                            >
                                {processing ? 'Menyimpan...' : 'Simpan'}
                            </Button>
                        </>
                    )}
                </Form>
            </div>
        </>
    );
}

AdminSchool.layout = {
    breadcrumbs: [{ title: 'Sekolah', href: school.edit() }],
};
