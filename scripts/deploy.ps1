#!/usr/bin/env pwsh
# Deploy ReleaseControl to the Linux server.
# Requires: SSH key auth configured for host alias "bitbucket-deploy".
#
# Usage:
#   .\scripts\deploy.ps1

param(
    [string]$DeployHost = 'bitbucket-deploy',
    [string]$RemoteRepo = '/home/yarhoslavme/release-control'
)

$ErrorActionPreference = 'Stop'
$RepoRoot = Split-Path -Parent $PSScriptRoot

function Invoke-RemoteCommand {
    param([string]$Command)

    & ssh $DeployHost $Command
    if ($LASTEXITCODE -ne 0) {
        throw "Remote command failed with exit code $LASTEXITCODE"
    }
}

if (-not (Test-Path -LiteralPath (Join-Path $RepoRoot 'Dockerfile'))) {
    throw "Dockerfile was not found under $RepoRoot"
}

Write-Host "Preparing remote directory..." -ForegroundColor Cyan
Invoke-RemoteCommand "mkdir -p '$RemoteRepo'"

Write-Host "Syncing code (preserves server's .env)..." -ForegroundColor Cyan
Push-Location $RepoRoot
try {
    tar -cf - `
        --exclude=.git `
        --exclude=.env `
        --exclude=backend/.env `
        --exclude=frontend/node_modules `
        --exclude=frontend/dist `
        --exclude=backend/node_modules `
        --exclude=backend/vendor `
        --exclude=backend/storage `
        --exclude=backend/bootstrap/cache `
        . |
        ssh $DeployHost "cd '$RemoteRepo' && tar -xf -"
    if ($LASTEXITCODE -ne 0) {
        throw "Code synchronization failed with exit code $LASTEXITCODE"
    }
}
finally {
    Pop-Location
}

Write-Host "Preparing server environment..." -ForegroundColor Cyan
Invoke-RemoteCommand "cd '$RemoteRepo' && bash scripts/bootstrap-server.sh"

Write-Host "Rebuilding on server..." -ForegroundColor Cyan
Invoke-RemoteCommand "cd '$RemoteRepo' && docker compose build --no-cache && docker compose up -d"

Write-Host "Verifying containers..." -ForegroundColor Cyan
Invoke-RemoteCommand "cd '$RemoteRepo' && docker compose ps"
Invoke-RemoteCommand "cd '$RemoteRepo' && docker compose exec -T release-control curl -fsS http://localhost/ >/dev/null"
Invoke-RemoteCommand "cd '$RemoteRepo' && docker compose exec -T release-control curl -fsS http://localhost/login >/dev/null"
Invoke-RemoteCommand "cd '$RemoteRepo' && docker compose exec -T release-control curl -fsS http://localhost/api/health >/dev/null"
