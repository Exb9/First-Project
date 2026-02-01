const { PrismaClient } = require('@prisma/client')
const fs = require('fs')
const prisma = new PrismaClient()

async function main() {
    if (!fs.existsSync('player_backup.json')) {
        console.log('No backup file found.')
        return
    }

    const backup = JSON.parse(fs.readFileSync('player_backup.json'))
    console.log(`Restoring ${backup.length} accounts...`)

    for (const p of backup) {
        if (!p.riotId || !p.puuid) continue

        try {
            await prisma.riotAccount.create({
                data: {
                    playerId: p.playerId,
                    riotId: p.riotId,
                    riotTag: p.riotTag,
                    puuid: p.puuid,
                    isActive: true
                }
            })
            console.log(`Restored ${p.riotId}#${p.riotTag}`)
        } catch (e) {
            console.error(`Failed to restore ${p.riotId}:`, e.message)
        }
    }

    // Rename backup file so it doesn't run again automatically
    try {
        fs.renameSync('player_backup.json', 'player_backup.json.migrated')
        console.log('Renamed backup file to player_backup.json.migrated')
    } catch (e) {
        console.error('Failed to rename backup file:', e)
    }
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect())
