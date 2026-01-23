import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getAccountByRiotId } from "@/lib/riot"
import { z } from "zod"

// Schema
const botPlayerSchema = z.object({
    riotId: z.string(),
    tagLine: z.string(),
    discordId: z.string(),
})

// Authentication helper
function isAuthorized(req: NextRequest) {
    const authHeader = req.headers.get("authorization")
    const expected = `Bearer ${process.env.BOT_API_SECRET}`
    return authHeader === expected && !!process.env.BOT_API_SECRET
}

export async function GET(req: NextRequest) {
    if (!isAuthorized(req)) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    try {
        const players = await prisma.player.findMany({
            where: { status: "ACTIVE" },
            select: {
                riotId: true,
                riotTag: true,
                discordUserId: true,
            }
        })

        // Map to response format
        const response = players.map(p => ({
            riotId: p.riotId || "",
            tagLine: p.riotTag || "",
            discordId: p.discordUserId || ""
        }))

        return NextResponse.json(response)
    } catch (error) {
        console.error("[API] GET /bot/players error:", error)
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
    }
}

export async function POST(req: NextRequest) {
    if (!isAuthorized(req)) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    try {
        const json = await req.json()
        const data = botPlayerSchema.parse(json)

        console.log(`[API] Bot registering player: ${data.riotId}#${data.tagLine} (${data.discordId})`)

        // 1. Fetch PUUID from Riot to ensure validity and get immutable ID
        const riotAccount = await getAccountByRiotId(data.riotId, data.tagLine)

        if (!riotAccount) {
            return NextResponse.json({ error: "Riot Account not found" }, { status: 404 })
        }

        // 2. Check if player exists (by PUUID or Discord ID)
        // We prioritize PUUID (if they renamed) or Discord ID (if they switched account)
        const existing = await prisma.player.findFirst({
            where: {
                OR: [
                    { puuid: riotAccount.puuid },
                    { discordUserId: data.discordId }
                ]
            }
        })

        if (existing) {
            // Update existing
            console.log(`[API] Updating player ${existing.id} (${existing.displayName})`)
            const updated = await prisma.player.update({
                where: { id: existing.id },
                data: {
                    riotId: riotAccount.gameName,
                    riotTag: riotAccount.tagLine,
                    displayName: `${riotAccount.gameName}#${riotAccount.tagLine}`,
                    puuid: riotAccount.puuid,
                    discordUserId: data.discordId,
                    status: "ACTIVE" // Reactivate if it was inactive
                }
            })
            return NextResponse.json({ success: true, action: "updated", player: updated })
        } else {
            // Create new
            console.log(`[API] Creating new player`)
            const created = await prisma.player.create({
                data: {
                    riotId: riotAccount.gameName,
                    riotTag: riotAccount.tagLine,
                    displayName: `${riotAccount.gameName}#${riotAccount.tagLine}`,
                    puuid: riotAccount.puuid,
                    discordUserId: data.discordId,
                    status: "ACTIVE"
                }
            })
            return NextResponse.json({ success: true, action: "created", player: created })
        }

    } catch (error) {
        console.error("[API] POST /bot/players error:", error)
        if (error instanceof z.ZodError) {
            return NextResponse.json({ error: "Invalid data", details: error.issues }, { status: 400 })
        }
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
    }
}
