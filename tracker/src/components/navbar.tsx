import Link from "next/link"
import { auth, signIn, signOut } from "@/auth"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet"
import { Menu, Zap } from "lucide-react"

import { ModeToggle } from "@/components/mode-toggle"

export default async function Navbar() {
    const session = await auth()

    return (
        <nav className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            <div className="container flex h-14 max-w-screen-2xl items-center">
                {/* Mobile Menu */}
                <div className="md:hidden mr-2">
                    <Sheet>
                        <SheetTrigger asChild>
                            <Button variant="ghost" size="icon" className="md:hidden">
                                <Menu className="h-5 w-5" />
                                <span className="sr-only">Toggle Menu</span>
                            </Button>
                        </SheetTrigger>
                        <SheetContent side="left" className="pr-0">
                            <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
                            <div className="flex flex-col gap-4 py-4">
                                <Link href="/" className="flex items-center gap-2 font-semibold">
                                    <Zap className="h-6 w-6" />
                                    <span>Tracker</span>
                                </Link>
                                <div className="flex flex-col gap-2 space-y-1">
                                    <Link href="/players" className="block px-2 py-1 text-lg font-medium hover:text-primary">Players</Link>
                                    <Link href="/dashboard" className="block px-2 py-1 text-lg font-medium hover:text-primary">Dashboard</Link>
                                    {session?.user?.role === "ADMIN" && (
                                        <Link href="/admin" className="block px-2 py-1 text-lg font-medium hover:text-primary">Admin</Link>
                                    )}
                                </div>
                            </div>
                        </SheetContent>
                    </Sheet>
                </div>

                {/* Desktop Logo */}
                <div className="mr-4 hidden md:flex">
                    <Link href="/" className="mr-6 flex items-center space-x-2">
                        <Zap className="h-6 w-6" />
                        <span className="hidden font-bold sm:inline-block">
                            Discord Violations
                        </span>
                    </Link>
                    <div className="flex gap-6 text-sm font-medium">
                        <Link href="/players" className="transition-colors hover:text-foreground/80 text-foreground/60">Players</Link>
                        <Link href="/dashboard" className="transition-colors hover:text-foreground/80 text-foreground/60">Dashboard</Link>
                        {session?.user?.role === "ADMIN" && (
                            <Link href="/admin" className="transition-colors hover:text-foreground/80 text-foreground/60">Admin</Link>
                        )}
                    </div>
                </div>

                {/* Right Side (User) */}
                <div className="flex flex-1 items-center justify-between space-x-2 md:justify-end">
                    <div className="w-full flex-1 md:w-auto md:flex-none">
                    </div>
                    <nav className="flex items-center gap-2">
                        <ModeToggle />
                        {session?.user ? (
                            <div className="flex items-center gap-4">
                                <span className="text-sm text-muted-foreground hidden sm:inline-block">
                                    {session.user.name}
                                </span>
                                <form
                                    action={async () => {
                                        "use server"
                                        await signOut()
                                    }}
                                >
                                    <Button variant="ghost" size="sm">
                                        Sign Out
                                    </Button>
                                </form>
                            </div>
                        ) : (
                            <form
                                action={async () => {
                                    "use server"
                                    await signIn()
                                }}
                            >
                                <Button size="sm">Sign In</Button>
                            </form>
                        )}
                    </nav>
                </div>
            </div>
        </nav>
    )
}
