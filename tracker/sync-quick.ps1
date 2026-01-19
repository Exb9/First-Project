# Quick Sync - Only restarts container, no rebuild (for env/config changes)
$PI_IP = "192.168.2.137"
$PI_USER = "exb9"
$REMOTE_PATH = "/mnt/nc-ssd/tracker"

Write-Host "Quick sync - copying files only..."
tar --exclude='node_modules' --exclude='.next' --exclude='.git' --exclude='db-data' -czf tracker_sync.tar.gz .

Write-Host "Uploading to Pi..."
scp tracker_sync.tar.gz ${PI_USER}@${PI_IP}:${REMOTE_PATH}/

Write-Host "Extracting on Pi..."
ssh ${PI_USER}@${PI_IP} "cd $REMOTE_PATH && tar -xzf tracker_sync.tar.gz && rm tracker_sync.tar.gz"

Write-Host "Restarting container (no rebuild)..."
ssh ${PI_USER}@${PI_IP} "cd $REMOTE_PATH && docker compose -f docker-compose.pi.yml up -d"

Remove-Item tracker_sync.tar.gz -ErrorAction SilentlyContinue
Write-Host "Quick sync complete! https://hh.exb9.tech"
