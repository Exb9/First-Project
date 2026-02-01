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

    let riotData = null;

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
                // Check if PUUID already exists in ANY account
                const existingAccount = await prisma.riotAccount.findUnique({
                    where: { puuid: account.puuid }
                });

                if (existingAccount) {
                    // Get the player to show name
                    const p = await prisma.player.findUnique({ where: { id: existingAccount.playerId } })
                    throw new Error(`Riot ID ${account.gameName}#${account.tagLine} is already linked to player ${p?.displayName || 'Unknown'}.`);
                }

                riotData = {
                    riotId: account.gameName,
                    riotTag: account.tagLine,
                    puuid: account.puuid
                };
            }
        } catch (e: any) {
            console.error("Failed to fetch Riot Account:", e);
            if (e.message && e.message.includes("already linked")) {
                throw e;
            }
        }
    }

    await prisma.player.create({
        data: {
            displayName: displayName, // User provided or standardized? Keeping as provided for now as Player Name (Identity)
            discordUserId: discordUserId || null,
            notes,
            riotAccounts: riotData ? {
                create: {
                    riotId: riotData.riotId,
                    riotTag: riotData.riotTag,
                    puuid: riotData.puuid
                }
            } : undefined
        }
    })

    revalidatePath('/players')
    revalidatePath('/admin/players')
}

const updatePlayerSchema = z.object({
    playerId: z.string(),
    displayName: z.string().min(1),
    discordUserId: z.string().optional().or(z.literal('')),
    notes: z.string().optional(),
})

export async function updatePlayer(data: z.infer<typeof updatePlayerSchema>) {
    const session = await auth()
    if (session?.user?.role !== "ADMIN") {
        throw new Error("Unauthorized")
    }

    const { playerId, displayName, discordUserId, notes } = updatePlayerSchema.parse(data)

    // Check for duplicate Discord ID (excluding self)
    if (discordUserId) {
        const existing = await prisma.player.findFirst({
            where: {
                discordUserId,
                id: { not: playerId }
            }
        });
        if (existing) {
            throw new Error(`Player with Discord ID ${discordUserId} already exists (Name: ${existing.displayName})`);
        }
    }

    await prisma.player.update({
        where: { id: playerId },
        data: {
            displayName,
            discordUserId: discordUserId || null,
            notes
        }
    })

    revalidatePath(`/players/${playerId}`)
    revalidatePath(`/players`)
}


const addRiotAccountSchema = z.object({
    playerId: z.string(),
    riotNameAndTag: z.string(), // "Name#Tag"
})

export async function addRiotAccountToPlayer(data: z.infer<typeof addRiotAccountSchema>) {
    const session = await auth()
    if (session?.user?.role !== "ADMIN") {
        throw new Error("Unauthorized")
    }

    const { playerId, riotNameAndTag } = addRiotAccountSchema.parse(data)

    if (!riotNameAndTag.includes('#')) {
        throw new Error("Format must be Name#Tag")
    }

    const [gameName, tagLine] = riotNameAndTag.split('#')

    const account = await getAccountByRiotId(gameName, tagLine)
    if (!account) {
        throw new Error(`Riot Account ${riotNameAndTag} not found via API.`)
    }

    // Check if linked
    const existing = await prisma.riotAccount.findUnique({
        where: { puuid: account.puuid }
    })

    if (existing) {
        const p = await prisma.player.findUnique({ where: { id: existing.playerId } })
        throw new Error(`Account ${riotNameAndTag} is already linked to ${p?.displayName}`)
    }

    await prisma.riotAccount.create({
        data: {
            playerId,
            riotId: account.gameName,
            riotTag: account.tagLine,
            puuid: account.puuid
        }
    })

    revalidatePath(`/players/${playerId}`)
}

export async function removeRiotAccount(accountId: string) {
    const session = await auth()
    if (session?.user?.role !== "ADMIN") {
        throw new Error("Unauthorized")
    }

    const account = await prisma.riotAccount.findUnique({ where: { id: accountId } })
    if (!account) return;

    await prisma.riotAccount.delete({
        where: { id: accountId }
    })

    revalidatePath(`/players/${account.playerId}`)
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

