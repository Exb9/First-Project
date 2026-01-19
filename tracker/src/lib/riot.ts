const BASE_URL = 'https://europe.api.riotgames.com';

interface RiotAccount {
    puuid: string;
    gameName: string;
    tagLine: string;
}

export async function getAccountByRiotId(gameName: string, tagLine: string): Promise<RiotAccount | null> {
    const apiKey = process.env.RIOT_API_KEY;
    console.log(`[RiotAPI] Fetching account for ${gameName}#${tagLine}. Key configured: ${!!apiKey}`);

    if (!apiKey) {
        console.error("[RiotAPI] Missing RIOT_API_KEY");
        throw new Error("RIOT_API_KEY is not configured");
    }

    const url = `${BASE_URL}/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`;
    console.log(`[RiotAPI] Calling URL: ${url}`);

    const response = await fetch(url, {
        headers: {
            "X-Riot-Token": apiKey
        },
        next: { revalidate: 3600 } // Cache for 1 hour
    }
    );

    console.log(`[RiotAPI] Response status: ${response.status}`);

    if (response.status === 404) return null;

    if (!response.ok) {
        const errorText = await response.text();
        console.error("Riot API Error:", response.status, errorText);
        throw new Error(`Riot API Error: ${response.status}`);
    }

    return response.json();
}

export interface RiotMatch {
    metadata: {
        matchId: string;
    };
    info: {
        gameCreation: number;
        gameDuration: number;
        gameMode: string;
        participants: {
            puuid: string;
            championName: string;
            win: boolean;
            kills: number;
            deaths: number;
            assists: number;
        }[];
    };
}

export async function getMatchHistory(puuid: string, count: number = 5): Promise<RiotMatch[]> {
    const apiKey = process.env.RIOT_API_KEY;
    console.log(`[RiotAPI] Fetching matches for PUUID: ${puuid}. Key configured: ${!!apiKey}`);

    if (!apiKey) return [];

    // 1. Get Match IDs (last 20)
    const url = `${BASE_URL}/lol/match/v5/matches/by-puuid/${puuid}/ids?start=0&count=${count}`;
    console.log(`[RiotAPI] Fetching match IDs from: ${url}`);

    const matchIdsResponse = await fetch(url, { headers: { "X-Riot-Token": apiKey }, next: { revalidate: 300 } });

    console.log(`[RiotAPI] Match IDs Response: ${matchIdsResponse.status}`);

    if (!matchIdsResponse.ok) {
        const err = await matchIdsResponse.text();
        console.error(`[RiotAPI] Error fetching match IDs: ${err}`);
        return [];
    }
    const matchIds: string[] = await matchIdsResponse.json();

    // 2. Get Match Details (for each ID)
    const matches = await Promise.all(
        matchIds.map(async (matchId) => {
            const res = await fetch(
                `${BASE_URL}/lol/match/v5/matches/${matchId}`,
                { headers: { "X-Riot-Token": apiKey }, next: { revalidate: 3600 } }
            );
            if (!res.ok) return null;
            return res.json();
        })
    );

    return matches.filter((m): m is RiotMatch => m !== null);
}
