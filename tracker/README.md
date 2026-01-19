# Discord Streaming Violation Tracker

A modern full-stack web application to track Discord streaming rule violations for your gaming group.

## Features

- **Authentication**: Secure login via Discord and Google (NextAuth.js).
- **Core Tracking**: Manage players and log violations with notes and time.
- **Admin Panel**: Manage users, assign roles, and add new players.
- **Dashboard**: Leaderboards and recent activity.
- **Bot API**: Secure endpoint for a Discord bot to automatically log violations.
- **Modern UI**: Built with Next.js 14, TailwindCSS, and shadcn/ui.

## Prerequisites

- Node.js 18+
- Docker & Docker Compose (for PostgreSQL)

## Setup

1. **Clone the repository** (if you haven't already).

2. **Install dependencies**:
   ```bash
   cd tracker
   npm install
   ```

3. **Configure Environment**:
   Rename `.env.example` to `.env` (or create it) and fill in the values:
   ```env
   DATABASE_URL="postgresql://postgres:password@localhost:5432/discord_tracker?schema=public"
   AUTH_SECRET="your-super-secret-key"
   
   # OAuth Providers (from Google Cloud Console & Discord Developer Portal)
   DISCORD_CLIENT_ID=""
   DISCORD_CLIENT_SECRET=""
   GOOGLE_CLIENT_ID=""
   GOOGLE_CLIENT_SECRET=""

   # Bot Integration
   BOT_API_SECRET="your-bot-secret"
   ```

4. **Start Database**:
   ```bash
   docker-compose up -d
   ```

5. **Initialize Database**:
   ```bash
   npx prisma generate
   npx prisma db push
   ```

6. **Run Development Server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

## Admin Access

The first user is not automatically an admin. To make yourself an admin, you can access the database or adding a temporary seed script.
Ideally, access the database container:
```bash
docker exec -it discord_tracker_db psql -U postgres -d discord_tracker
```
```sql
UPDATE "User" SET role = 'ADMIN' WHERE email = 'your-email@example.com';
```

## Bot Integration

The app exposes a POST endpoint at `/api/bot/violations`.

**Headers**:
- `Authorization`: `Bearer <BOT_API_SECRET>`
- `Content-Type`: `application/json`

**Body**:
```json
{
  "playerDiscordId": "123456789012345678",
  "reporterDiscordId": "987654321098765432",
  "reporterName": "ReporterUser",
  "notes": "Did not stream ranked game",
  "occurredAt": "2023-10-27T10:00:00Z" // Optional
}
```

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Database**: PostgreSQL (via Docker)
- **ORM**: Prisma
- **UI**: TailwindCSS, shadcn/ui
- **Auth**: NextAuth.js (v5 Beta)
