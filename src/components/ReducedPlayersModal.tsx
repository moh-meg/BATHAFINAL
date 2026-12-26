import { useEffect, useState } from 'react';
import { Loader2, Shield, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type {
  MatchItem,
  MatchReducedPlayersComparison,
  ReducedPlayerEntry,
  TeamInfo,
  TeamReducedPlayers,
} from '../types/match';
import { isArabicText, resolveTeamLogoUrl } from '../utils/matchesService';

interface ReducedPlayersModalProps {
  match: MatchItem | null;
  comparison: MatchReducedPlayersComparison | null;
  isLoading?: boolean;
  onClose: () => void;
}

function ModalTeamLogo({ team }: { team: TeamInfo }) {
  const [failed, setFailed] = useState(false);
  const logoSrc = team.logoUrl?.trim() || resolveTeamLogoUrl(team.name);

  useEffect(() => {
    setFailed(false);
  }, [logoSrc]);

  if (failed) {
    return (
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-[#CBD5E1] bg-white">
        <Shield className="h-4 w-4 text-[#334155]" />
      </span>
    );
  }

  return (
    <img
      src={logoSrc}
      alt={team.name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="h-8 w-8 shrink-0 object-contain"
    />
  );
}

export function sumReducedEntryWeights(entries: readonly ReducedPlayerEntry[]): number {
  return entries.reduce(
    (sum, entry) =>
      sum +
      (typeof entry.count === 'number' && Number.isFinite(entry.count) && entry.count > 0
        ? entry.count
        : 0),
    0,
  );
}

function ReducedSection({
  title,
  entries,
  emptyText,
  tone,
  testId,
}: {
  title: string;
  entries: readonly ReducedPlayerEntry[];
  emptyText: string;
  tone: 'live' | 'upcoming';
  testId: string;
}) {
  const badgeClasses =
    tone === 'live'
      ? 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]'
      : 'bg-[#E0F2FE] text-[#075985] border-[#BAE6FD]';
  const accentText = tone === 'live' ? 'text-[#B45309]' : 'text-[#0369A1]';
  const badgeTotal = sumReducedEntryWeights(entries);

  return (
    <section data-testid={testId} className="p-3 sm:p-3.5">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h4 className="text-xs sm:text-sm font-extrabold text-[#0F172A]">{title}</h4>
        <span
          data-testid={`${testId}-count`}
          className={`rounded border px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${badgeClasses}`}
        >
          {badgeTotal}
        </span>
      </div>

      {entries.length === 0 ? (
        <p className="rounded border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2.5 text-center text-xs font-semibold text-[#64748B]">
          {emptyText}
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {entries.map((entry) => (
            <li
              key={entry.key}
              data-testid="reduced-player-item"
              className="flex items-center justify-between rounded border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 shadow-2xs"
            >
              <span
                dir="ltr"
                className={`truncate text-xs sm:text-[13px] font-extrabold tabular-nums ${accentText}`}
              >
                {entry.displayLabel}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function TeamReducedCard({
  team,
  reduced,
  accent,
  testId,
}: {
  team: TeamInfo;
  reduced: TeamReducedPlayers;
  accent: 'red' | 'blue';
  testId: string;
}) {
  const borderClass = accent === 'red' ? 'border-t-4 border-t-[#FF3B30]' : 'border-t-4 border-t-[#0038C7]';
  const nameIsArabic = isArabicText(team.name);

  return (
    <div
      dir="rtl"
      data-testid={testId}
      className={`flex flex-col overflow-hidden rounded-lg border border-[#CBD5E1] bg-white shadow-sm ${borderClass}`}
    >
      <div className="flex items-center justify-between gap-2.5 border-b border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5">
        <h3
          dir={nameIsArabic ? 'rtl' : 'ltr'}
          className="min-w-0 flex-1 truncate text-right text-sm sm:text-base font-extrabold text-[#0F172A]"
        >
          {team.name}
        </h3>
        <ModalTeamLogo team={team} />
      </div>

      <div className="divide-y divide-[#E2E8F0]">
        <ReducedSection
          title="اللاعبون المختزلون الحاليون"
          entries={reduced.live}
          emptyText="لا يوجد لاعبون مختزلون حاليون"
          tone="live"
          testId={`${testId}-live`}
        />
        <ReducedSection
          title="اللاعبون المختزلون المتبقيون"
          entries={reduced.upcoming}
          emptyText="لا يوجد لاعبون مختزلون متبقيون"
          tone="upcoming"
          testId={`${testId}-upcoming`}
        />
      </div>
    </div>
  );
}

export function ReducedPlayersModal({
  match,
  comparison,
  isLoading = false,
  onClose,
}: ReducedPlayersModalProps) {
  useEffect(() => {
    if (!match) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [match, onClose]);

  return (
    <AnimatePresence>
      {match && (
        <motion.div
          key="reduced-players-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#00124A]/75 p-0 sm:p-4 backdrop-blur-sm"
        >
          <motion.div
            key={match.id}
            role="dialog"
            aria-modal="true"
            aria-labelledby="reduced-players-modal-title"
            data-testid="reduced-players-modal"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(event) => event.stopPropagation()}
            className="flex max-h-[88vh] w-full max-w-[780px] flex-col overflow-hidden rounded-t-2xl sm:rounded-lg border-t-4 border-[#FF3B30] bg-[#EFEFEF] shadow-[0_24px_64px_rgba(0,12,54,0.65)]"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 bg-[#0038C7] px-4 py-3 sm:px-5 text-white">
              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق نافذة اللاعبين المختزلين"
                className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-md bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-[#FFD60A]"
              >
                <X className="h-5 w-5" />
              </button>

              <div dir="rtl" className="min-w-0 flex-1 text-right">
                <h2
                  id="reduced-players-modal-title"
                  className="truncate text-base sm:text-lg font-extrabold text-white"
                >
                  اللاعبون المختزلون
                </h2>
                <p className="mt-0.5 truncate text-xs sm:text-sm font-semibold text-white/85">
                  {match.homeTeam.name} ضد {match.awayTeam.name}
                </p>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-3.5 sm:p-5">
              {isLoading || !comparison ? (
                <div
                  data-testid="reduced-players-loading"
                  className="flex min-h-[200px] flex-col items-center justify-center gap-3 text-center"
                >
                  <Loader2 className="h-7 w-7 animate-spin text-[#0038C7]" aria-hidden="true" />
                  <p dir="rtl" className="text-sm font-bold text-[#0F172A]">
                    جاري حساب اللاعبين المختزلين...
                  </p>
                </div>
              ) : (
                <div
                  dir="ltr"
                  className="grid grid-cols-1 gap-3.5 md:grid-cols-2"
                >
                  <TeamReducedCard
                    team={match.homeTeam}
                    reduced={comparison?.home ?? { live: [], upcoming: [] }}
                    accent="red"
                    testId="reduced-home-team"
                  />
                  <TeamReducedCard
                    team={match.awayTeam}
                    reduced={comparison?.away ?? { live: [], upcoming: [] }}
                    accent="blue"
                    testId="reduced-away-team"
                  />
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
