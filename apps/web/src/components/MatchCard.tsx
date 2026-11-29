'use client';

import { MatchFromApi } from '@/lib/api';
import { formatClock, useMatchClock } from '@/lib/matches';
import { formatMatchDate, hasRecentScheduleChange } from '@/lib/matchFilters';
import { AthleticLogo } from './AthleticLogo';

const STATUS_LABEL: Record<MatchFromApi['status'], string> = {
  SCHEDULED: 'Agendada',
  IN_PROGRESS: 'Ao vivo',
  FINISHED: 'Encerrada',
  CANCELED: 'Cancelada',
};

function Team({ team, align }: { team: MatchFromApi['homeTeam']; align: 'left' | 'right' }) {
  // Celular: escudo em cima e sigla embaixo (centralizados), para a sigla não ser cortada
  return (
    <div
      className={`flex flex-col sm:flex-row items-center gap-1.5 sm:gap-2 min-w-0 flex-1 text-center ${
        align === 'right' ? 'sm:flex-row-reverse sm:text-right' : 'sm:text-left'
      }`}
    >
      <AthleticLogo athletics={team?.athletics} size="w-10 h-10" />
      <div className="min-w-0 max-w-full">
        <span className="block font-black text-base text-white break-words">{team?.athletics.acronym ?? 'A definir'}</span>
        <span className="block text-xs text-slate-400 truncate">{team?.athletics.degreeProgram ?? ''}</span>
      </div>
    </div>
  );
}

export function MatchCard({ match, highlight = false }: { match: MatchFromApi; highlight?: boolean }) {
  const isLive = match.status === 'IN_PROGRESS';
  const isSets = match.tournamentSport.sport.type === 'SETS_PARTIALS';
  const clock = useMatchClock(isLive ? match : null);
  const { date, time } = formatMatchDate(match.scheduledAt);
  const changed = hasRecentScheduleChange(match);
  const previous = match.previousScheduledAt ? formatMatchDate(match.previousScheduledAt) : null;
  const courtChanged = !!match.previousLocationCourt && match.previousLocationCourt !== match.locationCourt;

  return (
    <article
      className={`min-w-0 bg-slate-900 rounded-2xl p-4 sm:p-5 border shadow-xl flex flex-col gap-4 ${
        isLive ? 'border-red-500/40' : changed ? 'border-amber-400/50' : highlight ? 'border-unirv-green/50' : 'border-slate-800'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-unirv-green uppercase tracking-wider font-extrabold bg-unirv-green/10 px-2.5 py-1 rounded-md border border-unirv-green/20">
          {match.tournamentSport.sport.name}
        </span>
        {isLive ? (
          <span className="bg-red-500/15 text-red-300 border border-red-500/30 text-xs font-black uppercase px-2.5 py-1 rounded-full flex items-center gap-1.5 tabular-nums">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            Ao vivo • {isSets ? `Sets ${match.sets.home}x${match.sets.away}` : formatClock(clock)}
          </span>
        ) : (
          <span className="text-xs font-semibold text-slate-400">
            {match.stage} • {STATUS_LABEL[match.status]}
          </span>
        )}
      </div>

      {changed && (
        <div role="alert" className="text-sm rounded-xl bg-amber-400/10 border border-amber-400/40 text-amber-200 px-3 py-2">
          <strong className="font-black">⚠ Horário alterado.</strong>{' '}
          {previous && (
            <>
              Era <s className="opacity-70">{previous.date} às {previous.time}</s>, agora{' '}
              <strong>
                {date} às {time}
              </strong>
              .
            </>
          )}
          {courtChanged && <> Novo local: <strong>{match.locationCourt}</strong>.</>}
        </div>
      )}

      <div className="flex items-center justify-between gap-3">
        <Team team={match.homeTeam} align="left" />
        <div className="px-3 py-1.5 bg-slate-800/80 rounded-xl border border-slate-700/60 font-black text-xl text-unirv-green tabular-nums shrink-0">
          {match.status === 'SCHEDULED'
            ? 'VS'
            : isSets && match.status === 'FINISHED'
              ? `${match.sets.home} : ${match.sets.away}`
              : `${match.homeScore} : ${match.awayScore}`}
        </div>
        <Team team={match.awayTeam} align="right" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-300 pt-3 border-t border-slate-800">
        <span className="truncate">📍 {match.locationCourt ?? 'Local a definir'}</span>
        <span className="font-bold text-white">
          🗓️ {date} • {time}
        </span>
      </div>
    </article>
  );
}
