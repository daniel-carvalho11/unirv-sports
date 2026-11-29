'use client';

import { MatchFromApi, SPORT_GENDER_LABEL, SportFromApi } from '@/lib/api';

interface Props {
  sports: SportFromApi[];
  matches: MatchFromApi[];
  onSelect: (sportName: string) => void;
}

// Modalidades vindas do banco. Clicar leva ao calendário já filtrado
// (antes os cartões pareciam clicáveis mas não faziam nada, e os números eram fixos no código)
export function ModalitiesSection({ sports, matches, onSelect }: Props) {
  return (
    <section id="modalidades" className="py-16 px-4 bg-slate-900 border-b border-slate-800 scroll-mt-28">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-black text-white tracking-tight">Modalidades em Disputa</h2>
          <p className="text-slate-300 mt-2 font-medium">Toque em uma modalidade para ver os jogos dela</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {sports.map((sport) => {
            const sportMatches = matches.filter((m) => m.tournamentSport.sport.id === sport.id && m.status !== 'CANCELED');
            const live = sportMatches.some((m) => m.status === 'IN_PROGRESS');
            return (
              <button
                key={sport.id}
                type="button"
                onClick={() => onSelect(sport.name)}
                className="bg-slate-800/50 hover:bg-slate-800 p-5 rounded-2xl border border-slate-700/60 hover:border-unirv-green focus-visible:border-unirv-green transition-all duration-300 text-center group hover:-translate-y-1 shadow-lg"
              >
                <div className="text-4xl mb-3 group-hover:scale-110 transition-transform duration-300" aria-hidden>
                  {sport.iconUrl || '🏆'}
                </div>
                <h3 className="font-bold text-white text-base group-hover:text-unirv-green transition-colors">{sport.name}</h3>
                <p className="text-xs text-slate-300 mt-1 font-medium">
                  {SPORT_GENDER_LABEL[sport.gender]} • {sportMatches.length} {sportMatches.length === 1 ? 'jogo' : 'jogos'}
                </p>
                {live && <p className="text-xs text-red-300 font-bold mt-1">● ao vivo agora</p>}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
