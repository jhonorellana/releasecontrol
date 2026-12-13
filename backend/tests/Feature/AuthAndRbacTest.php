<?php

namespace Tests\Feature;

use App\Models\AuditEvent;
use App\Models\CatalogValue;
use App\Models\Environment;
use App\Models\FollowUp;
use App\Models\Module;
use App\Models\Person;
use App\Models\Project;
use App\Models\ProjectEnvironment;
use App\Models\Release;
use App\Models\ReleaseItem;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AuthAndRbacTest extends TestCase
{
    use DatabaseTransactions;

    private function createTestContext(): array
    {
        $projectStatusId = CatalogValue::where('category', 'project_status')->value('id');
        $moduleStatusId = CatalogValue::where('category', 'module_status')->value('id');
        $releaseStatusId = CatalogValue::where('category', 'release_status')->value('id');
        $itemTypeId = CatalogValue::where('category', 'release_item_type')->value('id');
        $itemStatusId = CatalogValue::where('category', 'release_item_status')->value('id');
        $priorityId = CatalogValue::where('category', 'priority')->value('id');
        $envStateId = CatalogValue::where('category', 'environment_state')->value('id');
        $actStatusId = CatalogValue::where('category', 'activation_status')->value('id');
        $fuStatusId = CatalogValue::where('category', 'follow_up_status')->value('id');
        $env = Environment::first();

        $adminPerson = Person::create(['display_name' => 'Admin Test', 'email' => 'admin.test@paymentevolution.com', 'is_active' => true]);
        $leadAPerson = Person::create(['display_name' => 'Lead A', 'email' => 'leada.test@paymentevolution.com', 'is_active' => true]);
        $leadBPerson = Person::create(['display_name' => 'Lead B', 'email' => 'leadb.test@paymentevolution.com', 'is_active' => true]);
        $viewerPerson = Person::create(['display_name' => 'Viewer Test', 'email' => 'viewer.test@paymentevolution.com', 'is_active' => true]);

        $admin = User::create([
            'person_id' => $adminPerson->id,
            'name' => 'Admin Test',
            'email' => 'admin.test@paymentevolution.com',
            'password' => 'AdminPass123!',
            'role' => User::ROLE_ADMIN,
            'must_change_password' => false,
            'is_active' => true,
        ]);

        $leadA = User::create([
            'person_id' => $leadAPerson->id,
            'name' => 'Lead A',
            'email' => 'leada.test@paymentevolution.com',
            'password' => 'LeadAPass123!',
            'role' => User::ROLE_LEAD,
            'must_change_password' => false,
            'is_active' => true,
        ]);

        $leadB = User::create([
            'person_id' => $leadBPerson->id,
            'name' => 'Lead B',
            'email' => 'leadb.test@paymentevolution.com',
            'password' => 'LeadBPass123!',
            'role' => User::ROLE_LEAD,
            'must_change_password' => false,
            'is_active' => true,
        ]);

        $viewer = User::create([
            'person_id' => $viewerPerson->id,
            'name' => 'Viewer Test',
            'email' => 'viewer.test@paymentevolution.com',
            'password' => 'ViewerPass123!',
            'role' => User::ROLE_VIEWER,
            'must_change_password' => false,
            'is_active' => true,
        ]);

        $projectA = Project::create([
            'name' => 'Test Project A',
            'code' => 'TPROJA-' . uniqid(),
            'status_id' => $projectStatusId,
            'owner_person_id' => $leadAPerson->id,
        ]);

        $projectB = Project::create([
            'name' => 'Test Project B',
            'code' => 'TPROJB-' . uniqid(),
            'status_id' => $projectStatusId,
            'owner_person_id' => $leadBPerson->id,
        ]);

        $projEnvA = ProjectEnvironment::create([
            'project_id' => $projectA->id,
            'environment_id' => $env->id,
            'sequence' => 10,
            'is_required' => true,
            'is_active' => true,
        ]);

        $projEnvB = ProjectEnvironment::create([
            'project_id' => $projectB->id,
            'environment_id' => $env->id,
            'sequence' => 10,
            'is_required' => true,
            'is_active' => true,
        ]);

        $moduleA = Module::create([
            'project_id' => $projectA->id,
            'name' => 'Module A',
            'code' => 'MODA-' . uniqid(),
            'status_id' => $moduleStatusId,
        ]);

        $moduleB = Module::create([
            'project_id' => $projectB->id,
            'name' => 'Module B',
            'code' => 'MODB-' . uniqid(),
            'status_id' => $moduleStatusId,
        ]);

        $releaseA = Release::create([
            'project_id' => $projectA->id,
            'name' => 'Release A',
            'code' => 'RELA-' . uniqid(),
            'status_id' => $releaseStatusId,
        ]);

        $releaseB = Release::create([
            'project_id' => $projectB->id,
            'name' => 'Release B',
            'code' => 'RELB-' . uniqid(),
            'status_id' => $releaseStatusId,
        ]);

        $itemA = ReleaseItem::create([
            'release_id' => $releaseA->id,
            'module_id' => $moduleA->id,
            'title' => 'Item A',
            'item_type_id' => $itemTypeId,
            'status_id' => $itemStatusId,
            'priority_id' => $priorityId,
        ]);

        $itemB = ReleaseItem::create([
            'release_id' => $releaseB->id,
            'module_id' => $moduleB->id,
            'title' => 'Item B',
            'item_type_id' => $itemTypeId,
            'status_id' => $itemStatusId,
            'priority_id' => $priorityId,
        ]);

        return compact(
            'admin', 'leadA', 'leadB', 'viewer',
            'adminPerson', 'leadAPerson', 'leadBPerson', 'viewerPerson',
            'projectA', 'projectB', 'projEnvA', 'projEnvB',
            'moduleA', 'moduleB', 'releaseA', 'releaseB',
            'itemA', 'itemB', 'itemTypeId', 'itemStatusId', 'priorityId',
            'envStateId', 'actStatusId', 'fuStatusId'
        );
    }

    public function test_health_is_public_and_api_requires_authentication(): void
    {
        $this->getJson('/api/health')->assertOk()->assertJson(['status' => 'ok']);
        $this->getJson('/api/projects')->assertStatus(401);
        $this->getJson('/api/catalogs')->assertStatus(401);
        $this->getJson('/api/dashboard')->assertStatus(401);
        $this->getJson('/api/users')->assertStatus(401);
    }

    public function test_login_and_mandatory_temporary_password_change_flow(): void
    {
        $ctx = $this->createTestContext();
        $tempPerson = Person::create(['display_name' => 'New Leader', 'email' => 'newlead.test@paymentevolution.com', 'is_active' => true]);

        // Admin creates user with temporary password
        Sanctum::actingAs($ctx['admin']);
        $createRes = $this->postJson('/api/users', [
            'person_id' => $tempPerson->id,
            'email' => 'newlead.test@paymentevolution.com',
            'role' => User::ROLE_LEAD,
            'temporary_password' => 'TempPass2026!',
        ]);
        $createRes->assertStatus(201)->assertJsonPath('must_change_password', true);

        // Clear mocked Sanctum::actingAs guard so real Bearer token auth is tested
        $this->app->make('auth')->forgetGuards();

        // Login with invalid password fails
        $this->postJson('/api/auth/login', [
            'email' => 'newlead.test@paymentevolution.com',
            'password' => 'WrongPassword!',
        ])->assertStatus(401);

        // Login with temporary password succeeds and returns token
        $loginRes = $this->postJson('/api/auth/login', [
            'email' => 'newlead.test@paymentevolution.com',
            'password' => 'TempPass2026!',
        ]);
        $loginRes->assertOk()
            ->assertJsonPath('user.must_change_password', true)
            ->assertJsonPath('user.role', 'lead');

        $token = $loginRes->json('token');

        // Normal operational endpoints are blocked until password is changed
        $this->withToken($token)
            ->getJson('/api/projects')
            ->assertStatus(403)
            ->assertJsonPath('code', 'PASSWORD_CHANGE_REQUIRED');

        // /auth/me still works
        $this->withToken($token)
            ->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('user.must_change_password', true);

        // Changing password unlocks the API
        $this->withToken($token)
            ->postJson('/api/auth/change-password', [
                'current_password' => 'TempPass2026!',
                'new_password' => 'StrongNewPass2026!',
                'new_password_confirmation' => 'StrongNewPass2026!',
            ])
            ->assertOk()
            ->assertJsonPath('user.must_change_password', false);

        $this->withToken($token)
            ->getJson('/api/projects')
            ->assertOk();
    }

    public function test_project_lead_can_edit_only_own_project_and_others_are_read_only(): void
    {
        $ctx = $this->createTestContext();
        Sanctum::actingAs($ctx['leadA']);

        // Can read all projects
        $this->getJson('/api/projects')->assertOk();

        // Cannot create/edit/delete projects or catalogs or users
        $this->postJson('/api/projects', ['name' => 'Unauthorized', 'code' => 'UNAUTH-' . uniqid()])->assertStatus(403);
        $this->putJson('/api/projects/' . $ctx['projectA']->id, ['name' => 'Renamed'])->assertStatus(403);
        $this->postJson('/api/catalogs/values', ['category' => 'priority', 'code' => 'x', 'label' => 'X'])->assertStatus(403);
        $this->getJson('/api/users')->assertStatus(403);

        // CAN edit own project's modules, releases, items, env states, activations, follow-ups
        $this->postJson('/api/modules', [
            'project_id' => $ctx['projectA']->id,
            'name' => 'New Mod A',
            'code' => 'NMODA-' . uniqid(),
        ])->assertStatus(201);

        $this->postJson('/api/release-items/' . $ctx['itemA']->id . '/environment-states', [
            'project_environment_id' => $ctx['projEnvA']->id,
            'status_id' => $ctx['envStateId'],
            'source_summary' => 'Lead A verification',
        ])->assertOk();

        // Verify real actor recorded in audit_events (not hardcoded 'Jhon')
        $audit = AuditEvent::where('entity_type', 'release_item')
            ->where('entity_id', $ctx['itemA']->id)
            ->where('event_type', 'environment_state_changed')
            ->latest('id')
            ->first();
        $this->assertNotNull($audit);
        $this->assertEquals('Lead A', $audit->actor_name);
        $this->assertEquals($ctx['leadAPerson']->id, $audit->actor_person_id);

        $this->postJson('/api/release-items/' . $ctx['itemA']->id . '/client-activation', [
            'status_id' => $ctx['actStatusId'],
            'scope_type' => 'global',
            'source_summary' => 'Lead A activation',
        ])->assertOk();

        $fuRes = $this->postJson('/api/follow-ups', [
            'release_item_id' => $ctx['itemA']->id,
            'action' => 'Follow-up on Project A',
            'status_id' => $ctx['fuStatusId'],
            'priority_id' => $ctx['priorityId'],
        ])->assertStatus(201);

        // CANNOT edit Project B (owned by Lead B)
        $this->postJson('/api/modules', [
            'project_id' => $ctx['projectB']->id,
            'name' => 'Forbidden Mod B',
            'code' => 'FMODB-' . uniqid(),
        ])->assertStatus(403);

        $this->putJson('/api/releases/' . $ctx['releaseB']->id, ['name' => 'Hacked'])->assertStatus(403);
        $this->putJson('/api/release-items/' . $ctx['itemB']->id, ['title' => 'Hacked'])->assertStatus(403);

        $this->postJson('/api/release-items/' . $ctx['itemB']->id . '/environment-states', [
            'project_environment_id' => $ctx['projEnvB']->id,
            'status_id' => $ctx['envStateId'],
            'source_summary' => 'Unauthorized',
        ])->assertStatus(403);

        $this->postJson('/api/release-items/' . $ctx['itemB']->id . '/client-activation', [
            'status_id' => $ctx['actStatusId'],
            'scope_type' => 'global',
            'source_summary' => 'Unauthorized',
        ])->assertStatus(403);

        $this->postJson('/api/follow-ups', [
            'release_item_id' => $ctx['itemB']->id,
            'action' => 'Unauthorized follow-up',
            'status_id' => $ctx['fuStatusId'],
            'priority_id' => $ctx['priorityId'],
        ])->assertStatus(403);

        // Lead A can delete their own follow-up
        $this->deleteJson('/api/follow-ups/' . $fuRes->json('id'))->assertOk();
    }

    public function test_viewer_is_strictly_read_only_and_admin_can_edit_everything(): void
    {
        $ctx = $this->createTestContext();

        // Viewer can read everything, edit nothing
        Sanctum::actingAs($ctx['viewer']);
        $this->getJson('/api/dashboard')->assertOk();
        $this->getJson('/api/release-items')->assertOk();
        $this->postJson('/api/modules', [
            'project_id' => $ctx['projectA']->id,
            'name' => 'Viewer Mod',
            'code' => 'VMOD-' . uniqid(),
        ])->assertStatus(403);
        $this->postJson('/api/release-items/' . $ctx['itemA']->id . '/environment-states', [
            'project_environment_id' => $ctx['projEnvA']->id,
            'status_id' => $ctx['envStateId'],
            'source_summary' => 'Viewer attempt',
        ])->assertStatus(403);

        // Admin can edit Project B even though Lead B owns it, and can reset passwords
        Sanctum::actingAs($ctx['admin']);
        $this->putJson('/api/projects/' . $ctx['projectB']->id, ['description' => 'Updated by Admin'])->assertOk();
        $this->putJson('/api/release-items/' . $ctx['itemB']->id, ['title' => 'Item B Updated by Admin'])->assertOk();
        $this->postJson('/api/users/' . $ctx['leadB']->id . '/reset-password', [
            'temporary_password' => 'ResetTemp2026!',
        ])->assertOk()->assertJsonPath('user.must_change_password', true);

        // Admin cannot deactivate themselves
        $this->putJson('/api/users/' . $ctx['admin']->id, ['is_active' => false])->assertStatus(422);
    }

    public function test_multiple_project_editors_can_manage_same_project(): void
    {
        $ctx = $this->createTestContext();

        $scrumPerson = Person::create(['display_name' => 'Scrum Master', 'email' => 'sm.test@paymentevolution.com', 'is_active' => true]);
        $baPerson = Person::create(['display_name' => 'Business Analyst', 'email' => 'ba.test@paymentevolution.com', 'is_active' => true]);

        $scrumUser = User::create([
            'person_id' => $scrumPerson->id,
            'name' => 'Scrum Master',
            'email' => 'sm.test@paymentevolution.com',
            'password' => 'ScrumPass123!',
            'role' => User::ROLE_LEAD,
            'must_change_password' => false,
            'is_active' => true,
        ]);

        $baUser = User::create([
            'person_id' => $baPerson->id,
            'name' => 'Business Analyst',
            'email' => 'ba.test@paymentevolution.com',
            'password' => 'BaPass123!',
            'role' => User::ROLE_LEAD,
            'must_change_password' => false,
            'is_active' => true,
        ]);

        // Admin assigns Scrum Master and BA as additional editors on Project A (owned by Lead A)
        Sanctum::actingAs($ctx['admin']);
        $this->putJson('/api/projects/' . $ctx['projectA']->id, [
            'editor_person_ids' => [$scrumPerson->id, $baPerson->id],
        ])->assertOk()
            ->assertJsonCount(2, 'editors');

        // Verify /api/users reflects Project A in led_projects for both co-editors
        $usersRes = $this->getJson('/api/users')->assertOk();
        $smRow = collect($usersRes->json())->firstWhere('email', 'sm.test@paymentevolution.com');
        $baRow = collect($usersRes->json())->firstWhere('email', 'ba.test@paymentevolution.com');
        $this->assertTrue(collect($smRow['led_projects'])->contains('id', $ctx['projectA']->id));
        $this->assertTrue(collect($baRow['led_projects'])->contains('id', $ctx['projectA']->id));

        // Scrum Master can edit Project A, but NOT Project B
        Sanctum::actingAs($scrumUser);
        $this->assertContains($ctx['projectA']->id, $scrumUser->editableProjectIds());
        $this->assertNotContains($ctx['projectB']->id, $scrumUser->editableProjectIds());

        $this->postJson('/api/release-items/' . $ctx['itemA']->id . '/environment-states', [
            'project_environment_id' => $ctx['projEnvA']->id,
            'status_id' => $ctx['envStateId'],
            'source_summary' => 'Updated by Scrum Master',
        ])->assertOk();

        $this->postJson('/api/release-items/' . $ctx['itemB']->id . '/environment-states', [
            'project_environment_id' => $ctx['projEnvB']->id,
            'status_id' => $ctx['envStateId'],
            'source_summary' => 'Unauthorized on B',
        ])->assertStatus(403);

        // BA can also edit Project A, but NOT Project B
        Sanctum::actingAs($baUser);
        $this->postJson('/api/follow-ups', [
            'release_item_id' => $ctx['itemA']->id,
            'action' => 'BA follow-up on Project A',
            'status_id' => $ctx['fuStatusId'],
            'priority_id' => $ctx['priorityId'],
        ])->assertStatus(201);

        $this->postJson('/api/follow-ups', [
            'release_item_id' => $ctx['itemB']->id,
            'action' => 'BA unauthorized on Project B',
            'status_id' => $ctx['fuStatusId'],
            'priority_id' => $ctx['priorityId'],
        ])->assertStatus(403);
    }
}
