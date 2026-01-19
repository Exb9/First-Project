import NextAuth, { DefaultSession } from "next-auth"
import { Role } from "@prisma/client"

// Augment the next-auth module
declare module "next-auth" {
    interface Session {
        user: {
            role: Role
        } & DefaultSession["user"]
    }

    interface User {
        role?: Role
    }
}

// Augment the @auth/core module if needed (often helps with adapter types)
declare module "@auth/core/types" {
    interface User {
        role?: Role
    }
    interface Session {
        user: {
            role: Role
        } & DefaultSession["user"]
    }
}
