import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import Link from "next/link"

export default async function PlayersPage() {
    const session = await auth()
    const players = await prisma.player.findMany({
        orderBy: { displayName: 'asc' },
        include: {
            _count: {
                select: { violations: true }
            }
        }
    })

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold tracking-tight">Players</h1>
                {session?.user?.role === "ADMIN" && (
                    <Button asChild>
                        <Link href="/admin/players/new">Add Player</Link>
                    </Button>
                )}
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {players.map((player) => (
                    <Card key={player.id}>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">
                                {player.displayName}
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{player._count.violations}</div>
                            <p className="text-xs text-muted-foreground">
                                Violations recorded
                            </p>
                            <div className="mt-4">
                                <Button variant="outline" size="sm" asChild>
                                    <Link href={`/players/${player.id}`}>View Details</Link>
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                ))}
                {players.length === 0 && (
                    <div className="col-span-full text-center p-12 border rounded-lg border-dashed">
                        <h3 className="text-lg font-semibold">No players yet</h3>
                        <p className="text-muted-foreground">Admins can add players to different trackers.</p>
                    </div>
                )}
            </div>
        </div>
    )
}
