export type MatchStatus = 'upcoming' | 'live' | 'finished';

export interface TeamInfo {
  id: string;
  name: string;
  shortName: string;
  logoUrl?: string;
  primaryColor: string;
  secondaryColor: string;
}

export interface MatchItem {
  id: string;
  stage: string;
  homeTeam: TeamInfo;
  awayTeam: TeamInfo;
  homeScore: number | null;
  awayScore: number | null;
  homeTotal?: number | null;
  awayTotal?: number | null;
  status: MatchStatus;
  kickoffTime?: string;
}

export interface MatchesFetchResult {
  matches: MatchItem[];
  source: 'api' | 'fallback';
  updatedAt: string;
}

export interface PlayerItem {
  id: string;
  teamName: string;
  playerName: string;
  playerId: string;
  playerScore: number | null;
  position?: string | null;
  scoresByEvent?: Record<number, number>;
}

export interface PlayersFetchResult {
  players: PlayerItem[];
  source: 'api' | 'fallback';
  updatedAt: string;
}

export type FplPositionLabel = 'GK' | 'DEF' | 'MID' | 'FWD';

export interface FplSquadPlayer {
  elementId: number;
  code: number | null;
  webName: string;
  web_name?: string;
  firstName?: string;
  first_name?: string;
  secondName?: string;
  second_name?: string;
  fullName?: string;
  elementType: number;
  positionLabel: FplPositionLabel;
  teamShortName: string;
  teamName?: string;
  teamCode?: number | null;
  team_code?: number | null;
  teamId?: number | null;
  photoUrl: string;
  photoUrls?: string[];
  position: number;
  multiplier: number;
  isCaptain: boolean;
  isViceCaptain: boolean;
  minutes?: number;
  hasStarted?: boolean;
  fixtureStatus?: 'finished' | 'live' | 'upcoming';
  opponentDisplay?: string | null;
  opponentShortName?: string | null;
  opponentTeamCode?: number | null;
  rawPoints?: number | null;
  points: number | null;
}

export interface FplSquadPlayCounts {
  played: number;
  playing: number;
  remaining: number;
  total: number;
  isBenchBoost: boolean;
  isTripleCaptain: boolean;
}

export interface TeamPlayCounts {
  total: number;
  played: number;
  playing: number;
  remaining: number;
}

export interface TeamPlayerBucketItem {
  elementId: number;
  code?: number | null;
  webName: string;
  count: number;
}

export interface TeamPlayerBuckets {
  live: TeamPlayerBucketItem[];
  upcoming: TeamPlayerBucketItem[];
}

export interface ReducedPlayerEntry {
  key: string;
  elementId: number;
  code?: number | null;
  webName: string;
  count: number;
  displayLabel: string;
}

export interface TeamReducedPlayers {
  live: ReducedPlayerEntry[];
  upcoming: ReducedPlayerEntry[];
}

export interface MatchReducedPlayersComparison {
  home: TeamReducedPlayers;
  away: TeamReducedPlayers;
}

export interface TeamCountsFetchResult {
  event: number;
  gameweek?: number;
  teams: Record<string, TeamPlayCounts>;
  playerBuckets?: Record<string, TeamPlayerBuckets>;
  source: 'api' | 'direct' | 'preview-fallback' | 'empty';
  updatedAt: string;
}

export interface CurrentGameweekFetchResult {
  gameweek: number;
  event: number;
  source: 'api' | 'direct' | 'fallback';
  updatedAt: string;
}

export interface FplSquadData {
  entryId: string;
  event: number;
  gameweek?: number;
  activeChip: string | null;
  eventPoints: number | null;
  totalPoints: number | null;
  pointsOnBench: number | null;
  rank: number | null;
  startingXI: FplSquadPlayer[];
  bench: FplSquadPlayer[];
  updatedAt: string;
}

export type FplSquadErrorCode =
  | 'INVALID_ENTRY_ID'
  | 'NOT_FOUND'
  | 'NO_PICKS'
  | 'UPSTREAM_UNAVAILABLE';

export interface FplSquadFetchResult {
  squad: FplSquadData | null;
  source: 'api' | 'direct' | 'preview-fallback' | 'error';
  errorCode?: FplSquadErrorCode;
  errorMessage?: string;
  previewNotice?: string;
}

export interface StandingEntry {
  groupe: string;
  rank: number;
  team: string;
  logoUrl?: string;
  points: number;
  total: number;
}

export interface StandingGroup {
  groupe: string;
  label: string;
  entries: StandingEntry[];
}

export interface StandingsFetchResult {
  groups: StandingGroup[];
  hasSheet: boolean;
  source: 'api' | 'empty' | 'error';
  updatedAt: string;
}

export interface WeeklyAwardsVisibility {
  hasSheet: boolean;
  teamOfWeekEnabled: boolean;
  playerOfWeekEnabled: boolean;
  isVisible: boolean;
}

export interface TeamOfWeekPlayer {
  elementId: number;
  code: number | null;
  webName: string;
  firstName?: string;
  secondName?: string;
  fullName?: string;
  elementType: number;
  positionLabel: 'GKP' | 'DEF' | 'MID' | 'FWD';
  teamId?: number | null;
  teamShortName: string;
  teamName?: string;
  teamCode?: number | null;
  photoUrl: string;
  photoUrls?: string[];
  minutes?: number;
  points: number;
}

export interface TeamOfWeekFormation {
  gkp: TeamOfWeekPlayer[];
  def: TeamOfWeekPlayer[];
  mid: TeamOfWeekPlayer[];
  fwd: TeamOfWeekPlayer[];
}

export interface TeamOfWeekFetchResult {
  gameweek: number;
  event: number;
  formation: '4-3-3';
  visibility: WeeklyAwardsVisibility;
  players: TeamOfWeekFormation;
  totalPoints: number;
  source: 'excel' | 'fpl' | 'gated' | 'unavailable' | 'error';
  updatedAt: string;
}
