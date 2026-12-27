import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, Shield, Trophy } from 'lucide-react';
import type { PlayerItem, WeeklyAwardsVisibility } from '../types/match';
import { isArabicText } from '../utils/matchesService';
import {
  buildCompetitionBestEleven433,
  type CompetitionBestXiSlot,
  type PlayerOfTheWeekSummary,
  type RankedWeeklyPlayer,
} from '../utils/playerOfTheWeek';

interface PlayerOfTheWeekViewProps {
  summary: PlayerOfTheWeekSummary;
  players: readonly PlayerItem[];
  activeGameweek: number;
  visibility: WeeklyAwardsVisibility | null;
  isLoading: boolean;
  onSelectPlayer: (player: PlayerItem) => void;
}

function PotwTeamLogo({
  teamName,
  logoUrl,
  sizeClass,
}: {
  teamName: string;
  logoUrl: string;
  sizeClass: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [logoUrl]);

  if (!logoUrl || imgFailed) {
    return (
      <span
        aria-hidden="true"
        className={`flex shrink-0 items-center justify-center rounded border border-[#CBD5E1] bg-white ${sizeClass}`}
      >
        <Shield className="h-1/2 w-1/2 text-[#334155]" />
      </span>
    );
  }

  return (
    <img
      src={logoUrl}
      alt={teamName}
      referrerPolicy="no-referrer"
      onError={() => setImgFailed(true)}
      className={`shrink-0 object-contain ${sizeClass}`}
    />
  );
}

function CompetitionSlotAvatar({
  playerName,
  teamName,
  candidates,
}: {
  playerName: string;
  teamName: string;
  candidates: readonly string[];
}) {
  const key = candidates.join('|');
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    setIdx(0);
  }, [key]);

  const activeSrc = candidates[idx] ?? '';
  if (!activeSrc) {
    return (
      <span
        aria-hidden="true"
        className="flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full border border-white/40 bg-white/95 shadow-md"
      >
        <Shield className="h-6 w-6 text-[#334155]" />
      </span>
    );
  }

  const isClubLogo = activeSrc.startsWith('/logos/');

  return (
    <span
      className={`flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center overflow-hidden ${
        isClubLogo
          ? 'rounded-full bg-white p-1.5 shadow-md ring-2 ring-white/80'
          : ''
      }`}
    >
      <img
        key={activeSrc}
        src={activeSrc}
        alt={`${playerName} (${teamName})`}
        referrerPolicy="no-referrer"
        loading="eager"
        decoding="async"
        onError={(event) => {
          if (event.currentTarget.getAttribute('src') !== activeSrc) {
            return;
          }
          setIdx((current) => current + 1);
        }}
        className={
          isClubLogo
            ? 'h-full w-full object-contain'
            : 'h-full w-full object-contain object-bottom drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]'
        }
      />
    </span>
  );
}

function PotwSkeleton() {
  return (
    <section
      dir="rtl"
      aria-label="لاعب الأسبوع"
      aria-busy="true"
      data-testid="potw-loading"
      className="flex w-full flex-col gap-5"
    >
      <div className="overflow-hidden bg-[#EFEFEF] shadow-[0_10px_28px_rgba(0,18,74,0.34)]">
        <div className="h-10 animate-pulse bg-[#FF3B30]/75" />
        <div className="flex flex-col items-center gap-4 px-6 py-8 sm:flex-row sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="h-20 w-20 animate-pulse rounded bg-[#CBD5E1]" />
            <div className="space-y-2">
              <div className="h-6 w-40 animate-pulse rounded bg-[#CBD5E1]" />
              <div className="h-4 w-28 animate-pulse rounded bg-[#CBD5E1]" />
            </div>
          </div>
          <div className="h-14 w-24 animate-pulse rounded bg-[#CBD5E1]" />
        </div>
      </div>

      <div className="overflow-hidden bg-[#EFEFEF] shadow-[0_10px_28px_rgba(0,18,74,0.34)]">
        <div className="h-10 animate-pulse bg-[#0B1B4D]/80" />
        <div className="h-[340px] animate-pulse bg-[#0B663A]/60" />
      </div>
    </section>
  );
}

function WinnerSpotlightRow({
  entry,
  gameweek,
  isTie,
  onSelectPlayer,
}: {
  entry: RankedWeeklyPlayer;
  gameweek: number;
  isTie: boolean;
  onSelectPlayer: (player: PlayerItem) => void;
}) {
  const playerIsArabic = isArabicText(entry.player.playerName);
  const teamIsArabic = isArabicText(entry.player.teamName);

  return (
    <div
      data-testid="potw-winner-card"
      className={`flex flex-col items-center gap-5 px-5 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-7 sm:py-7 ${
        isTie ? 'bg-white/70' : 'bg-[#EFEFEF]'
      }`}
    >
      {/* Winner Identity */}
      <div className="flex min-w-0 flex-1 flex-col items-center gap-3 text-center sm:flex-row sm:gap-5 sm:text-right">
        <div className="flex h-20 w-20 sm:h-24 sm:w-24 shrink-0 items-center justify-center rounded-md bg-white p-2 shadow-sm ring-1 ring-[#D5DCEE]">
          <PotwTeamLogo
            teamName={entry.player.teamName}
            logoUrl={entry.teamLogoUrl}
            sizeClass="h-full w-full"
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-center gap-1.5 text-xs sm:text-sm font-bold text-[#0038C7] sm:justify-start">
            <Trophy className="h-4 w-4 shrink-0 text-[#C28A00]" aria-hidden="true" />
            <span>{isTie ? 'متصدر مشترك' : 'أعلى نقاط في الجولة'}</span>
          </div>

          <h3
            dir={playerIsArabic ? 'rtl' : 'ltr'}
            data-testid="potw-winner-name"
            className="mt-1 truncate text-xl sm:text-2xl md:text-[28px] font-black leading-tight text-[#0F172A] sm:text-right"
          >
            {entry.player.playerName}
          </h3>

          <p className="mt-1 flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-xs sm:text-sm font-semibold text-[#475569] sm:justify-start">
            <span dir={teamIsArabic ? 'rtl' : 'ltr'} className="font-extrabold text-[#0F172A]">
              {entry.player.teamName}
            </span>
            <span aria-hidden="true">·</span>
            <span dir="ltr" className="tabular-nums">
              ID : {entry.player.playerId}
            </span>
          </p>
        </div>
      </div>

      {/* Score + Squad Action */}
      <div className="flex shrink-0 flex-col items-center gap-3 sm:items-end">
        <div className="flex items-baseline gap-2">
          <span
            dir="ltr"
            data-testid="potw-winner-score"
            className="font-poster-score text-[clamp(2.8rem,8vw,4.25rem)] leading-none text-[#0F0F12] tabular-nums"
          >
            {entry.score}
          </span>
          <span className="text-xs sm:text-sm font-extrabold text-[#334155]">نقطة</span>
        </div>

        <button
          type="button"
          onClick={() => onSelectPlayer(entry.player)}
          aria-label={`عرض تشكيلة ${entry.player.playerName} للجولة ${gameweek}`}
          className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap shrink-0 rounded-md bg-[#0038C7] px-5 py-2 text-xs sm:text-sm font-extrabold text-white transition-colors hover:bg-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD60A]"
        >
          <span>عرض التشكيلة</span>
          <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

function BestXiPlayerTile({
  slot,
  gameweek,
  onSelectPlayer,
}: {
  slot: CompetitionBestXiSlot;
  gameweek: number;
  onSelectPlayer: (player: PlayerItem) => void;
}) {
  const playerIsArabic = isArabicText(slot.player.playerName);
  return (
    <button
      type="button"
      data-testid="totw-player-slot"
      data-position={slot.positionLabel}
      onClick={() => onSelectPlayer(slot.player)}
      aria-label={`${slot.player.playerName} (${slot.player.teamName}) - ${slot.score} pts — عرض التشكيلة للجولة ${gameweek}`}
      className="group relative flex w-[74px] sm:w-[116px] shrink-0 cursor-pointer flex-col items-center rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD60A]"
    >
      <div className="mb-1 flex items-center justify-center transition-transform duration-150 group-hover:-translate-y-0.5">
        <CompetitionSlotAvatar
          playerName={slot.player.playerName}
          teamName={slot.player.teamName}
          candidates={slot.photoCandidates}
        />
      </div>

      <div className="w-full rounded-sm bg-[#0F172A]/95 px-1.5 py-1 text-center text-white shadow-sm ring-1 ring-white/10 group-hover:bg-[#0B1B4D]">
        <p
          dir={playerIsArabic ? 'rtl' : 'ltr'}
          className="truncate text-[10px] sm:text-xs font-bold leading-tight"
        >
          {slot.player.playerName}
        </p>
        <p
          dir="ltr"
          data-testid="totw-player-points"
          className="mt-0.5 truncate text-[10px] sm:text-[11px] font-extrabold tracking-wide text-[#FFD60A] tabular-nums"
        >
          {slot.score} pts
        </p>
      </div>
    </button>
  );
}

function CompetitionBestElevenPitchCard({
  players,
  gameweek,
  onSelectPlayer,
}: {
  players: readonly PlayerItem[];
  gameweek: number;
  onSelectPlayer: (player: PlayerItem) => void;
}) {
  const bestXi = useMemo(
    () => buildCompetitionBestEleven433(players, gameweek),
    [players, gameweek],
  );
  const totalSelected =
    bestXi.gkp.length + bestXi.def.length + bestXi.mid.length + bestXi.fwd.length;

  // 4-3-3 layout: 1 GKP on the back line, 4 DEF, 3 MID, 3 FWD
  const formationRows = [
    { key: 'gkp', label: 'GKP', slots: bestXi.gkp },
    { key: 'def', label: 'DEF', slots: bestXi.def },
    { key: 'mid', label: 'MID', slots: bestXi.mid },
    { key: 'fwd', label: 'FWD', slots: bestXi.fwd },
  ];

  return (
    <article
      aria-label="تشكيلة الأسبوع 4-3-3"
      data-testid="totw-pitch-card"
      className="overflow-hidden bg-[#EFEFEF] shadow-[0_10px_28px_rgba(0,18,74,0.34)]"
    >
      <div className="flex h-10 sm:h-11 items-center justify-between bg-[#0B1B4D] px-4 sm:px-5 text-white">
        <h3 className="text-sm sm:text-base font-black text-white">
          تشكيلة الأسبوع
        </h3>
        <div
          dir="ltr"
          className="flex items-center gap-2 text-xs font-extrabold tracking-wide text-white/90 tabular-nums whitespace-nowrap"
        >
          <span>4-3-3</span>
          <span aria-hidden="true" className="text-white/40">
            ·
          </span>
          <span>GW {gameweek}</span>
          {totalSelected > 0 && (
            <>
              <span aria-hidden="true" className="text-white/40">
                ·
              </span>
              <span className="text-[#FFD60A]">{bestXi.totalPoints} pts</span>
            </>
          )}
        </div>
      </div>

      {totalSelected > 0 ? (
        <div
          data-testid="totw-pitch"
          className="relative overflow-hidden bg-gradient-to-b from-[#0E7A46] via-[#0B663A] to-[#08532F] px-2 py-5 sm:px-6 sm:py-7"
        >
          {/* Pitch Markings */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-3 rounded border border-white/20"
          >
            <div className="absolute top-1/2 left-0 right-0 h-px -translate-y-1/2 bg-white/20" />
            <div className="absolute top-1/2 left-1/2 h-24 w-24 sm:h-28 sm:w-28 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/20" />
            <div className="absolute top-0 left-1/2 h-14 w-40 sm:h-16 sm:w-52 -translate-x-1/2 border-x border-b border-white/20" />
            <div className="absolute bottom-0 left-1/2 h-14 w-40 sm:h-16 sm:w-52 -translate-x-1/2 border-x border-t border-white/20" />
          </div>

          <div className="relative z-10 flex flex-col gap-4 sm:gap-6">
            {formationRows.map((row) => (
              <div
                key={row.key}
                data-testid={`totw-row-${row.key}`}
                aria-label={row.label}
                className="flex flex-nowrap items-start justify-center gap-1.5 sm:gap-5 md:gap-7"
              >
                {row.slots.map((slot) => (
                  <BestXiPlayerTile
                    key={slot.player.id}
                    slot={slot}
                    gameweek={gameweek}
                    onSelectPlayer={onSelectPlayer}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div
          data-testid="totw-empty"
          className="px-6 py-10 text-center"
        >
          <p className="text-sm sm:text-base font-extrabold text-[#0F172A]">
            سيتم عرض القائمة بعد نهاية الجولة
          </p>
        </div>
      )}
    </article>
  );
}

export function PlayerOfTheWeekView({
  summary,
  players,
  activeGameweek,
  visibility,
  isLoading,
  onSelectPlayer,
}: PlayerOfTheWeekViewProps) {
  if (isLoading) {
    return <PotwSkeleton />;
  }

  // Strict Sheet3 Visibility Gate:
  // Render ONLY when both `team of week` and `player of week` in Sheet3 equal `yes`.
  if (!visibility?.isVisible) {
    return (
      <section
        dir="rtl"
        aria-label="لاعب الأسبوع"
        data-testid="potw-gated"
        className="mx-auto w-full max-w-[640px] overflow-hidden bg-[#EFEFEF] shadow-[0_10px_28px_rgba(0,18,74,0.34)]"
      >
        <div className="flex h-10 items-center justify-center bg-[#FF3B30] px-4">
          <h2 className="font-poster-arabic text-stroke-stage text-base sm:text-lg font-black">
            لاعب الأسبوع
          </h2>
        </div>
        <div className="px-6 py-10 text-center">
          <p
            data-testid="potw-gated-message"
            className="text-base sm:text-lg font-extrabold text-[#0F172A]"
          >
            سيتم عرض القائمة بعد نهاية الجولة
          </p>
        </div>
      </section>
    );
  }

  const isTie = summary.winners.length > 1;

  return (
    <section
      dir="rtl"
      aria-label="لاعب الأسبوع"
      data-testid="potw-view"
      className="flex w-full flex-col gap-5 sm:gap-6"
    >
      {/* Winner Card Only (no leaderboard/ranking table, no stats bar) */}
      {summary.winners.length > 0 && (
        <article
          aria-label="متصدر الجولة"
          className="overflow-hidden bg-[#EFEFEF] shadow-[0_10px_28px_rgba(0,18,74,0.34)]"
        >
          <div className="flex h-10 sm:h-11 items-center justify-between bg-[#FF3B30] px-4 sm:px-5">
            <h2 className="font-poster-arabic text-stroke-stage text-base sm:text-lg font-black">
              {isTie ? 'لاعبو الأسبوع (تعادل)' : 'لاعب الأسبوع'}
            </h2>
            <span
              dir="ltr"
              className="text-xs font-black tracking-[0.08em] text-white/95 uppercase tabular-nums"
            >
              GW {activeGameweek} · POTW
            </span>
          </div>

          <div className="divide-y divide-[#D5DCEE]">
            {summary.winners.map((winner) => (
              <WinnerSpotlightRow
                key={winner.player.id}
                entry={winner}
                gameweek={activeGameweek}
                isTie={isTie}
                onSelectPlayer={onSelectPlayer}
              />
            ))}
          </div>
        </article>
      )}

      {/* Competition's Best XI (4-3-3) strictly from the players Excel file */}
      <CompetitionBestElevenPitchCard
        players={players}
        gameweek={activeGameweek}
        onSelectPlayer={onSelectPlayer}
      />
    </section>
  );
}
