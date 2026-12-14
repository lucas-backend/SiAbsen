<?php

use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('guests see the login page at the root', function () {
    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('auth/login'));
});

test('signed in users are redirected from the root to the dashboard', function () {
    $this->actingAs(User::factory()->create())
        ->get(route('home'))
        ->assertRedirect(route('dashboard'));
});
