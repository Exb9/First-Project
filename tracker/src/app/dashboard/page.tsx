import { prisma } from "@/lib/prisma"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import Link from "next/link"
import { Trophy, Clock, Flame } from "lucide-react"

export default async function DashboardPage() {
    const topPlayers = await prisma.player.findMany({
        include: {
            _count: {
                select: { violations: true }
            }
        },
        orderBy: {
            violations: {
                _count: 'desc'
            }
        },
        take: 5
    })

    const recentViolations = await prisma.violation.findMany({
        take: 5,
        orderBy: { occurredAt: 'desc' },
        include: {
            player: true,
            reportedBy: true
        }
    })

    const totalViolations = await prisma.violation.count()

    return (
        <div className="space-y-6 relative">
            {/* Subtle League Background */}
            <div className="absolute inset-0 -z-10 overflow-hidden">
                <img
                    src="https://ddragon.leagueoflegends.com/cdn/img/champion/splash/Teemo_0.jpg"
                    alt=""
                    className="w-full h-full object-cover blur-sm opacity-10 dark:opacity-5"
                />
            </div>

            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold">Dashboard</h1>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Flame className="h-4 w-4 text-orange-500" />
                    <span>{totalViolations} total violations tracked</span>
                </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
                <Card className="border-amber-200/50 dark:border-amber-900/30">
                    <CardHeader className="flex flex-row items-center gap-2">
                        <Trophy className="h-5 w-5 text-amber-500" />
                        <CardTitle>Leaderboard (Most Violations)</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableBody>
                                {topPlayers.map((player, index) => (
                                    <TableRow key={player.id} className="hover:bg-muted/50">
                                        <TableCell className="font-medium w-12">
                                            {index === 0 && <span className="text-amber-500">🥇</span>}
                                            {index === 1 && <span className="text-slate-400">🥈</span>}
                                            {index === 2 && <span className="text-amber-700">🥉</span>}
                                            {index > 2 && `#${index + 1}`}
                                        </TableCell>
                                        <TableCell>
                                            <Link
                                                href={`/players/${player.id}`}
                                                className="hover:text-blue-600 dark:hover:text-blue-400 hover:underline transition-colors"
                                            >
                                                {player.displayName}
                                            </Link>
                                        </TableCell>
                                        <TableCell className="text-right font-bold text-red-600 dark:text-red-400">
                                            {player._count.violations}
                                        </TableCell>
                                    </TableRow>
                                ))}
                                {topPlayers.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={3} className="text-center text-muted-foreground">
                                            No players yet. Everyone is innocent... for now. 😈
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center gap-2">
                        <Clock className="h-5 w-5 text-blue-500" />
                        <CardTitle>Recent Violations</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Player</TableHead>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Reporter</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {recentViolations.map((violation) => (
                                    <TableRow key={violation.id}>
                                        <TableCell className="font-medium">
                                            <Link
                                                href={`/players/${violation.player.id}`}
                                                className="hover:text-blue-600 dark:hover:text-blue-400 hover:underline transition-colors"
                                            >
                                                {violation.player.displayName}
                                            </Link>
                                        </TableCell>
                                        <TableCell>{new Date(violation.occurredAt).toLocaleDateString()}</TableCell>
                                        <TableCell>
                                            {violation.reportedBy?.name || violation.reporterName || 'Bot'}
                                        </TableCell>
                                    </TableRow>
                                ))}
                                {recentViolations.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={3} className="text-center text-muted-foreground">
                                            No violations yet. Suspiciously clean... 🤔
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}

