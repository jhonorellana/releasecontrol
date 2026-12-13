<?php

use App\Http\Controllers\Api\AuditEventController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CatalogController;
use App\Http\Controllers\Api\ClientActivationController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\EnvironmentStateController;
use App\Http\Controllers\Api\FollowUpController;
use App\Http\Controllers\Api\ModuleController;
use App\Http\Controllers\Api\PersonController;
use App\Http\Controllers\Api\ProjectController;
use App\Http\Controllers\Api\ReleaseController;
use App\Http\Controllers\Api\ReleaseItemController;
use App\Http\Controllers\Api\UserController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes — Project & Release Control System
|--------------------------------------------------------------------------
*/

// Public endpoints
Route::get('/health', fn () => response()->json(['status' => 'ok']));
Route::post('/auth/login', [AuthController::class, 'login'])->middleware('throttle:5,1');

// Authenticated routes allowed even when temporary password change is pending
Route::middleware(['auth:sanctum', 'active.user'])->group(function () {
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::post('/auth/change-password', [AuthController::class, 'changePassword']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);
});

// Operational routes requiring active session + permanent password
Route::middleware(['auth:sanctum', 'active.user', 'password.changed'])->group(function () {
    // Read-only endpoints accessible to all authenticated roles (Admin, Project Lead, Viewer)
    Route::get('/dashboard', [DashboardController::class, 'index']);
    Route::get('/catalogs', [CatalogController::class, 'index']);
    Route::get('/projects', [ProjectController::class, 'index']);
    Route::get('/projects/{project}', [ProjectController::class, 'show']);
    Route::get('/modules', [ModuleController::class, 'index']);
    Route::get('/releases', [ReleaseController::class, 'index']);
    Route::get('/release-items', [ReleaseItemController::class, 'index']);
    Route::get('/release-items/{release_item}', [ReleaseItemController::class, 'show']);
    Route::get('/people', [PersonController::class, 'index']);
    Route::get('/follow-ups', [FollowUpController::class, 'index']);
    Route::get('/audit-events', [AuditEventController::class, 'index']);

    // Project-scoped mutations (Admin OR assigned Project Lead of the target project)
    Route::post('/modules', [ModuleController::class, 'store']);
    Route::put('/modules/{module}', [ModuleController::class, 'update']);
    Route::patch('/modules/{module}', [ModuleController::class, 'update']);
    Route::delete('/modules/{module}', [ModuleController::class, 'destroy']);

    Route::post('/releases', [ReleaseController::class, 'store']);
    Route::put('/releases/{release}', [ReleaseController::class, 'update']);
    Route::patch('/releases/{release}', [ReleaseController::class, 'update']);
    Route::delete('/releases/{release}', [ReleaseController::class, 'destroy']);

    Route::post('/release-items', [ReleaseItemController::class, 'store']);
    Route::put('/release-items/{release_item}', [ReleaseItemController::class, 'update']);
    Route::patch('/release-items/{release_item}', [ReleaseItemController::class, 'update']);
    Route::delete('/release-items/{release_item}', [ReleaseItemController::class, 'destroy']);

    Route::post('/release-items/{id}/environment-states', [EnvironmentStateController::class, 'updateState']);
    Route::post('/release-items/{id}/client-activation', [ClientActivationController::class, 'updateActivation']);

    Route::post('/follow-ups', [FollowUpController::class, 'store']);
    Route::put('/follow-ups/{follow_up}', [FollowUpController::class, 'update']);
    Route::patch('/follow-ups/{follow_up}', [FollowUpController::class, 'update']);
    Route::delete('/follow-ups/{follow_up}', [FollowUpController::class, 'destroy']);

    // Administrator-only endpoints
    Route::middleware(['admin'])->group(function () {
        Route::post('/projects', [ProjectController::class, 'store']);
        Route::put('/projects/{project}', [ProjectController::class, 'update']);
        Route::patch('/projects/{project}', [ProjectController::class, 'update']);
        Route::delete('/projects/{project}', [ProjectController::class, 'destroy']);

        Route::post('/catalogs/values', [CatalogController::class, 'storeValue']);
        Route::put('/catalogs/values/{id}', [CatalogController::class, 'updateValue']);
        Route::delete('/catalogs/values/{id}', [CatalogController::class, 'destroyValue']);

        Route::post('/people', [PersonController::class, 'store']);
        Route::put('/people/{person}', [PersonController::class, 'update']);
        Route::patch('/people/{person}', [PersonController::class, 'update']);
        Route::delete('/people/{person}', [PersonController::class, 'destroy']);

        Route::get('/users', [UserController::class, 'index']);
        Route::post('/users', [UserController::class, 'store']);
        Route::put('/users/{user}', [UserController::class, 'update']);
        Route::patch('/users/{user}', [UserController::class, 'update']);
        Route::post('/users/{user}/reset-password', [UserController::class, 'resetPassword']);
    });
});
