<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\BookController;
use App\Http\Controllers\CategoryController;
use App\Http\Controllers\CirculationController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\SettingController;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
*/

// Public Authentication Routes
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);

// Public Catalog Routes (OPAC)
Route::get('/books', [BookController::class, 'index']);
Route::get('/books/{id}', [BookController::class, 'show']);
Route::get('/categories', [CategoryController::class, 'index']);

// Protected Routes
Route::middleware('auth.token')->group(function () {
    // Auth Profile
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/change-password', [AuthController::class, 'changePassword']);
    
    // Shared Dashboard Stats (Differentiates internally by role)
    Route::get('/dashboard/stats', [DashboardController::class, 'stats']);

    // ==========================================
    // Member Only Routes
    // ==========================================
    Route::middleware('auth.token:member')->group(function () {
        Route::post('/circulation/reserve', [CirculationController::class, 'reserve']);
        Route::get('/circulation/my-active', [CirculationController::class, 'activeCirculation']);
        Route::get('/circulation/my-history', [CirculationController::class, 'circulationHistory']);
        Route::get('/circulation/my-fines', [CirculationController::class, 'listFines']);
    });

    // ==========================================
    // Staff/Admin Routes (Shared staff access)
    // ==========================================
    Route::middleware('auth.token:staff,admin')->group(function () {
        // System Settings
        Route::get('/settings', [SettingController::class, 'getSettings']);
        Route::post('/settings', [SettingController::class, 'updateSettings']);

        // Circulation Approvals & Operations
        Route::post('/circulation/approve/{id}', [CirculationController::class, 'approveBorrow']);
        Route::post('/circulation/return/{id}', [CirculationController::class, 'returnBook']);
        Route::post('/circulation/fines/pay/{id}', [CirculationController::class, 'payFine']);
        
        // Full list operations for staff
        Route::get('/circulation/active', [CirculationController::class, 'activeCirculation']);
        Route::get('/circulation/history', [CirculationController::class, 'circulationHistory']);
        Route::get('/circulation/fines', [CirculationController::class, 'listFines']);

        // User approvals and toggles
        Route::get('/users', [UserController::class, 'index']);
        Route::post('/users/approve/{id}', [UserController::class, 'approve']);
        Route::post('/users/toggle-status/{id}', [UserController::class, 'toggleStatus']);

        // Categories Write CRUD
        Route::post('/categories', [CategoryController::class, 'store']);
        Route::put('/categories/{id}', [CategoryController::class, 'update']);
        Route::delete('/categories/{id}', [CategoryController::class, 'destroy']);

        // Books Write CRUD
        Route::post('/books', [BookController::class, 'store']);
        Route::put('/books/{id}', [BookController::class, 'update']);
        Route::delete('/books/{id}', [BookController::class, 'destroy']);
    });
});
