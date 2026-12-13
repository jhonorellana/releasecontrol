<?php

namespace Database\Seeders;

use App\Models\Person;
use App\Models\User;
use Illuminate\Database\Seeder;

class AdminUserSeeder extends Seeder
{
    public function run(): void
    {
        $email = strtolower(trim((string) env('INITIAL_ADMIN_EMAIL', 'jhon.orellana@paymentevolution.com')));
        $defaultName = (string) env('INITIAL_ADMIN_NAME', 'Jhon');
        $password = (string) env('INITIAL_ADMIN_PASSWORD', 'ChangeMe2026!');

        $person = Person::whereRaw('LOWER(email) = ?', [$email])->first();
        if (!$person) {
            $person = Person::where('display_name', $defaultName)->first();
        }
        if (!$person) {
            $person = Person::create([
                'display_name' => $defaultName,
                'email' => $email,
                'role_title' => 'Administrator',
                'team' => 'Engineering',
                'is_active' => true,
            ]);
        }

        $existing = User::whereRaw('LOWER(email) = ?', [$email])->first();
        if ($existing) {
            $existing->update([
                'person_id' => $existing->person_id ?? $person->id,
                'role' => User::ROLE_ADMIN,
                'is_active' => true,
            ]);
            $this->command?->info("Admin user already exists: {$existing->email} (role verified as admin).");
            return;
        }

        User::create([
            'person_id' => $person->id,
            'name' => $person->display_name ?: $defaultName,
            'email' => $email,
            'password' => $password,
            'role' => User::ROLE_ADMIN,
            'must_change_password' => true,
            'is_active' => true,
        ]);

        $this->command?->info("Admin user created: {$email} (must change password on first login).");
    }
}
