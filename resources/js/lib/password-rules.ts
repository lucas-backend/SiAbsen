/** Ubah atribut `passwordrules` dari server menjadi kalimat syarat kata sandi. */
export function describePasswordRules(rules?: string | null): string {
    const parts = (rules ?? '').split(';').map((part) => part.trim());
    const minimum =
        parts
            .find((part) => part.startsWith('minlength:'))
            ?.replace('minlength:', '')
            .trim() ?? '8';
    const required = new Set(
        parts
            .filter((part) => part.startsWith('required:'))
            .map((part) => part.replace('required:', '').trim()),
    );

    const needs: string[] = [];

    if (required.has('upper')) {
        needs.push('huruf besar', 'huruf kecil');
    } else if (required.has('lower')) {
        needs.push('huruf');
    }

    if (required.has('digit')) {
        needs.push('angka');
    }

    if (required.has('special')) {
        needs.push('simbol');
    }

    if (needs.length === 0) {
        return `Minimal ${minimum} karakter.`;
    }

    const list =
        needs.length < 3
            ? needs.join(' dan ')
            : `${needs.slice(0, -1).join(', ')}, dan ${needs.at(-1)}`;

    return `Minimal ${minimum} karakter, berisi ${list}.`;
}
