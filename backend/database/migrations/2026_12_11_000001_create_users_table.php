<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('users')) {
            return;
        }

        Schema::create('users', function (Blueprint $table) {
            $table->id();
            $table->foreignId('person_id')
                ->nullable()
                ->unique()
                ->constrained('people')
                ->nullOnDelete();
            $table->string('name', 150);
            $table->string('email', 190)->unique();
            $table->string('password')->nullable();
            $table->string('role', 30)->default('viewer');
            $table->boolean('must_change_password')->default(true);
            $table->boolean('is_active')->default(true);
            $table->string('microsoft_oid', 100)->nullable()->unique();
            $table->dateTime('last_login_at', 6)->nullable();
            $table->rememberToken();
            $table->dateTime('created_at', 6)->nullable();
            $table->dateTime('updated_at', 6)->nullable();

            $table->index(['role', 'is_active']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('users');
    }
};
