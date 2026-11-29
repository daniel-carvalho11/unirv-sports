'use client';

import { useMemo } from 'react';
import { MatchFromApi } from '@/lib/api';
import { filterMatches, MatchFilterState } from '@/lib/matchFilters';
import { MatchCard } from './MatchCard';
import { MatchFilters } from './MatchFilters';

interface Props {
  matches: MatchFromApi[];
  loaded: boolean;
  failed: boolean;
  filters: MatchFilterState;
  onFiltersChange: (next: MatchFilterState) => void;
  sports: string[];
  athletics: { acronym: string; name: string }[];
  myAthletics: string | null;
}

// Calendário real (antes eram dois jogos fixos no código) com busca e filtros
export function NextMatchesSection({ matches, loaded, failed, filters, onFiltersChange, sports, athletics, myAthletics }: Props) {
  const filtered = useMemo(() => filterMatches(matches, filters), [matches, filters]);

  return (
    <section id="jogos" className="py-16 px-4 bg-slate-950 scroll-mt-28">
      <div className="max-w-6xl mx-auto space-y-8">
        <div>
          <h2 className="text-3xl font-black text-white tracking-tight">Jogos e Resultados</h2>
          <p className="text-slate-300 mt-1 font-medium">Encontre o jogo da sua atlética por modalidade, data ou nome.</p>
        </div>

        <MatchFilters
          value={filters}
          onChange={onFiltersChange}
          sports={sports}
          athletics={athletics}
          resultCount={filtered.length}
          myAthletics={myAthletics}
        />

        {!loaded ? (
          <p className="text-slate-400 animate-pulse">Carregando jogos…</p>
        ) : filtered.length === 0 ? (
          <p className="text-base text-slate-300 text-center py-10 border border-dashed border-slate-700 rounded-2xl">
            {failed
              ? 'Não foi possível carregar os jogos agora. Tentando de novo automaticamente…'
              : 'Nenhum jogo com esses filtros. Tente outra data ou clique em "Limpar filtros".'}
          </p>
        ) : (
          <div className="grid md:grid-cols-2 gap-5">
            {filtered.map((match) => (
              <MatchCard
                key={match.id}
                match={match}
                highlight={
                  !!myAthletics &&
                  (match.homeTeam?.athletics.acronym === myAthletics || match.awayTeam?.athletics.acronym === myAthletics)
                }
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
