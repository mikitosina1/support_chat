<?php

use Illuminate\Support\Facades\Route;
use Modules\SupportChat\App\Http\Controllers\SupportChatController;

Route::view('/support-chat/admin', 'react')
    ->middleware(['auth', 'verified', 'is_admin'])
    ->name('support-chat.admin');

Route::middleware(['auth', 'verified', 'is_admin'])
    ->prefix('admin/support-chat')
    ->name('admin.supportchat.')
    ->group(function () {
        Route::get('/', [SupportChatController::class, 'index'])->name('index');
        Route::get('/room/{room}', [SupportChatController::class, 'show'])->name('room.show');
    });
