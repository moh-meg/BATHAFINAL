import type {
  CurrentGameweekFetchResult,
  FplPositionLabel,
  FplSquadData,
  FplSquadErrorCode,
  FplSquadFetchResult,
  FplSquadPlayCounts,
  FplSquadPlayer,
  MatchItem,
  MatchReducedPlayersComparison,
  MatchStatus,
  MatchesFetchResult,
  PlayerItem,
  PlayersFetchResult,
  ReducedPlayerEntry,
  StandingEntry,
  StandingGroup,
  StandingsFetchResult,
  TeamCountsFetchResult,
  TeamInfo,
  TeamOfWeekFetchResult,
  TeamOfWeekFormation,
  TeamOfWeekPlayer,
  TeamPlayCounts,
  TeamPlayerBucketItem,
  TeamPlayerBuckets,
} from '../types/match';

export const DEFAULT_MATCHES_ENDPOINTS = [
  '/api/matches',
  '/.netlify/functions/matches',
] as const;

export const DEFAULT_PLAYERS_ENDPOINTS = [
  '/api/players',
  '/.netlify/functions/players',
] as const;

export const DEFAULT_FPL_SQUAD_ENDPOINTS = [
  '/.netlify/functions/fpl-squad',
  '/api/fpl-squad',
] as const;

export const DEFAULT_TEAM_COUNTS_ENDPOINTS = [
  '/.netlify/functions/team-counts',
  '/api/team-counts',
] as const;

export const DEFAULT_STANDINGS_ENDPOINTS = [
  '/api/standings',
  '/.netlify/functions/standings',
] as const;

export const DEFAULT_CURRENT_GAMEWEEK_ENDPOINTS = [
  '/api/current-gameweek',
  '/.netlify/functions/current-gameweek',
] as const;

export const DEFAULT_TEAM_OF_WEEK_ENDPOINTS = [
  '/api/team-of-week',
  '/.netlify/functions/team-of-week',
] as const;

export const DEFAULT_FPL_EVENT = 15;
export const FPL_BOOTSTRAP_CACHE_TTL_MS = 10 * 60 * 1000;
export const PRELIMINARY_ROUND_TOUR = 'الدور التمهيدي';
export const STANDINGS_SHEET_NAME = 'Sheet2';

export const DEFAULT_ONEDRIVE_DOWNLOAD_URLS = [
  'https://onedrive.live.com/personal/13310541d7ff2949/_layouts/15/download.aspx?share=IQCa819eDxX5RJBkUo6rcRrNAbXaYV5W9B98WTnFZfSSsew',
] as const;

export const DEFAULT_PLAYERS_ONEDRIVE_DOWNLOAD_URLS = [
  'https://onedrive.live.com/personal/13310541d7ff2949/_layouts/15/download.aspx?share=IQDbxALpCCljSKuq_WSgqScrAd0gdiRKpUUexj05jBe1WTg',
] as const;

const KNOWN_LOGO_FILENAMES = [
  'Arsenal.png',
  'Aston Villa.png',
  'BIRMINGHAM.PNG',
  'BLACKBURN.png',
  'BOURNMOUTH.png',
  'BRENTDORD.png',
  'BRISTOL.PNG',
  'BURNLEY.png',
  'Brighton.png',
  'CARDIFF.PNG',
  'CRY PALAS.png',
  'Chelsea.png',
  'Coventry City.png',
  'DERBY COUNTY.png',
  'FORREST.png',
  'Hull City.png',
  'Ipswich Town.png',
  'LIVERPOOL.png',
  'MIDDLESBROUGH.PNG',
  'MILLWAL.PNG',
  'NORWICH.png',
  'Newcastle.png',
  'PRESTON.PNG',
  'QPR.png',
  'SHEFFILED.png',
  'SOUTHAMPTON.PNG',
  'STOCK CITY.png',
  'SUNDARLAND.png',
  'SWANSEA CITY.png',
  'WEST BROM.png',
  'WOLVES.png',
  'Watford.png',
  'bolton.PNG',
  'everton.png',
  'fulham.png',
  'leeds.png',
  'man city.png',
  'man utd.png',
  'spurs.png',
  'west ham.png',
  'اولاد الدليل.png',
  'اولاد الزيبان.png',
  'اولاد زبانة.png',
  'بني مزاب.png',
] as const;

const LOGO_LOOKUP_BY_KEY = new Map<string, string>(
  KNOWN_LOGO_FILENAMES.map((filename) => [
    filename
      .replace(/\.[^.]+$/, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase(),
    filename,
  ]),
);

export function hasKnownTeamLogo(teamName: string): boolean {
  const trimmed = teamName.trim();
  if (!trimmed) {
    return false;
  }
  return LOGO_LOOKUP_BY_KEY.has(trimmed.replace(/\s+/g, ' ').toLowerCase());
}

export function resolveTeamLogoUrl(teamName: string): string {
  const trimmed = teamName.trim();
  if (!trimmed) {
    return '';
  }
  const matched = LOGO_LOOKUP_BY_KEY.get(trimmed.replace(/\s+/g, ' ').toLowerCase());
  if (matched) {
    return `/logos/${encodeURIComponent(matched)}`;
  }
  return `/logos/${encodeURIComponent(trimmed)}.png`;
}

export function normalizeTourLabel(rawTour: unknown): string {
  if (typeof rawTour !== 'string') {
    return '';
  }
  return rawTour
    .replace(/[\u0640]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isPreliminaryRoundTour(rawTour: unknown): boolean {
  return normalizeTourLabel(rawTour) === PRELIMINARY_ROUND_TOUR;
}

export const DEFAULT_MATCHES: MatchItem[] = [
  {
    id: 'final-match-1',
    stage: 'FINAL!!',
    homeTeam: {
      id: 'oulad-zabana',
      name: 'اولاد زبانة',
      shortName: 'اولاد زبانة',
      logoUrl: resolveTeamLogoUrl('اولاد زبانة'),
      primaryColor: '#DC2626',
      secondaryColor: '#FFFFFF',
    },
    awayTeam: {
      id: 'oulad-el-dalil',
      name: 'اولاد الدليل',
      shortName: 'اولاد الدليل',
      logoUrl: resolveTeamLogoUrl('اولاد الدليل'),
      primaryColor: '#1E293B',
      secondaryColor: '#E2E8F0',
    },
    homeScore: null,
    awayScore: null,
    status: 'upcoming',
  },
  {
    id: 'third-place-match-2',
    stage: '3RD PLACE MATCH',
    homeTeam: {
      id: 'oulad-zeiban',
      name: 'اولاد الزيبان',
      shortName: 'اولاد الزيبان',
      logoUrl: resolveTeamLogoUrl('اولاد الزيبان'),
      primaryColor: '#065F46',
      secondaryColor: '#FDE047',
    },
    awayTeam: {
      id: 'bani-mzab',
      name: 'بني مزاب',
      shortName: 'بني مزاب',
      logoUrl: resolveTeamLogoUrl('بني مزاب'),
      primaryColor: '#78350F',
      secondaryColor: '#FDE68A',
    },
    homeScore: null,
    awayScore: null,
    status: 'upcoming',
  },
];

export function formatMatchScore(
  homeScore: number | null | undefined,
  awayScore: number | null | undefined,
): string {
  if (
    typeof homeScore === 'number' &&
    Number.isFinite(homeScore) &&
    typeof awayScore === 'number' &&
    Number.isFinite(awayScore)
  ) {
    return `${homeScore} - ${awayScore}`;
  }
  return '-';
}

export function formatMatchStatusLabel(match: MatchItem): string {
  if (match.status === 'live') {
    return match.kickoffTime ? `EN DIRECT · ${match.kickoffTime}` : 'EN DIRECT';
  }
  if (match.status === 'finished') {
    return 'TERMINÉ';
  }
  return match.kickoffTime ? match.kickoffTime : 'À VENIR';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeTeam(raw: unknown, fallbackId: string): TeamInfo | null {
  if (!isRecord(raw)) {
    return null;
  }

  const name = typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : null;
  const shortName =
    typeof raw.shortName === 'string' && raw.shortName.trim()
      ? raw.shortName.trim()
      : name
        ? name.slice(0, 16)
        : null;

  if (!name && !shortName) {
    return null;
  }

  const resolvedName = name ?? shortName ?? 'Team';

  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : fallbackId,
    name: resolvedName,
    shortName: shortName ?? resolvedName,
    logoUrl:
      typeof raw.logoUrl === 'string' && raw.logoUrl.trim()
        ? raw.logoUrl.trim()
        : resolveTeamLogoUrl(resolvedName),
    primaryColor:
      typeof raw.primaryColor === 'string' && raw.primaryColor.trim()
        ? raw.primaryColor.trim()
        : '#0038C7',
    secondaryColor:
      typeof raw.secondaryColor === 'string' && raw.secondaryColor.trim()
        ? raw.secondaryColor.trim()
        : '#FFFFFF',
  };
}

function normalizeScore(value: unknown): number | null {
  if (value === undefined || value === null || String(value).trim() === '') {
    return null;
  }
  const num = Number(String(value).trim());
  if (Number.isFinite(num) && num >= 0) {
    return Math.floor(num);
  }
  return null;
}

function normalizeStatus(
  value: unknown,
  homeScore: number | null,
  awayScore: number | null,
): MatchStatus {
  if (value === 'upcoming' || value === 'live' || value === 'finished') {
    return value;
  }
  if (homeScore !== null && awayScore !== null) {
    return 'finished';
  }
  return 'upcoming';
}

function resolveMatchStageClient(rawStage: unknown): string {
  const cleaned = normalizeTourLabel(rawStage);
  if (!cleaned) {
    return PRELIMINARY_ROUND_TOUR;
  }
  return cleaned;
}

export function normalizeMatchesResponse(raw: unknown): MatchItem[] | null {
  const list = Array.isArray(raw)
    ? raw
    : isRecord(raw) && Array.isArray(raw.matches)
      ? raw.matches
      : null;

  if (!list) {
    return null;
  }

  const normalized: MatchItem[] = [];

  for (let i = 0; i < list.length; i += 1) {
    const item = list[i];
    if (!isRecord(item)) {
      continue;
    }

    const homeTeam = normalizeTeam(item.homeTeam, `home-${i}`);
    const awayTeam = normalizeTeam(item.awayTeam, `away-${i}`);
    if (!homeTeam || !awayTeam) {
      continue;
    }

    const homeScore = normalizeScore(item.homeScore);
    const awayScore = normalizeScore(item.awayScore);
    const rawHomeTotal = item.homeTotal ?? item.total1;
    const rawAwayTotal = item.awayTotal ?? item.total2;
    const homeTotal = parseOptionalAggregateTotalClient(rawHomeTotal);
    const awayTotal = parseOptionalAggregateTotalClient(rawAwayTotal);

    normalized.push({
      id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `match-${i + 1}`,
      stage: resolveMatchStageClient(item.stage),
      homeTeam,
      awayTeam,
      homeScore,
      awayScore,
      ...(homeTotal !== null ? { homeTotal } : {}),
      ...(awayTotal !== null ? { awayTotal } : {}),
      status: normalizeStatus(item.status, homeScore, awayScore),
      kickoffTime:
        typeof item.kickoffTime === 'string' && item.kickoffTime.trim()
          ? item.kickoffTime.trim()
          : undefined,
    });
  }

  return normalized;
}

export function hasPkZipSignature(bytes: Uint8Array): boolean {
  return bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b;
}

export function parseOptionalAggregateTotalClient(value: unknown): number | null {
  if (value === undefined || value === null) {
    return null;
  }
  const str = String(value).trim();
  if (!str || str === '-') {
    return null;
  }
  const num = Number(str.replace(/,/g, '.'));
  return Number.isFinite(num) ? num : null;
}

function resolveAggregateTotalColumnsClient(headerRow: unknown[]): {
  homeTotalCol: number;
  awayTotalCol: number;
} {
  if (!Array.isArray(headerRow) || headerRow.length === 0) {
    return { homeTotalCol: -1, awayTotalCol: -1 };
  }
  const normalized = headerRow.map((cell) =>
    cell !== null && cell !== undefined
      ? String(cell).trim().toLowerCase().replace(/\s+/g, ' ')
      : '',
  );
  const homeTotalCol = normalized.findIndex((h) =>
    ['total1', 'total 1', 'total_1', 'agg1', 'aggregate1'].includes(h),
  );
  const awayTotalCol = normalized.findIndex((h) =>
    ['total2', 'total 2', 'total_2', 'agg2', 'aggregate2'].includes(h),
  );
  return { homeTotalCol, awayTotalCol };
}

export function parseWorkbookRows(rows: unknown[][]): MatchItem[] {
  if (!Array.isArray(rows) || rows.length <= 1) {
    return [];
  }

  const { homeTotalCol, awayTotalCol } = resolveAggregateTotalColumnsClient(
    Array.isArray(rows[0]) ? rows[0] : [],
  );
  const matches: MatchItem[] = [];

  for (let rowIndex = 1; rowIndex < rows.length; rowIndex += 1) {
    const row = Array.isArray(rows[rowIndex]) ? rows[rowIndex] : [];
    const homeName = row[0] !== null && row[0] !== undefined ? String(row[0]).trim() : '';
    const homeScore = normalizeScore(row[1]);
    const awayScore = normalizeScore(row[2]);
    const awayName = row[3] !== null && row[3] !== undefined ? String(row[3]).trim() : '';
    const tourCell = row[4] !== null && row[4] !== undefined ? String(row[4]).trim() : '';

    if (!homeName && !awayName && homeScore === null && awayScore === null) {
      continue;
    }
    if (!homeName || !awayName) {
      continue;
    }
    if (!isPreliminaryRoundTour(tourCell)) {
      continue;
    }

    const hasScores = homeScore !== null && awayScore !== null;
    const homeTotal =
      homeTotalCol >= 0 ? parseOptionalAggregateTotalClient(row[homeTotalCol]) : null;
    const awayTotal =
      awayTotalCol >= 0 ? parseOptionalAggregateTotalClient(row[awayTotalCol]) : null;

    matches.push({
      id: `match-${rowIndex}`,
      stage: resolveMatchStageClient(tourCell),
      homeTeam: {
        id: `home-${rowIndex}`,
        name: homeName,
        shortName: homeName,
        logoUrl: resolveTeamLogoUrl(homeName),
        primaryColor: '#0038C7',
        secondaryColor: '#FFFFFF',
      },
      awayTeam: {
        id: `away-${rowIndex}`,
        name: awayName,
        shortName: awayName,
        logoUrl: resolveTeamLogoUrl(awayName),
        primaryColor: '#0038C7',
        secondaryColor: '#FFFFFF',
      },
      homeScore,
      awayScore,
      ...(homeTotal !== null ? { homeTotal } : {}),
      ...(awayTotal !== null ? { awayTotal } : {}),
      status: hasScores ? 'finished' : 'upcoming',
    });
  }

  return matches;
}

export interface FetchLike {
  (input: string, init?: RequestInit): Promise<{
    ok: boolean;
    status?: number;
    headers?: { get(name: string): string | null };
    text?: () => Promise<string>;
    json?: () => Promise<unknown>;
    arrayBuffer?: () => Promise<ArrayBuffer>;
  }>;
}

export async function fetchOneDriveExcelDirect(
  excelUrls: readonly string[] = DEFAULT_ONEDRIVE_DOWNLOAD_URLS,
  fetcher: FetchLike | undefined = typeof fetch === 'function' ? fetch : undefined,
): Promise<MatchItem[] | null> {
  if (!fetcher) {
    return null;
  }

  for (const url of excelUrls) {
    try {
      const response = await fetcher(url, { cache: 'no-store' });
      if (!response.ok || typeof response.arrayBuffer !== 'function') {
        continue;
      }

      const contentType = (response.headers?.get('content-type') ?? '').toLowerCase();
      if (contentType.includes('text/html')) {
        continue;
      }

      const buffer = await response.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      if (!hasPkZipSignature(bytes)) {
        continue;
      }

      const XLSX = await import('xlsx');
      const workbook = XLSX.read(bytes, { type: 'array' });
      const firstSheet = workbook.SheetNames[0];
      if (!firstSheet) {
        continue;
      }

      const sheet = workbook.Sheets[firstSheet];
      const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: null });
      const matches = parseWorkbookRows(rows);
      if (matches.length > 0) {
        return matches;
      }
    } catch {
      // Try next fallback URL or degrade gracefully to mock data
    }
  }

  return null;
}

export async function fetchMatchesData(
  endpoints: readonly string[] = resolveConfiguredEndpoints(),
  fetcher: FetchLike | undefined = typeof fetch === 'function' ? fetch : undefined,
  excelFallbackUrls: readonly string[] = DEFAULT_ONEDRIVE_DOWNLOAD_URLS,
): Promise<MatchesFetchResult> {
  const updatedAt = new Date().toISOString();

  if (!fetcher) {
    return { matches: DEFAULT_MATCHES, source: 'fallback', updatedAt };
  }

  for (const endpoint of endpoints) {
    try {
      const response = await fetcher(endpoint, {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      });

      if (!response.ok) {
        continue;
      }

      const contentType = (response.headers?.get('content-type') ?? '').toLowerCase();
      if (contentType.includes('text/html')) {
        continue;
      }

      let payload: unknown;
      if (typeof response.text === 'function') {
        const rawText = (await response.text()).trim();
        if (!rawText || rawText.startsWith('<')) {
          continue;
        }
        payload = JSON.parse(rawText);
      } else if (typeof response.json === 'function') {
        payload = await response.json();
      } else {
        continue;
      }

      const matches = normalizeMatchesResponse(payload);
      if (matches) {
        return { matches, source: 'api', updatedAt };
      }
    } catch {
      // Try next configured endpoint
    }
  }

  // Preview fallback: fetch and parse OneDrive .xlsx directly in browser if functions return 404
  if (excelFallbackUrls.length > 0) {
    const directMatches = await fetchOneDriveExcelDirect(excelFallbackUrls, fetcher);
    if (directMatches && directMatches.length > 0) {
      return { matches: directMatches, source: 'api', updatedAt };
    }
  }

  return { matches: DEFAULT_MATCHES, source: 'fallback', updatedAt };
}

export function resolveConfiguredEndpoints(): readonly string[] {
  const envEndpoint =
    typeof import.meta !== 'undefined' &&
    import.meta.env &&
    typeof import.meta.env.VITE_MATCHES_API_URL === 'string'
      ? import.meta.env.VITE_MATCHES_API_URL.trim()
      : '';

  if (envEndpoint) {
    return [envEndpoint, ...DEFAULT_MATCHES_ENDPOINTS];
  }
  return DEFAULT_MATCHES_ENDPOINTS;
}

export function resolveConfiguredPlayersEndpoints(): readonly string[] {
  const envEndpoint =
    typeof import.meta !== 'undefined' &&
    import.meta.env &&
    typeof import.meta.env.VITE_PLAYERS_API_URL === 'string'
      ? import.meta.env.VITE_PLAYERS_API_URL.trim()
      : '';

  if (envEndpoint) {
    return [envEndpoint, ...DEFAULT_PLAYERS_ENDPOINTS];
  }
  return DEFAULT_PLAYERS_ENDPOINTS;
}

export function isArabicText(text: string): boolean {
  return /[\u0600-\u06FF]/.test(text);
}

export function formatPlayerScore(score: number | null | undefined): string {
  if (typeof score === 'number' && Number.isFinite(score)) {
    return String(score);
  }
  return '-';
}

function parseValidGameweekNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 38) {
    return value;
  }
  if (typeof value === 'string' && /^\d{1,2}$/.test(value.trim())) {
    const parsed = Number(value.trim());
    if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 38) {
      return parsed;
    }
  }
  return null;
}

function extractGameweekFromHeaderClient(rawHeader: unknown): number | null {
  if (rawHeader === null || rawHeader === undefined) {
    return null;
  }
  const header = String(rawHeader).trim();
  if (!header) {
    return null;
  }
  const match = header.match(
    /(?:^|[\s_\-/(])(?:gw|gameweek|week|جولة|الجولة)[\s_\-]*(\d{1,2})(?:$|[\s_\-/])/i,
  );
  if (!match) {
    return null;
  }
  return parseValidGameweekNumber(match[1]);
}

function normalizeScoresByEvent(raw: unknown): Record<number, number> | undefined {
  if (!isRecord(raw)) {
    return undefined;
  }
  let result: Record<number, number> | undefined;
  for (const [key, value] of Object.entries(raw)) {
    const gw = parseValidGameweekNumber(key);
    const score = normalizeScore(value);
    if (gw !== null && score !== null) {
      if (!result) {
        result = {};
      }
      result[gw] = score;
    }
  }
  return result;
}

export function resolvePlayerScoreForEventClient(
  player: Pick<PlayerItem, 'playerScore' | 'scoresByEvent'> | null | undefined,
  targetEvent?: number | null,
): number | null {
  if (!player) {
    return null;
  }
  const scoresByEvent = player.scoresByEvent;
  if (scoresByEvent && typeof scoresByEvent === 'object') {
    const entries = Object.entries(scoresByEvent)
      .map(([gwKey, val]): [number | null, number] => [parseValidGameweekNumber(gwKey), val])
      .filter(
        (entry): entry is [number, number] =>
          entry[0] !== null && typeof entry[1] === 'number' && Number.isFinite(entry[1]),
      )
      .sort((a, b) => a[0] - b[0]);

    if (entries.length > 0) {
      const requested = parseValidGameweekNumber(targetEvent);
      if (requested !== null) {
        const exact = entries.find(([gw]) => gw === requested);
        if (exact) {
          return exact[1];
        }
        let closestLower: [number, number] | null = null;
        for (const entry of entries) {
          if (entry[0] < requested) {
            closestLower = entry;
          }
        }
        if (closestLower) {
          return closestLower[1];
        }
      }
      return entries[entries.length - 1][1];
    }
  }

  return typeof player.playerScore === 'number' && Number.isFinite(player.playerScore)
    ? player.playerScore
    : null;
}

export function normalizePlayersResponse(raw: unknown): PlayerItem[] | null {
  const list = Array.isArray(raw)
    ? raw
    : isRecord(raw) && Array.isArray(raw.players)
      ? raw.players
      : null;

  if (!list) {
    return null;
  }

  const normalized: PlayerItem[] = [];

  for (let i = 0; i < list.length; i += 1) {
    const item = list[i];
    if (!isRecord(item)) {
      continue;
    }

    const teamName = typeof item.teamName === 'string' ? item.teamName.trim() : '';
    const playerName = typeof item.playerName === 'string' ? item.playerName.trim() : '';
    const playerId =
      item.playerId !== null && item.playerId !== undefined
        ? String(item.playerId).trim()
        : '';

    if (!teamName || !playerName) {
      continue;
    }

    const scoresByEvent = normalizeScoresByEvent(item.scoresByEvent);
    const rawPosition = typeof item.position === 'string' ? item.position.trim() : '';
    const playerItem: PlayerItem = {
      id:
        typeof item.id === 'string' && item.id.trim()
          ? item.id.trim()
          : `player-${i}-${playerId || playerName}`,
      teamName,
      playerName,
      playerId: playerId || '-',
      playerScore: normalizeScore(item.playerScore),
    };
    if (rawPosition) {
      playerItem.position = rawPosition;
    }
    if (scoresByEvent) {
      playerItem.scoresByEvent = scoresByEvent;
    }
    normalized.push(playerItem);
  }

  return normalized;
}

export function parsePlayersWorkbookRows(
  rows: unknown[][],
  targetEvent?: number | null,
): PlayerItem[] {
  if (!Array.isArray(rows) || rows.length <= 1) {
    return [];
  }

  const headerRow = Array.isArray(rows[0]) ? rows[0] : [];
  const gwColumns: Array<{ colIndex: number; gw: number }> = [];
  let positionColIndex = -1;
  for (let colIndex = 0; colIndex < headerRow.length; colIndex += 1) {
    const gw = extractGameweekFromHeaderClient(headerRow[colIndex]);
    if (gw !== null && !gwColumns.some((item) => item.gw === gw)) {
      gwColumns.push({ colIndex, gw });
    }
    if (positionColIndex === -1 && headerRow[colIndex] !== null && headerRow[colIndex] !== undefined) {
      const normalizedHeader = String(headerRow[colIndex]).trim().toLowerCase();
      if (['position', 'pos', 'role', 'المركز'].includes(normalizedHeader)) {
        positionColIndex = colIndex;
      }
    }
  }

  const players: PlayerItem[] = [];

  for (let rowIndex = 1; rowIndex < rows.length; rowIndex += 1) {
    const row = Array.isArray(rows[rowIndex]) ? rows[rowIndex] : [];
    const teamName = row[0] !== null && row[0] !== undefined ? String(row[0]).trim() : '';
    const playerName = row[1] !== null && row[1] !== undefined ? String(row[1]).trim() : '';
    const playerId = row[2] !== null && row[2] !== undefined ? String(row[2]).trim() : '';
    const baseScore = normalizeScore(row[3]);
    const rawPosition =
      positionColIndex >= 0 && row[positionColIndex] !== null && row[positionColIndex] !== undefined
        ? String(row[positionColIndex]).trim()
        : '';

    let scoresByEvent: Record<number, number> | undefined;
    if (gwColumns.length > 0) {
      for (const { colIndex, gw } of gwColumns) {
        const parsedGwScore = normalizeScore(row[colIndex]);
        if (parsedGwScore !== null) {
          if (!scoresByEvent) {
            scoresByEvent = {};
          }
          scoresByEvent[gw] = parsedGwScore;
        }
      }
    }

    const playerScore = scoresByEvent
      ? resolvePlayerScoreForEventClient({ playerScore: baseScore, scoresByEvent }, targetEvent)
      : baseScore;

    if (!teamName && !playerName && !playerId && playerScore === null) {
      continue;
    }
    if (!teamName || !playerName) {
      continue;
    }

    const playerItem: PlayerItem = {
      id: `player-${rowIndex}-${playerId || playerName}`,
      teamName,
      playerName,
      playerId: playerId || '-',
      playerScore,
    };
    if (rawPosition) {
      playerItem.position = rawPosition;
    }
    if (scoresByEvent) {
      playerItem.scoresByEvent = scoresByEvent;
    }
    players.push(playerItem);
  }

  return players;
}

export function normalizeTeamKey(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function normalizeTeamKeyLoose(name: string): string {
  return normalizeTeamKey(name)
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');
}

export function getPlayersForTeam(players: readonly PlayerItem[], teamName: string): PlayerItem[] {
  const target = normalizeTeamKey(teamName);
  if (!target) {
    return [];
  }
  const exact = players.filter((player) => normalizeTeamKey(player.teamName) === target);
  if (exact.length > 0) {
    return exact;
  }
  const looseTarget = normalizeTeamKeyLoose(teamName);
  return players.filter((player) => normalizeTeamKeyLoose(player.teamName) === looseTarget);
}

export async function fetchOneDrivePlayersExcelDirect(
  excelUrls: readonly string[] = DEFAULT_PLAYERS_ONEDRIVE_DOWNLOAD_URLS,
  fetcher: FetchLike | undefined = typeof fetch === 'function' ? fetch : undefined,
): Promise<PlayerItem[] | null> {
  if (!fetcher) {
    return null;
  }

  for (const url of excelUrls) {
    try {
      const response = await fetcher(url, { cache: 'no-store' });
      if (!response.ok || typeof response.arrayBuffer !== 'function') {
        continue;
      }

      const contentType = (response.headers?.get('content-type') ?? '').toLowerCase();
      if (contentType.includes('text/html')) {
        continue;
      }

      const buffer = await response.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      if (!hasPkZipSignature(bytes)) {
        continue;
      }

      const XLSX = await import('xlsx');
      const workbook = XLSX.read(bytes, { type: 'array' });
      const firstSheet = workbook.SheetNames[0];
      if (!firstSheet) {
        continue;
      }

      const sheet = workbook.Sheets[firstSheet];
      const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: null });
      return parsePlayersWorkbookRows(rows);
    } catch {
      // Try next fallback URL
    }
  }

  return null;
}

export async function fetchPlayersData(
  endpoints: readonly string[] = resolveConfiguredPlayersEndpoints(),
  fetcher: FetchLike | undefined = typeof fetch === 'function' ? fetch : undefined,
  excelFallbackUrls: readonly string[] = DEFAULT_PLAYERS_ONEDRIVE_DOWNLOAD_URLS,
): Promise<PlayersFetchResult> {
  const updatedAt = new Date().toISOString();

  if (!fetcher) {
    return { players: [], source: 'fallback', updatedAt };
  }

  for (const endpoint of endpoints) {
    try {
      const response = await fetcher(endpoint, {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      });

      if (!response.ok) {
        continue;
      }

      const contentType = (response.headers?.get('content-type') ?? '').toLowerCase();
      if (contentType.includes('text/html')) {
        continue;
      }

      let payload: unknown;
      if (typeof response.text === 'function') {
        const rawText = (await response.text()).trim();
        if (!rawText || rawText.startsWith('<')) {
          continue;
        }
        payload = JSON.parse(rawText);
      } else if (typeof response.json === 'function') {
        payload = await response.json();
      } else {
        continue;
      }

      const players = normalizePlayersResponse(payload);
      if (players) {
        return { players, source: 'api', updatedAt };
      }
    } catch {
      // Try next configured endpoint
    }
  }

  if (excelFallbackUrls.length > 0) {
    const directPlayers = await fetchOneDrivePlayersExcelDirect(excelFallbackUrls, fetcher);
    if (directPlayers) {
      return { players: directPlayers, source: 'api', updatedAt };
    }
  }

  return { players: [], source: 'fallback', updatedAt };
}

const FPL_API_BASE = 'https://fantasy.premierleague.com/api';
const FPL_PHOTO_BASE_250 =
  'https://resources.premierleague.com/premierleague/photos/players/250x250';
const FPL_PHOTO_BASE_110 =
  'https://resources.premierleague.com/premierleague/photos/players/110x140';
const FPL_CLIENT_CACHE_TTL_MS = 90_000;

interface BootstrapElementLookup {
  id: number;
  code: number | null;
  webName: string;
  firstName: string;
  secondName: string;
  fullName: string;
  elementType: number;
  positionLabel: FplPositionLabel;
  teamId: number | null;
  teamShortName: string;
  teamName: string;
  teamCode: number | null;
  photoUrl: string;
  photoUrls: string[];
}

export interface FplLivePlayerStats {
  points: number;
  minutes: number;
}

export interface FplTeamFixtureStatus {
  started: boolean;
  finished?: boolean;
  fixtureStatus?: 'finished' | 'live' | 'upcoming';
  opponentDisplay: string;
  opponentShortName?: string | null;
  opponentTeamCode?: number | null;
}

let cachedBootstrapElements: Map<number, BootstrapElementLookup> | null = null;
let cachedBootstrapTeamsById: Map<number, string> | null = null;
let cachedBootstrapTeamCodesById: Map<number, number> | null = null;
let cachedBootstrapCurrentEvent: number | null = null;
let cachedBootstrapAt = 0;
let cachedCurrentGameweek: { result: CurrentGameweekFetchResult; cachedAt: number } | null = null;
let inFlightBootstrapPromise: Promise<{
  lookup: Map<number, BootstrapElementLookup>;
  teamsById: Map<number, string>;
  teamCodesById: Map<number, number>;
  currentEvent: number | null;
}> | null = null;
const cachedEventLiveStats = new Map<number, Map<number, FplLivePlayerStats>>();
const inFlightLiveStatsPromises = new Map<number, Promise<Map<number, FplLivePlayerStats>>>();
const cachedEventFixtures = new Map<number, unknown[]>();
const inFlightFixturesPromises = new Map<number, Promise<unknown[] | null>>();
const cachedClientSquads = new Map<string, { squad: FplSquadData; cachedAt: number }>();

export function resetFplClientCachesForTests(): void {
  cachedBootstrapElements = null;
  cachedBootstrapTeamsById = null;
  cachedBootstrapTeamCodesById = null;
  cachedBootstrapCurrentEvent = null;
  cachedBootstrapAt = 0;
  cachedCurrentGameweek = null;
  inFlightBootstrapPromise = null;
  cachedEventLiveStats.clear();
  inFlightLiveStatsPromises.clear();
  cachedEventFixtures.clear();
  inFlightFixturesPromises.clear();
  cachedClientSquads.clear();
}

/**
 * Determines the active FPL gameweek from a `bootstrap-static` payload.
 * Priority: is_current === true -> first is_next === true -> highest id with data_checked === true -> fallback.
 */
export function resolveActiveGameweekFromBootstrapClient(
  bootstrapPayload: unknown,
  fallback: number | null = DEFAULT_FPL_EVENT,
): number | null {
  if (!isRecord(bootstrapPayload) || !Array.isArray(bootstrapPayload.events)) {
    return fallback;
  }
  const events = bootstrapPayload.events;
  if (events.length === 0) {
    return fallback;
  }

  for (const ev of events) {
    if (isRecord(ev) && ev.is_current === true) {
      const id = parseValidGameweekNumber(ev.id);
      if (id !== null) {
        return id;
      }
    }
  }

  for (const ev of events) {
    if (isRecord(ev) && ev.is_next === true) {
      const id = parseValidGameweekNumber(ev.id);
      if (id !== null) {
        return id;
      }
    }
  }

  let highestChecked: number | null = null;
  for (const ev of events) {
    if (isRecord(ev) && ev.data_checked === true) {
      const id = parseValidGameweekNumber(ev.id);
      if (id !== null && (highestChecked === null || id > highestChecked)) {
        highestChecked = id;
      }
    }
  }

  return highestChecked ?? fallback;
}

export async function fetchCurrentGameweekData(
  endpoints: readonly string[] = DEFAULT_CURRENT_GAMEWEEK_ENDPOINTS,
  fetcher: FetchLike | undefined = typeof fetch === 'function' ? fetch : undefined,
  options?: { bypassCache?: boolean; nowMs?: number },
): Promise<CurrentGameweekFetchResult> {
  const nowMs = options?.nowMs ?? Date.now();
  if (
    !options?.bypassCache &&
    cachedCurrentGameweek &&
    nowMs - cachedCurrentGameweek.cachedAt < FPL_BOOTSTRAP_CACHE_TTL_MS
  ) {
    return cachedCurrentGameweek.result;
  }

  const updatedAt = new Date(nowMs).toISOString();
  if (!fetcher) {
    return {
      gameweek: DEFAULT_FPL_EVENT,
      event: DEFAULT_FPL_EVENT,
      source: 'fallback',
      updatedAt,
    };
  }

  for (const endpoint of endpoints) {
    try {
      const response = await fetcher(endpoint, {
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) {
        continue;
      }
      const contentType = (response.headers?.get('content-type') ?? '').toLowerCase();
      if (contentType.includes('text/html')) {
        continue;
      }
      let payload: unknown = null;
      if (typeof response.text === 'function') {
        const rawText = (await response.text()).trim();
        if (!rawText || rawText.startsWith('<')) {
          continue;
        }
        payload = JSON.parse(rawText);
      } else if (typeof response.json === 'function') {
        payload = await response.json();
      }
      if (isRecord(payload)) {
        const detected = parseValidGameweekNumber(payload.gameweek ?? payload.event);
        if (detected !== null) {
          const result: CurrentGameweekFetchResult = {
            gameweek: detected,
            event: detected,
            source: payload.source === 'fallback' ? 'fallback' : 'api',
            updatedAt:
              typeof payload.updatedAt === 'string' && payload.updatedAt.trim()
                ? payload.updatedAt
                : updatedAt,
          };
          cachedCurrentGameweek = { result, cachedAt: nowMs };
          return result;
        }
      }
    } catch {
      // Try next endpoint or direct bootstrap-static
    }
  }

  try {
    const response = await fetcher(`${FPL_API_BASE}/bootstrap-static/`, {
      headers: { Accept: 'application/json' },
    });
    if (response.ok) {
      let payload: unknown = null;
      if (typeof response.text === 'function') {
        payload = JSON.parse(await response.text());
      } else if (typeof response.json === 'function') {
        payload = await response.json();
      }
      const detected = resolveActiveGameweekFromBootstrapClient(payload, null);
      if (detected !== null) {
        const result: CurrentGameweekFetchResult = {
          gameweek: detected,
          event: detected,
          source: 'direct',
          updatedAt,
        };
        cachedCurrentGameweek = { result, cachedAt: nowMs };
        return result;
      }
    }
  } catch {
    // Blocked by CORS or network error inside preview sandbox
  }

  const fallbackResult: CurrentGameweekFetchResult = {
    gameweek: DEFAULT_FPL_EVENT,
    event: DEFAULT_FPL_EVENT,
    source: 'fallback',
    updatedAt,
  };
  return fallbackResult;
}

export function getCachedFplSquadClient(
  entryId: string,
  event: number = DEFAULT_FPL_EVENT,
): FplSquadData | null {
  const validId = isValidFplEntryId(entryId);
  if (!validId) {
    return null;
  }
  const cached = cachedClientSquads.get(`${validId}:${event}`);
  if (cached && Date.now() - cached.cachedAt < FPL_CLIENT_CACHE_TTL_MS) {
    return cached.squad;
  }
  return null;
}

export function isValidFplEntryId(rawId: string | number | null | undefined): string | null {
  if (rawId === null || rawId === undefined) {
    return null;
  }
  const cleaned = String(rawId).trim();
  if (!/^\d{1,12}$/.test(cleaned)) {
    return null;
  }
  const num = Number(cleaned);
  return Number.isSafeInteger(num) && num > 0 ? cleaned : null;
}

export function mapFplElementType(elementType: unknown): FplPositionLabel {
  if (elementType === 1) return 'GK';
  if (elementType === 2) return 'DEF';
  if (elementType === 4) return 'FWD';
  return 'MID';
}

function extractFplPhotoNumericId(value: unknown): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  const cleaned = String(value)
    .replace(/\.(jpg|jpeg|png|webp)$/i, '')
    .replace(/\D/g, '');
  if (!cleaned) {
    return null;
  }
  const numeric = Number(cleaned);
  return Number.isSafeInteger(numeric) && numeric > 0 ? cleaned : null;
}

export interface PlayerPhotoCandidateMeta {
  fullName?: string | null;
  webName?: string | null;
  firstName?: string | null;
  secondName?: string | null;
  teamName?: string | null;
  teamCode?: number | string | null;
}

export function buildPlayerPhotoProxyUrl(params: {
  code?: string | number | null;
  photoCode?: string | number | null;
  name?: string | null;
  webName?: string | null;
  firstName?: string | null;
  secondName?: string | null;
  team?: string | null;
  teamCode?: string | number | null;
}): string {
  const parts: string[] = [];
  if (params.code) {
    parts.push(`code=${encodeURIComponent(String(params.code))}`);
  }
  if (params.photoCode) {
    parts.push(`photoCode=${encodeURIComponent(String(params.photoCode))}`);
  }
  if (params.name) {
    parts.push(`name=${encodeURIComponent(params.name)}`);
  }
  if (params.webName) {
    parts.push(`webName=${encodeURIComponent(params.webName)}`);
  }
  if (params.firstName) {
    parts.push(`firstName=${encodeURIComponent(params.firstName)}`);
  }
  if (params.secondName) {
    parts.push(`secondName=${encodeURIComponent(params.secondName)}`);
  }
  if (params.team) {
    parts.push(`team=${encodeURIComponent(params.team)}`);
  }
  if (params.teamCode !== null && params.teamCode !== undefined && String(params.teamCode).trim() !== '') {
    parts.push(`teamCode=${encodeURIComponent(String(params.teamCode))}`);
  }
  return parts.length > 0 ? `/.netlify/functions/player-photo?${parts.join('&')}` : '';
}

function normalizeCustomPlayerFileStem(raw: string): string {
  return raw
    .replace(/[øØ]/g, (ch) => (ch === 'Ø' ? 'O' : 'o'))
    .replace(/[łŁ]/g, (ch) => (ch === 'Ł' ? 'L' : 'l'))
    .replace(/[đĐðÐ]/g, (ch) => (ch === 'Đ' || ch === 'Ð' ? 'D' : 'd'))
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function buildCustomPlayerPhotoCandidates(meta?: PlayerPhotoCandidateMeta | null): string[] {
  if (!meta) {
    return [];
  }
  const webName = typeof meta.webName === 'string' ? meta.webName.replace(/[\\/]/g, '').trim() : '';
  const firstName = typeof meta.firstName === 'string' ? meta.firstName.replace(/[\\/]/g, '').trim() : '';
  const secondName = typeof meta.secondName === 'string' ? meta.secondName.replace(/[\\/]/g, '').trim() : '';
  const fullName = (
    (typeof meta.fullName === 'string' ? meta.fullName.replace(/[\\/]/g, '').trim() : '') ||
    [firstName, secondName].filter(Boolean).join(' ')
  ).trim();

  const primaryName = webName || fullName;
  if (!primaryName) {
    return [];
  }

  const stems: string[] = [];
  const pushStem = (stem: string) => {
    const cleaned = stem.trim();
    if (cleaned && !stems.includes(cleaned)) {
      stems.push(cleaned);
    }
  };

  pushStem(primaryName);
  pushStem(primaryName.toLowerCase());
  const normalized = normalizeCustomPlayerFileStem(primaryName);
  pushStem(normalized);
  pushStem(normalized.toLowerCase());

  const candidates: string[] = [];
  for (const stem of stems) {
    const path = `/custom-players/${encodeURIComponent(stem)}.png`;
    if (!candidates.includes(path)) {
      candidates.push(path);
    }
  }

  return candidates;
}

export function buildFplPlayerPhotoCandidates(
  code: number | string | null | undefined,
  photo?: string | null,
  meta?: PlayerPhotoCandidateMeta | number | string | null,
): string[] {
  const codeId = extractFplPhotoNumericId(code);
  const photoId = extractFplPhotoNumericId(photo);
  const options = isRecord(meta) ? meta : {};
  const firstName = typeof options.firstName === 'string' ? options.firstName.trim() : '';
  const secondName = typeof options.secondName === 'string' ? options.secondName.trim() : '';
  const webName = typeof options.webName === 'string' ? options.webName.trim() : '';
  const fullName =
    (typeof options.fullName === 'string' ? options.fullName.trim() : '') ||
    [firstName, secondName].filter(Boolean).join(' ');
  const teamName = typeof options.teamName === 'string' ? options.teamName.trim() : '';
  const teamCode = extractFplPhotoNumericId(options.teamCode);

  const orderedCdnIds: string[] = [];
  if (codeId) {
    orderedCdnIds.push(codeId);
  }
  if (photoId && !orderedCdnIds.includes(photoId)) {
    orderedCdnIds.push(photoId);
  }

  const candidates: string[] = [];
  const pushUnique = (url: string) => {
    if (url && !candidates.includes(url)) {
      candidates.push(url);
    }
  };

  // 1. Local custom-players folder FIRST (.png only: exact, case-insensitive, accent-normalized)
  for (const customUrl of buildCustomPlayerPhotoCandidates({
    fullName,
    webName,
    firstName,
    secondName,
  })) {
    pushUnique(customUrl);
  }

  // 2. Direct Premier League CDN fallback after local custom-players fails
  for (const id of orderedCdnIds) {
    pushUnique(`${FPL_PHOTO_BASE_250}/p${id}.png`);
  }

  // 3. Unified server fallback proxy (PL25/110x140, official club, TheSportsDB, Wikipedia)
  if (orderedCdnIds.length > 0 || fullName || webName || firstName || secondName) {
    const proxyUrl = buildPlayerPhotoProxyUrl({
      code: orderedCdnIds[0] ?? null,
      photoCode: orderedCdnIds[1] ?? null,
      name: fullName,
      webName,
      firstName,
      secondName,
      team: teamName,
      teamCode,
    });
    if (proxyUrl) {
      pushUnique(proxyUrl);
    }
  }

  return candidates;
}

export function resolveFplPlayerPhotoUrl(
  code: number | string | null | undefined,
  photo?: string | null,
  meta?: PlayerPhotoCandidateMeta | number | string | null,
): string {
  const candidates = buildFplPlayerPhotoCandidates(code, photo, meta);
  return candidates[0] ?? '';
}

export interface HeadshotCandidateInput {
  photoUrls?: readonly string[];
  photoUrl?: string | null;
  code?: number | string | null;
  fullName?: string | null;
  webName?: string | null;
  firstName?: string | null;
  secondName?: string | null;
  teamName?: string | null;
  teamCode?: number | string | null;
}

export function resolvePlayerHeadshotCandidates(input: HeadshotCandidateInput): string[] {
  const customUrls: string[] = [];
  const directPlUrls: string[] = [];
  const otherUrls: string[] = [];
  const proxyUrls: string[] = [];

  const classifyAndPush = (rawUrl: unknown) => {
    if (typeof rawUrl !== 'string') {
      return;
    }
    const trimmed = rawUrl.trim();
    if (!trimmed) {
      return;
    }
    if (trimmed.includes('/player-photo?')) {
      if (proxyUrls.length === 0) {
        proxyUrls.push(trimmed);
      }
      return;
    }
    if (trimmed.startsWith('/custom-players/')) {
      if (/\.png(?:[?#].*)?$/i.test(trimmed) && !customUrls.includes(trimmed)) {
        customUrls.push(trimmed);
      }
      return;
    }
    if (/^https:\/\/resources\.premierleague\.com\/premierleague(?:25)?\/photos\/players\//i.test(trimmed)) {
      if (!directPlUrls.includes(trimmed)) {
        directPlUrls.push(trimmed);
      }
      return;
    }
    if (!otherUrls.includes(trimmed)) {
      otherUrls.push(trimmed);
    }
  };

  if (Array.isArray(input.photoUrls)) {
    for (const url of input.photoUrls) {
      classifyAndPush(url);
    }
  }
  classifyAndPush(input.photoUrl);

  const builtCandidates = buildFplPlayerPhotoCandidates(input.code, null, {
    fullName: input.fullName,
    webName: input.webName,
    firstName: input.firstName,
    secondName: input.secondName,
    teamName: input.teamName,
    teamCode: input.teamCode,
  });
  for (const candidate of builtCandidates) {
    classifyAndPush(candidate);
  }

  return [...customUrls, ...directPlUrls, ...otherUrls, ...proxyUrls];
}

export interface ClubKitColors {
  primary: string;
  secondary: string;
  collar: string;
  text: string;
}

const CLUB_KIT_COLORS_BY_SHORT: Record<string, ClubKitColors> = {
  ARS: { primary: '#EF0107', secondary: '#FFFFFF', collar: '#FFFFFF', text: '#FFFFFF' },
  AVL: { primary: '#670E36', secondary: '#95BFE5', collar: '#95BFE5', text: '#FFFFFF' },
  BHA: { primary: '#0057B8', secondary: '#FFFFFF', collar: '#FFFFFF', text: '#FFFFFF' },
  BOU: { primary: '#B50E12', secondary: '#111827', collar: '#111827', text: '#FFFFFF' },
  BRE: { primary: '#E30613', secondary: '#FFFFFF', collar: '#111827', text: '#FFFFFF' },
  BUR: { primary: '#6C1D45', secondary: '#99D6EA', collar: '#99D6EA', text: '#FFFFFF' },
  CHE: { primary: '#034694', secondary: '#FFFFFF', collar: '#FFFFFF', text: '#FFFFFF' },
  CRY: { primary: '#1B458F', secondary: '#C4122E', collar: '#C4122E', text: '#FFFFFF' },
  EVE: { primary: '#003399', secondary: '#FFFFFF', collar: '#FFFFFF', text: '#FFFFFF' },
  FUL: { primary: '#F8FAFC', secondary: '#111827', collar: '#CC0000', text: '#111827' },
  IPS: { primary: '#3A64A3', secondary: '#FFFFFF', collar: '#FFFFFF', text: '#FFFFFF' },
  LEE: { primary: '#F8FAFC', secondary: '#1D428A', collar: '#FFCD00', text: '#1D428A' },
  LEI: { primary: '#003090', secondary: '#FDBE11', collar: '#FDBE11', text: '#FFFFFF' },
  LIV: { primary: '#C8102E', secondary: '#FFFFFF', collar: '#F6EB61', text: '#FFFFFF' },
  MCI: { primary: '#6CABDD', secondary: '#FFFFFF', collar: '#1C2C5B', text: '#0F172A' },
  MUN: { primary: '#DA291C', secondary: '#FFFFFF', collar: '#111827', text: '#FFFFFF' },
  NEW: { primary: '#1E293B', secondary: '#FFFFFF', collar: '#FFFFFF', text: '#FFFFFF' },
  NFO: { primary: '#DD0000', secondary: '#FFFFFF', collar: '#FFFFFF', text: '#FFFFFF' },
  SOU: { primary: '#D71920', secondary: '#FFFFFF', collar: '#111827', text: '#FFFFFF' },
  SUN: { primary: '#EB172B', secondary: '#FFFFFF', collar: '#111827', text: '#FFFFFF' },
  TOT: { primary: '#F8FAFC', secondary: '#132257', collar: '#132257', text: '#132257' },
  WHU: { primary: '#7A263A', secondary: '#1BB1E7', collar: '#1BB1E7', text: '#FFFFFF' },
  WOL: { primary: '#FDB913', secondary: '#111827', collar: '#111827', text: '#111827' },
};

const TEAM_CODE_TO_SHORT: Record<number, string> = {
  3: 'ARS',
  7: 'AVL',
  36: 'BHA',
  91: 'BOU',
  94: 'BRE',
  90: 'BUR',
  8: 'CHE',
  31: 'CRY',
  11: 'EVE',
  54: 'FUL',
  40: 'IPS',
  2: 'LEE',
  13: 'LEI',
  14: 'LIV',
  43: 'MCI',
  1: 'MUN',
  4: 'NEW',
  17: 'NFO',
  20: 'SOU',
  56: 'SUN',
  6: 'TOT',
  21: 'WHU',
  39: 'WOL',
};

const DEFAULT_CLUB_KIT_COLORS: ClubKitColors = {
  primary: '#1E3A8A',
  secondary: '#FFD60A',
  collar: '#FFD60A',
  text: '#FFFFFF',
};

export function getClubKitColors(
  teamShortName?: string | null,
  teamName?: string | null,
  teamCode?: number | null,
): ClubKitColors {
  const shortKey = typeof teamShortName === 'string' ? teamShortName.trim().toUpperCase() : '';
  if (shortKey && CLUB_KIT_COLORS_BY_SHORT[shortKey]) {
    return CLUB_KIT_COLORS_BY_SHORT[shortKey];
  }
  if (typeof teamCode === 'number' && TEAM_CODE_TO_SHORT[teamCode]) {
    return CLUB_KIT_COLORS_BY_SHORT[TEAM_CODE_TO_SHORT[teamCode]] ?? DEFAULT_CLUB_KIT_COLORS;
  }
  const lowerName = typeof teamName === 'string' ? teamName.trim().toLowerCase() : '';
  if (lowerName.includes('arsenal')) return CLUB_KIT_COLORS_BY_SHORT.ARS;
  if (lowerName.includes('villa')) return CLUB_KIT_COLORS_BY_SHORT.AVL;
  if (lowerName.includes('brighton')) return CLUB_KIT_COLORS_BY_SHORT.BHA;
  if (lowerName.includes('bournemouth')) return CLUB_KIT_COLORS_BY_SHORT.BOU;
  if (lowerName.includes('brentford')) return CLUB_KIT_COLORS_BY_SHORT.BRE;
  if (lowerName.includes('burnley')) return CLUB_KIT_COLORS_BY_SHORT.BUR;
  if (lowerName.includes('chelsea')) return CLUB_KIT_COLORS_BY_SHORT.CHE;
  if (lowerName.includes('palace')) return CLUB_KIT_COLORS_BY_SHORT.CRY;
  if (lowerName.includes('everton')) return CLUB_KIT_COLORS_BY_SHORT.EVE;
  if (lowerName.includes('fulham')) return CLUB_KIT_COLORS_BY_SHORT.FUL;
  if (lowerName.includes('leeds')) return CLUB_KIT_COLORS_BY_SHORT.LEE;
  if (lowerName.includes('liverpool')) return CLUB_KIT_COLORS_BY_SHORT.LIV;
  if (lowerName.includes('man city') || lowerName.includes('manchester city')) return CLUB_KIT_COLORS_BY_SHORT.MCI;
  if (lowerName.includes('man utd') || lowerName.includes('manchester united')) return CLUB_KIT_COLORS_BY_SHORT.MUN;
  if (lowerName.includes('newcastle')) return CLUB_KIT_COLORS_BY_SHORT.NEW;
  if (lowerName.includes('forest')) return CLUB_KIT_COLORS_BY_SHORT.NFO;
  if (lowerName.includes('sunderland')) return CLUB_KIT_COLORS_BY_SHORT.SUN;
  if (lowerName.includes('tottenham') || lowerName.includes('spurs')) return CLUB_KIT_COLORS_BY_SHORT.TOT;
  if (lowerName.includes('west ham')) return CLUB_KIT_COLORS_BY_SHORT.WHU;
  if (lowerName.includes('wolves') || lowerName.includes('wolverhampton')) return CLUB_KIT_COLORS_BY_SHORT.WOL;
  return DEFAULT_CLUB_KIT_COLORS;
}

function extractFirstInitialChar(value: string | null | undefined): string {
  if (typeof value !== 'string') {
    return '';
  }
  const match = value.trim().match(/[a-zA-Z\u00C0-\u024F\u0600-\u06FF0-9]/);
  return match ? match[0].toUpperCase() : '';
}

/**
 * Step 5 Final Fallback initials:
 * Uses uppercase first letter of `first_name` + uppercase first letter of `second_name` (e.g. J + G -> JG),
 * falling back to `web_name` initials if either name part is unavailable.
 */
export function getPlayerFallbackInitials(input: {
  firstName?: string | null;
  secondName?: string | null;
  webName?: string | null;
  fullName?: string | null;
}): string {
  const firstInitial = extractFirstInitialChar(input.firstName);
  const secondInitial = extractFirstInitialChar(input.secondName);
  if (firstInitial && secondInitial) {
    return `${firstInitial}${secondInitial}`;
  }

  const fallbackSource = (input.webName || input.fullName || '').trim();
  const cleaned = fallbackSource.replace(/[^a-zA-Z\u00C0-\u024F\u0600-\u06FF.\-\s]/g, '').trim();
  if (!cleaned) {
    return firstInitial || secondInitial || 'PL';
  }
  const parts = cleaned.split(/[\s.\-]+/).filter(Boolean);
  if (parts.length >= 2) {
    const a = extractFirstInitialChar(parts[0]);
    const b = extractFirstInitialChar(parts[parts.length - 1]);
    if (a && b) {
      return `${a}${b}`;
    }
  }
  return cleaned.slice(0, 2).toUpperCase();
}

export function getNextHeadshotCandidateIndex(
  currentIndex: number,
  candidateCount: number,
): number {
  if (candidateCount <= 0) {
    return 0;
  }
  if (currentIndex < 0) {
    return 0;
  }
  if (currentIndex >= candidateCount) {
    return candidateCount;
  }
  return currentIndex + 1;
}

export function buildFplTeamShortMapClient(rawBootstrap: unknown): Map<number, string> {
  const teamsById = new Map<number, string>();
  if (!isRecord(rawBootstrap) || !Array.isArray(rawBootstrap.teams)) {
    return teamsById;
  }
  for (const team of rawBootstrap.teams) {
    if (isRecord(team) && typeof team.id === 'number') {
      const shortLabel =
        typeof team.short_name === 'string' && team.short_name.trim()
          ? team.short_name.trim()
          : typeof team.name === 'string'
            ? team.name.trim()
            : '';
      teamsById.set(team.id, shortLabel);
    }
  }
  return teamsById;
}

export function buildFplBootstrapLookupClient(
  rawBootstrap: unknown,
): Map<number, BootstrapElementLookup> {
  const elementsById = new Map<number, BootstrapElementLookup>();
  if (!isRecord(rawBootstrap)) {
    return elementsById;
  }

  const teamsById = buildFplTeamShortMapClient(rawBootstrap);
  const teamNamesById = new Map<number, string>();
  const teamCodesById = new Map<number, number>();
  if (Array.isArray(rawBootstrap.teams)) {
    for (const team of rawBootstrap.teams) {
      if (isRecord(team) && typeof team.id === 'number') {
        const shortLabel = teamsById.get(team.id) ?? '';
        const fullLabel =
          typeof team.name === 'string' && team.name.trim()
            ? team.name.trim()
            : shortLabel;
        const teamCodeNum =
          typeof team.code === 'number' && Number.isFinite(team.code) ? team.code : null;
        teamNamesById.set(team.id, fullLabel);
        if (teamCodeNum !== null) {
          teamCodesById.set(team.id, teamCodeNum);
        }
      }
    }
  }

  if (Array.isArray(rawBootstrap.elements)) {
    for (const el of rawBootstrap.elements) {
      if (!isRecord(el) || typeof el.id !== 'number') {
        continue;
      }
      const rawCode = typeof el.code === 'number' || typeof el.code === 'string' ? el.code : null;
      const photoStr = typeof el.photo === 'string' ? el.photo : '';
      const cleanCodeStr =
        extractFplPhotoNumericId(rawCode) || extractFplPhotoNumericId(photoStr);
      const codeNum = cleanCodeStr ? Number(cleanCodeStr) : null;
      const elementType = typeof el.element_type === 'number' ? el.element_type : 3;
      const webName =
        typeof el.web_name === 'string' && el.web_name.trim()
          ? el.web_name.trim()
          : `#${el.id}`;
      const firstName = typeof el.first_name === 'string' ? el.first_name.trim() : '';
      const secondName = typeof el.second_name === 'string' ? el.second_name.trim() : '';
      const fullName = [firstName, secondName].filter(Boolean).join(' ') || webName;
      const teamId = typeof el.team === 'number' && Number.isFinite(el.team) ? el.team : null;
      const teamShortName = teamId !== null ? teamsById.get(teamId) || '' : '';
      const teamName = teamId !== null ? teamNamesById.get(teamId) || teamShortName : '';
      const teamCode =
        typeof el.team_code === 'number' && Number.isFinite(el.team_code)
          ? el.team_code
          : teamId !== null
            ? teamCodesById.get(teamId) ?? null
            : null;
      const photoUrls = buildFplPlayerPhotoCandidates(rawCode, photoStr, {
        fullName,
        webName,
        firstName,
        secondName,
        teamName,
        teamCode,
      });

      elementsById.set(el.id, {
        id: el.id,
        code: codeNum,
        webName,
        firstName,
        secondName,
        fullName,
        elementType,
        positionLabel: mapFplElementType(elementType),
        teamId,
        teamShortName,
        teamName,
        teamCode,
        photoUrl: photoUrls[0] ?? '',
        photoUrls,
      });
    }
  }

  return elementsById;
}

export function buildFplLiveStatsMapClient(rawLive: unknown): Map<number, FplLivePlayerStats> {
  const statsById = new Map<number, FplLivePlayerStats>();
  if (!isRecord(rawLive) && !Array.isArray(rawLive)) {
    return statsById;
  }

  const rawElements = isRecord(rawLive) && 'elements' in rawLive ? rawLive.elements : rawLive;

  const extractStats = (item: Record<string, unknown>): FplLivePlayerStats => {
    const stats = isRecord(item.stats) ? item.stats : null;
    const rawPoints = stats ? stats.total_points : undefined;
    const rawMinutes = stats ? stats.minutes : undefined;
    return {
      points: typeof rawPoints === 'number' && Number.isFinite(rawPoints) ? rawPoints : 0,
      minutes: typeof rawMinutes === 'number' && Number.isFinite(rawMinutes) ? rawMinutes : 0,
    };
  };

  if (Array.isArray(rawElements)) {
    for (const item of rawElements) {
      if (!isRecord(item)) {
        continue;
      }
      const id = Number(item.id);
      if (Number.isFinite(id)) {
        statsById.set(id, extractStats(item));
      }
    }
    return statsById;
  }

  if (isRecord(rawElements)) {
    for (const [key, item] of Object.entries(rawElements)) {
      if (!isRecord(item)) {
        continue;
      }
      const id = Number(item.id ?? key);
      if (Number.isFinite(id)) {
        statsById.set(id, extractStats(item));
      }
    }
  }

  return statsById;
}

export function buildFplLivePointsMapClient(rawLive: unknown): Map<number, number> {
  const pointsById = new Map<number, number>();
  for (const [id, stat] of buildFplLiveStatsMapClient(rawLive).entries()) {
    pointsById.set(id, stat.points);
  }
  return pointsById;
}

export function buildFplTeamCodeMapClient(rawBootstrap: unknown): Map<number, number> {
  const teamCodesById = new Map<number, number>();
  if (!isRecord(rawBootstrap) || !Array.isArray(rawBootstrap.teams)) {
    return teamCodesById;
  }
  for (const team of rawBootstrap.teams) {
    if (
      isRecord(team) &&
      typeof team.id === 'number' &&
      typeof team.code === 'number' &&
      Number.isFinite(team.code)
    ) {
      teamCodesById.set(team.id, team.code);
    }
  }
  return teamCodesById;
}

export function buildTeamBadgeUrls(teamCode?: number | null): string[] {
  if (typeof teamCode !== 'number' || !Number.isFinite(teamCode) || teamCode <= 0) {
    return [];
  }
  const cleanCode = Math.trunc(teamCode);
  return [
    `https://resources.premierleague.com/premierleague/badges/70/t${cleanCode}.png`,
    `https://resources.premierleague.com/premierleague/badges/t${cleanCode}.png`,
  ];
}

export function hasFplFixtureStarted(fixture: unknown, nowMs: number = Date.now()): boolean {
  if (!isRecord(fixture)) {
    return false;
  }
  if (
    fixture.started === true ||
    fixture.finished === true ||
    fixture.finished_provisional === true
  ) {
    return true;
  }
  if (typeof fixture.kickoff_time === 'string' && fixture.kickoff_time.trim() !== '') {
    const kickoffMs = Date.parse(fixture.kickoff_time);
    if (Number.isFinite(kickoffMs) && kickoffMs <= nowMs) {
      return true;
    }
  }
  return false;
}

export function hasFplFixtureFinished(fixture: unknown): boolean {
  if (!isRecord(fixture)) {
    return false;
  }
  return Boolean(fixture.finished === true || fixture.finished_provisional === true);
}

export function buildTeamFixtureLookupClient(
  rawFixtures: unknown,
  teamsById: ReadonlyMap<number, string> | null | undefined,
  nowMs: number = Date.now(),
  teamCodesById: ReadonlyMap<number, number> | null | undefined = null,
): Map<number, FplTeamFixtureStatus> | null {
  if (!Array.isArray(rawFixtures)) {
    return null;
  }

  const byTeam = new Map<
    number,
    {
      started: boolean;
      finished: boolean;
      labels: string[];
      opponentShortName: string | null;
      opponentTeamCode: number | null;
    }
  >();
  const pushTeamEntry = (
    teamId: number,
    started: boolean,
    finished: boolean,
    label: string,
    oppShort: string,
    oppCode: number | null,
  ) => {
    if (!Number.isFinite(teamId)) {
      return;
    }
    const existing = byTeam.get(teamId);
    if (!existing) {
      byTeam.set(teamId, {
        started,
        finished,
        labels: [label],
        opponentShortName: oppShort || null,
        opponentTeamCode: typeof oppCode === 'number' && Number.isFinite(oppCode) ? oppCode : null,
      });
      return;
    }
    existing.started = existing.started || started;
    existing.finished = existing.finished && finished;
    if (label && !existing.labels.includes(label)) {
      existing.labels.push(label);
    }
  };

  for (const fixture of rawFixtures) {
    if (!isRecord(fixture)) {
      continue;
    }
    const teamH = Number(fixture.team_h);
    const teamA = Number(fixture.team_a);
    if (!Number.isFinite(teamH) || !Number.isFinite(teamA)) {
      continue;
    }
    const finished = hasFplFixtureFinished(fixture);
    const started = finished || hasFplFixtureStarted(fixture, nowMs);
    const homeShort = (teamsById ? teamsById.get(teamH) : '') || `#${teamH}`;
    const awayShort = (teamsById ? teamsById.get(teamA) : '') || `#${teamA}`;
    const homeCode = teamCodesById ? teamCodesById.get(teamH) ?? null : null;
    const awayCode = teamCodesById ? teamCodesById.get(teamA) ?? null : null;

    pushTeamEntry(teamH, started, finished, `${awayShort} (H)`, awayShort, awayCode);
    pushTeamEntry(teamA, started, finished, `${homeShort} (A)`, homeShort, homeCode);
  }

  const result = new Map<number, FplTeamFixtureStatus>();
  for (const [teamId, entry] of byTeam.entries()) {
    const fixtureStatus: 'finished' | 'live' | 'upcoming' = entry.finished
      ? 'finished'
      : entry.started
        ? 'live'
        : 'upcoming';
    result.set(teamId, {
      started: entry.started,
      finished: entry.finished,
      fixtureStatus,
      opponentDisplay: entry.labels.join(', '),
      opponentShortName: entry.opponentShortName,
      opponentTeamCode: entry.opponentTeamCode,
    });
  }
  return result;
}

function resolvePlayerSlotWeightClient(
  player: Pick<FplSquadPlayer, 'isCaptain' | 'multiplier'>,
  isTripleCaptain: boolean,
  hasPromotedViceCaptain: boolean = false,
): number {
  const mult =
    typeof player.multiplier === 'number' && Number.isFinite(player.multiplier)
      ? player.multiplier
      : 1;
  if (player.isCaptain) {
    if (mult === 0 && hasPromotedViceCaptain) {
      return 0;
    }
    if (isTripleCaptain || mult >= 3) {
      return Math.max(3, mult);
    }
    return 2;
  }
  if (mult > 1) {
    return mult;
  }
  return 1;
}

export function resolvePlayerFixtureBucketStatusClient(
  player: Pick<FplSquadPlayer, 'fixtureStatus' | 'hasStarted' | 'minutes'> | null | undefined,
): 'finished' | 'live' | 'upcoming' {
  if (
    player?.fixtureStatus === 'finished' ||
    player?.fixtureStatus === 'live' ||
    player?.fixtureStatus === 'upcoming'
  ) {
    return player.fixtureStatus;
  }
  const minutes =
    typeof player?.minutes === 'number' && Number.isFinite(player.minutes) ? player.minutes : 0;
  if (player?.hasStarted === false && minutes === 0) {
    return 'upcoming';
  }
  if (player?.hasStarted === true || minutes > 0) {
    return 'live';
  }
  return 'finished';
}

export function computeSquadPlayCounts(squad: FplSquadData | null | undefined): FplSquadPlayCounts {
  if (!squad) {
    return {
      played: 0,
      playing: 0,
      remaining: 0,
      total: 0,
      isBenchBoost: false,
      isTripleCaptain: false,
    };
  }

  const normalizedChip = (squad.activeChip ?? '').trim().toLowerCase();
  const isBenchBoost = normalizedChip === 'bboost' || normalizedChip === 'bb';
  const isTripleCaptain = normalizedChip === '3xc' || normalizedChip === 'tc';
  const startingXI = Array.isArray(squad.startingXI)
    ? squad.startingXI.filter((p) => typeof p.position !== 'number' || p.position <= 11)
    : [];
  const bench = Array.isArray(squad.bench)
    ? squad.bench.filter((p) => typeof p.position !== 'number' || p.position > 11)
    : [];
  const pool = isBenchBoost ? [...startingXI, ...bench] : startingXI;
  const hasPromotedViceCaptain = pool.some((p) => !p.isCaptain && Number.isFinite(p.multiplier) && p.multiplier >= 2);

  let played = 0;
  let playing = 0;
  let remaining = 0;
  let total = 0;

  for (const player of pool) {
    const weight = resolvePlayerSlotWeightClient(player, isTripleCaptain, hasPromotedViceCaptain);
    if (weight <= 0) {
      continue;
    }

    const status = resolvePlayerFixtureBucketStatusClient(player);

    if (status === 'finished') {
      played += weight;
    } else if (status === 'live') {
      playing += weight;
    } else {
      remaining += weight;
    }
    total += weight;
  }

  return {
    played,
    playing,
    remaining,
    total,
    isBenchBoost,
    isTripleCaptain,
  };
}

export interface ExcelPointsContext {
  selectedPlayer?: PlayerItem | null;
  players?: readonly PlayerItem[];
  playerPointsById?: ReadonlyMap<number, number> | null;
}

export function resolveExcelManagerPoints(input: {
  entryId?: string | number | null;
  selectedPlayer?: PlayerItem | null;
  players?: readonly PlayerItem[];
  event?: number | null;
}): number {
  const targetId =
    input.entryId !== null && input.entryId !== undefined
      ? String(input.entryId).trim()
      : input.selectedPlayer?.playerId?.trim() ?? '';

  const list = Array.isArray(input.players) ? input.players : [];

  if (targetId && list.length > 0) {
    const byId = list.find((item) => item.playerId.trim() === targetId);
    if (byId) {
      const resolved = resolvePlayerScoreForEventClient(byId, input.event);
      return typeof resolved === 'number' && Number.isFinite(resolved) ? resolved : 0;
    }
  }

  const selectedName = input.selectedPlayer?.playerName?.trim().toLowerCase() ?? '';
  const selectedTeam = input.selectedPlayer?.teamName?.trim().toLowerCase() ?? '';
  if (selectedName && list.length > 0) {
    const byName = list.find((item) => {
      const nameMatches = item.playerName.trim().toLowerCase() === selectedName;
      if (!nameMatches) {
        return false;
      }
      return selectedTeam ? item.teamName.trim().toLowerCase() === selectedTeam : true;
    });
    if (byName) {
      const resolved = resolvePlayerScoreForEventClient(byName, input.event);
      return typeof resolved === 'number' && Number.isFinite(resolved) ? resolved : 0;
    }
  }

  if (input.selectedPlayer) {
    const resolved = resolvePlayerScoreForEventClient(input.selectedPlayer, input.event);
    return typeof resolved === 'number' && Number.isFinite(resolved) ? resolved : 0;
  }

  return 0;
}

export function applyExcelPointsToSquad(
  squad: FplSquadData,
  excelContext?: ExcelPointsContext,
): FplSquadData {
  const managerPoints = resolveExcelManagerPoints({
    entryId: squad.entryId,
    selectedPlayer: excelContext?.selectedPlayer,
    players: excelContext?.players,
    event: squad.gameweek ?? squad.event,
  });

  return {
    ...squad,
    eventPoints: managerPoints,
  };
}

export function assembleFplSquadClient(
  entryId: string,
  event: number = DEFAULT_FPL_EVENT,
  picksPayload: unknown,
  bootstrapLookup: Map<number, BootstrapElementLookup>,
  liveStatsOrPointsMap?: ReadonlyMap<number, number | FplLivePlayerStats> | null,
  excelEventPoints?: number | null,
  teamFixtureLookup?: ReadonlyMap<number, FplTeamFixtureStatus> | null,
): FplSquadData | null {
  if (!isRecord(picksPayload) || !Array.isArray(picksPayload.picks)) {
    return null;
  }

  const mapped: FplSquadPlayer[] = picksPayload.picks
    .filter(isRecord)
    .map((pick) => {
      const elementId = Number(pick.element);
      const position = Number(pick.position);
      const meta = bootstrapLookup.get(elementId);
      const multiplier =
        typeof pick.multiplier === 'number' && Number.isFinite(pick.multiplier)
          ? pick.multiplier
          : 1;
      const elementType =
        meta?.elementType ??
        (typeof pick.element_type === 'number' && Number.isFinite(pick.element_type)
          ? pick.element_type
          : 3);

      const rawLiveEntry =
        liveStatsOrPointsMap && liveStatsOrPointsMap.has(elementId)
          ? liveStatsOrPointsMap.get(elementId)
          : undefined;
      const rawPoints =
        typeof rawLiveEntry === 'number'
          ? rawLiveEntry
          : rawLiveEntry && typeof rawLiveEntry.points === 'number'
            ? rawLiveEntry.points
            : 0;
      const minutes =
        rawLiveEntry && typeof rawLiveEntry !== 'number' && typeof rawLiveEntry.minutes === 'number'
          ? rawLiveEntry.minutes
          : 0;
      const isStarter = Number.isFinite(position) && position >= 1 && position <= 11;
      const points = isStarter ? rawPoints * multiplier : rawPoints;
      const webName = meta?.webName ?? (Number.isFinite(elementId) ? `Player #${elementId}` : 'Player');
      const firstName = meta?.firstName ?? '';
      const secondName = meta?.secondName ?? '';
      const fullName = meta?.fullName ?? webName;
      const teamId = typeof meta?.teamId === 'number' ? meta.teamId : null;
      const teamShortName = meta?.teamShortName ?? '';
      const teamName = meta?.teamName ?? teamShortName;
      const teamCode = meta?.teamCode ?? null;
      const photoUrls =
        meta?.photoUrls && meta.photoUrls.length > 0
          ? meta.photoUrls
          : meta?.photoUrl
            ? [meta.photoUrl]
            : [];

      let hasStarted = true;
      let fixtureStatus: 'finished' | 'live' | 'upcoming' = 'finished';
      let opponentDisplay: string | null = null;
      let opponentShortName: string | null = null;
      let opponentTeamCode: number | null = null;
      if (teamFixtureLookup instanceof Map) {
        const fixtureInfo = teamId !== null ? teamFixtureLookup.get(teamId) : null;
        if (fixtureInfo) {
          hasStarted = minutes > 0 || Boolean(fixtureInfo.started);
          if (fixtureInfo.finished || fixtureInfo.fixtureStatus === 'finished') {
            fixtureStatus = 'finished';
          } else if (hasStarted) {
            fixtureStatus = 'live';
          } else {
            fixtureStatus = 'upcoming';
          }
          opponentDisplay = fixtureInfo.opponentDisplay || null;
          opponentShortName = fixtureInfo.opponentShortName ?? null;
          opponentTeamCode = fixtureInfo.opponentTeamCode ?? null;
        } else {
          hasStarted = minutes > 0;
          fixtureStatus = hasStarted ? 'finished' : 'upcoming';
          opponentDisplay = 'BGW';
        }
      }

      return {
        elementId: Number.isFinite(elementId) ? elementId : 0,
        code: meta?.code ?? null,
        webName,
        web_name: webName,
        firstName,
        first_name: firstName,
        secondName,
        second_name: secondName,
        fullName,
        elementType,
        positionLabel: meta?.positionLabel ?? mapFplElementType(elementType),
        teamId,
        teamShortName,
        teamName,
        teamCode,
        team_code: teamCode,
        photoUrl: photoUrls[0] ?? '',
        photoUrls,
        position: Number.isFinite(position) ? position : 99,
        multiplier,
        isCaptain: Boolean(pick.is_captain),
        isViceCaptain: Boolean(pick.is_vice_captain),
        minutes,
        hasStarted,
        fixtureStatus,
        opponentDisplay,
        opponentShortName,
        opponentTeamCode,
        rawPoints,
        points,
      };
    })
    .sort((a, b) => a.position - b.position);

  const history = isRecord(picksPayload.entry_history) ? picksPayload.entry_history : null;
  const resolvedEventPoints =
    typeof excelEventPoints === 'number' && Number.isFinite(excelEventPoints)
      ? excelEventPoints
      : 0;

  return {
    entryId,
    event,
    activeChip: typeof picksPayload.active_chip === 'string' ? picksPayload.active_chip : null,
    eventPoints: resolvedEventPoints,
    totalPoints:
      history &&
      typeof history.total_points === 'number' &&
      Number.isFinite(history.total_points)
        ? history.total_points
        : null,
    pointsOnBench:
      history &&
      typeof history.points_on_bench === 'number' &&
      Number.isFinite(history.points_on_bench)
        ? history.points_on_bench
        : null,
    rank:
      history && typeof history.rank === 'number' && Number.isFinite(history.rank)
        ? history.rank
        : null,
    startingXI: mapped.filter((p) => p.position >= 1 && p.position <= 11),
    bench: mapped.filter((p) => p.position >= 12),
    updatedAt: new Date().toISOString(),
  };
}

function isSafePlPhotoUrl(value: unknown): value is string {
  if (typeof value !== 'string') {
    return false;
  }
  const trimmed = value.trim();
  return (
    /^\/(\.netlify\/functions|api)\/player-photo\?[^#\s]+$/i.test(trimmed) ||
    /^\/custom-players\/[^#\s]+$/i.test(trimmed) ||
    /^https:\/\/resources\.premierleague\.com\/premierleague(?:25)?\/photos\/players\/(250x250|110x140)\/p\d+\.png$/i.test(
      trimmed,
    )
  );
}

function normalizeSquadPlayerFromApi(raw: unknown): FplSquadPlayer | null {
  if (!isRecord(raw)) {
    return null;
  }
  const elementId = Number(raw.elementId);
  const position = Number(raw.position);
  if (!Number.isFinite(elementId) || !Number.isFinite(position)) {
    return null;
  }
  const cleanedRawCode = extractFplPhotoNumericId(
    typeof raw.code === 'number' || typeof raw.code === 'string' ? raw.code : null,
  );
  const code = cleanedRawCode ? Number(cleanedRawCode) : null;
  const elementType = typeof raw.elementType === 'number' ? raw.elementType : 3;
  const posLabel =
    raw.positionLabel === 'GK' ||
    raw.positionLabel === 'DEF' ||
    raw.positionLabel === 'MID' ||
    raw.positionLabel === 'FWD'
      ? raw.positionLabel
      : mapFplElementType(elementType);

  const rawWebName =
    typeof raw.webName === 'string'
      ? raw.webName
      : typeof raw.web_name === 'string'
        ? raw.web_name
        : '';
  const webName = rawWebName.trim() || `#${elementId}`;
  const firstName =
    typeof raw.firstName === 'string'
      ? raw.firstName.trim()
      : typeof raw.first_name === 'string'
        ? raw.first_name.trim()
        : '';
  const secondName =
    typeof raw.secondName === 'string'
      ? raw.secondName.trim()
      : typeof raw.second_name === 'string'
        ? raw.second_name.trim()
        : '';
  const fullName =
    (typeof raw.fullName === 'string' && raw.fullName.trim() ? raw.fullName.trim() : '') ||
    [firstName, secondName].filter(Boolean).join(' ') ||
    webName;
  const teamShortName = typeof raw.teamShortName === 'string' ? raw.teamShortName.trim() : '';
  const teamName =
    typeof raw.teamName === 'string' && raw.teamName.trim() ? raw.teamName.trim() : teamShortName;
  const cleanedTeamCode = extractFplPhotoNumericId(
    typeof raw.teamCode === 'number' || typeof raw.teamCode === 'string'
      ? raw.teamCode
      : typeof raw.team_code === 'number' || typeof raw.team_code === 'string'
        ? raw.team_code
        : null,
  );
  const teamCode = cleanedTeamCode ? Number(cleanedTeamCode) : null;

  const safeApiUrls = Array.isArray(raw.photoUrls)
    ? raw.photoUrls.filter(isSafePlPhotoUrl).map((u) => u.trim())
    : [];
  const primaryFromRaw = isSafePlPhotoUrl(raw.photoUrl) ? raw.photoUrl.trim() : '';
  const mergedPhotoUrls = resolvePlayerHeadshotCandidates({
    photoUrls: safeApiUrls,
    photoUrl: primaryFromRaw,
    code,
    fullName,
    webName,
    firstName,
    secondName,
    teamName,
    teamCode,
  }).filter(isSafePlPhotoUrl);

  const rawPoints =
    typeof raw.rawPoints === 'number' && Number.isFinite(raw.rawPoints) ? raw.rawPoints : null;
  const points = typeof raw.points === 'number' && Number.isFinite(raw.points) ? raw.points : 0;
  const teamId = typeof raw.teamId === 'number' && Number.isFinite(raw.teamId) ? raw.teamId : null;
  const minutes = typeof raw.minutes === 'number' && Number.isFinite(raw.minutes) ? raw.minutes : 0;
  const hasStarted = typeof raw.hasStarted === 'boolean' ? raw.hasStarted : true;
  const fixtureStatus =
    raw.fixtureStatus === 'finished' ||
    raw.fixtureStatus === 'live' ||
    raw.fixtureStatus === 'upcoming'
      ? raw.fixtureStatus
      : hasStarted
        ? 'finished'
        : 'upcoming';
  const opponentDisplay =
    typeof raw.opponentDisplay === 'string' && raw.opponentDisplay.trim()
      ? raw.opponentDisplay.trim()
      : null;
  const opponentShortName =
    typeof raw.opponentShortName === 'string' && raw.opponentShortName.trim()
      ? raw.opponentShortName.trim()
      : null;
  const opponentTeamCode =
    typeof raw.opponentTeamCode === 'number' && Number.isFinite(raw.opponentTeamCode)
      ? raw.opponentTeamCode
      : null;

  return {
    elementId,
    code,
    webName,
    web_name: webName,
    firstName,
    first_name: firstName,
    secondName,
    second_name: secondName,
    fullName,
    elementType,
    positionLabel: posLabel,
    teamId,
    teamShortName,
    teamName,
    teamCode,
    team_code: teamCode,
    photoUrl: mergedPhotoUrls[0] ?? '',
    photoUrls: mergedPhotoUrls,
    position,
    multiplier:
      typeof raw.multiplier === 'number' && Number.isFinite(raw.multiplier) ? raw.multiplier : 1,
    isCaptain: Boolean(raw.isCaptain),
    isViceCaptain: Boolean(raw.isViceCaptain),
    minutes,
    hasStarted,
    fixtureStatus,
    opponentDisplay,
    opponentShortName,
    opponentTeamCode,
    rawPoints: rawPoints ?? points,
    points,
  };
}

export function normalizeFplSquadResponse(raw: unknown): FplSquadData | null {
  if (!isRecord(raw) || !Array.isArray(raw.startingXI) || !Array.isArray(raw.bench)) {
    return null;
  }

  const entryId = isValidFplEntryId(
    typeof raw.entryId === 'string' || typeof raw.entryId === 'number' ? raw.entryId : null,
  );
  if (!entryId) {
    return null;
  }

  const startingXI = raw.startingXI
    .map(normalizeSquadPlayerFromApi)
    .filter((p): p is FplSquadPlayer => p !== null);
  const bench = raw.bench
    .map(normalizeSquadPlayerFromApi)
    .filter((p): p is FplSquadPlayer => p !== null);

  if (startingXI.length === 0 && bench.length === 0) {
    return null;
  }

  const resolvedEvent =
    parseValidGameweekNumber(raw.gameweek ?? raw.event) ?? DEFAULT_FPL_EVENT;

  return {
    entryId,
    event: resolvedEvent,
    gameweek: resolvedEvent,
    activeChip: typeof raw.activeChip === 'string' ? raw.activeChip : null,
    eventPoints:
      typeof raw.eventPoints === 'number' && Number.isFinite(raw.eventPoints)
        ? raw.eventPoints
        : null,
    totalPoints:
      typeof raw.totalPoints === 'number' && Number.isFinite(raw.totalPoints)
        ? raw.totalPoints
        : null,
    pointsOnBench:
      typeof raw.pointsOnBench === 'number' && Number.isFinite(raw.pointsOnBench)
        ? raw.pointsOnBench
        : null,
    rank:
      typeof raw.rank === 'number' && Number.isFinite(raw.rank)
        ? raw.rank
        : null,
    startingXI,
    bench,
    updatedAt:
      typeof raw.updatedAt === 'string' && raw.updatedAt.trim()
        ? raw.updatedAt
        : new Date().toISOString(),
  };
}

const PREVIEW_SAMPLE_BOOTSTRAP_PAYLOAD = {
  teams: [
    { id: 1, code: 3, short_name: 'ARS', name: 'Arsenal' },
    { id: 2, code: 7, short_name: 'AVL', name: 'Aston Villa' },
    { id: 5, code: 94, short_name: 'BRE', name: 'Brentford' },
    { id: 7, code: 8, short_name: 'CHE', name: 'Chelsea' },
    { id: 8, code: 31, short_name: 'CRY', name: 'Crystal Palace' },
    { id: 10, code: 54, short_name: 'FUL', name: 'Fulham' },
    { id: 13, code: 43, short_name: 'MCI', name: 'Man City' },
    { id: 14, code: 1, short_name: 'MUN', name: 'Man Utd' },
    { id: 15, code: 4, short_name: 'NEW', name: 'Newcastle' },
    { id: 20, code: 39, short_name: 'WOL', name: 'Wolves' },
  ],
  elements: [
    { id: 1, code: 154561, photo: '154561.jpg', first_name: 'David', second_name: 'Raya', web_name: 'Raya', element_type: 1, team: 1 },
    { id: 504, code: 226597, photo: '226597.jpg', first_name: 'Gabriel', second_name: 'dos Santos Magalhães', web_name: 'Gabriel', element_type: 2, team: 1 },
    { id: 112, code: 462424, photo: '462424.jpg', first_name: 'William', second_name: 'Saliba', web_name: 'Saliba', element_type: 2, team: 1 },
    { id: 115, code: 477424, photo: '477424.jpg', first_name: 'Joško', second_name: 'Gvardiol', web_name: 'Gvardiol', element_type: 2, team: 13 },
    { id: 366, code: 179268, photo: '179268.jpg', first_name: 'Marc', second_name: 'Cucurella', web_name: 'Cucurella', element_type: 2, team: 7 },
    { id: 40, code: 141746, photo: '141746.jpg', first_name: 'Bruno', second_name: 'Borges Fernandes', web_name: 'B.Fernandes', element_type: 3, team: 14 },
    { id: 154, code: 223340, photo: '223340.jpg', first_name: 'Bukayo', second_name: 'Saka', web_name: 'Saka', element_type: 3, team: 1 },
    { id: 15, code: 244851, photo: '244851.jpg', first_name: 'Cole', second_name: 'Palmer', web_name: 'Palmer', element_type: 3, team: 7 },
    { id: 124, code: 446008, photo: '446008.jpg', first_name: 'Bryan', second_name: 'Mbeumo', web_name: 'Mbeumo', element_type: 3, team: 5 },
    { id: 249, code: 219168, photo: '219168.jpg', first_name: 'Alexander', second_name: 'Isak', web_name: 'Isak', element_type: 4, team: 15 },
    { id: 411, code: 223094, photo: '223094.jpg', first_name: 'Erling', second_name: 'Haaland', web_name: 'Haaland', element_type: 4, team: 13 },
    { id: 497, code: 172649, photo: '172649.jpg', first_name: 'Dean', second_name: 'Henderson', web_name: 'Henderson', element_type: 1, team: 8 },
    { id: 31, code: 169528, photo: '169528.jpg', first_name: 'Antonee', second_name: 'Robinson', web_name: 'Robinson', element_type: 2, team: 10 },
    { id: 346, code: 244850, photo: '244850.jpg', first_name: 'Morgan', second_name: 'Rogers', web_name: 'Rogers', element_type: 3, team: 2 },
    { id: 304, code: 178301, photo: '178301.jpg', first_name: 'Ollie', second_name: 'Watkins', web_name: 'Watkins', element_type: 4, team: 2 },
  ],
};

const PREVIEW_SAMPLE_BOOTSTRAP = buildFplBootstrapLookupClient(PREVIEW_SAMPLE_BOOTSTRAP_PAYLOAD);
const PREVIEW_SAMPLE_TEAMS = buildFplTeamShortMapClient(PREVIEW_SAMPLE_BOOTSTRAP_PAYLOAD);
const PREVIEW_SAMPLE_TEAM_CODES = buildFplTeamCodeMapClient(PREVIEW_SAMPLE_BOOTSTRAP_PAYLOAD);

const PREVIEW_SAMPLE_LIVE_STATS = new Map<number, FplLivePlayerStats>([
  [1, { points: 6, minutes: 90 }],
  [504, { points: 6, minutes: 90 }],
  [112, { points: 6, minutes: 90 }],
  [115, { points: 1, minutes: 90 }],
  [366, { points: 0, minutes: 0 }],
  [40, { points: 17, minutes: 90 }],
  [154, { points: 2, minutes: 84 }],
  [15, { points: 0, minutes: 0 }],
  [124, { points: 5, minutes: 90 }],
  [249, { points: 11, minutes: 78 }],
  [411, { points: 6, minutes: 90 }],
  [497, { points: 2, minutes: 90 }],
  [31, { points: 6, minutes: 90 }],
  [346, { points: 0, minutes: 0 }],
  [304, { points: 0, minutes: 0 }],
]);

const PREVIEW_SAMPLE_FIXTURE_LOOKUP = buildTeamFixtureLookupClient(
  [
    { team_h: 1, team_a: 8, started: true, finished: true, kickoff_time: '2025-11-22T15:00:00Z' },
    { team_h: 13, team_a: 15, started: true, finished: false, finished_provisional: false, kickoff_time: '2025-11-22T17:30:00Z' },
    { team_h: 14, team_a: 5, started: true, finished: true, kickoff_time: '2025-11-22T15:00:00Z' },
    { team_h: 10, team_a: 20, started: true, finished: true, kickoff_time: '2025-11-22T15:00:00Z' },
    { team_h: 7, team_a: 2, started: false, finished: false, kickoff_time: '2099-11-29T16:30:00Z' },
  ],
  PREVIEW_SAMPLE_TEAMS,
  Date.parse('2026-01-01T00:00:00Z'),
  PREVIEW_SAMPLE_TEAM_CODES,
);

const PREVIEW_SAMPLE_ENTRY_122_PICKS = {
  active_chip: null,
  automatic_subs: [],
  entry_history: {
    event: 15,
    points: 0,
    total_points: 712,
    rank: 145820,
    points_on_bench: 8,
  },
  picks: [
    { element: 1, position: 1, multiplier: 1, is_captain: false, is_vice_captain: false, element_type: 1 },
    { element: 504, position: 2, multiplier: 1, is_captain: false, is_vice_captain: false, element_type: 2 },
    { element: 112, position: 3, multiplier: 1, is_captain: false, is_vice_captain: false, element_type: 2 },
    { element: 115, position: 4, multiplier: 1, is_captain: false, is_vice_captain: false, element_type: 2 },
    { element: 366, position: 5, multiplier: 1, is_captain: false, is_vice_captain: false, element_type: 2 },
    { element: 40, position: 6, multiplier: 1, is_captain: false, is_vice_captain: false, element_type: 3 },
    { element: 154, position: 7, multiplier: 1, is_captain: false, is_vice_captain: true, element_type: 3 },
    { element: 15, position: 8, multiplier: 1, is_captain: false, is_vice_captain: false, element_type: 3 },
    { element: 124, position: 9, multiplier: 1, is_captain: false, is_vice_captain: false, element_type: 3 },
    { element: 249, position: 10, multiplier: 1, is_captain: false, is_vice_captain: false, element_type: 4 },
    { element: 411, position: 11, multiplier: 2, is_captain: true, is_vice_captain: false, element_type: 4 },
    { element: 497, position: 12, multiplier: 0, is_captain: false, is_vice_captain: false, element_type: 1 },
    { element: 31, position: 13, multiplier: 0, is_captain: false, is_vice_captain: false, element_type: 2 },
    { element: 346, position: 14, multiplier: 0, is_captain: false, is_vice_captain: false, element_type: 3 },
    { element: 304, position: 15, multiplier: 0, is_captain: false, is_vice_captain: false, element_type: 4 },
  ],
};

export function buildPreviewFallbackSquad(
  requestedEntryId: string,
  event: number = DEFAULT_FPL_EVENT,
  excelContext?: ExcelPointsContext,
): FplSquadData {
  const managerPoints = resolveExcelManagerPoints({
    entryId: requestedEntryId,
    selectedPlayer: excelContext?.selectedPlayer,
    players: excelContext?.players,
    event,
  });
  const assembled = assembleFplSquadClient(
    '122',
    event,
    PREVIEW_SAMPLE_ENTRY_122_PICKS,
    PREVIEW_SAMPLE_BOOTSTRAP,
    PREVIEW_SAMPLE_LIVE_STATS,
    managerPoints,
    PREVIEW_SAMPLE_FIXTURE_LOOKUP,
  );
  if (!assembled) {
    throw new Error('Failed to build entry 122 preview fallback squad');
  }
  return {
    ...assembled,
    entryId: requestedEntryId,
  };
}

function getFplFriendlyErrorMessage(code: FplSquadErrorCode, event: number = DEFAULT_FPL_EVENT): string {
  switch (code) {
    case 'INVALID_ENTRY_ID':
      return 'معرّف اللاعب (FPL ID) غير صالح أو غير مسجل.';
    case 'NOT_FOUND':
    case 'NO_PICKS':
      return `لا توجد تشكيلة مسجلة لهذا اللاعب في الجولة ${event} (قد يكون المعرّف غير صحيح أو الفريق غير متاح).`;
    default:
      return 'تعذر الاتصال بخادم Fantasy Premier League حالياً لجلب التشكيلة.';
  }
}

export async function fetchFplSquadData(
  rawEntryId: string,
  event: number | null | undefined = null,
  endpoints: readonly string[] = DEFAULT_FPL_SQUAD_ENDPOINTS,
  fetcher: FetchLike | undefined = typeof fetch === 'function' ? fetch : undefined,
  enablePreviewFallback: boolean = true,
  excelContext?: ExcelPointsContext,
): Promise<FplSquadFetchResult> {
  const explicitEvent = parseValidGameweekNumber(event);
  const initialEventLabel = explicitEvent ?? DEFAULT_FPL_EVENT;
  const entryId = isValidFplEntryId(rawEntryId);
  if (!entryId) {
    return {
      squad: null,
      source: 'error',
      errorCode: 'INVALID_ENTRY_ID',
      errorMessage: getFplFriendlyErrorMessage('INVALID_ENTRY_ID', initialEventLabel),
    };
  }

  const cacheKey = explicitEvent !== null ? `${entryId}:${explicitEvent}` : null;
  if (cacheKey) {
    const cached = cachedClientSquads.get(cacheKey);
    if (cached && Date.now() - cached.cachedAt < FPL_CLIENT_CACHE_TTL_MS) {
      return {
        squad: applyExcelPointsToSquad(cached.squad, excelContext),
        source: 'api',
      };
    }
  }

  if (!fetcher) {
    return {
      squad: null,
      source: 'error',
      errorCode: 'UPSTREAM_UNAVAILABLE',
      errorMessage: getFplFriendlyErrorMessage('UPSTREAM_UNAVAILABLE', initialEventLabel),
    };
  }

  let serverErrorCode: FplSquadErrorCode | null = null;

  for (const endpoint of endpoints) {
    try {
      const separator = endpoint.includes('?') ? '&' : '?';
      const eventParam = explicitEvent !== null ? `&event=${explicitEvent}` : '';
      const url = `${endpoint}${separator}entryId=${encodeURIComponent(entryId)}${eventParam}`;
      const response = await fetcher(url, {
        headers: { Accept: 'application/json' },
      });

      const contentType = (response.headers?.get('content-type') ?? '').toLowerCase();
      if (contentType.includes('text/html')) {
        continue;
      }

      let payload: unknown = null;
      if (typeof response.text === 'function') {
        const rawText = (await response.text()).trim();
        if (!rawText || rawText.startsWith('<')) {
          continue;
        }
        payload = JSON.parse(rawText);
      } else if (typeof response.json === 'function') {
        payload = await response.json();
      }

      if (response.ok) {
        const normalized = normalizeFplSquadResponse(payload);
        if (normalized) {
          const squad = applyExcelPointsToSquad(normalized, excelContext);
          cachedClientSquads.set(`${entryId}:${squad.event}`, { squad, cachedAt: Date.now() });
          return { squad, source: 'api' };
        }
        continue;
      }

      if (isRecord(payload) && typeof payload.errorCode === 'string') {
        if (payload.errorCode === 'INVALID_ENTRY_ID') {
          return {
            squad: null,
            source: 'error',
            errorCode: 'INVALID_ENTRY_ID',
            errorMessage: getFplFriendlyErrorMessage('INVALID_ENTRY_ID', initialEventLabel),
          };
        }
        if (payload.errorCode === 'NOT_FOUND' || payload.errorCode === 'NO_PICKS') {
          return {
            squad: null,
            source: 'error',
            errorCode: payload.errorCode,
            errorMessage: getFplFriendlyErrorMessage(payload.errorCode, initialEventLabel),
          };
        }
        serverErrorCode = 'UPSTREAM_UNAVAILABLE';
      }
    } catch {
      // Try next endpoint or direct client fallback
    }
  }

  const resolvedEvent =
    explicitEvent ??
    (cachedBootstrapCurrentEvent && Date.now() - cachedBootstrapAt < FPL_BOOTSTRAP_CACHE_TTL_MS
      ? cachedBootstrapCurrentEvent
      : DEFAULT_FPL_EVENT);

  // Client-side direct FPL API fallback (picks + live player points from FPL; header points strictly from Excel)
  try {
    let targetEvent = resolvedEvent;
    if (explicitEvent === null) {
      const detected = await fetchCurrentGameweekData([], fetcher);
      targetEvent = detected.gameweek;
    }

    const picksResp = await fetcher(
      `${FPL_API_BASE}/entry/${encodeURIComponent(entryId)}/event/${targetEvent}/picks/`,
      { headers: { Accept: 'application/json' } },
    );

    if (picksResp.status === 404) {
      return {
        squad: null,
        source: 'error',
        errorCode: 'NOT_FOUND',
        errorMessage: getFplFriendlyErrorMessage('NOT_FOUND', targetEvent),
      };
    }

    if (picksResp.ok) {
      let picksPayload: unknown = null;
      if (typeof picksResp.text === 'function') {
        picksPayload = JSON.parse(await picksResp.text());
      } else if (typeof picksResp.json === 'function') {
        picksPayload = await picksResp.json();
      }

      const bootstrapFresh =
        cachedBootstrapElements &&
        cachedBootstrapTeamsById &&
        cachedBootstrapTeamCodesById &&
        Date.now() - cachedBootstrapAt < FPL_BOOTSTRAP_CACHE_TTL_MS;

      const bootstrapPromise = bootstrapFresh
        ? Promise.resolve({
            lookup: cachedBootstrapElements!,
            teamsById: cachedBootstrapTeamsById!,
            teamCodesById: cachedBootstrapTeamCodesById!,
            currentEvent: cachedBootstrapCurrentEvent,
          })
        : (inFlightBootstrapPromise ??
            (inFlightBootstrapPromise = fetcher(`${FPL_API_BASE}/bootstrap-static/`, {
              headers: { Accept: 'application/json' },
            })
              .then(async (bsResp) => {
                if (!bsResp.ok) {
                  return {
                    lookup: new Map<number, BootstrapElementLookup>(),
                    teamsById: new Map<number, string>(),
                    teamCodesById: new Map<number, number>(),
                    currentEvent: null,
                  };
                }
                const bsPayload =
                  typeof bsResp.text === 'function'
                    ? JSON.parse(await bsResp.text())
                    : typeof bsResp.json === 'function'
                      ? await bsResp.json()
                      : null;
                const lookup = buildFplBootstrapLookupClient(bsPayload);
                const teamsById = buildFplTeamShortMapClient(bsPayload);
                const teamCodesById = buildFplTeamCodeMapClient(bsPayload);
                const currentEvent = resolveActiveGameweekFromBootstrapClient(bsPayload, null);
                cachedBootstrapElements = lookup;
                cachedBootstrapTeamsById = teamsById;
                cachedBootstrapTeamCodesById = teamCodesById;
                cachedBootstrapCurrentEvent = currentEvent;
                cachedBootstrapAt = Date.now();
                return { lookup, teamsById, teamCodesById, currentEvent };
              })
              .catch(() => ({
                lookup: new Map<number, BootstrapElementLookup>(),
                teamsById: new Map<number, string>(),
                teamCodesById: new Map<number, number>(),
                currentEvent: null,
              }))
              .finally(() => {
                inFlightBootstrapPromise = null;
              })));

      const livePromise = cachedEventLiveStats.has(targetEvent)
        ? Promise.resolve(cachedEventLiveStats.get(targetEvent) ?? new Map<number, FplLivePlayerStats>())
        : (inFlightLiveStatsPromises.get(targetEvent) ??
            (() => {
              const p = fetcher(`${FPL_API_BASE}/event/${targetEvent}/live/`, {
                headers: { Accept: 'application/json' },
              })
                .then(async (liveResp) => {
                  if (!liveResp.ok) return new Map<number, FplLivePlayerStats>();
                  const livePayload =
                    typeof liveResp.text === 'function'
                      ? JSON.parse(await liveResp.text())
                      : typeof liveResp.json === 'function'
                        ? await liveResp.json()
                        : null;
                  const statsMap = buildFplLiveStatsMapClient(livePayload);
                  cachedEventLiveStats.set(targetEvent, statsMap);
                  return statsMap;
                })
                .catch(() => new Map<number, FplLivePlayerStats>())
                .finally(() => {
                  inFlightLiveStatsPromises.delete(targetEvent);
                });
              inFlightLiveStatsPromises.set(targetEvent, p);
              return p;
            })());

      const fixturesPromise: Promise<unknown[] | null> = cachedEventFixtures.has(targetEvent)
        ? Promise.resolve(cachedEventFixtures.get(targetEvent) ?? null)
        : (inFlightFixturesPromises.get(targetEvent) ??
            (() => {
              const p = fetcher(`${FPL_API_BASE}/fixtures/?event=${targetEvent}`, {
                headers: { Accept: 'application/json' },
              })
                .then(async (fixResp) => {
                  if (!fixResp.ok) return null;
                  const fixPayload =
                    typeof fixResp.text === 'function'
                      ? JSON.parse(await fixResp.text())
                      : typeof fixResp.json === 'function'
                        ? await fixResp.json()
                        : null;
                  if (Array.isArray(fixPayload)) {
                    cachedEventFixtures.set(targetEvent, fixPayload);
                    return fixPayload;
                  }
                  return null;
                })
                .catch(() => null)
                .finally(() => {
                  inFlightFixturesPromises.delete(targetEvent);
                });
              inFlightFixturesPromises.set(targetEvent, p);
              return p;
            })());

      const [{ lookup: bootstrapLookup, teamsById, teamCodesById }, liveStatsMap, rawFixtures] =
        await Promise.all([bootstrapPromise, livePromise, fixturesPromise]);

      const teamFixtureLookup = buildTeamFixtureLookupClient(
        rawFixtures,
        teamsById,
        Date.now(),
        teamCodesById,
      );

      const managerExcelPoints = resolveExcelManagerPoints({
        entryId,
        selectedPlayer: excelContext?.selectedPlayer,
        players: excelContext?.players,
        event: targetEvent,
      });

      const squad = assembleFplSquadClient(
        entryId,
        targetEvent,
        picksPayload,
        bootstrapLookup,
        liveStatsMap,
        managerExcelPoints,
        teamFixtureLookup,
      );
      if (squad && (squad.startingXI.length > 0 || squad.bench.length > 0)) {
        cachedClientSquads.set(`${entryId}:${targetEvent}`, { squad, cachedAt: Date.now() });
        return { squad: { ...squad, gameweek: targetEvent }, source: 'direct' };
      }

      return {
        squad: null,
        source: 'error',
        errorCode: 'NO_PICKS',
        errorMessage: getFplFriendlyErrorMessage('NO_PICKS', targetEvent),
      };
    }
  } catch {
    // Browser CORS or network block inside preview sandbox
  }

  if (enablePreviewFallback) {
    const fallbackEvent = explicitEvent ?? resolvedEvent;
    const previewSquad = buildPreviewFallbackSquad(entryId, fallbackEvent, excelContext);
    const previewNotice =
      entryId === '122'
        ? `معاينة تجريبية: حظرَت بيئة المعاينة الاتصال المباشر بخادم FPL، لذا تُعرض تشكيلة الجولة ${fallbackEvent} للمعرّف 122 مع نقاط Excel. عند النشر على Netlify سيتم جلب التشكيلة الحية عبر الدالة الخادمية.`
        : `معاينة تجريبية: حظرَت بيئة المعاينة الاتصال المباشر بخادم FPL، لذا تُعرض عينة الجولة ${fallbackEvent} (من المعرّف 122) بدلاً من المعرّف ${entryId} مع نقاط Excel. عند النشر على Netlify سيتم جلب التشكيلة الحية تلقائياً.`;

    return {
      squad: { ...previewSquad, gameweek: fallbackEvent },
      source: 'preview-fallback',
      previewNotice,
    };
  }

  const finalCode = serverErrorCode ?? 'UPSTREAM_UNAVAILABLE';
  return {
    squad: null,
    source: 'error',
    errorCode: finalCode,
    errorMessage: getFplFriendlyErrorMessage(finalCode, explicitEvent ?? resolvedEvent),
  };
}

export function scaleSquadPlayCounts(
  counts: FplSquadPlayCounts,
  multiplier: number = 1,
): FplSquadPlayCounts {
  const factor = Number.isFinite(multiplier) && multiplier > 0 ? multiplier : 1;
  return {
    ...counts,
    total: (Number.isFinite(counts.total) ? counts.total : 0) * factor,
    played: (Number.isFinite(counts.played) ? counts.played : 0) * factor,
    playing: (Number.isFinite(counts.playing) ? counts.playing : 0) * factor,
    remaining: (Number.isFinite(counts.remaining) ? counts.remaining : 0) * factor,
  };
}

export function sumSquadPlayCountsList(
  countsList: readonly FplSquadPlayCounts[],
): TeamPlayCounts {
  let total = 0;
  let played = 0;
  let playing = 0;
  let remaining = 0;

  for (const item of countsList) {
    total += Number.isFinite(item.total) ? item.total : 0;
    played += Number.isFinite(item.played) ? item.played : 0;
    playing += Number.isFinite(item.playing) ? item.playing : 0;
    remaining += Number.isFinite(item.remaining) ? item.remaining : 0;
  }

  return { total, played, playing, remaining };
}

export function aggregateTeamCountsFromSquads(
  players: readonly PlayerItem[],
  squadsByEntryId: ReadonlyMap<string, FplSquadData | null>,
): Record<string, TeamPlayCounts> {
  const groupedPlayers = new Map<string, PlayerItem[]>();

  for (const player of players) {
    const teamKey = player.teamName.trim().toLowerCase();
    if (!teamKey) {
      continue;
    }
    if (!groupedPlayers.has(teamKey)) {
      groupedPlayers.set(teamKey, []);
    }
    groupedPlayers.get(teamKey)!.push(player);
  }

  const result: Record<string, TeamPlayCounts> = {};
  for (const [teamKey, members] of groupedPlayers.entries()) {
    const memberCounts: FplSquadPlayCounts[] = [];
    for (let idx = 0; idx < members.length; idx += 1) {
      const entryId = isValidFplEntryId(members[idx].playerId);
      if (!entryId) {
        continue;
      }
      const squad = squadsByEntryId.get(entryId);
      if (squad) {
        memberCounts.push(scaleSquadPlayCounts(computeSquadPlayCounts(squad), 1));
      }
    }
    result[teamKey] = sumSquadPlayCountsList(memberCounts);
  }
  return result;
}

function extractPositiveIntClient(...candidates: unknown[]): number {
  for (const val of candidates) {
    if (typeof val === 'number' && Number.isSafeInteger(val) && val > 0) {
      return val;
    }
    if (typeof val === 'string' && /^\d+$/.test(val.trim())) {
      const parsed = Number(val.trim());
      if (Number.isSafeInteger(parsed) && parsed > 0) {
        return parsed;
      }
    }
  }
  return 0;
}

function normalizePlayerBucketNameKey(rawName: string): string {
  return rawName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function resolveBucketPlayerIdentityClient(player: {
  elementId?: unknown;
  element?: unknown;
  id?: unknown;
  code?: unknown;
  webName?: unknown;
  web_name?: unknown;
}): { key: string; elementId: number; code: number | null; webName: string } {
  const elementId = extractPositiveIntClient(player.elementId, player.element, player.id);
  const codeNum = extractPositiveIntClient(player.code);
  const code = codeNum > 0 ? codeNum : null;
  const rawWebName = String(
    player.webName ?? player.web_name ?? (elementId > 0 ? `#${elementId}` : ''),
  ).trim();
  const normalizedName = normalizePlayerBucketNameKey(rawWebName);
  const webName = rawWebName || (elementId > 0 ? `#${elementId}` : 'Player');
  const key =
    elementId > 0
      ? String(elementId)
      : code !== null
        ? `code:${code}`
        : normalizedName
          ? `name:${normalizedName}`
          : '';
  return { key, elementId, code, webName };
}

export function reconcileTeamPlayerBucketMapsClient(
  liveMap: Map<string, TeamPlayerBucketItem>,
  upcomingMap: Map<string, TeamPlayerBucketItem>,
): {
  liveMap: Map<string, TeamPlayerBucketItem>;
  upcomingMap: Map<string, TeamPlayerBucketItem>;
  promotedWeight: number;
} {
  let promotedWeight = 0;
  for (const [key, upcomingEntry] of upcomingMap.entries()) {
    const liveEntry = liveMap.get(key);
    if (!liveEntry) {
      continue;
    }
    const weight = Number.isFinite(upcomingEntry.count) ? upcomingEntry.count : 0;
    liveEntry.count += weight;
    promotedWeight += weight;
    upcomingMap.delete(key);
  }
  return { liveMap, upcomingMap, promotedWeight };
}

export function accumulateSquadPlayerBucketsClient(
  squad: FplSquadData | null | undefined,
  teamMultiplier: number = 1,
  liveMap: Map<string, TeamPlayerBucketItem> = new Map(),
  upcomingMap: Map<string, TeamPlayerBucketItem> = new Map(),
): {
  liveMap: Map<string, TeamPlayerBucketItem>;
  upcomingMap: Map<string, TeamPlayerBucketItem>;
} {
  if (!squad) {
    return { liveMap, upcomingMap };
  }
  const factor = Number.isFinite(teamMultiplier) && teamMultiplier > 0 ? teamMultiplier : 1;
  const normalizedChip = (squad.activeChip ?? '').trim().toLowerCase();
  const isBenchBoost = normalizedChip === 'bboost' || normalizedChip === 'bb';
  const isTripleCaptain = normalizedChip === '3xc' || normalizedChip === 'tc';
  const startingXI = Array.isArray(squad.startingXI)
    ? squad.startingXI.filter((p) => typeof p.position !== 'number' || p.position <= 11)
    : [];
  const bench = Array.isArray(squad.bench)
    ? squad.bench.filter((p) => typeof p.position !== 'number' || p.position > 11)
    : [];
  const pool = isBenchBoost ? [...startingXI, ...bench] : startingXI;
  const hasPromotedViceCaptain = pool.some((p) => !p.isCaptain && Number.isFinite(p.multiplier) && p.multiplier >= 2);

  for (const player of pool) {
    const weight = resolvePlayerSlotWeightClient(player, isTripleCaptain, hasPromotedViceCaptain);
    if (weight <= 0) {
      continue;
    }

    const status = resolvePlayerFixtureBucketStatusClient(player);
    if (status === 'finished') {
      continue;
    }

    const { key, elementId, code, webName } = resolveBucketPlayerIdentityClient(player);
    if (!key) {
      continue;
    }

    const targetMap = status === 'live' ? liveMap : upcomingMap;
    const prev = targetMap.get(key);
    if (prev) {
      prev.count += weight * factor;
    } else {
      targetMap.set(
        key,
        code !== null ? { elementId, code, webName, count: weight * factor } : { elementId, webName, count: weight * factor },
      );
    }
  }

  reconcileTeamPlayerBucketMapsClient(liveMap, upcomingMap);

  return { liveMap, upcomingMap };
}

export function aggregateTeamPlayerBucketsFromSquads(
  players: readonly PlayerItem[],
  squadsByEntryId: ReadonlyMap<string, FplSquadData | null>,
): Record<string, TeamPlayerBuckets> {
  const groupedPlayers = new Map<string, PlayerItem[]>();

  for (const player of players) {
    const teamKey = normalizeTeamKey(player.teamName);
    if (!teamKey) {
      continue;
    }
    if (!groupedPlayers.has(teamKey)) {
      groupedPlayers.set(teamKey, []);
    }
    groupedPlayers.get(teamKey)!.push(player);
  }

  const result: Record<string, TeamPlayerBuckets> = {};
  for (const [teamKey, members] of groupedPlayers.entries()) {
    const liveMap = new Map<string, TeamPlayerBucketItem>();
    const upcomingMap = new Map<string, TeamPlayerBucketItem>();
    for (let idx = 0; idx < members.length; idx += 1) {
      const entryId = isValidFplEntryId(members[idx].playerId);
      if (!entryId) {
        continue;
      }
      const squad = squadsByEntryId.get(entryId);
      if (squad) {
        accumulateSquadPlayerBucketsClient(squad, 1, liveMap, upcomingMap);
      }
    }
    reconcileTeamPlayerBucketMapsClient(liveMap, upcomingMap);
    result[teamKey] = {
      live: Array.from(liveMap.values()),
      upcoming: Array.from(upcomingMap.values()),
    };
  }
  return result;
}

export function normalizeTeamCountsResponse(
  raw: unknown,
): Record<string, TeamPlayCounts> | null {
  if (!isRecord(raw) || !isRecord(raw.teams)) {
    return null;
  }
  const normalized: Record<string, TeamPlayCounts> = {};
  let hasEntry = false;
  for (const [teamName, rawCounts] of Object.entries(raw.teams)) {
    if (!isRecord(rawCounts)) {
      continue;
    }
    const key = normalizeTeamKey(teamName);
    if (!key) {
      continue;
    }
    const total =
      typeof rawCounts.total === 'number' && Number.isFinite(rawCounts.total)
        ? rawCounts.total
        : 0;
    const played =
      typeof rawCounts.played === 'number' && Number.isFinite(rawCounts.played)
        ? rawCounts.played
        : 0;
    const playing =
      typeof rawCounts.playing === 'number' && Number.isFinite(rawCounts.playing)
        ? rawCounts.playing
        : 0;
    const remaining =
      typeof rawCounts.remaining === 'number' && Number.isFinite(rawCounts.remaining)
        ? rawCounts.remaining
        : 0;
    normalized[key] = { total, played, playing, remaining };
    hasEntry = true;
  }
  return hasEntry ? normalized : null;
}

export function normalizeTeamPlayerBucketsResponse(
  raw: unknown,
): Record<string, TeamPlayerBuckets> | undefined {
  if (!isRecord(raw) || !isRecord(raw.playerBuckets)) {
    return undefined;
  }
  const normalized: Record<string, TeamPlayerBuckets> = {};
  const parseBucketList = (list: unknown): TeamPlayerBucketItem[] => {
    if (!Array.isArray(list)) {
      return [];
    }
    const items: TeamPlayerBucketItem[] = [];
    for (const rawItem of list) {
      if (!isRecord(rawItem)) {
        continue;
      }
      const elementId = extractPositiveIntClient(rawItem.elementId, rawItem.element, rawItem.id);
      const codeNum = extractPositiveIntClient(rawItem.code);
      const code = codeNum > 0 ? codeNum : null;
      const webName = String(rawItem.webName ?? rawItem.web_name ?? '').trim();
      const count =
        typeof rawItem.count === 'number' && Number.isFinite(rawItem.count) ? rawItem.count : 0;
      if ((elementId > 0 || code !== null || webName) && count > 0) {
        items.push(
          code !== null
            ? { elementId, code, webName: webName || `#${elementId || code}`, count }
            : { elementId, webName: webName || `#${elementId}`, count },
        );
      }
    }
    return items;
  };

  for (const [teamName, rawBucket] of Object.entries(raw.playerBuckets)) {
    if (!isRecord(rawBucket)) {
      continue;
    }
    const key = normalizeTeamKey(teamName);
    if (!key) {
      continue;
    }
    normalized[key] = {
      live: parseBucketList(rawBucket.live),
      upcoming: parseBucketList(rawBucket.upcoming),
    };
  }
  return normalized;
}

export function getTeamCountsForTeam(
  teamsMap: Readonly<Record<string, TeamPlayCounts>> | null | undefined,
  teamName: string,
): TeamPlayCounts | null {
  if (!teamsMap) {
    return null;
  }
  const key = normalizeTeamKey(teamName);
  if (!key) {
    return null;
  }
  if (teamsMap[key]) {
    return teamsMap[key];
  }
  const looseTarget = normalizeTeamKeyLoose(teamName);
  for (const [candidateKey, value] of Object.entries(teamsMap)) {
    if (normalizeTeamKeyLoose(candidateKey) === looseTarget) {
      return value;
    }
  }
  return null;
}

export function getTeamPlayerBucketsForTeam(
  bucketsMap: Readonly<Record<string, TeamPlayerBuckets>> | null | undefined,
  teamName: string,
): TeamPlayerBuckets | null {
  if (!bucketsMap) {
    return null;
  }
  const key = normalizeTeamKey(teamName);
  if (!key) {
    return null;
  }
  if (bucketsMap[key]) {
    return bucketsMap[key];
  }
  const looseTarget = normalizeTeamKeyLoose(teamName);
  for (const [candidateKey, value] of Object.entries(bucketsMap)) {
    if (normalizeTeamKeyLoose(candidateKey) === looseTarget) {
      return value;
    }
  }
  return null;
}

function buildUnifiedPlayerKeyResolver(allItems: readonly TeamPlayerBucketItem[]) {
  const idByCode = new Map<number, Set<string>>();
  const idByName = new Map<string, Set<string>>();

  for (const item of allItems) {
    const { key, elementId, code, webName } = resolveBucketPlayerIdentityClient(item);
    if (elementId > 0) {
      if (code !== null) {
        if (!idByCode.has(code)) {
          idByCode.set(code, new Set());
        }
        idByCode.get(code)!.add(key);
      }
      const normName = normalizePlayerBucketNameKey(webName);
      if (normName) {
        if (!idByName.has(normName)) {
          idByName.set(normName, new Set());
        }
        idByName.get(normName)!.add(key);
      }
    }
  }

  return (item: TeamPlayerBucketItem) => {
    const identity = resolveBucketPlayerIdentityClient(item);
    if (identity.elementId > 0) {
      return identity;
    }
    if (identity.code !== null) {
      const matches = idByCode.get(identity.code);
      if (matches && matches.size === 1) {
        const unifiedKey = Array.from(matches)[0];
        return { ...identity, key: unifiedKey, elementId: Number(unifiedKey) || 0 };
      }
    }
    const normName = normalizePlayerBucketNameKey(identity.webName);
    if (normName) {
      const matches = idByName.get(normName);
      if (matches && matches.size === 1) {
        const unifiedKey = Array.from(matches)[0];
        return { ...identity, key: unifiedKey, elementId: Number(unifiedKey) || 0 };
      }
    }
    return identity;
  };
}

function reduceBucketMapPair(
  homeMap: Map<string, TeamPlayerBucketItem>,
  awayMap: Map<string, TeamPlayerBucketItem>,
): { home: ReducedPlayerEntry[]; away: ReducedPlayerEntry[] } {
  const allKeys = new Set<string>([...homeMap.keys(), ...awayMap.keys()]);

  const homeReduced: ReducedPlayerEntry[] = [];
  const awayReduced: ReducedPlayerEntry[] = [];

  for (const key of allKeys) {
    const a = homeMap.get(key);
    const b = awayMap.get(key);
    const countA = a?.count ?? 0;
    const countB = b?.count ?? 0;
    if (countA > countB) {
      const diff = countA - countB;
      const webName = a?.webName || b?.webName || key;
      const code = a?.code ?? b?.code ?? null;
      homeReduced.push({
        key,
        elementId: a?.elementId ?? b?.elementId ?? 0,
        ...(code !== null ? { code } : {}),
        webName,
        count: diff,
        displayLabel: `${webName} *${diff}`,
      });
    } else if (countB > countA) {
      const diff = countB - countA;
      const webName = b?.webName || a?.webName || key;
      const code = b?.code ?? a?.code ?? null;
      awayReduced.push({
        key,
        elementId: b?.elementId ?? a?.elementId ?? 0,
        ...(code !== null ? { code } : {}),
        webName,
        count: diff,
        displayLabel: `${webName} *${diff}`,
      });
    }
  }

  const sortEntries = (list: ReducedPlayerEntry[]) =>
    list.sort((x, y) => {
      if (y.count !== x.count) {
        return y.count - x.count;
      }
      return x.webName.localeCompare(y.webName);
    });

  return {
    home: sortEntries(homeReduced),
    away: sortEntries(awayReduced),
  };
}

export function computeReducedPlayersBetweenTeams(
  homeBuckets: TeamPlayerBuckets | null | undefined,
  awayBuckets: TeamPlayerBuckets | null | undefined,
): MatchReducedPlayersComparison {
  const homeLiveItems = homeBuckets?.live ?? [];
  const homeUpcomingItems = homeBuckets?.upcoming ?? [];
  const awayLiveItems = awayBuckets?.live ?? [];
  const awayUpcomingItems = awayBuckets?.upcoming ?? [];

  const resolveKey = buildUnifiedPlayerKeyResolver([
    ...homeLiveItems,
    ...homeUpcomingItems,
    ...awayLiveItems,
    ...awayUpcomingItems,
  ]);

  const toMap = (items: readonly TeamPlayerBucketItem[]) => {
    const map = new Map<string, TeamPlayerBucketItem>();
    for (const item of items) {
      if (!Number.isFinite(item.count) || item.count <= 0) {
        continue;
      }
      const { key, elementId, code, webName } = resolveKey(item);
      if (!key) {
        continue;
      }
      const prev = map.get(key);
      if (prev) {
        prev.count += item.count;
        if (!prev.elementId && elementId > 0) {
          prev.elementId = elementId;
        }
        if ((prev.code === undefined || prev.code === null) && code !== null) {
          prev.code = code;
        }
      } else {
        map.set(
          key,
          code !== null
            ? { elementId, code, webName, count: item.count }
            : { elementId, webName, count: item.count },
        );
      }
    }
    return map;
  };

  const homeLiveMap = toMap(homeLiveItems);
  const homeUpcomingMap = toMap(homeUpcomingItems);
  const awayLiveMap = toMap(awayLiveItems);
  const awayUpcomingMap = toMap(awayUpcomingItems);

  // Per-side mutual exclusivity: a player in both live & upcoming is merged into live
  reconcileTeamPlayerBucketMapsClient(homeLiveMap, homeUpcomingMap);
  reconcileTeamPlayerBucketMapsClient(awayLiveMap, awayUpcomingMap);

  // Cross-side mutual exclusivity: if a player is live on either side, promote any
  // stale upcoming entry for that same normalized player key into live before subtracting
  const liveKeysAnywhere = new Set<string>([...homeLiveMap.keys(), ...awayLiveMap.keys()]);
  for (const key of liveKeysAnywhere) {
    const staleHomeUpcoming = homeUpcomingMap.get(key);
    if (staleHomeUpcoming) {
      const existing = homeLiveMap.get(key);
      if (existing) {
        existing.count += staleHomeUpcoming.count;
      } else {
        homeLiveMap.set(key, staleHomeUpcoming);
      }
      homeUpcomingMap.delete(key);
    }
    const staleAwayUpcoming = awayUpcomingMap.get(key);
    if (staleAwayUpcoming) {
      const existing = awayLiveMap.get(key);
      if (existing) {
        existing.count += staleAwayUpcoming.count;
      } else {
        awayLiveMap.set(key, staleAwayUpcoming);
      }
      awayUpcomingMap.delete(key);
    }
  }

  const live = reduceBucketMapPair(homeLiveMap, awayLiveMap);
  const upcoming = reduceBucketMapPair(homeUpcomingMap, awayUpcomingMap);
  return {
    home: {
      live: live.home,
      upcoming: upcoming.home,
    },
    away: {
      live: live.away,
      upcoming: upcoming.away,
    },
  };
}

function areTeamBucketsConsistentWithCounts(
  buckets: TeamPlayerBuckets | null,
  counts: TeamPlayCounts | null,
): boolean {
  if (!buckets) {
    return false;
  }
  if (!counts) {
    return buckets.live.length > 0 || buckets.upcoming.length > 0;
  }
  const liveSum = buckets.live.reduce((acc, item) => acc + (Number.isFinite(item.count) ? item.count : 0), 0);
  const upcomingSum = buckets.upcoming.reduce(
    (acc, item) => acc + (Number.isFinite(item.count) ? item.count : 0),
    0,
  );
  if (counts.playing > 0 && liveSum !== counts.playing) {
    return false;
  }
  if (counts.remaining > 0 && upcomingSum !== counts.remaining) {
    return false;
  }
  return true;
}

export interface ResolveMatchReducedPlayersOptions {
  match: MatchItem;
  players: readonly PlayerItem[];
  event?: number;
  existingSquadsByEntryId?: ReadonlyMap<string, FplSquadData | null>;
  existingTeamCounts?: Readonly<Record<string, TeamPlayCounts>> | null;
  existingPlayerBuckets?: Readonly<Record<string, TeamPlayerBuckets>> | null;
  teamCountsSource?: TeamCountsFetchResult['source'];
  fplSquadEndpoints?: readonly string[];
  playersEndpoints?: readonly string[];
  fetcher?: FetchLike;
  enablePreviewFallback?: boolean;
}

export interface TeamReducedDebugSummary {
  teamName: string;
  memberCount: number;
  resolvedMembers: number;
  rawSlots: { live: number; upcoming: number };
  weightedBuckets: { live: number; upcoming: number };
  teamCounts: TeamPlayCounts | null;
  reducedBadges: { live: number; upcoming: number };
  overlapKeys: string[];
  mismatchWarning: string | null;
}

export interface ResolveMatchReducedPlayersResult {
  players: readonly PlayerItem[];
  squadsByEntryId: Map<string, FplSquadData | null>;
  homeBuckets: TeamPlayerBuckets;
  awayBuckets: TeamPlayerBuckets;
  homeCounts: TeamPlayCounts | null;
  awayCounts: TeamPlayCounts | null;
  comparison: MatchReducedPlayersComparison;
  resolvedRealSquadCount: number;
  debugSummary?: {
    event: number;
    home: TeamReducedDebugSummary;
    away: TeamReducedDebugSummary;
  };
}

export async function resolveMatchReducedPlayersData({
  match,
  players: initialPlayers,
  event = DEFAULT_FPL_EVENT,
  existingSquadsByEntryId,
  existingTeamCounts,
  existingPlayerBuckets,
  teamCountsSource,
  fplSquadEndpoints = DEFAULT_FPL_SQUAD_ENDPOINTS,
  playersEndpoints = resolveConfiguredPlayersEndpoints(),
  fetcher = typeof fetch === 'function' ? fetch : undefined,
  enablePreviewFallback = true,
}: ResolveMatchReducedPlayersOptions): Promise<ResolveMatchReducedPlayersResult> {
  let players = initialPlayers;
  if (players.length === 0 && fetcher) {
    const playersResult = await fetchPlayersData(playersEndpoints, fetcher);
    if (playersResult.players.length > 0) {
      players = playersResult.players;
    }
  }

  const homeMembers = getPlayersForTeam(players, match.homeTeam.name);
  const awayMembers = getPlayersForTeam(players, match.awayTeam.name);

  const uniqueEntries: string[] = [];
  const seenEntries = new Set<string>();
  for (const member of [...homeMembers, ...awayMembers]) {
    const entryId = isValidFplEntryId(member.playerId);
    if (entryId && !seenEntries.has(entryId)) {
      seenEntries.add(entryId);
      uniqueEntries.push(entryId);
    }
  }

  const squadsByEntryId = new Map<string, FplSquadData | null>();
  const missingEntries: string[] = [];

  for (const entryId of uniqueEntries) {
    const fromExistingRaw = existingSquadsByEntryId?.get(entryId);
    const fromExisting =
      fromExistingRaw && (fromExistingRaw.gameweek ?? fromExistingRaw.event) === event
        ? fromExistingRaw
        : undefined;
    const fromClientCache = fromExisting ?? getCachedFplSquadClient(entryId, event);
    if (fromClientCache) {
      squadsByEntryId.set(entryId, fromClientCache);
    } else {
      missingEntries.push(entryId);
    }
  }

  let resolvedRealSquadCount = squadsByEntryId.size;

  if (missingEntries.length > 0 && fetcher) {
    let cursor = 0;
    const workerCount = Math.min(6, missingEntries.length);
    await Promise.all(
      Array.from({ length: workerCount }, async () => {
        while (cursor < missingEntries.length) {
          const idx = cursor;
          cursor += 1;
          const entryId = missingEntries[idx];
          const res = await fetchFplSquadData(
            entryId,
            event,
            fplSquadEndpoints,
            fetcher,
            false,
            { players },
          );
          if (res.squad && (res.source === 'api' || res.source === 'direct')) {
            squadsByEntryId.set(entryId, res.squad);
            resolvedRealSquadCount += 1;
          }
        }
      }),
    );
  }

  const buildTeamBucketsAndCounts = (members: readonly PlayerItem[]) => {
    const liveMap = new Map<string, TeamPlayerBucketItem>();
    const upcomingMap = new Map<string, TeamPlayerBucketItem>();
    const memberCounts: FplSquadPlayCounts[] = [];
    let resolvedMembers = 0;
    let rawLiveSlots = 0;
    let rawUpcomingSlots = 0;

    for (let idx = 0; idx < members.length; idx += 1) {
      const entryId = isValidFplEntryId(members[idx].playerId);
      if (!entryId) {
        continue;
      }
      const squad = squadsByEntryId.get(entryId);
      if (!squad) {
        continue;
      }
      resolvedMembers += 1;

      const normalizedChip = (squad.activeChip ?? '').trim().toLowerCase();
      const isBenchBoost = normalizedChip === 'bboost' || normalizedChip === 'bb';
      const startingXI = Array.isArray(squad.startingXI)
        ? squad.startingXI.filter((p) => typeof p.position !== 'number' || p.position <= 11)
        : [];
      const bench = Array.isArray(squad.bench)
        ? squad.bench.filter((p) => typeof p.position !== 'number' || p.position > 11)
        : [];
      const pool = isBenchBoost ? [...startingXI, ...bench] : startingXI;
      for (const slot of pool) {
        const status = resolvePlayerFixtureBucketStatusClient(slot);
        if (status === 'live') {
          rawLiveSlots += 1;
        } else if (status === 'upcoming') {
          rawUpcomingSlots += 1;
        }
      }

      accumulateSquadPlayerBucketsClient(squad, 1, liveMap, upcomingMap);
      memberCounts.push(scaleSquadPlayCounts(computeSquadPlayCounts(squad), 1));
    }

    const { promotedWeight } = reconcileTeamPlayerBucketMapsClient(liveMap, upcomingMap);
    const counts = resolvedMembers > 0 ? sumSquadPlayCountsList(memberCounts) : null;
    if (counts && promotedWeight > 0) {
      counts.playing += promotedWeight;
      counts.remaining = Math.max(0, counts.remaining - promotedWeight);
    }

    return {
      resolvedMembers,
      rawSlots: { live: rawLiveSlots, upcoming: rawUpcomingSlots },
      buckets: {
        live: Array.from(liveMap.values()),
        upcoming: Array.from(upcomingMap.values()),
      },
      counts,
    };
  };

  let homeRes = buildTeamBucketsAndCounts(homeMembers);
  let awayRes = buildTeamBucketsAndCounts(awayMembers);

  const existingHomeCounts = getTeamCountsForTeam(existingTeamCounts, match.homeTeam.name);
  const existingAwayCounts = getTeamCountsForTeam(existingTeamCounts, match.awayTeam.name);
  const existingHomeBuckets = getTeamPlayerBucketsForTeam(existingPlayerBuckets, match.homeTeam.name);
  const existingAwayBuckets = getTeamPlayerBucketsForTeam(existingPlayerBuckets, match.awayTeam.name);

  const buildDebugSummary = (
    teamName: string,
    memberCount: number,
    resolvedMembers: number,
    rawSlots: { live: number; upcoming: number },
    buckets: TeamPlayerBuckets,
    counts: TeamPlayCounts | null,
    reducedSide: { live: ReducedPlayerEntry[]; upcoming: ReducedPlayerEntry[] },
  ): TeamReducedDebugSummary => {
    const liveWeight = buckets.live.reduce((acc, i) => acc + (Number.isFinite(i.count) ? i.count : 0), 0);
    const upcomingWeight = buckets.upcoming.reduce((acc, i) => acc + (Number.isFinite(i.count) ? i.count : 0), 0);
    const liveBadge = reducedSide.live.reduce((acc, i) => acc + (Number.isFinite(i.count) ? i.count : 0), 0);
    const upcomingBadge = reducedSide.upcoming.reduce((acc, i) => acc + (Number.isFinite(i.count) ? i.count : 0), 0);
    const liveKeys = new Set(buckets.live.map((i) => resolveBucketPlayerIdentityClient(i).key));
    const overlapKeys = buckets.upcoming
      .map((i) => resolveBucketPlayerIdentityClient(i).key)
      .filter((k) => Boolean(k) && liveKeys.has(k));
    const warnings: string[] = [];
    if (overlapKeys.length > 0) {
      warnings.push(`overlap=${overlapKeys.join(',')}`);
    }
    if (counts && (counts.playing !== liveWeight || counts.remaining !== upcomingWeight)) {
      warnings.push(
        `bucket(live=${liveWeight},upcoming=${upcomingWeight})!=counts(playing=${counts.playing},remaining=${counts.remaining})`,
      );
    }
    return {
      teamName,
      memberCount,
      resolvedMembers,
      rawSlots,
      weightedBuckets: { live: liveWeight, upcoming: upcomingWeight },
      teamCounts: counts,
      reducedBadges: { live: liveBadge, upcoming: upcomingBadge },
      overlapKeys,
      mismatchWarning: warnings.length > 0 ? warnings.join(' | ') : null,
    };
  };

  if (homeRes.resolvedMembers === 0 && awayRes.resolvedMembers === 0) {
    const canReuseServerBuckets =
      teamCountsSource === 'api' &&
      areTeamBucketsConsistentWithCounts(existingHomeBuckets, existingHomeCounts) &&
      areTeamBucketsConsistentWithCounts(existingAwayBuckets, existingAwayCounts);

    if (canReuseServerBuckets && existingHomeBuckets && existingAwayBuckets) {
      const comparison = computeReducedPlayersBetweenTeams(existingHomeBuckets, existingAwayBuckets);
      return {
        players,
        squadsByEntryId,
        homeBuckets: existingHomeBuckets,
        awayBuckets: existingAwayBuckets,
        homeCounts: existingHomeCounts,
        awayCounts: existingAwayCounts,
        comparison,
        resolvedRealSquadCount,
        debugSummary: {
          event,
          home: buildDebugSummary(
            match.homeTeam.name,
            homeMembers.length,
            0,
            { live: existingHomeBuckets.live.length, upcoming: existingHomeBuckets.upcoming.length },
            existingHomeBuckets,
            existingHomeCounts,
            comparison.home,
          ),
          away: buildDebugSummary(
            match.awayTeam.name,
            awayMembers.length,
            0,
            { live: existingAwayBuckets.live.length, upcoming: existingAwayBuckets.upcoming.length },
            existingAwayBuckets,
            existingAwayCounts,
            comparison.away,
          ),
        },
      };
    }

    if (enablePreviewFallback) {
      for (const entryId of uniqueEntries) {
        squadsByEntryId.set(entryId, buildPreviewFallbackSquad(entryId, event, { players }));
      }
      homeRes = buildTeamBucketsAndCounts(homeMembers);
      awayRes = buildTeamBucketsAndCounts(awayMembers);
    }
  }

  const comparison = computeReducedPlayersBetweenTeams(homeRes.buckets, awayRes.buckets);

  return {
    players,
    squadsByEntryId,
    homeBuckets: homeRes.buckets,
    awayBuckets: awayRes.buckets,
    homeCounts: homeRes.counts,
    awayCounts: awayRes.counts,
    comparison,
    resolvedRealSquadCount,
    debugSummary: {
      event,
      home: buildDebugSummary(
        match.homeTeam.name,
        homeMembers.length,
        homeRes.resolvedMembers,
        homeRes.rawSlots,
        homeRes.buckets,
        homeRes.counts,
        comparison.home,
      ),
      away: buildDebugSummary(
        match.awayTeam.name,
        awayMembers.length,
        awayRes.resolvedMembers,
        awayRes.rawSlots,
        awayRes.buckets,
        awayRes.counts,
        comparison.away,
      ),
    },
  };
}

export async function fetchTeamCountsData(
  players: readonly PlayerItem[],
  event: number | null | undefined = null,
  endpoints: readonly string[] = DEFAULT_TEAM_COUNTS_ENDPOINTS,
  fetcher: FetchLike | undefined = typeof fetch === 'function' ? fetch : undefined,
  enablePreviewFallback: boolean = true,
): Promise<TeamCountsFetchResult> {
  const updatedAt = new Date().toISOString();
  const explicitEvent = parseValidGameweekNumber(event);
  const fallbackEvent = explicitEvent ?? DEFAULT_FPL_EVENT;

  if (!fetcher) {
    return {
      event: fallbackEvent,
      gameweek: fallbackEvent,
      teams: {},
      playerBuckets: {},
      source: 'empty',
      updatedAt,
    };
  }

  for (const endpoint of endpoints) {
    try {
      const separator = endpoint.includes('?') ? '&' : '?';
      const url =
        explicitEvent !== null ? `${endpoint}${separator}event=${explicitEvent}` : endpoint;
      const response = await fetcher(url, {
        headers: { Accept: 'application/json' },
      });

      if (!response.ok) {
        continue;
      }

      const contentType = (response.headers?.get('content-type') ?? '').toLowerCase();
      if (contentType.includes('text/html')) {
        continue;
      }

      let payload: unknown = null;
      if (typeof response.text === 'function') {
        const rawText = (await response.text()).trim();
        if (!rawText || rawText.startsWith('<')) {
          continue;
        }
        payload = JSON.parse(rawText);
      } else if (typeof response.json === 'function') {
        payload = await response.json();
      }

      const normalized = normalizeTeamCountsResponse(payload);
      if (normalized) {
        const playerBuckets = normalizeTeamPlayerBucketsResponse(payload);
        const serverEvent = isRecord(payload)
          ? parseValidGameweekNumber(payload.gameweek ?? payload.event) ?? fallbackEvent
          : fallbackEvent;
        return {
          event: serverEvent,
          gameweek: serverEvent,
          teams: normalized,
          playerBuckets,
          source: 'api',
          updatedAt,
        };
      }
    } catch {
      // Try next endpoint or direct FPL fallback
    }
  }

  // Probe direct FPL bootstrap once before attempting per-manager picks
  const validEntries: string[] = [];
  const seenEntries = new Set<string>();
  for (const player of players) {
    const id = isValidFplEntryId(player.playerId);
    if (id && !seenEntries.has(id)) {
      seenEntries.add(id);
      validEntries.push(id);
    }
  }

  if (validEntries.length === 0) {
    return {
      event: fallbackEvent,
      gameweek: fallbackEvent,
      teams: {},
      playerBuckets: {},
      source: 'empty',
      updatedAt,
    };
  }

  let resolvedEvent = fallbackEvent;
  try {
    const bsCheck = await fetcher(`${FPL_API_BASE}/bootstrap-static/`, {
      headers: { Accept: 'application/json' },
    });
    if (bsCheck.ok) {
      if (explicitEvent === null) {
        try {
          const bsPayload =
            typeof bsCheck.text === 'function'
              ? JSON.parse(await bsCheck.text())
              : typeof bsCheck.json === 'function'
                ? await bsCheck.json()
                : null;
          resolvedEvent = resolveActiveGameweekFromBootstrapClient(bsPayload, fallbackEvent) ?? fallbackEvent;
        } catch {
          // Keep fallbackEvent
        }
      }
      const squadsByEntryId = new Map<string, FplSquadData | null>();
      let cursor = 0;
      const workerCount = Math.min(6, validEntries.length);
      await Promise.all(
        Array.from({ length: workerCount }, async () => {
          while (cursor < validEntries.length) {
            const idx = cursor;
            cursor += 1;
            const entryId = validEntries[idx];
            const res = await fetchFplSquadData(entryId, resolvedEvent, [], fetcher, false, {
              players,
            });
            squadsByEntryId.set(entryId, res.squad);
          }
        }),
      );
      const teams = aggregateTeamCountsFromSquads(players, squadsByEntryId);
      const playerBuckets = aggregateTeamPlayerBucketsFromSquads(players, squadsByEntryId);
      if (Object.keys(teams).length > 0) {
        return {
          event: resolvedEvent,
          gameweek: resolvedEvent,
          teams,
          playerBuckets,
          source: 'direct',
          updatedAt,
        };
      }
    }
  } catch {
    // Blocked by CORS or upstream failure
  }

  if (enablePreviewFallback) {
    const squadsByEntryId = new Map<string, FplSquadData | null>();
    for (const entryId of validEntries) {
      squadsByEntryId.set(entryId, buildPreviewFallbackSquad(entryId, resolvedEvent, { players }));
    }
    const teams = aggregateTeamCountsFromSquads(players, squadsByEntryId);
    const playerBuckets = aggregateTeamPlayerBucketsFromSquads(players, squadsByEntryId);
    return {
      event: resolvedEvent,
      gameweek: resolvedEvent,
      teams,
      playerBuckets,
      source: 'preview-fallback',
      updatedAt,
    };
  }

  return {
    event: resolvedEvent,
    gameweek: resolvedEvent,
    teams: {},
    playerBuckets: {},
    source: 'empty',
    updatedAt,
  };
}

const STANDINGS_GROUP_ORDER = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;

function parseStandingNumber(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  const cleaned =
    value !== null && value !== undefined ? String(value).trim().replace(/,/g, '.') : '';
  if (!cleaned || cleaned === '-') {
    return fallback;
  }
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function compareStandingGroups(a: string, b: string): number {
  const idxA = STANDINGS_GROUP_ORDER.indexOf(a as (typeof STANDINGS_GROUP_ORDER)[number]);
  const idxB = STANDINGS_GROUP_ORDER.indexOf(b as (typeof STANDINGS_GROUP_ORDER)[number]);
  if (idxA !== -1 && idxB !== -1) {
    return idxA - idxB;
  }
  if (idxA !== -1) {
    return -1;
  }
  if (idxB !== -1) {
    return 1;
  }
  return a.localeCompare(b);
}

export function parseStandingsWorkbookRows(rows: unknown[][]): StandingGroup[] {
  if (!Array.isArray(rows) || rows.length <= 1) {
    return [];
  }

  const headerRow = Array.isArray(rows[0]) ? rows[0] : [];
  const normalizedHeaders = headerRow.map((cell) =>
    cell !== null && cell !== undefined ? String(cell).trim().toLowerCase() : '',
  );
  const findCol = (names: readonly string[], fallback: number): number => {
    const idx = normalizedHeaders.findIndex((h) => names.includes(h));
    return idx >= 0 ? idx : fallback;
  };

  const cols = {
    groupe: findCol(['groupe', 'group'], 0),
    rank: findCol(['rank', 'pos', 'position'], 1),
    team: findCol(['team', 'club', 'name'], 2),
    points: findCol(['points', 'pts', 'point'], 3),
    total: findCol(['total', 'score', 'tot'], 4),
  };

  const groupsMap = new Map<string, StandingEntry[]>();

  for (let rowIndex = 1; rowIndex < rows.length; rowIndex += 1) {
    const row = Array.isArray(rows[rowIndex]) ? rows[rowIndex] : [];
    const rawGroup =
      row[cols.groupe] !== null && row[cols.groupe] !== undefined
        ? String(row[cols.groupe]).trim().toLowerCase()
        : '';
    const team =
      row[cols.team] !== null && row[cols.team] !== undefined
        ? String(row[cols.team]).trim()
        : '';

    if (!rawGroup || !team) {
      continue;
    }

    const rankRaw = parseStandingNumber(row[cols.rank], Number.NaN);
    const rank = Number.isFinite(rankRaw) && rankRaw > 0 ? Math.floor(rankRaw) : 99;
    const points = parseStandingNumber(row[cols.points], 0);
    const total = parseStandingNumber(row[cols.total], 0);

    const entry: StandingEntry = {
      groupe: rawGroup,
      rank,
      team,
      ...(hasKnownTeamLogo(team) ? { logoUrl: resolveTeamLogoUrl(team) } : {}),
      points,
      total,
    };

    const existing = groupsMap.get(rawGroup);
    if (existing) {
      existing.push(entry);
    } else {
      groupsMap.set(rawGroup, [entry]);
    }
  }

  return Array.from(groupsMap.entries())
    .sort(([a], [b]) => compareStandingGroups(a, b))
    .map(([groupe, entries]) => ({
      groupe,
      label: groupe.toUpperCase(),
      entries: entries.sort((a, b) => a.rank - b.rank),
    }));
}

export function normalizeStandingsResponse(
  raw: unknown,
): { groups: StandingGroup[]; hasSheet: boolean } | null {
  if (!isRecord(raw) || !Array.isArray(raw.groups)) {
    return null;
  }

  const hasSheet = typeof raw.hasSheet === 'boolean' ? raw.hasSheet : raw.groups.length > 0;
  const groupsMap = new Map<string, StandingEntry[]>();

  for (const rawGroup of raw.groups) {
    if (!isRecord(rawGroup) || !Array.isArray(rawGroup.entries)) {
      continue;
    }
    const groupKey =
      typeof rawGroup.groupe === 'string' && rawGroup.groupe.trim()
        ? rawGroup.groupe.trim().toLowerCase()
        : '';
    if (!groupKey) {
      continue;
    }

    for (const rawEntry of rawGroup.entries) {
      if (!isRecord(rawEntry)) {
        continue;
      }
      const team = typeof rawEntry.team === 'string' ? rawEntry.team.trim() : '';
      if (!team) {
        continue;
      }
      const entryGroup =
        typeof rawEntry.groupe === 'string' && rawEntry.groupe.trim()
          ? rawEntry.groupe.trim().toLowerCase()
          : groupKey;
      const rankRaw = parseStandingNumber(rawEntry.rank, Number.NaN);
      const rank = Number.isFinite(rankRaw) && rankRaw > 0 ? Math.floor(rankRaw) : 99;
      const points = parseStandingNumber(rawEntry.points, 0);
      const total = parseStandingNumber(rawEntry.total, 0);
      const logoUrl =
        typeof rawEntry.logoUrl === 'string' && rawEntry.logoUrl.trim()
          ? rawEntry.logoUrl.trim()
          : hasKnownTeamLogo(team)
            ? resolveTeamLogoUrl(team)
            : undefined;

      const entry: StandingEntry = {
        groupe: entryGroup,
        rank,
        team,
        ...(logoUrl ? { logoUrl } : {}),
        points,
        total,
      };

      const list = groupsMap.get(entryGroup);
      if (list) {
        list.push(entry);
      } else {
        groupsMap.set(entryGroup, [entry]);
      }
    }
  }

  const groups: StandingGroup[] = Array.from(groupsMap.entries())
    .sort(([a], [b]) => compareStandingGroups(a, b))
    .map(([groupe, entries]) => ({
      groupe,
      label: groupe.toUpperCase(),
      entries: entries.sort((a, b) => a.rank - b.rank),
    }));

  return { groups, hasSheet };
}

export async function fetchOneDriveStandingsDirect(
  excelUrls: readonly string[] = DEFAULT_ONEDRIVE_DOWNLOAD_URLS,
  fetcher: FetchLike | undefined = typeof fetch === 'function' ? fetch : undefined,
): Promise<{ groups: StandingGroup[]; hasSheet: boolean } | null> {
  if (!fetcher) {
    return null;
  }

  for (const url of excelUrls) {
    try {
      const response = await fetcher(url, { cache: 'no-store' });
      if (!response.ok || typeof response.arrayBuffer !== 'function') {
        continue;
      }

      const contentType = (response.headers?.get('content-type') ?? '').toLowerCase();
      if (contentType.includes('text/html')) {
        continue;
      }

      const buffer = await response.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      if (!hasPkZipSignature(bytes)) {
        continue;
      }

      const XLSX = await import('xlsx');
      const workbook = XLSX.read(bytes, { type: 'array' });
      const matchedSheet = workbook.SheetNames.find(
        (name) => name.trim().toLowerCase() === STANDINGS_SHEET_NAME.toLowerCase(),
      );
      if (!matchedSheet) {
        return { groups: [], hasSheet: false };
      }

      const sheet = workbook.Sheets[matchedSheet];
      const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: null });
      return { groups: parseStandingsWorkbookRows(rows), hasSheet: true };
    } catch {
      // Try next URL or degrade gracefully
    }
  }

  return null;
}

export async function fetchStandingsData(
  endpoints: readonly string[] = DEFAULT_STANDINGS_ENDPOINTS,
  fetcher: FetchLike | undefined = typeof fetch === 'function' ? fetch : undefined,
  excelFallbackUrls: readonly string[] = DEFAULT_ONEDRIVE_DOWNLOAD_URLS,
): Promise<StandingsFetchResult> {
  const updatedAt = new Date().toISOString();

  if (!fetcher) {
    return { groups: [], hasSheet: false, source: 'empty', updatedAt };
  }

  for (const endpoint of endpoints) {
    try {
      const response = await fetcher(endpoint, {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      });

      if (!response.ok) {
        continue;
      }

      const contentType = (response.headers?.get('content-type') ?? '').toLowerCase();
      if (contentType.includes('text/html')) {
        continue;
      }

      let payload: unknown;
      if (typeof response.text === 'function') {
        const rawText = (await response.text()).trim();
        if (!rawText || rawText.startsWith('<')) {
          continue;
        }
        payload = JSON.parse(rawText);
      } else if (typeof response.json === 'function') {
        payload = await response.json();
      } else {
        continue;
      }

      const normalized = normalizeStandingsResponse(payload);
      if (normalized) {
        return {
          groups: normalized.groups,
          hasSheet: normalized.hasSheet,
          source: normalized.hasSheet ? 'api' : 'empty',
          updatedAt,
        };
      }
    } catch {
      // Try next configured endpoint
    }
  }

  if (excelFallbackUrls.length > 0) {
    const direct = await fetchOneDriveStandingsDirect(excelFallbackUrls, fetcher);
    if (direct) {
      return {
        groups: direct.groups,
        hasSheet: direct.hasSheet,
        source: direct.hasSheet ? 'api' : 'empty',
        updatedAt,
      };
    }
  }

  return { groups: [], hasSheet: false, source: 'error', updatedAt };
}

function normalizeTeamOfWeekPlayerList(
  rawList: unknown,
  fallbackLabel: 'GKP' | 'DEF' | 'MID' | 'FWD',
): TeamOfWeekPlayer[] {
  if (!Array.isArray(rawList)) {
    return [];
  }

  const normalized: TeamOfWeekPlayer[] = [];
  for (const item of rawList) {
    if (!isRecord(item)) {
      continue;
    }
    const elementId =
      typeof item.elementId === 'number' && Number.isFinite(item.elementId)
        ? item.elementId
        : 0;
    const webName = typeof item.webName === 'string' ? item.webName.trim() : '';
    if (!elementId || !webName) {
      continue;
    }
    const code = typeof item.code === 'number' && Number.isFinite(item.code) ? item.code : null;
    const teamCode =
      typeof item.teamCode === 'number' && Number.isFinite(item.teamCode)
        ? item.teamCode
        : null;
    const photoUrl = typeof item.photoUrl === 'string' ? item.photoUrl.trim() : '';
    const photoUrls = Array.isArray(item.photoUrls)
      ? item.photoUrls.filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
      : photoUrl
        ? [photoUrl]
        : [];
    const points =
      typeof item.points === 'number' && Number.isFinite(item.points) ? item.points : 0;
    const minutes =
      typeof item.minutes === 'number' && Number.isFinite(item.minutes)
        ? item.minutes
        : undefined;

    normalized.push({
      elementId,
      code,
      webName,
      firstName: typeof item.firstName === 'string' ? item.firstName.trim() : undefined,
      secondName: typeof item.secondName === 'string' ? item.secondName.trim() : undefined,
      fullName: typeof item.fullName === 'string' ? item.fullName.trim() : undefined,
      elementType:
        typeof item.elementType === 'number' && Number.isFinite(item.elementType)
          ? item.elementType
          : fallbackLabel === 'GKP'
            ? 1
            : fallbackLabel === 'DEF'
              ? 2
              : fallbackLabel === 'MID'
                ? 3
                : 4,
      positionLabel: fallbackLabel,
      teamId:
        typeof item.teamId === 'number' && Number.isFinite(item.teamId) ? item.teamId : null,
      teamShortName: typeof item.teamShortName === 'string' ? item.teamShortName.trim() : '',
      teamName: typeof item.teamName === 'string' ? item.teamName.trim() : undefined,
      teamCode,
      photoUrl,
      photoUrls,
      ...(minutes !== undefined ? { minutes } : {}),
      points,
    });
  }

  return normalized;
}

export function normalizeTeamOfWeekResponse(
  raw: unknown,
  fallbackGameweek: number = DEFAULT_FPL_EVENT,
): TeamOfWeekFetchResult | null {
  if (!isRecord(raw) || !isRecord(raw.visibility)) {
    return null;
  }

  const vis = raw.visibility;
  const teamOfWeekEnabled = vis.teamOfWeekEnabled === true;
  const playerOfWeekEnabled = vis.playerOfWeekEnabled === true;
  const isVisible = vis.isVisible === true && teamOfWeekEnabled && playerOfWeekEnabled;
  const gameweek = parseValidGameweekNumber(raw.gameweek ?? raw.event) ?? fallbackGameweek;

  const rawPlayers = isRecord(raw.players) ? raw.players : {};
  const players: TeamOfWeekFormation = {
    gkp: isVisible ? normalizeTeamOfWeekPlayerList(rawPlayers.gkp, 'GKP').slice(0, 1) : [],
    def: isVisible ? normalizeTeamOfWeekPlayerList(rawPlayers.def, 'DEF').slice(0, 4) : [],
    mid: isVisible ? normalizeTeamOfWeekPlayerList(rawPlayers.mid, 'MID').slice(0, 3) : [],
    fwd: isVisible ? normalizeTeamOfWeekPlayerList(rawPlayers.fwd, 'FWD').slice(0, 3) : [],
  };

  const totalPoints =
    isVisible && typeof raw.totalPoints === 'number' && Number.isFinite(raw.totalPoints)
      ? raw.totalPoints
      : [...players.gkp, ...players.def, ...players.mid, ...players.fwd].reduce(
          (sum, p) => sum + p.points,
          0,
        );

  const sourceRaw = typeof raw.source === 'string' ? raw.source : '';
  const source: TeamOfWeekFetchResult['source'] =
    sourceRaw === 'excel' ||
    sourceRaw === 'fpl' ||
    sourceRaw === 'gated' ||
    sourceRaw === 'unavailable'
      ? sourceRaw
      : isVisible
        ? 'excel'
        : 'gated';

  return {
    gameweek,
    event: gameweek,
    formation: '4-3-3',
    visibility: {
      hasSheet: vis.hasSheet === true,
      teamOfWeekEnabled,
      playerOfWeekEnabled,
      isVisible,
    },
    players,
    totalPoints,
    source,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
  };
}

export async function fetchTeamOfWeekData(
  targetEvent?: number | null,
  endpoints: readonly string[] = DEFAULT_TEAM_OF_WEEK_ENDPOINTS,
  fetcher: FetchLike = fetch,
): Promise<TeamOfWeekFetchResult> {
  const validEvent = parseValidGameweekNumber(targetEvent);
  const fallbackGw = validEvent ?? DEFAULT_FPL_EVENT;
  const query = validEvent ? `?event=${validEvent}` : '';

  for (const endpoint of endpoints) {
    try {
      const response = await fetcher(`${endpoint}${query}`, {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      });

      if (!response.ok) {
        continue;
      }

      const contentType = (response.headers?.get('content-type') ?? '').toLowerCase();
      if (contentType.includes('text/html')) {
        continue;
      }

      let payload: unknown;
      if (typeof response.text === 'function') {
        const rawText = (await response.text()).trim();
        if (!rawText || rawText.startsWith('<')) {
          continue;
        }
        payload = JSON.parse(rawText);
      } else if (typeof response.json === 'function') {
        payload = await response.json();
      } else {
        continue;
      }

      const normalized = normalizeTeamOfWeekResponse(payload, fallbackGw);
      if (normalized) {
        return normalized;
      }
    } catch {
      // Try next configured endpoint
    }
  }

  return {
    gameweek: fallbackGw,
    event: fallbackGw,
    formation: '4-3-3',
    visibility: {
      hasSheet: false,
      teamOfWeekEnabled: false,
      playerOfWeekEnabled: false,
      isVisible: false,
    },
    players: { gkp: [], def: [], mid: [], fwd: [] },
    totalPoints: 0,
    source: 'error',
    updatedAt: new Date().toISOString(),
  };
}


