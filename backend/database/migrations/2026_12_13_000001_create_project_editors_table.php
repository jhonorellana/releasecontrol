<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('project_editors')) {
            return;
        }

        Schema::create('project_editors', function (Blueprint $table) {
            $table->id();
            $table->foreignId('project_id')
                ->constrained('projects')
                ->cascadeOnDelete();
            $table->foreignId('person_id')
                ->constrained('people')
                ->cascadeOnDelete();
            $table->dateTime('created_at', 6)->nullable();
            $table->dateTime('updated_at', 6)->nullable();

            $table->unique(['project_id', 'person_id'], 'project_editors_project_person_unique');
            $table->index('person_id', 'project_editors_person_id_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('project_editors');
    }
};
