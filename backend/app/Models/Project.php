<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Project extends Model
{
    use SoftDeletes;

    protected $fillable = ['name', 'code', 'description', 'status_id', 'owner_person_id'];

    protected static function boot()
    {
        parent::boot();

        static::deleting(function ($project) {
            foreach ($project->modules as $module) {
                $module->delete();
            }
            foreach ($project->releases as $release) {
                $release->delete();
            }
            $moduleIds = $project->modules()->pluck('id');
            if ($moduleIds->isNotEmpty()) {
                ReleaseItem::whereIn('module_id', $moduleIds)->delete();
            }
        });
    }

    public function status(): BelongsTo
    {
        return $this->belongsTo(CatalogValue::class, 'status_id');
    }

    public function owner(): BelongsTo
    {
        return $this->belongsTo(Person::class, 'owner_person_id');
    }

    public function editors(): BelongsToMany
    {
        return $this->belongsToMany(Person::class, 'project_editors', 'project_id', 'person_id')
            ->withTimestamps();
    }

    public function modules(): HasMany
    {
        return $this->hasMany(Module::class);
    }

    public function releases(): HasMany
    {
        return $this->hasMany(Release::class);
    }

    public function projectEnvironments(): HasMany
    {
        return $this->hasMany(ProjectEnvironment::class)->orderBy('sequence');
    }
}
