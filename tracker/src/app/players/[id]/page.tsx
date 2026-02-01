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

import { EditPlayerDialog } from "@/components/edit-player-dialog"

export default async function PlayerDetailPage(props: { params: Promise<{ id: string }> }) {
    const params = await props.params;
    const session = await auth()
    const player = await prisma.player.findUnique({
        where: { id: params.id },
        include: {
            violations: {
                orderBy: { occurredAt: 'desc' },
                include: { reportedBy: true }
            },
            riotAccounts: true
        }
    })

    if (!player) {
        notFound()
    }

    // Fetch matches for all accounts safely
    const matchPromises = player.riotAccounts.map(async account => {
        try {
            const matches = await getMatchHistory(account.puuid, 5);
            return matches.map(m => ({ ...m, accountName: `${account.riotId}#${account.riotTag}` }));
        } catch (error) {
            console.error(`Failed to fetch matches for ${account.riotId}:`, error);
            return [];
        }
    });

    const results = await Promise.all(matchPromises);
    const allMatches = results.flat().sort((a, b) => b.info.gameCreation - a.info.gameCreation);

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight mb-2">{player.displayName}</h1>
                    <div className="flex flex-wrap gap-2">
                        {/* ... badges ... */}
                    </div>
                </div>
                <div className="flex gap-2">
                    {session?.user && <EditPlayerDialog player={player} />}
                    {session?.user && <AddViolationDialog playerId={player.id} />}
                </div>
            </div>

            <Tabs defaultValue="violations" className="w-full">
                <TabsList>
                    <TabsTrigger value="violations">Violations ({player.violations.length})</TabsTrigger>
                    <TabsTrigger value="matches" disabled={player.riotAccounts.length === 0}>Match History</TabsTrigger>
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
                            <CardTitle>Match History (All Accounts)</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <ScrollArea className="h-[400px]">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Account</TableHead>
                                            <TableHead>Result</TableHead>
                                            <TableHead>Champion</TableHead>
                                            <TableHead>K/D/A</TableHead>
                                            <TableHead>Mode</TableHead>
                                            <TableHead>Date</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {allMatches.map((match) => {
                                            // Find the participant for THIS match based on the account that fetched it
                                            // However, match.info.participants contains ALL players. We need to find the one matching our account's PUUID.
                                            // The `match` object here has `accountName` added, but `info` doesn't know about it.
                                            // We need to find which participant matches ANY of our accounts. 
                                            // Or better, we know which account fetched it, so we can use that PUUID.

                                            // Reverse finding the PUUID from the displayed account name? 
                                            // Or easier: Just find the participant that matches ANY of the player's PUUIDs.
                                            const myPuuids = player.riotAccounts.map(a => a.puuid);
                                            const participant = match.info.participants.find(p => myPuuids.includes(p.puuid));

                                            if (!participant) return null;
                                            return (
                                                <TableRow key={match.metadata.matchId + participant.puuid}>
                                                    <TableCell><Badge variant="outline">{match.accountName}</Badge></TableCell>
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
                                        {allMatches.length === 0 && (
                                            <TableRow>
                                                <TableCell colSpan={6} className="text-center">No matches found.</TableCell>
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
