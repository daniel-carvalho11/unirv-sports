'use client';

import { useMemo, useState } from 'react';
import { MatchFromApi } from '@/lib/api';
import { formatMatchDate, hasRecentScheduleChange } from '@/lib/matchFilters';

const STORAGE_KEY = 'dismissedScheduleChanges';

function readDismissed(): string[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
  } catch {
    return [];
  }
}

// Aviso no topo da home quando a organização muda horário/local de um jogo
// (pesquisa: "mudaram o horário de um jogo e eu só fiquei sabendo pelo WhatsApp")
export function ScheduleChangesBanner({ matches }: { matches: MatchFromApi[] }) {
  // No servidor não há localStorage; no navegador a lista vem salva (o banner só aparece depois que os jogos carregam)
  const [dismissed, setDismissed] = useState<string[]>(() => (typeof window === 'undefined' ? [] : readDismissed()));

  const changes = useMemo(
    () =>
      matches
        .filter((m) => hasRecentScheduleChange(m))
        .filter((m) => !dismissed.includes(`${m.id}:${m.scheduleChangedAt}`))
        .sort((a, b) => (b.scheduleChangedAt ?? '').localeCompare(a.scheduleChangedAt ?? '')),
    [matches, dismissed],
  );

  if (changes.length === 0) return null;

  const dismissAll = () => {
    const next = [...dismissed, ...changes.map((m) => `${m.id}:${m.scheduleChangedAt}`)];
    setDismissed(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* sem localStorage: o aviso só some até recarregar */
    }
  };

  return (
    <section aria-label="Mudanças na programação" className="fixed top-[108px] md:top-16 inset-x-0 z-30 bg-amber-400 text-slate-950 shadow-xl">
      <div className="max-w-6xl mx-auto px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex-1 min-w-0 space-y-1 break-words" role="alert">
          <p className="font-black uppercase tracking-wide text-sm">⚠ Mudança na programação</p>
          {changes.map((m) => {
            const now = formatMatchDate(m.scheduledAt);
            const before = m.previousScheduledAt ? formatMatchDate(m.previousScheduledAt) : null;
            return (
              <p key={m.id} className="text-sm sm:text-base">
                <strong>
                  {m.homeTeam?.athletics.acronym ?? 'A definir'} x {m.awayTeam?.athletics.acronym ?? 'A definir'}
                </strong>{' '}
                ({m.tournamentSport.sport.name}):{' '}
                {before && (
                  <>
                    <s>
                      {before.date} {before.time}
                    </s>{' '}
                    →{' '}
                  </>
                )}
                <strong>
                  {now.date} às {now.time}
                </strong>
                {m.locationCourt ? ` • ${m.locationCourt}` : ''}
              </p>
            );
          })}
        </div>
        <div className="flex gap-2 shrink-0">
          <a href="#jogos" className="px-4 py-2 rounded-lg bg-slate-950 text-white text-sm font-bold">
            Ver jogos
          </a>
          <button onClick={dismissAll} className="px-4 py-2 rounded-lg border border-slate-950/30 text-sm font-bold">
            Entendi
          </button>
        </div>
      </div>
    </section>
  );
}
