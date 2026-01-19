"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { addViolation } from "@/app/actions"
import { useTransition } from "react"
// import { toast } from "sonner" // If using sonner, otherwise use simple alert or custom toast

export function AddViolationDialog({ playerId }: { playerId: string }) {
    const [open, setOpen] = useState(false)
    const [isPending, startTransition] = useTransition()

    // Simple form state
    const [notes, setNotes] = useState("")
    const [date, setDate] = useState(new Date().toISOString().slice(0, 16)) // datetime-local format

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault()
        startTransition(async () => {
            try {
                await addViolation({
                    playerId,
                    notes,
                    occurredAt: new Date(date).toISOString()
                })
                setOpen(false)
                setNotes("")
                // toast.success("Violation added")
            } catch (error) {
                console.error(error)
                // toast.error("Failed to add violation")
            }
        })
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button>Report Violation</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Report Violation</DialogTitle>
                    <DialogDescription>
                        Log a missing stream violation for this player.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit}>
                    <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="date" className="text-right">
                                Time
                            </Label>
                            <Input
                                id="date"
                                type="datetime-local"
                                className="col-span-3"
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                                required
                            />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="notes" className="text-right">
                                Notes
                            </Label>
                            <Textarea
                                id="notes"
                                className="col-span-3"
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                placeholder="Match ID, Context..."
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button type="submit" disabled={isPending}>
                            {isPending ? "Saving..." : "Save Violation"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
