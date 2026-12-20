<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\LedgerController;
use Illuminate\Support\Facades\Route;

Route::middleware('throttle:auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
});

Route::middleware(['auth:sanctum', 'throttle:ledger'])->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/ledger', [LedgerController::class, 'show']);
    Route::post('/ledger/sync', [LedgerController::class, 'sync']);
});
