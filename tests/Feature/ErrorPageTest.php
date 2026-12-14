<?php

use App\Models\User;
use Illuminate\Session\TokenMismatchException;
use Illuminate\Support\Facades\Route;
use Inertia\Testing\AssertableInertia as Assert;

test('a student opening a teacher page sees the friendly 403 page', function () {
    $this->actingAs(User::factory()->create(['role' => 'STUDENT']))
        ->get(route('teacher.class'))
        ->assertForbidden()
        ->assertInertia(fn (Assert $page) => $page->component('error')->where('status', 403));
});

test('unknown addresses show the friendly 404 page to guests and users', function () {
    $this->get('/alamat-ngawur')
        ->assertNotFound()
        ->assertInertia(fn (Assert $page) => $page->component('error')->where('status', 404));

    $this->actingAs(User::factory()->create())
        ->get('/alamat-ngawur')
        ->assertNotFound()
        ->assertInertia(fn (Assert $page) => $page->component('error'));
});

test('json requests still receive json errors', function () {
    $this->actingAs(User::factory()->create(['role' => 'STUDENT']))
        ->getJson(route('teacher.class'))
        ->assertForbidden()
        ->assertJsonStructure(['message']);
});

test('too many login attempts in the browser are reported under the email field', function () {
    $user = User::factory()->create();
    $attempt = fn () => $this->from(route('home'))
        ->withHeader('X-Inertia', 'true')
        ->post(route('login.store'), ['email' => $user->email, 'password' => 'salah']);

    foreach (range(1, 5) as $ignored) {
        $attempt();
    }

    $attempt()->assertRedirect(route('home'))->assertSessionHasErrors('email');

    expect(session('errors')->first('email'))->toStartWith('Terlalu banyak percobaan masuk.');
});

test('an expired page sends the user back with a warning', function () {
    Route::middleware('web')->get('/_test/expired', fn () => throw new TokenMismatchException);

    $this->from(route('home'))
        ->get('/_test/expired')
        ->assertRedirect(route('home'));
});

test('server errors show the friendly page only when debug is off', function () {
    Route::middleware('web')->get('/_test/broken', fn () => throw new RuntimeException('rusak'));

    config(['app.debug' => false]);

    $this->get('/_test/broken')
        ->assertStatus(500)
        ->assertInertia(fn (Assert $page) => $page->component('error')->where('status', 500));
});
