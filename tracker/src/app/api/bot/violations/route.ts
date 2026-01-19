import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { z } from "zod"

const botViolationSchema = z.object({
    playerDiscordId: z.string(),
    reporterDiscordId: z.string(),
    reporterName: z.string(),
    notes: z.string().optional(),
    occurredAt: z.string().optional(),
})

export async function POST(req: NextRequest) {
    const authHeader = req.headers.get("authorization")

    // Debug logging
    if (authHeader !== `Bearer ${process.env.BOT_API_SECRET}`) {
        console.log("Details:", {
            received: authHeader,
            expected: `Bearer ${process.env.BOT_API_SECRET}`,
            envSecretExists: !!process.env.BOT_API_SECRET
        });
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    try {
        const json = await req.json()
        const data = botViolationSchema.parse(json)

        // Find player
        const player = await prisma.player.findUnique({
            where: { discordUserId: data.playerDiscordId }
        })

        if (!player) {
            return NextResponse.json({ error: "Player not found" }, { status: 404 })
        }

        // Create violation
        const violation = await prisma.violation.create({
            data: {
                playerId: player.id,
                source: "DISCORD_BOT",
                notes: data.notes,
                reporterName: `${data.reporterName} (${data.reporterDiscordId})`,
                occurredAt: data.occurredAt ? new Date(data.occurredAt) : new Date(),
            }
        })

        return NextResponse.json({ success: true, violationId: violation.id })

    } catch (error) {
        console.error("Bot API Error:", error)
        if (error instanceof z.ZodError) {
            return NextResponse.json({ error: "Invalid data", details: error.issues }, { status: 400 })
        }
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
    }
}
