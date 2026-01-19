const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
    // Find the most recent user
    const user = await prisma.user.findFirst({
        orderBy: { createdAt: 'desc' }
    })

    if (!user) {
        console.log("No users found. Please log in first.")
        return
    }

    const updatedUser = await prisma.user.update({
        where: { id: user.id },
        data: { role: 'ADMIN' }
    })

    console.log(`Successfully promoted ${updatedUser.name || updatedUser.email} (ID: ${updatedUser.id}) to ADMIN.`)
}

main()
    .catch((e) => {
        console.error(e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
