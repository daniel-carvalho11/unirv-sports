'use client';

import { AthleticFromApi } from '@/lib/api';
import { UNIRV_ATHLETICS } from '@/lib/athletics';
import { normalize } from '@/lib/matchFilters';
import { AthleticLogo } from './AthleticLogo';

const instagramByAcronym = new Map(UNIRV_ATHLETICS.map((a) => [normalize(a.acronym), a.instagram]));

interface Props {
  athletics: AthleticFromApi[];
  onSelect: (acronym: string) => void;
}

// Atléticas vindas do banco, com escudo. Clicar mostra os jogos daquela atlética
export function AthleticsGridSection({ athletics, onSelect }: Props) {
  return (
    <section id="atleticas" className="max-w-6xl mx-auto px-4 py-16 space-y-6 scroll-mt-28">
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-black text-white">Atléticas Participantes</h2>
        <p className="text-sm text-slate-300">Toque em uma atlética para ver os jogos dela.</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 pt-4">
        {athletics.map((ath) => {
          const instagram = instagramByAcronym.get(normalize(ath.acronym));
          return (
            <button
              key={ath.id}
              type="button"
              onClick={() => onSelect(ath.acronym)}
              className="text-left bg-slate-900 border border-slate-800 p-4 rounded-2xl flex flex-col gap-3 hover:border-unirv-green/60 focus-visible:border-unirv-green transition-all duration-200"
            >
              <div className="flex items-center gap-3">
                <AthleticLogo athletics={ath} size="w-14 h-14" />
                <div className="min-w-0">
                  <span className="block text-xs font-extrabold uppercase tracking-wider text-unirv-green">{ath.acronym}</span>
                  <span className="block text-sm font-black text-white truncate">{ath.name}</span>
                </div>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span className="truncate">{ath.degreeProgram}</span>
                {instagram && <span className="text-slate-400 hidden sm:inline">{instagram}</span>}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
