import Link from "next/link"
import { Button } from "@/components/ui/button"
import { auth } from "@/auth"
import { Zap, ShieldAlert, BarChart3, Users, MessageSquare, Trophy, ArrowRight } from "lucide-react"
import { prisma } from "@/lib/prisma"

export default async function Home() {
  const session = await auth()

  // Fetch live stats for the landing page
  const [totalPlayers, totalViolations, topOffender] = await Promise.all([
    prisma.player.count(),
    prisma.violation.count(),
    prisma.player.findFirst({
      include: { _count: { select: { violations: true } } },
      orderBy: { violations: { _count: 'desc' } }
    })
  ])

  return (
    <div className="flex flex-col min-h-[calc(100vh-8rem)] relative">
      {/* League Background - More visible now */}
      <div className="absolute inset-0 -z-10 overflow-hidden pointer-events-none">
        {/* Left side - Yasuo */}
        <div className="absolute -left-20 top-0 w-[500px] h-[600px] opacity-15 dark:opacity-10">
          <img
            src="https://ddragon.leagueoflegends.com/cdn/img/champion/splash/Yasuo_0.jpg"
            alt=""
            className="w-full h-full object-cover object-right"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-background" />
        </div>
        {/* Right side - Jinx */}
        <div className="absolute -right-20 bottom-0 w-[500px] h-[600px] opacity-15 dark:opacity-10">
          <img
            src="https://ddragon.leagueoflegends.com/cdn/img/champion/splash/Jinx_0.jpg"
            alt=""
            className="w-full h-full object-cover object-left"
          />
          <div className="absolute inset-0 bg-gradient-to-l from-transparent via-transparent to-background" />
        </div>
      </div>

      {/* Hero Section */}
      <section className="flex-1 flex flex-col items-center justify-center space-y-10 py-12 md:py-24 text-center lg:py-32">
        <div className="container px-4 md:px-6">
          <div className="mx-auto flex max-w-[58rem] flex-col items-center space-y-6">
            <div className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80">
              <span className="flex h-2 w-2 rounded-full bg-blue-600 mr-2 animate-pulse"></span>
              v1.0.0 Live
            </div>

            <h1 className="font-heading text-4xl font-bold leading-tight sm:text-5xl md:text-6xl lg:text-7xl">
              Hold Your Friends <br className="hidden sm:inline" />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-violet-600 dark:from-blue-400 dark:to-violet-400">
                Accountable
              </span>
            </h1>

            <p className="max-w-[42rem] leading-normal text-muted-foreground sm:text-xl sm:leading-8">
              The premium destination for tracking Discord streaming violations.
              Never let a missed stream go unpunished again.
            </p>

            <div className="flex gap-4 w-full justify-center flex-col sm:flex-row">
              {session?.user ? (
                <Button size="lg" className="h-12 px-8 text-base shadow-lg shadow-blue-500/20" asChild>
                  <Link href="/dashboard">
                    Go to Dashboard <Zap className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              ) : (
                <form
                  action={async () => {
                    "use server"
                    const { signIn } = await import("@/auth")
                    await signIn()
                  }}
                >
                  <Button size="lg" className="h-12 px-8 text-base shadow-lg shadow-blue-500/20 w-full sm:w-auto">
                    Sign In / Get Started
                  </Button>
                </form>
              )}
              <Button size="lg" variant="outline" className="h-12 px-8 text-base w-full sm:w-auto" asChild>
                <Link href="/players">
                  View Public Roster
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Live Stats Banner */}
      <section className="container px-4 md:px-6 mb-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="flex items-center justify-center gap-4 p-6 bg-gradient-to-br from-blue-500/10 to-blue-600/5 rounded-2xl border border-blue-200/50 dark:border-blue-900/30">
            <Users className="h-10 w-10 text-blue-500" />
            <div>
              <p className="text-3xl font-bold">{totalPlayers}</p>
              <p className="text-sm text-muted-foreground">Tracked Players</p>
            </div>
          </div>
          <div className="flex items-center justify-center gap-4 p-6 bg-gradient-to-br from-red-500/10 to-red-600/5 rounded-2xl border border-red-200/50 dark:border-red-900/30">
            <ShieldAlert className="h-10 w-10 text-red-500" />
            <div>
              <p className="text-3xl font-bold">{totalViolations}</p>
              <p className="text-sm text-muted-foreground">Total Violations</p>
            </div>
          </div>
          <div className="flex items-center justify-center gap-4 p-6 bg-gradient-to-br from-amber-500/10 to-amber-600/5 rounded-2xl border border-amber-200/50 dark:border-amber-900/30">
            <Trophy className="h-10 w-10 text-amber-500" />
            <div>
              <p className="text-xl font-bold truncate max-w-[150px]">
                {topOffender?.displayName || "Nobody yet"}
              </p>
              <p className="text-sm text-muted-foreground">
                Top Offender ({topOffender?._count?.violations || 0})
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="container px-4 md:px-6 py-12 md:py-24 lg:py-32 bg-slate-50 dark:bg-zinc-900/50 rounded-3xl mb-12 border border-slate-100 dark:border-zinc-800">
        <h2 className="text-2xl md:text-3xl font-bold text-center mb-12">Why Use This?</h2>
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          <div className="flex flex-col items-center text-center space-y-4 p-6 bg-background rounded-2xl shadow-sm border">
            <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-full">
              <MessageSquare className="h-8 w-8 text-blue-600 dark:text-blue-400" />
            </div>
            <h3 className="text-xl font-bold">Discord Bot</h3>
            <p className="text-muted-foreground">
              Report violations directly from Discord with simple commands. No need to visit the website!
            </p>
          </div>
          <div className="flex flex-col items-center text-center space-y-4 p-6 bg-background rounded-2xl shadow-sm border">
            <div className="p-3 bg-violet-100 dark:bg-violet-900/30 rounded-full">
              <BarChart3 className="h-8 w-8 text-violet-600 dark:text-violet-400" />
            </div>
            <h3 className="text-xl font-bold">Match History</h3>
            <p className="text-muted-foreground">
              Riot API integration shows recent matches to verify if someone was actually streaming.
            </p>
          </div>
          <div className="flex flex-col items-center text-center space-y-4 p-6 bg-background rounded-2xl shadow-sm border">
            <div className="p-3 bg-indigo-100 dark:bg-indigo-900/30 rounded-full">
              <Trophy className="h-8 w-8 text-indigo-600 dark:text-indigo-400" />
            </div>
            <h3 className="text-xl font-bold">Leaderboard</h3>
            <p className="text-muted-foreground">
              Compete for the top spot! Who can get the most violations? 🏆
            </p>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="container px-4 md:px-6 py-12 mb-12">
        <h2 className="text-2xl md:text-3xl font-bold text-center mb-12">How It Works</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
          <div className="text-center p-4">
            <div className="w-12 h-12 rounded-full bg-blue-500 text-white font-bold flex items-center justify-center mx-auto mb-4">1</div>
            <p className="font-medium">Add players via Admin Panel</p>
          </div>
          <ArrowRight className="h-6 w-6 mx-auto text-muted-foreground hidden md:block" />
          <div className="text-center p-4">
            <div className="w-12 h-12 rounded-full bg-violet-500 text-white font-bold flex items-center justify-center mx-auto mb-4">2</div>
            <p className="font-medium">Use Discord bot to report</p>
          </div>
          <ArrowRight className="h-6 w-6 mx-auto text-muted-foreground hidden md:block" />
          <div className="text-center p-4">
            <div className="w-12 h-12 rounded-full bg-indigo-500 text-white font-bold flex items-center justify-center mx-auto mb-4">3</div>
            <p className="font-medium">Check the leaderboard</p>
          </div>
          <ArrowRight className="h-6 w-6 mx-auto text-muted-foreground hidden md:block" />
          <div className="text-center p-4">
            <div className="w-12 h-12 rounded-full bg-red-500 text-white font-bold flex items-center justify-center mx-auto mb-4">4</div>
            <p className="font-medium">Shame your friends! 😈</p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t py-8 mt-auto">
        <div className="container px-4 md:px-6 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            <span className="font-semibold">Discord Violation Tracker</span>
          </div>
          <p className="text-sm text-muted-foreground">
            Built with ❤️ for holding friends accountable. Not affiliated with Riot Games.
          </p>
          <div className="text-sm text-muted-foreground">
            © 2026
          </div>
        </div>
      </footer>
    </div>
  )
}
