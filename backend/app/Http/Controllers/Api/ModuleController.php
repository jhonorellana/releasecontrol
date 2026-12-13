<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CatalogValue;
use App\Models\Module;
use App\Services\ProjectAuthorizationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ModuleController extends Controller
{
    public function __construct(protected ProjectAuthorizationService $authz)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $query = Module::with(['project', 'status', 'owner']);

        if ($request->has('project_id')) {
            $query->where('project_id', $request->query('project_id'));
        }

        $modules = $query->orderBy('name', 'asc')->get();

        return response()->json($modules);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'project_id' => 'required|exists:projects,id',
            'name' => 'required|string|max:150',
            'code' => 'required|string|max:50',
            'description' => 'nullable|string',
            'status_id' => 'nullable|exists:catalog_values,id',
            'owner_person_id' => 'nullable|exists:people,id',
        ]);

        $this->authz->ensureCanEditProjectId($request->user(), (int) $validated['project_id']);

        if (!isset($validated['status_id'])) {
            $validated['status_id'] = CatalogValue::where('category', 'module_status')->where('code', 'active')->value('id');
        }

        $module = Module::create($validated);

        return response()->json($module->load(['project', 'status', 'owner']), 201);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $module = Module::findOrFail($id);
        $this->authz->ensureCanEditProjectId($request->user(), (int) $module->project_id);

        $validated = $request->validate([
            'project_id' => 'sometimes|required|exists:projects,id',
            'name' => 'sometimes|required|string|max:150',
            'code' => 'sometimes|required|string|max:50',
            'description' => 'nullable|string|max:500',
            'status_id' => 'sometimes|required|exists:catalog_values,id',
            'owner_person_id' => 'nullable|exists:people,id',
        ]);

        if (isset($validated['project_id'])) {
            $this->authz->ensureCanEditProjectId($request->user(), (int) $validated['project_id']);
        }

        $module->update($validated);

        return response()->json($module->load(['project', 'status', 'owner']));
    }

    public function destroy(Request $request, string $id): JsonResponse
    {
        $module = Module::findOrFail($id);
        $this->authz->ensureCanEditProjectId($request->user(), (int) $module->project_id);
        $module->delete();

        return response()->json(['message' => 'Module deleted successfully']);
    }
}
