import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { notFound } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { format } from "date-fns"
import { AddViolationDialog } from "@/components/add-violation-dialog"
import { getMatchHistory } from "@/lib/riot"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ScrollArea } from "@/components/ui/scroll-area"

export default async function PlayerDetailPage(props: { params: Promise<{ id: string }> }) {
    const params = await props.params;
    const session = await auth()
    const player = await prisma.player.findUnique({
        where: { id: params.id },
        include: {
            violations: {
                orderBy: { occurredAt: 'desc' },
                include: { reportedBy: true }
            }
        }
    })

    if (!player) {
        notFound()
    }


    const matches = player.puuid ? await getMatchHistory(player.puuid, 5) : [];

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight mb-2">{player.displayName}</h1>
                    <div className="flex gap-2">
                        <Badge variant={player.status === 'ACTIVE' ? 'default' : 'secondary'}>
                            {player.status}
                        </Badge>
                        {player.discordUserId && <Badge variant="outline" className="border-indigo-500 text-indigo-500">Discord Connected</Badge>}
                        {player.riotId && <Badge variant="outline" className="border-blue-500 text-blue-500">Riot Linked</Badge>}
                    </div>
                </div>
                <div>
                    {session?.user && <AddViolationDialog playerId={player.id} />}
                </div>
            </div>

            <Tabs defaultValue="violations" className="w-full">
                <TabsList>
                    <TabsTrigger value="violations">Violations ({player.violations.length})</TabsTrigger>
                    <TabsTrigger value="matches" disabled={!player.puuid}>Match History</TabsTrigger>
                </TabsList>

                <TabsContent value="violations">
                    <Card>
                        <CardHeader>
                            <CardTitle>Violation History</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Date</TableHead>
                                        <TableHead>Source</TableHead>
                                        <TableHead>Reported By</TableHead>
                                        <TableHead>Notes</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {player.violations.map((violation) => (
                                        <TableRow key={violation.id}>
                                            <TableCell>{format(new Date(violation.occurredAt), 'PPP')}</TableCell>
                                            <TableCell>
                                                <Badge variant={violation.source === 'DISCORD_BOT' ? 'secondary' : 'outline'}>
                                                    {violation.source}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                {violation.reportedBy?.name || violation.reporterName || 'Unknown'}
                                            </TableCell>
                                            <TableCell>{violation.notes}</TableCell>
                                        </TableRow>
                                    ))}
                                    {player.violations.length === 0 && (
                                        <TableRow>
                                            <TableCell colSpan={4} className="text-center text-muted-foreground">No violations recorded.</TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="matches">
                    <Card>
                        <CardHeader>
                            <CardTitle>Last 5 Matches</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <ScrollArea className="h-[400px]">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Result</TableHead>
                                            <TableHead>Champion</TableHead>
                                            <TableHead>K/D/A</TableHead>
                                            <TableHead>Mode</TableHead>
                                            <TableHead>Date</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {matches.map((match) => {
                                            const participant = match.info.participants.find(p => p.puuid === player.puuid);
                                            if (!participant) return null;
                                            return (
                                                <TableRow key={match.metadata.matchId}>
                                                    <TableCell>
                                                        <Badge variant={participant.win ? "default" : "destructive"}>
                                                            {participant.win ? "Victory" : "Defeat"}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell className="font-medium">{participant.championName}</TableCell>
                                                    <TableCell>{participant.kills}/{participant.deaths}/{participant.assists}</TableCell>
                                                    <TableCell>{match.info.gameMode}</TableCell>
                                                    <TableCell>{format(new Date(match.info.gameCreation), 'p')}</TableCell>
                                                </TableRow>
                                            )
                                        })}
                                        {matches.length === 0 && (
                                            <TableRow>
                                                <TableCell colSpan={5} className="text-center">No matches found or API error.</TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </ScrollArea>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    )

}
