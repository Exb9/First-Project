const { PrismaClient } = require('@prisma/client')
const fs = require('fs')
const prisma = new PrismaClient()

async function main() {
    const players = await prisma.player.findMany({
        where: {
            riotId: { not: null }
        }
    })
    
    const backup = players.map(p => ({
        playerId: p.id,
        riotId: p.riotId,
        riotTag: p.riotTag,
        puuid: p.puuid
    }))

    fs.writeFileSync('player_backup.json', JSON.stringify(backup, null, 2))
    console.log(`Backed up ${backup.length} player accounts to player_backup.json`)
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect())
