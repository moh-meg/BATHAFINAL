import { createTimedCache } from './oneDrive.js';

export const DEFAULT_FPL_EVENT = 15;
export const FPL_SQUAD_CACHE_TTL_MS = 90_000;
export const FPL_BOOTSTRAP_CACHE_TTL_MS = 10 * 60 * 1000;
export const FPL_SQUAD_CACHE_CONTROL =
  'public, max-age=60, s-maxage=300, stale-while-revalidate=60';

const FPL_API_ORIGIN = 'https://fantasy.premierleague.com';

const FPL_REQUEST_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'application/json, text/plain, */*',
  'Accept-Language': 'en-US,en;q=0.9',
  Referer: 'https://fantasy.premierleague.com/',
};

const POSITION_MAP = {
  1: 'GK',
  2: 'DEF',
  3: 'MID',
  4: 'FWD',
};

export function validateEntryId(rawEntryId) {
  if (rawEntryId === null || rawEntryId === undefined) {
    return null;
  }
  const cleaned = String(rawEntryId).trim();
  if (!/^\d{1,12}$/.test(cleaned)) {
    return null;
  }
  const numeric = Number(cleaned);
  if (!Number.isSafeInteger(numeric) || numeric <= 0) {
    return null;
  }
  return cleaned;
}

export function isAutoEventRequest(rawEventId) {
  if (rawEventId === null || rawEventId === undefined) {
    return true;
  }
  const cleaned = String(rawEventId).trim().toLowerCase();
  return cleaned === '' || cleaned === 'auto';
}

export function validateEventId(rawEventId, fallback = DEFAULT_FPL_EVENT) {
  if (rawEventId === null || rawEventId === undefined || String(rawEventId).trim() === '') {
    return fallback;
  }
  const cleaned = String(rawEventId).trim();
  if (!/^\d{1,2}$/.test(cleaned)) {
    return null;
  }
  const numeric = Number(cleaned);
  if (!Number.isInteger(numeric) || numeric < 1 || numeric > 38) {
    return null;
  }
  return numeric;
}

function parseValidEventIdNumber(value) {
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

/**
 * Determines the active FPL gameweek from a `bootstrap-static` payload.
 * Priority:
 * 1. Event where `is_current === true`
 * 2. First event where `is_next === true`
 * 3. Highest event `id` where `data_checked === true`
 * 4. `fallback` (default: `DEFAULT_FPL_EVENT`)
 *
 * @param {any} bootstrapPayload
 * @param {number | null} [fallback]
 * @returns {number | null}
 */
export function resolveActiveGameweekFromBootstrap(
  bootstrapPayload,
  fallback = DEFAULT_FPL_EVENT,
) {
  const events = Array.isArray(bootstrapPayload?.events) ? bootstrapPayload.events : [];
  if (events.length === 0) {
    return fallback;
  }

  for (const ev of events) {
    if (ev && ev.is_current === true) {
      const id = parseValidEventIdNumber(ev.id);
      if (id !== null) {
        return id;
      }
    }
  }

  for (const ev of events) {
    if (ev && ev.is_next === true) {
      const id = parseValidEventIdNumber(ev.id);
      if (id !== null) {
        return id;
      }
    }
  }

  let highestChecked = null;
  for (const ev of events) {
    if (ev && ev.data_checked === true) {
      const id = parseValidEventIdNumber(ev.id);
      if (id !== null && (highestChecked === null || id > highestChecked)) {
        highestChecked = id;
      }
    }
  }

  if (highestChecked !== null) {
    return highestChecked;
  }

  return fallback;
}

export function mapElementTypeToPosition(elementType) {
  return POSITION_MAP[elementType] || 'MID';
}

function extractPhotoNumericId(value) {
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

/**
 * @param {{
 *   code?: string | number | null,
 *   photoCode?: string | number | null,
 *   name?: string | null,
 *   webName?: string | null,
 *   firstName?: string | null,
 *   secondName?: string | null,
 *   team?: string | null,
 *   teamCode?: string | number | null,
 * }} params
 * @returns {string}
 */
export function buildPlayerPhotoProxyUrl({
  code = null,
  photoCode = null,
  name = '',
  webName = '',
  firstName = '',
  secondName = '',
  team = '',
  teamCode = null,
} = {}) {
  const parts = [];
  if (code) {
    parts.push(`code=${encodeURIComponent(String(code))}`);
  }
  if (photoCode) {
    parts.push(`photoCode=${encodeURIComponent(String(photoCode))}`);
  }
  if (name) {
    parts.push(`name=${encodeURIComponent(name)}`);
  }
  if (webName) {
    parts.push(`webName=${encodeURIComponent(webName)}`);
  }
  if (firstName) {
    parts.push(`firstName=${encodeURIComponent(firstName)}`);
  }
  if (secondName) {
    parts.push(`secondName=${encodeURIComponent(secondName)}`);
  }
  if (team) {
    parts.push(`team=${encodeURIComponent(team)}`);
  }
  if (teamCode !== null && teamCode !== undefined && String(teamCode).trim() !== '') {
    parts.push(`teamCode=${encodeURIComponent(String(teamCode))}`);
  }
  return parts.length > 0 ? `/.netlify/functions/player-photo?${parts.join('&')}` : '';
}

const FPL_PHOTO_BASE_250 =
  'https://resources.premierleague.com/premierleague/photos/players/250x250';

function normalizeCustomPlayerStem(raw) {
  return String(raw || '')
    .replace(/[øØ]/g, (ch) => (ch === 'Ø' ? 'O' : 'o'))
    .replace(/[łŁ]/g, (ch) => (ch === 'Ł' ? 'L' : 'l'))
    .replace(/[đĐðÐ]/g, (ch) => (ch === 'Đ' || ch === 'Ð' ? 'D' : 'd'))
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/**
 * Prioritizes local `/custom-players/` variants (exact, case-insensitive, and
 * accent-normalized web_name across .png, .jpg, .jpeg, .webp) FIRST before
 * falling back to direct Premier League 250x250 CDN URLs and the unified
 * server photo pipeline (`/.netlify/functions/player-photo`).
 *
 * @param {string | number | null | undefined} code
 * @param {string | null | undefined} [photo]
 * @param {{
 *   fullName?: string | null,
 *   webName?: string | null,
 *   firstName?: string | null,
 *   secondName?: string | null,
 *   teamName?: string | null,
 *   teamCode?: number | string | null,
 * } | string | number | null | undefined} [meta]
 * @returns {string[]}
 */
export function buildPlayerPhotoCandidates(code, photo, meta = null) {
  const codeId = extractPhotoNumericId(code);
  const photoId = extractPhotoNumericId(photo);
  const options = meta && typeof meta === 'object' ? meta : {};
  const firstName = typeof options.firstName === 'string' ? options.firstName.trim() : '';
  const secondName = typeof options.secondName === 'string' ? options.secondName.trim() : '';
  const webName = typeof options.webName === 'string' ? options.webName.trim() : '';
  const fullName =
    (typeof options.fullName === 'string' ? options.fullName.trim() : '') ||
    [firstName, secondName].filter(Boolean).join(' ');
  const teamName = typeof options.teamName === 'string' ? options.teamName.trim() : '';
  const teamCode = extractPhotoNumericId(options.teamCode);

  const orderedCdnIds = [];
  if (codeId) {
    orderedCdnIds.push(codeId);
  }
  if (photoId && !orderedCdnIds.includes(photoId)) {
    orderedCdnIds.push(photoId);
  }

  const candidates = [];
  const pushUnique = (url) => {
    if (url && !candidates.includes(url)) {
      candidates.push(url);
    }
  };

  // 1. Local /custom-players/ folder FIRST (.png only)
  const primaryName = (webName || fullName).replace(/[\\/]/g, '').trim();
  if (primaryName) {
    const stems = [];
    const pushStem = (stem) => {
      const cleaned = stem.trim();
      if (cleaned && !stems.includes(cleaned)) {
        stems.push(cleaned);
      }
    };
    pushStem(primaryName);
    pushStem(primaryName.toLowerCase());
    const normalized = normalizeCustomPlayerStem(primaryName);
    pushStem(normalized);
    pushStem(normalized.toLowerCase());

    for (const stem of stems) {
      pushUnique(`/custom-players/${encodeURIComponent(stem)}.png`);
    }
  }

  // 2. Direct Premier League CDN fallback
  for (const id of orderedCdnIds) {
    pushUnique(`${FPL_PHOTO_BASE_250}/p${id}.png`);
  }

  // 3. Unified server fallback proxy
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

/**
 * @param {string | number | null | undefined} code
 * @param {string | null | undefined} [photo]
 * @param {{
 *   fullName?: string | null,
 *   webName?: string | null,
 *   firstName?: string | null,
 *   secondName?: string | null,
 *   teamName?: string | null,
 *   teamCode?: number | string | null,
 * } | string | number | null | undefined} [meta]
 * @returns {string}
 */
export function resolvePlayerPhotoUrl(code, photo, meta = null) {
  const candidates = buildPlayerPhotoCandidates(code, photo, meta);
  return candidates[0] || '';
}

export function buildBootstrapMaps(bootstrapPayload) {
  const elementsById = new Map();
  const teamsById = new Map();
  const teamNamesById = new Map();
  const teamCodesById = new Map();

  const teams = Array.isArray(bootstrapPayload?.teams) ? bootstrapPayload.teams : [];
  for (const team of teams) {
    if (team && typeof team.id === 'number') {
      const shortLabel =
        typeof team.short_name === 'string' && team.short_name.trim()
          ? team.short_name.trim()
          : typeof team.name === 'string'
            ? team.name.trim()
            : '';
      const fullLabel =
        typeof team.name === 'string' && team.name.trim()
          ? team.name.trim()
          : shortLabel;
      const teamCodeNum =
        typeof team.code === 'number' && Number.isFinite(team.code) ? team.code : null;
      teamsById.set(team.id, shortLabel);
      teamNamesById.set(team.id, fullLabel);
      if (teamCodeNum !== null) {
        teamCodesById.set(team.id, teamCodeNum);
      }
    }
  }

  const elements = Array.isArray(bootstrapPayload?.elements) ? bootstrapPayload.elements : [];
  for (const el of elements) {
    if (!el || typeof el.id !== 'number') {
      continue;
    }
    const rawPhoto = typeof el.photo === 'string' ? el.photo : '';
    const cleanCodeStr = extractPhotoNumericId(el.code) || extractPhotoNumericId(rawPhoto);
    const codeNum = cleanCodeStr ? Number(cleanCodeStr) : null;
    const webName =
      typeof el.web_name === 'string' && el.web_name.trim()
        ? el.web_name.trim()
        : `#${el.id}`;
    const firstName = typeof el.first_name === 'string' ? el.first_name.trim() : '';
    const secondName = typeof el.second_name === 'string' ? el.second_name.trim() : '';
    const fullName = [firstName, secondName].filter(Boolean).join(' ') || webName;
    const teamId =
      typeof el.team === 'number' && Number.isFinite(el.team) ? el.team : null;
    const teamShortName = teamId !== null ? teamsById.get(teamId) || '' : '';
    const teamName = teamId !== null ? teamNamesById.get(teamId) || teamShortName : '';
    const teamCode =
      typeof el.team_code === 'number' && Number.isFinite(el.team_code)
        ? el.team_code
        : teamId !== null
          ? teamCodesById.get(teamId) ?? null
          : null;
    const photoUrls = buildPlayerPhotoCandidates(el.code, rawPhoto, {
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
      elementType: typeof el.element_type === 'number' ? el.element_type : 3,
      positionLabel: mapElementTypeToPosition(el.element_type),
      teamId,
      teamShortName,
      teamName,
      teamCode,
      photoUrl: photoUrls[0] || '',
      photoUrls,
    });
  }

  const currentEvent = resolveActiveGameweekFromBootstrap(bootstrapPayload, null);

  return { elementsById, teamsById, teamNamesById, teamCodesById, currentEvent };
}

export function buildLiveStatsMap(livePayload) {
  const statsById = new Map();
  const rawElements = livePayload?.elements ?? livePayload;

  const extractStats = (item) => {
    const rawPoints = item.stats?.total_points;
    const rawMinutes = item.stats?.minutes;
    const points = typeof rawPoints === 'number' && Number.isFinite(rawPoints) ? rawPoints : 0;
    const minutes = typeof rawMinutes === 'number' && Number.isFinite(rawMinutes) ? rawMinutes : 0;
    return { points, minutes };
  };

  if (Array.isArray(rawElements)) {
    for (const item of rawElements) {
      if (!item || typeof item !== 'object') {
        continue;
      }
      const id = Number(item.id);
      if (Number.isFinite(id)) {
        statsById.set(id, extractStats(item));
      }
    }
    return statsById;
  }

  if (rawElements && typeof rawElements === 'object') {
    for (const [key, item] of Object.entries(rawElements)) {
      if (!item || typeof item !== 'object') {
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

export function buildLivePointsMap(livePayload) {
  const pointsById = new Map();
  for (const [id, stats] of buildLiveStatsMap(livePayload).entries()) {
    pointsById.set(id, stats.points);
  }
  return pointsById;
}

export function hasFixtureStarted(fixture, nowMs = Date.now()) {
  if (!fixture || typeof fixture !== 'object') {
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

export function hasFixtureFinished(fixture) {
  if (!fixture || typeof fixture !== 'object') {
    return false;
  }
  return Boolean(fixture.finished === true || fixture.finished_provisional === true);
}

/**
 * Builds a map of FPL `teamId -> { started, finished, fixtureStatus, opponentDisplay, opponentShortName, opponentTeamCode }`
 * for a gameweek's fixtures. Returns `null` when fixture payload is unavailable.
 *
 * @param {any} fixturesPayload
 * @param {Map<number, string> | null | undefined} teamsById
 * @param {number} [nowMs]
 * @param {Map<number, number> | null | undefined} [teamCodesById]
 * @returns {Map<number, {
 *   started: boolean,
 *   finished: boolean,
 *   fixtureStatus: 'finished' | 'live' | 'upcoming',
 *   opponentDisplay: string,
 *   opponentShortName: string | null,
 *   opponentTeamCode: number | null,
 * }> | null}
 */
export function buildTeamFixtureLookup(
  fixturesPayload,
  teamsById,
  nowMs = Date.now(),
  teamCodesById = null,
) {
  if (!Array.isArray(fixturesPayload)) {
    return null;
  }

  const byTeam = new Map();
  const pushTeamEntry = (teamId, started, finished, label, oppShort, oppCode) => {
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

  for (const fixture of fixturesPayload) {
    if (!fixture || typeof fixture !== 'object') {
      continue;
    }
    const teamH = Number(fixture.team_h);
    const teamA = Number(fixture.team_a);
    if (!Number.isFinite(teamH) || !Number.isFinite(teamA)) {
      continue;
    }
    const finished = hasFixtureFinished(fixture);
    const started = finished || hasFixtureStarted(fixture, nowMs);
    const homeShort =
      (teamsById instanceof Map ? teamsById.get(teamH) : '') || `#${teamH}`;
    const awayShort =
      (teamsById instanceof Map ? teamsById.get(teamA) : '') || `#${teamA}`;
    const homeCode = teamCodesById instanceof Map ? teamCodesById.get(teamH) ?? null : null;
    const awayCode = teamCodesById instanceof Map ? teamCodesById.get(teamA) ?? null : null;

    pushTeamEntry(teamH, started, finished, `${awayShort} (H)`, awayShort, awayCode);
    pushTeamEntry(teamA, started, finished, `${homeShort} (A)`, homeShort, homeCode);
  }

  const result = new Map();
  for (const [teamId, entry] of byTeam.entries()) {
    const fixtureStatus = entry.finished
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

/**
 * @param {{
 *   entryId: string | number,
 *   event?: number,
 *   picksPayload: any,
 *   bootstrapMaps: any,
 *   livePointsMap?: Map<number, number> | null,
 *   liveStatsMap?: Map<number, { points: number, minutes: number }> | null,
 *   teamFixtureLookup?: Map<number, {
 *     started: boolean,
 *     finished?: boolean,
 *     fixtureStatus?: 'finished' | 'live' | 'upcoming',
 *     opponentDisplay: string,
 *     opponentShortName?: string | null,
 *     opponentTeamCode?: number | null,
 *   }> | null,
 *   excelEventPoints?: number | null,
 * }} params
 */
export function assembleFplSquad({
  entryId,
  event = DEFAULT_FPL_EVENT,
  picksPayload,
  bootstrapMaps,
  livePointsMap = null,
  liveStatsMap = null,
  teamFixtureLookup = null,
  excelEventPoints = null,
}) {
  const rawPicks = Array.isArray(picksPayload?.picks) ? picksPayload.picks : [];
  const mappedPlayers = rawPicks
    .map((pick) => {
      const elementId = Number(pick?.element);
      const position = Number(pick?.position);
      const element = bootstrapMaps?.elementsById?.get(elementId);
      const multiplier =
        typeof pick?.multiplier === 'number' && Number.isFinite(pick.multiplier)
          ? pick.multiplier
          : 1;

      const elementType =
        element?.elementType ??
        (typeof pick?.element_type === 'number' && Number.isFinite(pick.element_type)
          ? pick.element_type
          : 3);

      const liveStat =
        liveStatsMap instanceof Map && liveStatsMap.has(elementId)
          ? liveStatsMap.get(elementId)
          : null;
      const rawPoints = liveStat
        ? liveStat.points
        : livePointsMap instanceof Map && livePointsMap.has(elementId)
          ? livePointsMap.get(elementId) ?? 0
          : 0;
      const minutes = liveStat ? liveStat.minutes : 0;
      const isStarter = Number.isFinite(position) && position >= 1 && position <= 11;
      const points = isStarter ? rawPoints * multiplier : rawPoints;
      const webName = element?.webName ?? (Number.isFinite(elementId) ? `Player #${elementId}` : 'Player');
      const firstName = element?.firstName ?? '';
      const secondName = element?.secondName ?? '';
      const fullName = element?.fullName ?? webName;
      const teamId = typeof element?.teamId === 'number' ? element.teamId : null;
      const teamShortName = element?.teamShortName ?? '';
      const teamName = element?.teamName ?? teamShortName;
      const teamCode = element?.teamCode ?? null;
      const photoUrls = Array.isArray(element?.photoUrls)
        ? element.photoUrls
        : element?.photoUrl
          ? [element.photoUrl]
          : [];

      let hasStarted = true;
      let fixtureStatus = 'finished';
      let opponentDisplay = null;
      let opponentShortName = null;
      let opponentTeamCode = null;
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
        code: element?.code ?? null,
        webName,
        web_name: webName,
        firstName,
        first_name: firstName,
        secondName,
        second_name: secondName,
        fullName,
        elementType,
        positionLabel: element?.positionLabel ?? mapElementTypeToPosition(elementType),
        teamId,
        teamShortName,
        teamName,
        teamCode,
        team_code: teamCode,
        photoUrl: photoUrls[0] ?? '',
        photoUrls,
        position: Number.isFinite(position) ? position : 99,
        multiplier,
        isCaptain: Boolean(pick?.is_captain),
        isViceCaptain: Boolean(pick?.is_vice_captain),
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

  const startingXI = mappedPlayers.filter((player) => player.position >= 1 && player.position <= 11);
  const bench = mappedPlayers.filter((player) => player.position >= 12);

  const entryHistory =
    picksPayload && typeof picksPayload.entry_history === 'object' && picksPayload.entry_history !== null
      ? picksPayload.entry_history
      : null;

  const resolvedEventPoints =
    typeof excelEventPoints === 'number' && Number.isFinite(excelEventPoints)
      ? excelEventPoints
      : 0;

  return {
    entryId: String(entryId),
    event,
    activeChip: typeof picksPayload?.active_chip === 'string' ? picksPayload.active_chip : null,
    eventPoints: resolvedEventPoints,
    totalPoints:
      entryHistory &&
      typeof entryHistory.total_points === 'number' &&
      Number.isFinite(entryHistory.total_points)
        ? entryHistory.total_points
        : null,
    pointsOnBench:
      entryHistory &&
      typeof entryHistory.points_on_bench === 'number' &&
      Number.isFinite(entryHistory.points_on_bench)
        ? entryHistory.points_on_bench
        : null,
    rank:
      entryHistory && typeof entryHistory.rank === 'number' && Number.isFinite(entryHistory.rank)
        ? entryHistory.rank
        : null,
    startingXI,
    bench,
    updatedAt: new Date().toISOString(),
  };
}

export class FplUpstreamError extends Error {
  constructor(statusCode, errorCode, message) {
    super(message);
    this.statusCode = statusCode;
    this.errorCode = errorCode;
  }
}

const bootstrapCache = createTimedCache(FPL_BOOTSTRAP_CACHE_TTL_MS);
const liveCaches = new Map();
const liveStatsCaches = new Map();
const fixtureCaches = new Map();
const squadCaches = new Map();

export function resetFplCachesForTests() {
  bootstrapCache.reset();
  liveCaches.clear();
  liveStatsCaches.clear();
  fixtureCaches.clear();
  squadCaches.clear();
}

export async function fetchBootstrapMapsWithCache(
  nowMs = Date.now(),
  fetcher = fetch,
) {
  const { payload } = await bootstrapCache.get(nowMs, async () => {
    const response = await fetcher(`${FPL_API_ORIGIN}/api/bootstrap-static/`, {
      headers: FPL_REQUEST_HEADERS,
    });

    if (!response.ok) {
      throw new FplUpstreamError(
        502,
        'UPSTREAM_UNAVAILABLE',
        `FPL bootstrap-static returned HTTP ${response.status}`,
      );
    }

    const json = await response.json();
    return buildBootstrapMaps(json);
  });

  return payload;
}

/**
 * Resolves the active FPL gameweek using the cached `bootstrap-static` response
 * (10-minute TTL). Falls back safely to `DEFAULT_FPL_EVENT` when upstream is unavailable.
 *
 * @param {number} [nowMs]
 * @param {typeof fetch} [fetcher]
 * @returns {Promise<{ gameweek: number, event: number, source: 'fpl' | 'fallback', updatedAt: string }>}
 */
export async function resolveCurrentFplEventWithCache(
  nowMs = Date.now(),
  fetcher = fetch,
) {
  try {
    const bootstrapMaps = await fetchBootstrapMapsWithCache(nowMs, fetcher);
    const detected = parseValidEventIdNumber(bootstrapMaps?.currentEvent);
    if (detected !== null) {
      return {
        gameweek: detected,
        event: detected,
        source: 'fpl',
        updatedAt: new Date(nowMs).toISOString(),
      };
    }
  } catch {
    // Fall through to safe fallback when FPL bootstrap-static is unreachable
  }

  return {
    gameweek: DEFAULT_FPL_EVENT,
    event: DEFAULT_FPL_EVENT,
    source: 'fallback',
    updatedAt: new Date(nowMs).toISOString(),
  };
}

export async function fetchEventLiveStatsWithCache(
  event = DEFAULT_FPL_EVENT,
  nowMs = Date.now(),
  fetcher = fetch,
) {
  const validEvent = validateEventId(event);
  if (!validEvent) {
    return new Map();
  }

  let eventCache = liveStatsCaches.get(validEvent);
  if (!eventCache) {
    eventCache = createTimedCache(FPL_SQUAD_CACHE_TTL_MS);
    liveStatsCaches.set(validEvent, eventCache);
  }

  try {
    const { payload } = await eventCache.get(nowMs, async () => {
      const response = await fetcher(`${FPL_API_ORIGIN}/api/event/${validEvent}/live/`, {
        headers: FPL_REQUEST_HEADERS,
      });

      if (!response.ok) {
        throw new FplUpstreamError(
          502,
          'UPSTREAM_UNAVAILABLE',
          `FPL event live returned HTTP ${response.status}`,
        );
      }

      const json = await response.json();
      return buildLiveStatsMap(json);
    });

    return payload;
  } catch {
    return new Map();
  }
}

export async function fetchEventLivePointsWithCache(
  event = DEFAULT_FPL_EVENT,
  nowMs = Date.now(),
  fetcher = fetch,
) {
  const validEvent = validateEventId(event);
  if (!validEvent) {
    return new Map();
  }

  let eventCache = liveCaches.get(validEvent);
  if (!eventCache) {
    eventCache = createTimedCache(FPL_SQUAD_CACHE_TTL_MS);
    liveCaches.set(validEvent, eventCache);
  }

  try {
    const { payload } = await eventCache.get(nowMs, async () => {
      const statsMap = await fetchEventLiveStatsWithCache(validEvent, nowMs, fetcher);
      const pointsMap = new Map();
      for (const [id, stat] of statsMap.entries()) {
        pointsMap.set(id, stat.points);
      }
      return pointsMap;
    });

    return payload;
  } catch {
    return new Map();
  }
}

export async function fetchEventFixturesWithCache(
  event = DEFAULT_FPL_EVENT,
  nowMs = Date.now(),
  fetcher = fetch,
) {
  const validEvent = validateEventId(event);
  if (!validEvent) {
    return null;
  }

  let eventCache = fixtureCaches.get(validEvent);
  if (!eventCache) {
    eventCache = createTimedCache(FPL_SQUAD_CACHE_TTL_MS);
    fixtureCaches.set(validEvent, eventCache);
  }

  try {
    const { payload } = await eventCache.get(nowMs, async () => {
      const response = await fetcher(`${FPL_API_ORIGIN}/api/fixtures/?event=${validEvent}`, {
        headers: FPL_REQUEST_HEADERS,
      });

      if (!response.ok) {
        throw new FplUpstreamError(
          502,
          'UPSTREAM_UNAVAILABLE',
          `FPL fixtures returned HTTP ${response.status}`,
        );
      }

      return response.json();
    });

    return Array.isArray(payload) ? payload : null;
  } catch {
    return null;
  }
}

/**
 * @param {string} entryId
 * @param {number | null | undefined} [event]
 * @param {typeof fetch} [fetcher]
 */
export async function fetchFplSquadFromApi(entryId, event = null, fetcher = fetch) {
  const validEntryId = validateEntryId(entryId);
  if (!validEntryId) {
    throw new FplUpstreamError(400, 'INVALID_ENTRY_ID', 'Invalid or missing FPL manager ID.');
  }

  const nowMs = Date.now();
  let validEvent;
  if (isAutoEventRequest(event)) {
    const resolved = await resolveCurrentFplEventWithCache(nowMs, fetcher);
    validEvent = resolved.gameweek;
  } else {
    validEvent = validateEventId(event, null);
  }
  if (!validEvent) {
    throw new FplUpstreamError(400, 'INVALID_EVENT', 'Invalid FPL gameweek.');
  }

  const picksUrl = `${FPL_API_ORIGIN}/api/entry/${encodeURIComponent(validEntryId)}/event/${validEvent}/picks/`;

  const [picksResponse, bootstrapMaps, liveStatsMap, fixturesPayload] = await Promise.all([
    fetcher(picksUrl, { headers: FPL_REQUEST_HEADERS }),
    fetchBootstrapMapsWithCache(nowMs, fetcher),
    fetchEventLiveStatsWithCache(validEvent, nowMs, fetcher),
    fetchEventFixturesWithCache(validEvent, nowMs, fetcher),
  ]);

  if (picksResponse.status === 404) {
    throw new FplUpstreamError(
      404,
      'NOT_FOUND',
      `No Gameweek ${validEvent} picks found for this FPL manager ID (invalid ID or private team).`,
    );
  }

  if (!picksResponse.ok) {
    throw new FplUpstreamError(
      502,
      'UPSTREAM_UNAVAILABLE',
      `FPL picks endpoint returned HTTP ${picksResponse.status}`,
    );
  }

  const picksPayload = await picksResponse.json();
  const teamFixtureLookup = buildTeamFixtureLookup(
    fixturesPayload,
    bootstrapMaps?.teamsById,
    nowMs,
    bootstrapMaps?.teamCodesById,
  );
  const squad = assembleFplSquad({
    entryId: validEntryId,
    event: validEvent,
    picksPayload,
    bootstrapMaps,
    liveStatsMap,
    teamFixtureLookup,
  });

  if (squad.startingXI.length === 0 && squad.bench.length === 0) {
    throw new FplUpstreamError(
      404,
      'NO_PICKS',
      `No Gameweek ${validEvent} picks recorded for this manager.`,
    );
  }

  return squad;
}

/**
 * @param {string | number} entryId
 * @param {number} [event]
 * @param {number} [nowMs]
 * @param {(entryId: string, event?: number) => Promise<any>} [loader]
 */
export async function getFplSquadWithCache(
  entryId,
  event = DEFAULT_FPL_EVENT,
  nowMs = Date.now(),
  loader = fetchFplSquadFromApi,
) {
  const validEntryId = validateEntryId(entryId);
  if (!validEntryId) {
    throw new FplUpstreamError(400, 'INVALID_ENTRY_ID', 'Invalid or missing FPL manager ID.');
  }

  const validEvent = validateEventId(event);
  if (!validEvent) {
    throw new FplUpstreamError(400, 'INVALID_EVENT', 'Invalid FPL gameweek.');
  }

  const cacheKey = `${validEntryId}:${validEvent}`;
  let entryCache = squadCaches.get(cacheKey);
  if (!entryCache) {
    entryCache = createTimedCache(FPL_SQUAD_CACHE_TTL_MS);
    squadCaches.set(cacheKey, entryCache);
  }

  return entryCache.get(nowMs, () => loader(validEntryId, validEvent));
}

/**
 * Computes Played / Live / Remaining / Total player counts for a single manager squad
 * using the exact same rules as the squad modal (Captain 2x/3x with TC, and Bench Boost BB).
 *
 * @param {{
 *   activeChip?: string | null,
 *   startingXI?: Array<{
 *     isCaptain?: boolean,
 *     multiplier?: number,
 *     fixtureStatus?: string,
 *     hasStarted?: boolean,
 *   }>,
 *   bench?: Array<{
 *     isCaptain?: boolean,
 *     multiplier?: number,
 *     fixtureStatus?: string,
 *     hasStarted?: boolean,
 *   }>,
 * } | null | undefined} squad
 * @returns {{
 *   played: number,
 *   playing: number,
 *   remaining: number,
 *   total: number,
 *   isBenchBoost: boolean,
 *   isTripleCaptain: boolean,
 * }}
 */
function resolvePlayerSlotWeight(player, isTripleCaptain, hasPromotedViceCaptain = false) {
  const mult =
    typeof player?.multiplier === 'number' && Number.isFinite(player.multiplier)
      ? player.multiplier
      : 1;
  if (player?.isCaptain) {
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

export function resolvePlayerFixtureBucketStatus(player) {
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

export function computeSquadPlayCounts(squad) {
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

  const normalizedChip = String(squad.activeChip || '').trim().toLowerCase();
  const isBenchBoost = normalizedChip === 'bboost' || normalizedChip === 'bb';
  const isTripleCaptain = normalizedChip === '3xc' || normalizedChip === 'tc';
  const startingXI = Array.isArray(squad.startingXI)
    ? squad.startingXI.filter((p) => typeof p?.position !== 'number' || p.position <= 11)
    : [];
  const bench = Array.isArray(squad.bench)
    ? squad.bench.filter((p) => typeof p?.position !== 'number' || p.position > 11)
    : [];
  const pool = isBenchBoost ? [...startingXI, ...bench] : startingXI;
  const hasPromotedViceCaptain = pool.some((p) => !p?.isCaptain && typeof p?.multiplier === 'number' && p.multiplier >= 2);

  let played = 0;
  let playing = 0;
  let remaining = 0;
  let total = 0;

  for (const player of pool) {
    const weight = resolvePlayerSlotWeight(player, isTripleCaptain, hasPromotedViceCaptain);
    if (weight <= 0) {
      continue;
    }

    const status = resolvePlayerFixtureBucketStatus(player);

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

/**
 * Scales a manager's squad play counts by a team-captain multiplier.
 *
 * @param {{ total: number, played: number, playing: number, remaining: number }} counts
 * @param {number} [multiplier]
 * @returns {{ total: number, played: number, playing: number, remaining: number }}
 */
export function scaleSquadPlayCounts(counts, multiplier = 1) {
  const factor = typeof multiplier === 'number' && Number.isFinite(multiplier) && multiplier > 0
    ? multiplier
    : 1;
  return {
    total: (typeof counts?.total === 'number' && Number.isFinite(counts.total) ? counts.total : 0) * factor,
    played: (typeof counts?.played === 'number' && Number.isFinite(counts.played) ? counts.played : 0) * factor,
    playing: (typeof counts?.playing === 'number' && Number.isFinite(counts.playing) ? counts.playing : 0) * factor,
    remaining:
      (typeof counts?.remaining === 'number' && Number.isFinite(counts.remaining) ? counts.remaining : 0) *
      factor,
  };
}

/**
 * Sums an array of per-manager squad counts into a team total.
 *
 * @param {Array<{ total?: number, played?: number, playing?: number, remaining?: number }>} countsList
 * @returns {{ total: number, played: number, playing: number, remaining: number }}
 */
export function sumSquadPlayCountsList(countsList) {
  let total = 0;
  let played = 0;
  let playing = 0;
  let remaining = 0;

  if (Array.isArray(countsList)) {
    for (const item of countsList) {
      if (!item || typeof item !== 'object') {
        continue;
      }
      total += typeof item.total === 'number' && Number.isFinite(item.total) ? item.total : 0;
      played += typeof item.played === 'number' && Number.isFinite(item.played) ? item.played : 0;
      playing += typeof item.playing === 'number' && Number.isFinite(item.playing) ? item.playing : 0;
      remaining +=
        typeof item.remaining === 'number' && Number.isFinite(item.remaining) ? item.remaining : 0;
    }
  }

  return { total, played, playing, remaining };
}

function extractPositiveIntId(...candidates) {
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

function normalizePlayerNameKey(rawName) {
  return String(rawName || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function resolveBucketPlayerIdentity(player) {
  const elementId = extractPositiveIntId(player?.elementId, player?.element, player?.id);
  const codeNum = extractPositiveIntId(player?.code);
  const code = codeNum > 0 ? codeNum : null;
  const rawWebName = String(
    player?.webName ?? player?.web_name ?? (elementId > 0 ? `#${elementId}` : ''),
  ).trim();
  const normalizedName = normalizePlayerNameKey(rawWebName);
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

/**
 * Ensures no normalized player key exists in both `liveMap` and `upcomingMap`
 * for the same team. If a player is in both due to mismatched live/fixture
 * snapshots, promotes its upcoming weight into `liveMap`.
 *
 * @param {Map<string, { elementId: number, code?: number | null, webName: string, count: number }>} liveMap
 * @param {Map<string, { elementId: number, code?: number | null, webName: string, count: number }>} upcomingMap
 */
export function reconcileTeamPlayerBucketMaps(liveMap, upcomingMap) {
  let promotedWeight = 0;
  for (const [key, upcomingEntry] of upcomingMap.entries()) {
    const liveEntry = liveMap.get(key);
    if (!liveEntry) {
      continue;
    }
    const weight =
      typeof upcomingEntry.count === 'number' && Number.isFinite(upcomingEntry.count)
        ? upcomingEntry.count
        : 0;
    liveEntry.count += weight;
    promotedWeight += weight;
    upcomingMap.delete(key);
  }
  return { liveMap, upcomingMap, promotedWeight };
}

/**
 * @param {any} squad
 * @param {number} [teamMultiplier]
 * @param {Map<string, { elementId: number, code?: number | null, webName: string, count: number }>} [liveMap]
 * @param {Map<string, { elementId: number, code?: number | null, webName: string, count: number }>} [upcomingMap]
 */
export function accumulateSquadPlayerBuckets(
  squad,
  teamMultiplier = 1,
  liveMap = new Map(),
  upcomingMap = new Map(),
) {
  if (!squad) {
    return { liveMap, upcomingMap };
  }
  const factor =
    typeof teamMultiplier === 'number' && Number.isFinite(teamMultiplier) && teamMultiplier > 0
      ? teamMultiplier
      : 1;
  const normalizedChip = String(squad.activeChip || '').trim().toLowerCase();
  const isBenchBoost = normalizedChip === 'bboost' || normalizedChip === 'bb';
  const isTripleCaptain = normalizedChip === '3xc' || normalizedChip === 'tc';
  const startingXI = Array.isArray(squad.startingXI)
    ? squad.startingXI.filter((p) => typeof p?.position !== 'number' || p.position <= 11)
    : [];
  const bench = Array.isArray(squad.bench)
    ? squad.bench.filter((p) => typeof p?.position !== 'number' || p.position > 11)
    : [];
  const pool = isBenchBoost ? [...startingXI, ...bench] : startingXI;
  const hasPromotedViceCaptain = pool.some((p) => !p?.isCaptain && typeof p?.multiplier === 'number' && p.multiplier >= 2);

  for (const player of pool) {
    const weight = resolvePlayerSlotWeight(player, isTripleCaptain, hasPromotedViceCaptain);
    if (weight <= 0) {
      continue;
    }

    const status = resolvePlayerFixtureBucketStatus(player);
    if (status === 'finished') {
      continue;
    }

    const { key, elementId, code, webName } = resolveBucketPlayerIdentity(player);
    if (!key) {
      continue;
    }

    const targetMap = status === 'live' ? liveMap : upcomingMap;
    const prev = targetMap.get(key);
    if (prev) {
      prev.count += weight * factor;
    } else {
      targetMap.set(key, code !== null ? { elementId, code, webName, count: weight * factor } : { elementId, webName, count: weight * factor });
    }
  }

  reconcileTeamPlayerBucketMaps(liveMap, upcomingMap);

  return { liveMap, upcomingMap };
}

/**
 * Aggregates Played / Live / Remaining / Total counts and active/upcoming player buckets for every team in `players`.
 * Counts every team member equally (1x), preserving individual FPL captain (2x/3x) and Bench Boost (BB) rules.
 *
 * @param {{
 *   players: Array<{ teamName?: string, playerId?: string | number }>,
 *   event?: number,
 *   nowMs?: number,
 *   squadLoader?: (entryId: string, event: number) => Promise<any>,
 *   concurrency?: number,
 * }} params
 * @returns {Promise<{
 *   event: number,
 *   teams: Record<string, { total: number, played: number, playing: number, remaining: number }>,
 *   playerBuckets: Record<string, {
 *     live: Array<{ elementId: number, code?: number | null, webName: string, count: number }>,
 *     upcoming: Array<{ elementId: number, code?: number | null, webName: string, count: number }>,
 *   }>,
 *   succeededEntries: number,
 *   attemptedEntries: number,
 * }>}
 */
export async function aggregateAllTeamsPlayCounts({
  players = [],
  event = DEFAULT_FPL_EVENT,
  nowMs = Date.now(),
  squadLoader = null,
  concurrency = 11,
} = {}) {
  const validEvent = validateEventId(event, DEFAULT_FPL_EVENT) ?? DEFAULT_FPL_EVENT;
  const loader =
    squadLoader ||
    (async (entryId, ev) => {
      const { payload } = await getFplSquadWithCache(entryId, ev, nowMs);
      return payload;
    });

  /** @type {Map<string, { canonicalName: string, entryIds: Array<string | null> }>} */
  const teamEntryGroups = new Map();
  const uniqueEntryIds = [];
  const seenEntries = new Set();

  for (const player of Array.isArray(players) ? players : []) {
    const rawTeam = typeof player?.teamName === 'string' ? player.teamName.trim() : '';
    if (!rawTeam) {
      continue;
    }
    const teamKey = rawTeam.replace(/\s+/g, ' ').toLowerCase();
    let group = teamEntryGroups.get(teamKey);
    if (!group) {
      group = { canonicalName: rawTeam, entryIds: [] };
      teamEntryGroups.set(teamKey, group);
    }

    const entryId = validateEntryId(player?.playerId);
    group.entryIds.push(entryId);
    if (entryId && !seenEntries.has(entryId)) {
      seenEntries.add(entryId);
      uniqueEntryIds.push(entryId);
    }
  }

  if (!squadLoader && uniqueEntryIds.length > 0) {
    // Pre-warm shared caches once (and fail fast if FPL upstream is blocked/down)
    await Promise.all([
      fetchBootstrapMapsWithCache(nowMs),
      fetchEventLiveStatsWithCache(validEvent, nowMs),
      fetchEventFixturesWithCache(validEvent, nowMs),
    ]);
  }

  const entryCountsMap = new Map();
  const entrySquadsMap = new Map();
  let succeededEntries = 0;
  let lastUpstreamError = null;
  const workerCount = Math.max(1, Math.min(concurrency, uniqueEntryIds.length || 1));
  let cursor = 0;

  await Promise.all(
    Array.from({ length: workerCount }, async () => {
      while (cursor < uniqueEntryIds.length) {
        const idx = cursor;
        cursor += 1;
        const entryId = uniqueEntryIds[idx];
        try {
          const squad = await loader(entryId, validEvent);
          if (squad) {
            entryCountsMap.set(entryId, computeSquadPlayCounts(squad));
            entrySquadsMap.set(entryId, squad);
            succeededEntries += 1;
          }
        } catch (err) {
          lastUpstreamError = err;
        }
      }
    }),
  );

  if (uniqueEntryIds.length > 0 && succeededEntries === 0) {
    if (lastUpstreamError instanceof FplUpstreamError) {
      throw lastUpstreamError;
    }
    throw new FplUpstreamError(
      502,
      'UPSTREAM_UNAVAILABLE',
      'Failed to load FPL squad counts for team members.',
    );
  }

  /** @type {Record<string, { total: number, played: number, playing: number, remaining: number }>} */
  const teams = {};
  /** @type {Record<string, { live: Array<{ elementId: number, webName: string, count: number }>, upcoming: Array<{ elementId: number, webName: string, count: number }> }>} */
  const playerBuckets = {};

  for (const group of teamEntryGroups.values()) {
    const memberCounts = [];
    const liveMap = new Map();
    const upcomingMap = new Map();

    for (let idx = 0; idx < group.entryIds.length; idx += 1) {
      const entryId = group.entryIds[idx];
      if (!entryId) {
        continue;
      }
      const counts = entryCountsMap.get(entryId);
      const squad = entrySquadsMap.get(entryId);
      if (counts) {
        memberCounts.push(scaleSquadPlayCounts(counts, 1));
      }
      if (squad) {
        accumulateSquadPlayerBuckets(squad, 1, liveMap, upcomingMap);
      }
    }

    const { promotedWeight } = reconcileTeamPlayerBucketMaps(liveMap, upcomingMap);
    const summedCounts = sumSquadPlayCountsList(memberCounts);
    if (promotedWeight > 0) {
      summedCounts.playing += promotedWeight;
      summedCounts.remaining = Math.max(0, summedCounts.remaining - promotedWeight);
    }
    teams[group.canonicalName] = summedCounts;
    playerBuckets[group.canonicalName] = {
      live: Array.from(liveMap.values()),
      upcoming: Array.from(upcomingMap.values()),
    };
  }

  return {
    event: validEvent,
    teams,
    playerBuckets,
    succeededEntries,
    attemptedEntries: uniqueEntryIds.length,
  };
}

