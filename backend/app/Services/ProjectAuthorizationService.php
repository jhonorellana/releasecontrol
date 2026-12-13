<?php

namespace App\Services;

use App\Models\FollowUp;
use App\Models\Project;
use App\Models\ReleaseItem;
use App\Models\User;
use Symfony\Component\HttpKernel\Exception\HttpException;

class ProjectAuthorizationService
{
    public function ensureCanEditProjectId(?User $user, ?int $projectId): void
    {
        if (!$user || !$user->canEditProjectId($projectId)) {
            throw new HttpException(
                403,
                'You do not have permission to modify this project. Only Administrators or the assigned Project Lead can edit it.'
            );
        }
    }

    public function ensureCanEditProject(?User $user, ?Project $project): void
    {
        if (!$user || !$user->canEditProject($project)) {
            throw new HttpException(
                403,
                'You do not have permission to modify this project. Only Administrators or the assigned Project Lead can edit it.'
            );
        }
    }

    public function ensureCanEditReleaseItem(?User $user, ReleaseItem $item): void
    {
        $item->loadMissing('module');
        $projectId = $item->module ? (int) $item->module->project_id : null;
        $this->ensureCanEditProjectId($user, $projectId);
    }

    public function ensureCanEditFollowUp(?User $user, FollowUp $followUp): void
    {
        $followUp->loadMissing('releaseItem.module');
        $projectId = $followUp->releaseItem?->module
            ? (int) $followUp->releaseItem->module->project_id
            : null;
        $this->ensureCanEditProjectId($user, $projectId);
    }
}
