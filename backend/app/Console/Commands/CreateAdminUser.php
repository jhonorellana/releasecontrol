<?php

namespace App\Console\Commands;

use App\Models\Person;
use App\Models\User;
use Illuminate\Console\Command;

class CreateAdminUser extends Command
{
    protected $signature = 'app:create-admin
        {--email=jhon.orellana@paymentevolution.com : Admin corporate email}
        {--name=Jhon : Display name if person does not exist}
        {--password= : Initial temporary password (defaults to INITIAL_ADMIN_PASSWORD or ChangeMe2026!)}
        {--reset : Reset password if the admin user already exists}';

    protected $description = 'Create or ensure the initial administrator account linked to people';

    public function handle(): int
    {
        $email = strtolower(trim((string) $this->option('email')));
        $name = trim((string) $this->option('name'));
        $password = (string) ($this->option('password') ?: env('INITIAL_ADMIN_PASSWORD', 'ChangeMe2026!'));

        if (strlen($password) < 8) {
            $this->error('Password must be at least 8 characters long.');
            return self::FAILURE;
        }

        $person = Person::whereRaw('LOWER(email) = ?', [$email])->first()
            ?? Person::where('display_name', $name)->first();

        if (!$person) {
            $person = Person::create([
                'display_name' => $name,
                'email' => $email,
                'role_title' => 'Administrator',
                'team' => 'Engineering',
                'is_active' => true,
            ]);
        }

        $user = User::whereRaw('LOWER(email) = ?', [$email])->first();
        if ($user) {
            $updates = [
                'person_id' => $user->person_id ?? $person->id,
                'role' => User::ROLE_ADMIN,
                'is_active' => true,
            ];
            if ($this->option('reset')) {
                $updates['password'] = $password;
                $updates['must_change_password'] = true;
                $user->tokens()->delete();
            }
            $user->update($updates);
            $this->info("Admin account ready: {$user->email} (person_id={$user->person_id}).");
            return self::SUCCESS;
        }

        $user = User::create([
            'person_id' => $person->id,
            'name' => $person->display_name ?: $name,
            'email' => $email,
            'password' => $password,
            'role' => User::ROLE_ADMIN,
            'must_change_password' => true,
            'is_active' => true,
        ]);

        $this->info("Admin account created: {$user->email} (person_id={$user->person_id}). Password change required on first login.");
        return self::SUCCESS;
    }
}
