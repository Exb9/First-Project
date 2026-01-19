"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { createPlayer } from "@/app/actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default function NewPlayerPage() {
    const router = useRouter()
    const [isPending, startTransition] = useTransition()

    const [displayName, setDisplayName] = useState("")
    const [discordUserId, setDiscordUserId] = useState("")
    const [notes, setNotes] = useState("")

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault()
        startTransition(async () => {
            try {
                await createPlayer({ displayName, discordUserId, notes })
                router.push("/players")
            } catch (error: any) {
                console.error(error)
                alert(error.message || "Failed to create player")
            }
        })
    }

    return (
        <div className="max-w-2xl mx-auto">
            <Card>
                <CardHeader>
                    <CardTitle>Add New Player</CardTitle>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="displayName">Display Name</Label>
                            <Input
                                id="displayName"
                                value={displayName}
                                onChange={(e) => setDisplayName(e.target.value)}
                                required
                                placeholder="League Username#TAG"
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="discordUserId">Discord User ID (Optional)</Label>
                            <Input
                                id="discordUserId"
                                value={discordUserId}
                                onChange={(e) => setDiscordUserId(e.target.value)}
                                placeholder="107621..."
                            />
                            <p className="text-xs text-muted-foreground">Used for bot tagging.</p>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="notes">Notes</Label>
                            <Textarea
                                id="notes"
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                            />
                        </div>

                        <Button type="submit" disabled={isPending}>
                            {isPending ? "Creating..." : "Create Player"}
                        </Button>
                    </form>
                </CardContent>
            </Card>
        </div>
    )
}
