# Quick Sync - Only restarts container, no rebuild (for env/config changes)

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

Write-Host "Quick sync - copying files only to ${PI_USER}@${PI_IP}..."
tar --exclude='node_modules' --exclude='.next' --exclude='.git' --exclude='db-data' -czf tracker_sync.tar.gz .

Write-Host "Uploading to Pi..."
scp tracker_sync.tar.gz ${PI_USER}@${PI_IP}:${REMOTE_PATH}/

Write-Host "Extracting on Pi..."
ssh ${PI_USER}@${PI_IP} "cd $REMOTE_PATH && tar -xzf tracker_sync.tar.gz && rm tracker_sync.tar.gz"

Write-Host "Restarting container (no rebuild)..."
ssh ${PI_USER}@${PI_IP} "cd $REMOTE_PATH && docker compose -f docker-compose.pi.yml up -d"

Remove-Item tracker_sync.tar.gz -ErrorAction SilentlyContinue
Write-Host "Quick sync complete! ${env:NEXTAUTH_URL}"
