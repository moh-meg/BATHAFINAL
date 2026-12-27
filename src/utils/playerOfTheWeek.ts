import type { PlayerItem } from '../types/match';
import {
  resolvePlayerScoreForEventClient,
  resolveTeamLogoUrl,
} from './matchesService';

export type PitchPositionCode = 'GKP' | 'DEF' | 'MID' | 'FWD';

export interface RankedWeeklyPlayer {
  player: PlayerItem;
  score: number;
  rank: number;
  teamLogoUrl: string;
}

export interface PlayerOfTheWeekSummary {
  gameweek: number;
  winners: RankedWeeklyPlayer[];
  topPlayers: RankedWeeklyPlayer[];
  topScore: number | null;
  averageScore: number | null;
  scoredPlayerCount: number;
  totalPlayerCount: number;
}

export interface CompetitionBestXiSlot {
  player: PlayerItem;
  score: number;
  positionLabel: PitchPositionCode;
  teamLogoUrl: string;
  photoCandidates: string[];
}

export interface CompetitionBestEleven433 {
  gameweek: number;
  gkp: CompetitionBestXiSlot[];
  def: CompetitionBestXiSlot[];
  mid: CompetitionBestXiSlot[];
  fwd: CompetitionBestXiSlot[];
  totalPoints: number;
  hasExplicitPositions: boolean;
}

const FORMATION_SLOTS: ReadonlyArray<{ key: 'gkp' | 'def' | 'mid' | 'fwd'; label: PitchPositionCode; count: number }> = [
  { key: 'gkp', label: 'GKP', count: 1 },
  { key: 'def', label: 'DEF', count: 4 },
  { key: 'mid', label: 'MID', count: 3 },
  { key: 'fwd', label: 'FWD', count: 3 },
];

function normalizeCustomPlayerStem(raw: string): string {
  return raw
    .replace(/[øØ]/g, (ch) => (ch === 'Ø' ? 'O' : 'o'))
    .replace(/[łŁ]/g, (ch) => (ch === 'Ł' ? 'L' : 'l'))
    .replace(/[đĐðÐ]/g, (ch) => (ch === 'Đ' || ch === 'Ð' ? 'D' : 'd'))
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/**
 * Local `/custom-players/` (.png only) priority chain FIRST, then club logo fallback.
 */
export function buildCompetitionPlayerPhotoCandidates(
  playerName: string,
  teamName: string,
): string[] {
  const candidates: string[] = [];
  const pushUnique = (url: string) => {
    if (url && !candidates.includes(url)) {
      candidates.push(url);
    }
  };

  const trimmed = playerName.trim();
  if (trimmed) {
    const normalized = normalizeCustomPlayerStem(trimmed);
    const stems = [
      trimmed,
      trimmed.toLowerCase(),
      normalized,
      normalized.toLowerCase(),
    ];
    for (const stem of stems) {
      if (stem) {
        pushUnique(`/custom-players/${encodeURIComponent(stem)}.png`);
      }
    }
  }

  const teamLogo = resolveTeamLogoUrl(teamName);
  if (teamLogo) {
    pushUnique(teamLogo);
  }

  return candidates;
}

export function normalizeExcelPlayerPosition(rawPosition: unknown): PitchPositionCode | null {
  if (typeof rawPosition !== 'string') {
    return null;
  }
  const cleaned = rawPosition.trim().toLowerCase().replace(/[\s._-]+/g, '');
  if (!cleaned) {
    return null;
  }
  if (['gk', 'gkp', 'goalkeeper', 'keeper', 'حارس', 'حارسمرمى'].includes(cleaned)) {
    return 'GKP';
  }
  if (['def', 'df', 'defender', 'defence', 'defense', 'دفاع', 'مدافع'].includes(cleaned)) {
    return 'DEF';
  }
  if (['mid', 'mf', 'midfield', 'midfielder', 'وسط', 'لاعبوسط'].includes(cleaned)) {
    return 'MID';
  }
  if (['fwd', 'fw', 'st', 'att', 'forward', 'striker', 'attacker', 'هجوم', 'مهاجم'].includes(cleaned)) {
    return 'FWD';
  }
  return null;
}

function getSortedScoredPlayers(
  players: readonly PlayerItem[],
  gameweek: number,
): Array<{ player: PlayerItem; score: number }> {
  const scoredEntries: Array<{ player: PlayerItem; score: number }> = [];

  for (const player of players) {
    if (!player || !player.playerName.trim()) {
      continue;
    }
    const resolvedScore = resolvePlayerScoreForEventClient(player, gameweek);
    if (typeof resolvedScore === 'number' && Number.isFinite(resolvedScore) && resolvedScore > 0) {
      scoredEntries.push({ player, score: resolvedScore });
    }
  }

  scoredEntries.sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    const teamCmp = a.player.teamName.localeCompare(b.player.teamName, 'ar', {
      sensitivity: 'base',
    });
    if (teamCmp !== 0) {
      return teamCmp;
    }
    return a.player.playerName.localeCompare(b.player.playerName, 'ar', {
      sensitivity: 'base',
    });
  });

  return scoredEntries;
}

export function computePlayerOfTheWeek(
  players: readonly PlayerItem[],
  gameweek: number,
  topLimit = 10,
): PlayerOfTheWeekSummary {
  const safeLimit =
    typeof topLimit === 'number' && Number.isInteger(topLimit) && topLimit > 0
      ? topLimit
      : 10;

  const scoredEntries = getSortedScoredPlayers(players, gameweek);

  if (scoredEntries.length === 0) {
    return {
      gameweek,
      winners: [],
      topPlayers: [],
      topScore: null,
      averageScore: null,
      scoredPlayerCount: 0,
      totalPlayerCount: players.length,
    };
  }

  const ranked: RankedWeeklyPlayer[] = [];
  let sumScores = 0;

  for (let i = 0; i < scoredEntries.length; i += 1) {
    const entry = scoredEntries[i];
    sumScores += entry.score;
    const rank = i > 0 && entry.score === scoredEntries[i - 1].score ? ranked[i - 1].rank : i + 1;
    ranked.push({
      player: entry.player,
      score: entry.score,
      rank,
      teamLogoUrl: resolveTeamLogoUrl(entry.player.teamName),
    });
  }

  const topScore = ranked[0].score;
  const winners = ranked.filter((item) => item.rank === 1);

  const cutoffIndex = Math.min(safeLimit, ranked.length) - 1;
  const cutoffScore = ranked[cutoffIndex].score;
  const topPlayers = ranked.filter(
    (item, idx) => idx < safeLimit || item.score === cutoffScore,
  );

  const averageScore = Math.round((sumScores / scoredEntries.length) * 10) / 10;

  return {
    gameweek,
    winners,
    topPlayers,
    topScore,
    averageScore,
    scoredPlayerCount: scoredEntries.length,
    totalPlayerCount: players.length,
  };
}

/**
 * Builds the competition's Best XI in a strict 4-3-3 formation (1 GKP, 4 DEF, 3 MID, 3 FWD)
 * strictly from the players Excel file (no external FPL TOTW API calls).
 *
 * - When players have an explicit `position` column in Excel, each position bucket picks
 *   its highest-scoring players first.
 * - Any remaining open slots (or when no `position` column exists) are filled by the
 *   highest-scoring unassigned players, placing the top scorers on the attack line first
 *   (FWD -> MID -> DEF -> GKP).
 */
export function buildCompetitionBestEleven433(
  players: readonly PlayerItem[],
  gameweek: number,
): CompetitionBestEleven433 {
  const scoredEntries = getSortedScoredPlayers(players, gameweek);
  const buckets: Record<'gkp' | 'def' | 'mid' | 'fwd', CompetitionBestXiSlot[]> = {
    gkp: [],
    def: [],
    mid: [],
    fwd: [],
  };

  if (scoredEntries.length === 0) {
    return {
      gameweek,
      gkp: [],
      def: [],
      mid: [],
      fwd: [],
      totalPoints: 0,
      hasExplicitPositions: false,
    };
  }

  const toSlot = (
    entry: { player: PlayerItem; score: number },
    positionLabel: PitchPositionCode,
  ): CompetitionBestXiSlot => ({
    player: entry.player,
    score: entry.score,
    positionLabel,
    teamLogoUrl: resolveTeamLogoUrl(entry.player.teamName),
    photoCandidates: buildCompetitionPlayerPhotoCandidates(
      entry.player.playerName,
      entry.player.teamName,
    ),
  });

  const usedIds = new Set<string>();
  let hasExplicitPositions = false;

  // Pass 1: Respect explicit Excel position values first
  for (const slotDef of FORMATION_SLOTS) {
    for (const entry of scoredEntries) {
      if (buckets[slotDef.key].length >= slotDef.count) {
        break;
      }
      if (usedIds.has(entry.player.id)) {
        continue;
      }
      const pos = normalizeExcelPlayerPosition(entry.player.position);
      if (pos === slotDef.label) {
        hasExplicitPositions = true;
        buckets[slotDef.key].push(toSlot(entry, slotDef.label));
        usedIds.add(entry.player.id);
      }
    }
  }

  // Pass 2: Fill remaining slots by highest score (FWD -> MID -> DEF -> GKP)
  const fillOrder: ReadonlyArray<{ key: 'gkp' | 'def' | 'mid' | 'fwd'; label: PitchPositionCode; count: number }> = [
    { key: 'fwd', label: 'FWD', count: 3 },
    { key: 'mid', label: 'MID', count: 3 },
    { key: 'def', label: 'DEF', count: 4 },
    { key: 'gkp', label: 'GKP', count: 1 },
  ];

  const remaining = scoredEntries.filter((entry) => !usedIds.has(entry.player.id));
  let cursor = 0;

  for (const slotDef of fillOrder) {
    while (buckets[slotDef.key].length < slotDef.count && cursor < remaining.length) {
      const entry = remaining[cursor];
      cursor += 1;
      usedIds.add(entry.player.id);
      buckets[slotDef.key].push(toSlot(entry, slotDef.label));
    }
  }

  const totalPoints = [
    ...buckets.gkp,
    ...buckets.def,
    ...buckets.mid,
    ...buckets.fwd,
  ].reduce((sum, item) => sum + item.score, 0);

  return {
    gameweek,
    gkp: buckets.gkp,
    def: buckets.def,
    mid: buckets.mid,
    fwd: buckets.fwd,
    totalPoints,
    hasExplicitPositions,
  };
}
