"use strict";
"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { updatePlayer, addRiotAccountToPlayer, removeRiotAccount } from "@/app/actions";

const formSchema = z.object({
    displayName: z.string().min(1, "Display name is required"),
    discordUserId: z.string().optional(),
    notes: z.string().optional(),
});

interface Player {
    id: string;
    displayName: string;
    discordUserId: string | null;
    notes: string | null;
    riotAccounts: {
        id: string;
        riotId: string;
        riotTag: string;
        puuid: string;
    }[];
}

interface EditPlayerDialogProps {
    player: Player;
}

export function EditPlayerDialog({ player }: EditPlayerDialogProps) {
    const [open, setOpen] = useState(false);
    const [newAccountInput, setNewAccountInput] = useState("");
    const [isAddingAccount, setIsAddingAccount] = useState(false);

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            displayName: player.displayName,
            discordUserId: player.discordUserId || "",
            notes: player.notes || "",
        },
    });

    async function onSubmit(values: z.infer<typeof formSchema>) {
        try {
            await updatePlayer({
                playerId: player.id,
                displayName: values.displayName,
                discordUserId: values.discordUserId,
                notes: values.notes,
            });
            alert("Player updated successfully.");
            setOpen(false);
        } catch (error: any) {
            alert(error.message || "Failed to update player.");
        }
    }

    async function handleAddAccount() {
        if (!newAccountInput || !newAccountInput.includes("#")) {
            alert("Invalid format. Use Name#Tag");
            return;
        }

        setIsAddingAccount(true);
        try {
            await addRiotAccountToPlayer({
                playerId: player.id,
                riotNameAndTag: newAccountInput,
            });
            alert(`Linked ${newAccountInput}`);
            setNewAccountInput("");
        } catch (error: any) {
            alert(error.message || "Failed to add account.");
        } finally {
            setIsAddingAccount(false);
        }
    }

    async function handleRemoveAccount(accountId: string, name: string) {
        if (!confirm(`Unlink ${name}?`)) return;
        try {
            await removeRiotAccount(accountId);
            alert(`Unlinked ${name}`);
        } catch (error: any) {
            alert(error.message || "Failed to remove account.");
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                    <Pencil className="mr-2 h-4 w-4" />
                    Edit Player
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Edit Player Details</DialogTitle>
                    <DialogDescription>
                        Modify player information and manage linked Riot Accounts.
                    </DialogDescription>
                </DialogHeader>

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="displayName"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Display Name</FormLabel>
                                    <FormControl>
                                        <Input {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="discordUserId"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Discord User ID</FormLabel>
                                    <FormControl>
                                        <Input {...field} placeholder="1234567890" />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="notes"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Notes</FormLabel>
                                    <FormControl>
                                        <Textarea {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <div className="border rounded-md p-4 space-y-4">
                            <h4 className="font-medium text-sm">Linked Riot Accounts</h4>
                            <div className="space-y-2">
                                {player.riotAccounts.map(acc => (
                                    <div key={acc.id} className="flex items-center justify-between text-sm bg-secondary/50 p-2 rounded">
                                        <span className="font-mono">{acc.riotId}#{acc.riotTag}</span>
                                        <Button type="button" variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => handleRemoveAccount(acc.id, `${acc.riotId}#${acc.riotTag}`)}>
                                            <Trash2 className="h-3 w-3" />
                                        </Button>
                                    </div>
                                ))}
                                {player.riotAccounts.length === 0 && <p className="text-muted-foreground text-xs">No accounts linked.</p>}
                            </div>

                            <div className="flex gap-2">
                                <Input
                                    placeholder="Name#Tag"
                                    value={newAccountInput}
                                    onChange={e => setNewAccountInput(e.target.value)}
                                    className="h-8 text-sm"
                                />
                                <Button type="button" size="sm" onClick={handleAddAccount} disabled={isAddingAccount}>
                                    {isAddingAccount ? <Loader2 className="h-3 w-3 animate-spin" /> : <Plus className="h-3 w-3" />}
                                </Button>
                            </div>
                        </div>

                        <div className="flex justify-end gap-2">
                            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
                            <Button type="submit" disabled={form.formState.isSubmitting}>
                                {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Save Changes
                            </Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}
