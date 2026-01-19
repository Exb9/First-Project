# OAuth Configuration Guide

To log in to your application, you need to set up "Apps" in Discord and Google.

## 1. Discord OAuth (Easier)

1. Go to the [Discord Developer Portal](https://discord.com/developers/applications).
2. Click **New Application** (top right) -> Name it (e.g., "Violation Tracker").
3. Go to the **OAuth2** tab (left menu).
4. Copy the **Client ID** -> Paste into `.env` as `DISCORD_CLIENT_ID`.
5. Click **Reset Secret** to get the **Client Secret** -> Paste into `.env` as `DISCORD_CLIENT_SECRET`.
6. Scroll down to **Redirects**:
   - Add Redirect: `http://localhost:3000/api/auth/callback/discord`
   - (For production later, you'll add your real domain here too).
7. Save Changes.

## 2. Google OAuth

1. Go to the [Google Cloud Console](https://console.cloud.google.com/).
2. Create a **New Project** (top right).
3. Search for "OAuth consent screen" in the search bar.
   - Choose **External** -> Create.
   - Fill in App Name, User Support Email, and Developer Contact Info. -> Save & Continue.
4. Go to **Credentials** (left menu).
5. Click **Create Credentials** -> **OAuth client ID**.
6. Application type: **Web application**.
7. Name: "Violation Tracker".
8. **Authorized redirect URIs**:
   - Add URI: `http://localhost:3000/api/auth/callback/google`
9. Click **Create**.
10. Copy **Client ID** and **Client Secret** -> Paste into `.env`.

## 3. Important Notes

- **Restart**: After editing `.env`, you must restart your server (Ctrl+C in terminal, then `npm run dev`).
- **Security**: Never share your "Client Secret" with anyone.
