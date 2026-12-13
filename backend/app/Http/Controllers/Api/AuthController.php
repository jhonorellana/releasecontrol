<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditEvent;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        $email = strtolower(trim($validated['email']));
        $user = User::with('person')->whereRaw('LOWER(email) = ?', [$email])->first();

        if (!$user || !$user->password || !Hash::check($validated['password'], $user->password)) {
            return response()->json([
                'message' => 'Invalid email or password.',
            ], 401);
        }

        if (!$user->is_active) {
            return response()->json([
                'code' => 'ACCOUNT_DISABLED',
                'message' => 'Your account is inactive. Please contact an administrator.',
            ], 403);
        }

        $now = Carbon::now();
        $user->forceFill(['last_login_at' => $now])->save();

        $token = $user->createToken('spa-web')->plainTextToken;

        AuditEvent::create([
            'entity_type' => 'user',
            'entity_id' => $user->id,
            'event_type' => 'user_logged_in',
            'changes' => ['email' => $user->email, 'role' => $user->role],
            'context' => ['ip' => $request->ip()],
            'actor_person_id' => $user->person_id,
            'actor_name' => $user->name,
            'occurred_at' => $now,
            'created_at' => $now,
        ]);

        return response()->json([
            'token' => $token,
            'user' => $this->serializeUser($user),
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        $user = $request->user()->load('person');

        return response()->json([
            'user' => $this->serializeUser($user),
        ]);
    }

    public function changePassword(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'current_password' => 'required|string',
            'new_password' => 'required|string|min:8|max:100|confirmed|different:current_password',
        ]);

        if (!$user->password || !Hash::check($validated['current_password'], $user->password)) {
            return response()->json([
                'message' => 'Current password is incorrect.',
                'errors' => [
                    'current_password' => ['Current password is incorrect.'],
                ],
            ], 422);
        }

        $now = Carbon::now();
        $user->update([
            'password' => $validated['new_password'],
            'must_change_password' => false,
        ]);

        AuditEvent::create([
            'entity_type' => 'user',
            'entity_id' => $user->id,
            'event_type' => 'password_changed',
            'changes' => ['must_change_password' => false],
            'context' => ['ip' => $request->ip()],
            'actor_person_id' => $user->person_id,
            'actor_name' => $user->name,
            'occurred_at' => $now,
            'created_at' => $now,
        ]);

        return response()->json([
            'message' => 'Password updated successfully.',
            'user' => $this->serializeUser($user->fresh('person')),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()?->delete();

        return response()->json([
            'message' => 'Signed out successfully.',
        ]);
    }

    public static function serializeUser(User $user): array
    {
        $user->loadMissing('person');

        return [
            'id' => $user->id,
            'person_id' => $user->person_id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role,
            'must_change_password' => (bool) $user->must_change_password,
            'is_active' => (bool) $user->is_active,
            'last_login_at' => $user->last_login_at,
            'person' => $user->person,
            'editable_project_ids' => $user->editableProjectIds(),
        ];
    }
}
