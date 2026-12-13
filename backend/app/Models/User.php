<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    public const ROLE_ADMIN = 'admin';
    public const ROLE_LEAD = 'lead';
    public const ROLE_VIEWER = 'viewer';

    public const ROLES = [
        self::ROLE_ADMIN,
        self::ROLE_LEAD,
        self::ROLE_VIEWER,
    ];

    protected $fillable = [
        'person_id',
        'name',
        'email',
        'password',
        'role',
        'must_change_password',
        'is_active',
        'microsoft_oid',
        'last_login_at',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected $casts = [
        'must_change_password' => 'boolean',
        'is_active' => 'boolean',
        'last_login_at' => 'datetime',
        'password' => 'hashed',
    ];

    public function person(): BelongsTo
    {
        return $this->belongsTo(Person::class, 'person_id');
    }

    public function isAdmin(): bool
    {
        return $this->role === self::ROLE_ADMIN;
    }

    public function isLead(): bool
    {
        return $this->role === self::ROLE_LEAD;
    }

    public function canEditProject(?Project $project): bool
    {
        if (!$project) {
            return false;
        }

        if ($this->isAdmin()) {
            return true;
        }

        if (!$this->isLead() || $this->person_id === null) {
            return false;
        }

        if ((int) $project->owner_person_id === (int) $this->person_id) {
            return true;
        }

        return $project->editors()->where('people.id', $this->person_id)->exists();
    }

    public function canEditProjectId(?int $projectId): bool
    {
        if (!$projectId) {
            return false;
        }

        if ($this->isAdmin()) {
            return true;
        }

        if (!$this->isLead() || $this->person_id === null) {
            return false;
        }

        $personId = (int) $this->person_id;

        return Project::where('id', $projectId)
            ->where(function ($q) use ($personId) {
                $q->where('owner_person_id', $personId)
                    ->orWhereHas('editors', function ($eq) use ($personId) {
                        $eq->where('people.id', $personId);
                    });
            })
            ->exists();
    }

    /**
     * @return array<int>
     */
    public function editableProjectIds(): array
    {
        if ($this->isAdmin()) {
            return Project::pluck('id')->map(fn ($id) => (int) $id)->all();
        }

        if ($this->isLead() && $this->person_id !== null) {
            $personId = (int) $this->person_id;

            return Project::where(function ($q) use ($personId) {
                $q->where('owner_person_id', $personId)
                    ->orWhereHas('editors', function ($eq) use ($personId) {
                        $eq->where('people.id', $personId);
                    });
            })
                ->pluck('id')
                ->map(fn ($id) => (int) $id)
                ->all();
        }

        return [];
    }
}
