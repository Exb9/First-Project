import { auth } from "@/auth"
import { redirect } from "next/navigation"

export default async function AdminLayout({
    children,
}: {
    children: React.ReactNode
}) {
    const session = await auth()
    console.log("AdminLayout execution. Session role:", session?.user?.role)

    if (session?.user?.role !== "ADMIN") {
        redirect("/")
    }

    return (
        <div className="flex flex-col gap-6">
            <div className="border-b pb-4">
                <h2 className="text-3xl font-bold tracking-tight">Admin Console</h2>
                <p className="text-muted-foreground">
                    Manage users, players, and settings.
                </p>
            </div>
            <div>{children}</div>
        </div>
    )
}
