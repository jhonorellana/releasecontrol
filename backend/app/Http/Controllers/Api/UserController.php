<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditEvent;
use App\Models\Person;
use App\Models\Project;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class UserController extends Controller
{
    public function index(): JsonResponse
    {
        $allProjects = Project::with('editors:id')
            ->select(['id', 'name', 'code', 'owner_person_id'])
            ->get();

        $projectsByPerson = [];
        foreach ($allProjects as $proj) {
            $summary = ['id' => $proj->id, 'name' => $proj->name, 'code' => $proj->code];
            if ($proj->owner_person_id) {
                $projectsByPerson[(int) $proj->owner_person_id][$proj->id] = $summary;
            }
            foreach ($proj->editors as $editor) {
                $projectsByPerson[(int) $editor->id][$proj->id] = $summary;
            }
        }

        $users = User::with('person')
            ->orderBy('name', 'asc')
            ->get()
            ->map(function (User $u) use ($projectsByPerson) {
                $led = $u->person_id ? array_values($projectsByPerson[(int) $u->person_id] ?? []) : [];
                return [
                    'id' => $u->id,
                    'person_id' => $u->person_id,
                    'name' => $u->name,
                    'email' => $u->email,
                    'role' => $u->role,
                    'must_change_password' => (bool) $u->must_change_password,
                    'is_active' => (bool) $u->is_active,
                    'last_login_at' => $u->last_login_at,
                    'created_at' => $u->created_at,
                    'person' => $u->person,
                    'led_projects' => $led,
                ];
            });

        return response()->json($users);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'person_id' => 'nullable|exists:people,id|unique:users,person_id',
            'name' => 'required_without:person_id|nullable|string|max:150',
            'email' => 'required|email|max:190|unique:users,email',
            'role' => ['required', Rule::in(User::ROLES)],
            'temporary_password' => 'required|string|min:8|max:100',
            'is_active' => 'sometimes|boolean',
            'role_title' => 'nullable|string|max:120',
            'team' => 'nullable|string|max:120',
        ]);

        $email = strtolower(trim($validated['email']));
        $actor = $request->user();

        $user = DB::transaction(function () use ($validated, $email, $actor) {
            $now = Carbon::now();
            $person = null;

            if (!empty($validated['person_id'])) {
                $person = Person::findOrFail($validated['person_id']);
                if (empty($person->email)) {
                    $person->update(['email' => $email]);
                }
            } else {
                $person = Person::whereRaw('LOWER(email) = ?', [$email])->first();
                if ($person && User::where('person_id', $person->id)->exists()) {
                    $person = null;
                }
                if (!$person) {
                    $person = Person::create([
                        'display_name' => trim((string) $validated['name']),
                        'email' => $email,
                        'role_title' => $validated['role_title'] ?? ($validated['role'] === User::ROLE_LEAD ? 'Project Lead' : null),
                        'team' => $validated['team'] ?? null,
                        'is_active' => true,
                    ]);
                }
            }

            $displayName = trim((string) ($validated['name'] ?? '')) ?: $person->display_name;

            $newUser = User::create([
                'person_id' => $person->id,
                'name' => $displayName,
                'email' => $email,
                'password' => $validated['temporary_password'],
                'role' => $validated['role'],
                'must_change_password' => true,
                'is_active' => $validated['is_active'] ?? true,
            ]);

            AuditEvent::create([
                'entity_type' => 'user',
                'entity_id' => $newUser->id,
                'event_type' => 'user_created',
                'changes' => [
                    'email' => $newUser->email,
                    'role' => $newUser->role,
                    'person_id' => $newUser->person_id,
                ],
                'context' => null,
                'actor_person_id' => $actor->person_id,
                'actor_name' => $actor->name,
                'occurred_at' => $now,
                'created_at' => $now,
            ]);

            return $newUser;
        });

        return response()->json($user->load('person'), 201);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $user = User::findOrFail($id);
        $actor = $request->user();

        $validated = $request->validate([
            'person_id' => ['nullable', 'exists:people,id', Rule::unique('users', 'person_id')->ignore($user->id)],
            'name' => 'sometimes|required|string|max:150',
            'email' => ['sometimes', 'required', 'email', 'max:190', Rule::unique('users', 'email')->ignore($user->id)],
            'role' => ['sometimes', 'required', Rule::in(User::ROLES)],
            'is_active' => 'sometimes|boolean',
        ]);

        if (isset($validated['email'])) {
            $validated['email'] = strtolower(trim($validated['email']));
        }

        $nextRole = $validated['role'] ?? $user->role;
        $nextActive = array_key_exists('is_active', $validated) ? (bool) $validated['is_active'] : (bool) $user->is_active;

        if ((int) $user->id === (int) $actor->id && ($nextRole !== User::ROLE_ADMIN || !$nextActive)) {
            return response()->json([
                'message' => 'You cannot deactivate your own account or remove your own administrator role.',
            ], 422);
        }

        $oldRole = $user->role;
        $oldActive = (bool) $user->is_active;

        DB::transaction(function () use ($user, $validated, $actor, $oldRole, $oldActive, $nextActive) {
            $user->update($validated);

            if (!$nextActive) {
                $user->tokens()->delete();
            }

            $now = Carbon::now();
            AuditEvent::create([
                'entity_type' => 'user',
                'entity_id' => $user->id,
                'event_type' => 'user_updated',
                'changes' => [
                    'old_role' => $oldRole,
                    'new_role' => $user->role,
                    'old_is_active' => $oldActive,
                    'new_is_active' => (bool) $user->is_active,
                ],
                'context' => null,
                'actor_person_id' => $actor->person_id,
                'actor_name' => $actor->name,
                'occurred_at' => $now,
                'created_at' => $now,
            ]);
        });

        return response()->json($user->fresh('person'));
    }

    public function resetPassword(Request $request, string $id): JsonResponse
    {
        $user = User::findOrFail($id);
        $actor = $request->user();

        $validated = $request->validate([
            'temporary_password' => 'required|string|min:8|max:100',
        ]);

        DB::transaction(function () use ($user, $validated, $actor) {
            $user->update([
                'password' => $validated['temporary_password'],
                'must_change_password' => true,
            ]);

            $user->tokens()->delete();

            $now = Carbon::now();
            AuditEvent::create([
                'entity_type' => 'user',
                'entity_id' => $user->id,
                'event_type' => 'password_reset',
                'changes' => ['must_change_password' => true],
                'context' => ['target_email' => $user->email],
                'actor_person_id' => $actor->person_id,
                'actor_name' => $actor->name,
                'occurred_at' => $now,
                'created_at' => $now,
            ]);
        });

        return response()->json([
            'message' => 'Temporary password updated. The user will be required to change it on next sign-in.',
            'user' => $user->fresh('person'),
        ]);
    }
}
