'use client';

import { useMemo } from 'react';
import { MatchFromApi } from '@/lib/api';
import { LiveStatus } from '@/lib/matches';
import { LiveStatusBadge } from './LiveStatusBadge';
import { MatchCard } from './MatchCard';

interface Props {
  matches: MatchFromApi[];
  status: LiveStatus;
  lastUpdateAt: number | null;
  failed: boolean;
}

export function LiveFeedSection({ matches, status, lastUpdateAt, failed }: Props) {
  const live = useMemo(() => matches.filter((m) => m.status === 'IN_PROGRESS'), [matches]);
  // Sem jogo rolando: mostra os últimos resultados para a seção não ficar vazia
  const recent = useMemo(
    () =>
      matches
        .filter((m) => m.status === 'FINISHED')
        .sort((a, b) => b.scheduledAt.localeCompare(a.scheduledAt))
        .slice(0, 2),
    [matches],
  );
  const feed = live.length > 0 ? live : recent;

  return (
    <section id="ao-vivo" className="py-16 px-4 bg-unirv-dark-navy text-white border-b border-slate-800 scroll-mt-28">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 mb-8">
          <div>
            <div className="inline-flex items-center gap-2 bg-red-500/10 text-red-300 border border-red-500/20 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest mb-3">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              {live.length > 0 ? `${live.length} jogo(s) ao vivo` : 'Nenhum jogo rolando agora'}
            </div>
            <h2 className="text-3xl font-black uppercase tracking-tight">Placar ao Vivo</h2>
            {live.length === 0 && recent.length > 0 && <p className="text-sm text-slate-300 mt-1">Últimos resultados:</p>}
          </div>
          <LiveStatusBadge status={status} lastUpdateAt={lastUpdateAt} />
        </div>

        {feed.length === 0 ? (
          <p className="text-base text-slate-300 text-center py-10 border border-dashed border-white/10 rounded-2xl">
            {failed ? 'Não foi possível carregar os jogos agora. Tentando de novo automaticamente…' : 'Nenhum jogo no calendário ainda.'}
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {feed.map((match) => (
              <MatchCard key={match.id} match={match} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
