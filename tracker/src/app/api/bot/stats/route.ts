import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
    // Verify bot token
    const authHeader = request.headers.get('authorization');
    if (!authHeader || authHeader !== `Bearer ${process.env.BOT_API_SECRET}`) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const playerDiscordId = searchParams.get('playerDiscordId');

    if (!playerDiscordId) {
        return NextResponse.json({ error: 'playerDiscordId is required' }, { status: 400 });
    }

    try {
        // Find player by Discord ID
        const player = await prisma.player.findUnique({
            where: { discordUserId: playerDiscordId },
        });

        if (!player) {
            return NextResponse.json({
                total: 0,
                last30Days: 0,
                lastViolationDate: null,
            });
        }

        // Get total violations
        const total = await prisma.violation.count({
            where: { playerId: player.id },
        });

        // Get violations in last 30 days
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const last30Days = await prisma.violation.count({
            where: {
                playerId: player.id,
                occurredAt: { gte: thirtyDaysAgo },
            },
        });

        // Get most recent violation
        const lastViolation = await prisma.violation.findFirst({
            where: { playerId: player.id },
            orderBy: { occurredAt: 'desc' },
            select: { occurredAt: true },
        });

        return NextResponse.json({
            total,
            last30Days,
            lastViolationDate: lastViolation?.occurredAt?.toISOString() || null,
        });
    } catch (error) {
        console.error('Error fetching stats:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
