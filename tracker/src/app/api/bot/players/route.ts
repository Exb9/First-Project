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
    console.log(`[API] GET /bot/players called from ${req.ip} with headers:`, Object.fromEntries(req.headers));

    if (!isAuthorized(req)) {
        console.log("[API] Unauthorized request");
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    try {
        const players = await prisma.player.findMany({
            where: { status: "ACTIVE" },
            select: {
                discordUserId: true,
                riotAccounts: {
                    where: { isActive: true },
                    select: {
                        riotId: true,
                        riotTag: true,
                    }
                }
            }
        })

        // Map to response format (Flattened list of all accounts to track)
        const response: any[] = []
        for (const p of players) {
            for (const acc of p.riotAccounts) {
                response.push({
                    riotId: acc.riotId,
                    tagLine: acc.riotTag,
                    discordId: p.discordUserId || ""
                })
            }
        }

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

        // 2. Logic:
        //    - Find Player by Discord ID (The Identity)
        //    - Find RiotAccount by PUUID (The Game Account)

        const existingPlayer = await prisma.player.findUnique({
            where: { discordUserId: data.discordId }
        })

        const existingRiotAccount = await prisma.riotAccount.findUnique({
            where: { puuid: riotAccount.puuid },
            include: { player: true }
        })

        // Scenario A: Riot Account is already registered
        if (existingRiotAccount) {
            // Check ownership
            if (existingPlayer && existingRiotAccount.playerId !== existingPlayer.id) {
                return NextResponse.json({ error: "Riot Account already linked to another player" }, { status: 409 })
            }

            // Update the Riot Account (name/tag might have changed)
            console.log(`[API] Updating Riot Account ${existingRiotAccount.id}`)
            const updated = await prisma.riotAccount.update({
                where: { id: existingRiotAccount.id },
                data: {
                    riotId: riotAccount.gameName,
                    riotTag: riotAccount.tagLine,
                    isActive: true
                }
            })

            // Also ensure Player is ACTIVE if it was found
            if (existingPlayer && existingPlayer.status !== "ACTIVE") {
                await prisma.player.update({ where: { id: existingPlayer.id }, data: { status: "ACTIVE" } })
            }

            return NextResponse.json({ success: true, action: "updated", player: existingPlayer || "unknown" })
        }

        // Scenario B: Riot Account is NEW
        if (existingPlayer) {
            // Add new account to existing player
            console.log(`[API] Adding new Riot Account to ${existingPlayer.displayName}`)
            await prisma.riotAccount.create({
                data: {
                    playerId: existingPlayer.id,
                    riotId: riotAccount.gameName,
                    riotTag: riotAccount.tagLine,
                    puuid: riotAccount.puuid,
                }
            })
            return NextResponse.json({ success: true, action: "account_added", player: existingPlayer })
        }

        // Scenario C: Totally New Player AND New Account
        console.log(`[API] Creating new player logic`)
        const created = await prisma.player.create({
            data: {
                displayName: `${riotAccount.gameName}#${riotAccount.tagLine}`, // Default name
                discordUserId: data.discordId,
                status: "ACTIVE",
                riotAccounts: {
                    create: {
                        riotId: riotAccount.gameName,
                        riotTag: riotAccount.tagLine,
                        puuid: riotAccount.puuid
                    }
                }
            }
        })
        return NextResponse.json({ success: true, action: "created", player: created })

    } catch (error) {
        console.error("[API] POST /bot/players error:", error)
        if (error instanceof z.ZodError) {
            return NextResponse.json({ error: "Invalid data", details: error.issues }, { status: 400 })
        }
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
    }
}
