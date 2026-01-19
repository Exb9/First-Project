# Sync to Pi script
$PI_IP = "192.168.2.137"
$PI_USER = "exb9"
$REMOTE_PATH = "/mnt/nc-ssd/tracker"

# Create remote directory
ssh ${PI_USER}@${PI_IP} "mkdir -p $REMOTE_PATH"

# Package files excluding node_modules, .next, and .git
Write-Host "Packaging tracker..."
tar --exclude='node_modules' --exclude='.next' --exclude='.git' -czf tracker_sync.tar.gz .

Write-Host "Uploading to Pi..."
scp tracker_sync.tar.gz ${PI_USER}@${PI_IP}:${REMOTE_PATH}/

Write-Host "Extracting on Pi..."
ssh ${PI_USER}@${PI_IP} "cd $REMOTE_PATH && tar -xzf tracker_sync.tar.gz && rm tracker_sync.tar.gz"

Write-Host "Restarting Docker containers on Pi..."
ssh ${PI_USER}@${PI_IP} "cd $REMOTE_PATH && docker compose -f docker-compose.pi.yml up -d --build"

Write-Host "Running database migrations..."
ssh ${PI_USER}@${PI_IP} "docker run --rm --network=tracker_default -e DATABASE_URL='postgresql://postgres:password@discord_tracker_db_pi:5432/discord_tracker?schema=public' -v /mnt/nc-ssd/tracker/prisma:/app/prisma -w /app node:20-alpine sh -c 'apk add --no-cache openssl && npm install prisma@5.22.0 && npx prisma db push --accept-data-loss'"

Remove-Item tracker_sync.tar.gz -ErrorAction SilentlyContinue
# Prune old images to save space
Write-Host "Cleaning up old images..."
ssh $PI_USER@$PI_HOST "docker image prune -f"

Write-Host "Sync Complete! Application available at https://hh.exb9.tech"
