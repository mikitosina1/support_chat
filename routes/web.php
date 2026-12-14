<?php

use Illuminate\Support\Facades\Route;

Route::view('/support-chat/admin', 'react')
    ->middleware(['auth', 'verified', 'is_admin'])
    ->name('support-chat.admin');
