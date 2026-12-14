import { Form } from '@inertiajs/react';
import UserController from '@/actions/App/Http/Controllers/Admin/UserController';
import FormField from '@/components/form-field';
import PasswordInput from '@/components/password-input';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { useReturnFocus } from '@/hooks/use-return-focus';
import type { AdminUser } from '@/types';

type ResetPasswordDialogProps = {
    /** `null` = dialog tertutup. */
    user: AdminUser | null;
    onClose: () => void;
    passwordHint: string;
};

export default function ResetPasswordDialog({
    user,
    onClose,
    passwordHint,
}: ResetPasswordDialogProps) {
    const focusProps = useReturnFocus();

    return (
        <Dialog
            open={user !== null}
            onOpenChange={(open) => {
                if (!open) {
                    onClose();
                }
            }}
        >
            <DialogContent className="[&>button]:hidden" {...focusProps}>
                <DialogHeader>
                    <DialogTitle>Ganti kata sandi</DialogTitle>
                    <DialogDescription>
                        Kata sandi baru untuk {user?.name}. {passwordHint}
                    </DialogDescription>
                </DialogHeader>

                {user && (
                    <Form
                        {...UserController.password.form(user.id)}
                        options={{ preserveScroll: true }}
                        resetOnError
                        onSuccess={onClose}
                        className="space-y-4"
                    >
                        {({ processing, errors }) => (
                            <>
                                <FormField
                                    id="new-password"
                                    label="Kata sandi baru"
                                    required
                                    error={errors.password}
                                >
                                    {(control) => (
                                        <PasswordInput
                                            {...control}
                                            name="password"
                                            autoComplete="new-password"
                                            autoFocus
                                            required
                                            className="min-h-11"
                                        />
                                    )}
                                </FormField>
                                <FormField
                                    id="new-password-confirmation"
                                    label="Ulangi kata sandi"
                                    required
                                >
                                    {(control) => (
                                        <PasswordInput
                                            {...control}
                                            name="password_confirmation"
                                            autoComplete="new-password"
                                            required
                                            className="min-h-11"
                                        />
                                    )}
                                </FormField>
                                <DialogFooter>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        className="min-h-11"
                                        onClick={onClose}
                                    >
                                        Batal
                                    </Button>
                                    <Button
                                        type="submit"
                                        className="min-h-11"
                                        disabled={processing}
                                    >
                                        {processing
                                            ? 'Menyimpan...'
                                            : 'Ganti Kata Sandi'}
                                    </Button>
                                </DialogFooter>
                            </>
                        )}
                    </Form>
                )}
            </DialogContent>
        </Dialog>
    );
}
