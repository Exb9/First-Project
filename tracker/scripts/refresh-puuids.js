const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

const BASE_URL = "https://europe.api.riotgames.com"
const API_KEY = process.env.RIOT_API_KEY

async function main() {
    if (!API_KEY) {
        console.error("No RIOT_API_KEY found in environment")
        process.exit(1)
    }

    const accounts = await prisma.riotAccount.findMany({
        where: { isActive: true }
    })
    console.log(`Found ${accounts.length} riot accounts to refresh.`)

    for (const account of accounts) {
        let gameName = account.riotId
        let tagLine = account.riotTag

        if (!gameName || !tagLine) {
            console.log(`Skipping account ${account.id} (missing Name/Tag)`)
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
                // If 404, maybe they changed name? We can't find them by name if they changed name.
                // But we have their PUUID. We should actually query by PUUID if name lookup fails? 
                // Or easier: Always query by PUUID to update Name/Tag?
                // Riot API: Account-V1 has `by-puuid`.
                continue
            }

            const data = await res.json()
            const newPuuid = data.puuid // Should match existing

            // Update Name/Tag if changed
            if (data.gameName !== account.riotId || data.tagLine !== account.riotTag) {
                await prisma.riotAccount.update({
                    where: { id: account.id },
                    data: {
                        riotId: data.gameName,
                        riotTag: data.tagLine
                    }
                })
                console.log(`Updated Name for ${gameName} -> ${data.gameName}#${data.tagLine}`)
            } else {
                console.log(`Name unchanged for ${gameName}`)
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
