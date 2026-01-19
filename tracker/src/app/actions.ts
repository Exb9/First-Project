"use server"

import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { z } from "zod"

const violationSchema = z.object({
    playerId: z.string(),
    notes: z.string().optional(),
    occurredAt: z.string().optional(), // ISO date string
})

export async function addViolation(data: z.infer<typeof violationSchema>) {
    const session = await auth()
    if (!session?.user?.id) {
        throw new Error("Unauthorized")
    }

    const { playerId, notes, occurredAt } = violationSchema.parse(data)

    await prisma.violation.create({
        data: {
            playerId,
            notes,
            occurredAt: occurredAt ? new Date(occurredAt) : new Date(),
            reportedByUserId: session.user.id,
            reporterName: session.user.name,
            source: "MANUAL",
        },
    })

    revalidatePath(`/players/${playerId}`)
    revalidatePath(`/players`)
}

const playerSchema = z.object({
    displayName: z.string().min(1),
    discordUserId: z.string().optional().or(z.literal('')),
    notes: z.string().optional(),
})

import { getAccountByRiotId } from "@/lib/riot"

export async function createPlayer(data: z.infer<typeof playerSchema>) {
    const session = await auth()
    if (session?.user?.role !== "ADMIN") {
        throw new Error("Unauthorized")
    }

    const { displayName, discordUserId, notes } = playerSchema.parse(data)

    let riotId = null;
    let riotTag = null;
    let puuid = null;
    let finalDisplayName = displayName;

    // Check for Duplicate Discord ID
    if (discordUserId) {
        const existing = await prisma.player.findUnique({
            where: { discordUserId }
        });
        if (existing) {
            throw new Error(`Player with Discord ID ${discordUserId} already exists (Name: ${existing.displayName})`);
        }
    }

    // Check for Riot ID format (Name#Tag)
    if (displayName.includes('#')) {
        const [gameName, tagLine] = displayName.split('#');
        try {
            const account = await getAccountByRiotId(gameName, tagLine);
            if (account) {
                riotId = account.gameName;
                riotTag = account.tagLine;
                puuid = account.puuid;

                // Check if PUUID already exists
                const existingPuuid = await prisma.player.findUnique({
                    where: { puuid: account.puuid }
                });
                if (existingPuuid) {
                    throw new Error(`Player with Riot ID ${account.gameName}#${account.tagLine} already exists.`);
                }

                // Store standardized Riot Name#Tag as display name, or keep original?
                // Let's use the official Riot one
                finalDisplayName = `${account.gameName}#${account.tagLine}`;
            }
        } catch (e: any) {
            console.error("Failed to fetch Riot Account:", e);
            if (e.message && e.message.includes("already exists")) {
                throw e; // Re-throw duplicate error
            }
            // Optionally throw error or continue without Riot data
        }
    }

    await prisma.player.create({
        data: {
            displayName: finalDisplayName,
            riotId,
            riotTag,
            puuid,
            discordUserId: discordUserId || null,
            notes
        }
    })

    revalidatePath('/players')
    revalidatePath('/admin/players')
}

const roleSchema = z.object({
    userId: z.string(),
    role: z.enum(["ADMIN", "MEMBER"]),
})

export async function updateUserRole(data: z.infer<typeof roleSchema>) {
    const session = await auth()
    if (session?.user?.role !== "ADMIN") {
        throw new Error("Unauthorized")
    }

    const { userId, role } = roleSchema.parse(data)

    await prisma.user.update({
        where: { id: userId },
        data: { role },
    })

    revalidatePath('/admin/users')
}

