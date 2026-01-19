# Riot API Project Registration Description

## Project Concept
**Project Name:** Discord Violation Tracker (Private Community Tool)

**Description:**
This application is a specialized leaderboard and tracking tool built for our private Discord community of League of Legends players. We have a server rule that requires members to stream their gameplay to the voice channel whenever they are in a match. This tool helps us "gamify" accountability for this rule.

## Riot API Usage
We utilize the Riot API to automate the verification and tracking process:

1.  **Account Linking (Account-v1)**:
    *   **Endpoint:** `/riot/account/v1/accounts/by-riot-id/{gameName}/{tagLine}`
    *   **Purpose:** To link a user's Discord identity to their Riot Account (PUUID). This allows the system to identify players consistently, even if they rename their accounts.

2.  **Match Verification (Match-v5)**:
    *   **Endpoint:** `/lol/match/v5/matches/by-puuid/{puuid}/ids` and `/lol/match/v5/matches/{matchId}`
    *   **Purpose:** When a member is reported for not streaming, administrators can view the player's recent match history on their profile. This data is used to:
        *   Verify that the player was actually in a game at the reported time.
        *   Provide context for the leaderboard (e.g., showing which champion was played during a "violation").

## Goal
The primary goal is to enhance our community's social experience. By integrating Riot data, we minimize manual fact-checking and provide a fun, visual history of our group's gaming activity and "transgressions." The app is strictly for internal community use and does not provide any competitive advantage or gameplay analysis.
