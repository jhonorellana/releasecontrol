<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

class Person extends Model
{
    use SoftDeletes;

    protected $table = 'people';
    protected $fillable = ['display_name', 'email', 'role_title', 'team', 'is_active'];
    protected $casts = [
        'is_active' => 'boolean',
    ];

    public function user(): HasOne
    {
        return $this->hasOne(User::class, 'person_id');
    }

    public function editableProjects(): BelongsToMany
    {
        return $this->belongsToMany(Project::class, 'project_editors', 'person_id', 'project_id')
            ->withTimestamps();
    }
}
