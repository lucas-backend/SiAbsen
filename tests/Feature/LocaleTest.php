<?php

use App\Models\User;

test('a failed login is explained in Indonesian', function () {
    $user = User::factory()->create();

    $this->post(route('login.store'), ['email' => $user->email, 'password' => 'salah'])
        ->assertSessionHasErrors(['email' => 'Email atau kata sandi salah.']);
});

test('validation messages are Indonesian and use readable field names', function () {
    $this->actingAs(User::factory()->create())
        ->patch(route('profile.update'), ['name' => '', 'email' => 'bukan-email'])
        ->assertSessionHasErrors([
            'name' => 'Nama wajib diisi.',
            'email' => 'Email harus berupa alamat email yang valid.',
        ]);
});

test('the document declares the Indonesian language', function () {
    $this->get(route('home'))->assertSee('<html lang="id"', false);
});
