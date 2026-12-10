<?php

use Illuminate\Support\Facades\Route;

// On the server, the React website and portals are built into public/spa.html (see Dockerfile).
// Every page address (/, /login, /admin/dashboard, /system/users ...) returns that page,
// and React shows the right screen. /api/..., /storage/... and /up are not affected.
// On your own computer you keep using http://localhost:5173 (npm run dev), so nothing changes there.
Route::get('/{any?}', function () {
    $page = public_path('spa.html');

    abort_unless(is_file($page), 404, 'The website is not built here. Use http://localhost:5173 while developing.');

    return response()->file($page, ['Cache-Control' => 'no-cache']);
})->where('any', '^(?!api(?:/|$)|storage(?:/|$)|up$).*$');
