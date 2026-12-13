# Docker Deployment

ReleaseControl is deployed as two Compose services:

- `release-control`: Angular static files and the Laravel API in Apache/PHP.
- `mariadb`: persistent database initialized from `database/release_control_db_06.sql`.

The Angular production build uses the same-origin `/api` path (`src/environments/environment.prod.ts`), while local `ng serve` uses `http://127.0.0.1:8001/api` (`src/environments/environment.ts`).

## Local Compose

Create the Compose environment file and set both database passwords:

```powershell
Copy-Item .env.example .env
```

Set `DB_PASSWORD` and `MARIADB_ROOT_PASSWORD` in `.env`, then start the application:

```powershell
docker compose up -d --build
docker compose ps
```

The container automatically runs `php artisan migrate --force` on startup so new tables (such as `users`) are created without losing existing data.

### Create the Initial Administrator Account (First Time Only)

Run once after starting the containers to create the `admin` user linked to `jhon.orellana@paymentevolution.com`:

```powershell
docker compose exec release-control php artisan app:create-admin --password="YourTemporaryPassword123!"
```

Or run the idempotent seeder (uses `INITIAL_ADMIN_PASSWORD` from `.env`, or `ChangeMe2026!` if unset):

```powershell
docker compose exec release-control php artisan db:seed --class=AdminUserSeeder --force
```

The default local URL is `http://localhost:8080`. On first sign-in, you will be prompted to set a permanent password.

## Linux Server Deployment

Before deploying a schema upgrade to an existing server, take a database backup first:

```bash
docker compose exec -T mariadb mariadb-dump -u root -p"$MARIADB_ROOT_PASSWORD" release_control_db > backup_pre_auth.sql
```

Then deploy using the existing `bitbucket-deploy` SSH alias:

```powershell
.\scripts\deploy.ps1
```

After the first deployment that introduces authentication, create your initial Admin account on the server:

```bash
docker compose exec -T release-control php artisan app:create-admin --password="YourTemporaryPassword123!"
```

## Database Initialization

The SQL snapshot is executed only when the MariaDB volume is first created. Subsequent image or code deployments preserve the named database volume (`release_control_db_data`).
