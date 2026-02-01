# Sync to Pi script

# Load variables from .env if present
if (Test-Path .env) {
    Get-Content .env | Where-Object { $_ -notmatch "^#" -and $_.Trim() -ne "" } | ForEach-Object {
        $key, $value = $_.Split('=', 2)
        $val = $value.Trim().Trim('"').Trim("'")
        [Environment]::SetEnvironmentVariable($key, $val, "Process")
    }
}

$PI_IP = $env:DEPLOY_HOST
$PI_USER = $env:DEPLOY_USER
$REMOTE_PATH = $env:DEPLOY_PATH

if (-not $PI_IP -or -not $PI_USER -or -not $REMOTE_PATH) {
    Write-Error "Deployment variables (DEPLOY_HOST, DEPLOY_USER, DEPLOY_PATH) not set in .env"
    exit 1
}

# Create remote directory
ssh ${PI_USER}@${PI_IP} "mkdir -p $REMOTE_PATH"

# Package files excluding node_modules, .next, and .git
Write-Host "Packaging tracker..."
tar --exclude='node_modules' --exclude='.next' --exclude='.git' -czf tracker_sync.tar.gz .

Write-Host "Uploading to Pi (${PI_IP})..."
scp tracker_sync.tar.gz ${PI_USER}@${PI_IP}:${REMOTE_PATH}/

Write-Host "Extracting on Pi..."
ssh ${PI_USER}@${PI_IP} "cd $REMOTE_PATH && tar -xzf tracker_sync.tar.gz && rm tracker_sync.tar.gz"

Write-Host "Restarting Docker containers on Pi..."
ssh ${PI_USER}@${PI_IP} "cd $REMOTE_PATH && docker compose -f docker-compose.pi.yml up -d --build"

Write-Host "Running database migrations and data restoration..."
# Construct connection string from env vars for the migration container
$DB_URL = "postgresql://${env:POSTGRES_USER}:${env:POSTGRES_PASSWORD}@discord_tracker_db_pi:5432/${env:POSTGRES_DB}?schema=public"

# Mount the whole remote path to /app so we can access scripts/restore-data.js
ssh ${PI_USER}@${PI_IP} "docker run --rm --network=tracker_default -e DATABASE_URL='${DB_URL}' -v ${REMOTE_PATH}:/app -w /app node:20-alpine sh -c 'apk add --no-cache openssl && npm install prisma@5.22.0 @prisma/client@5.22.0 && npx prisma generate && npx prisma db push --accept-data-loss && node scripts/restore-data.js'"

Remove-Item tracker_sync.tar.gz -ErrorAction SilentlyContinue
# Prune old images to save space
Write-Host "Cleaning up old images..."
ssh ${PI_USER}@${PI_IP} "docker image prune -f"

Write-Host "Sync Complete! Application available at ${env:NEXTAUTH_URL}"
