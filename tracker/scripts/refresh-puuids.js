const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

const BASE_URL = "https://europe.api.riotgames.com"
const API_KEY = process.env.RIOT_API_KEY

async function main() {
    if (!API_KEY) {
        console.error("No RIOT_API_KEY found in environment")
        process.exit(1)
    }

    const players = await prisma.player.findMany()
    console.log(`Found ${players.length} players to refresh.`)

    for (const player of players) {
        // Assume displayName might be "Name #Tag" format if riotId is missing, 
        // but our DB query showed they have riotId and riotTag columns populated.
        // Wait, the DB query showed "riotTag" column.

        let gameName = player.riotId
        let tagLine = player.riotTag

        if (!gameName || !tagLine) {
            console.log(`Skipping player ${player.displayName} (missing riotId/tag)`)
            continue
        }

        console.log(`Refreshing ${gameName}#${tagLine}...`)

        try {
            const url = `${BASE_URL}/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`
            const res = await fetch(url, {
                headers: { "X-Riot-Token": API_KEY }
            })

            if (!res.ok) {
                console.error(`Failed to fetch ${gameName}: ${res.status} ${await res.text()}`)
                continue
            }

            const data = await res.json()
            const newPuuid = data.puuid

            if (newPuuid !== player.puuid) {
                await prisma.player.update({
                    where: { id: player.id },
                    data: { puuid: newPuuid }
                })
                console.log(`Updated PUUID for ${gameName}`)
            } else {
                console.log(`PUUID unchanged for ${gameName}`)
            }
        } catch (e) {
            console.error(`Error processing ${gameName}:`, e)
        }
    }
}

main()
    .catch((e) => {
        console.error(e)
        process.exit(1)
    })
    .finally(() => prisma.$disconnect())
