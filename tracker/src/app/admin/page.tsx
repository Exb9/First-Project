import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Users, UserPlus, Shield } from "lucide-react"

export default function AdminDashboardPage() {
    return (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Users className="h-5 w-5" />
                        User Management
                    </CardTitle>
                    <CardDescription>
                        Manage user roles and permissions.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Button asChild className="w-full">
                        <Link href="/admin/users">Manage Users</Link>
                    </Button>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <UserPlus className="h-5 w-5" />
                        Player Management
                    </CardTitle>
                    <CardDescription>
                        Add new players to the tracker.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Button asChild className="w-full">
                        <Link href="/admin/players/new">Add New Player</Link>
                    </Button>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Shield className="h-5 w-5" />
                        Bot Configuration
                    </CardTitle>
                    <CardDescription>
                        API details for the Discord bot.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="text-sm text-muted-foreground mb-4">
                        Endpoint: <code className="bg-muted px-1 py-0.5 rounded">/api/bot/violations</code>
                    </div>
                    <Button variant="outline" className="w-full" disabled>
                        (Configured via .env)
                    </Button>
                </CardContent>
            </Card>
        </div>
    )
}
