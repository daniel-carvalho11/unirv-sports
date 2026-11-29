'use client';

import { EMPTY_FILTERS, MatchFilterState, MatchPeriod } from '@/lib/matchFilters';

const PERIODS: { value: MatchPeriod; label: string }[] = [
  { value: 'all', label: 'Todas as datas' },
  { value: 'today', label: 'Hoje' },
  { value: 'tomorrow', label: 'Amanhã' },
  { value: 'week', label: 'Próximos 7 dias' },
];

const selectClass =
  'w-full rounded-xl border border-slate-700 bg-slate-800 text-white text-base sm:text-sm py-2.5 px-3 outline-none focus:border-unirv-green';

interface Props {
  value: MatchFilterState;
  onChange: (next: MatchFilterState) => void;
  sports: string[];
  athletics: { acronym: string; name: string }[];
  resultCount: number;
  myAthletics?: string | null;
}

// Busca + filtros por modalidade, atlética e data (pesquisa: "queria filtrar os jogos só da minha atlética")
export function MatchFilters({ value, onChange, sports, athletics, resultCount, myAthletics }: Props) {
  const set = (patch: Partial<MatchFilterState>) => onChange({ ...value, ...patch });
  const active = value.query || value.sport || value.athletics || value.period !== 'all';

  return (
    <div className="space-y-4" role="search">
      <div className="flex gap-2" role="tablist" aria-label="Tipo de jogos">
        {(
          [
            ['upcoming', 'Próximos e ao vivo'],
            ['results', 'Resultados'],
          ] as const
        ).map(([view, label]) => (
          <button
            key={view}
            role="tab"
            aria-selected={value.view === view}
            onClick={() => set({ view })}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${
              value.view === view ? 'bg-unirv-green text-slate-950' : 'bg-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <label className="block lg:col-span-1">
          <span className="block text-xs font-bold text-slate-300 uppercase mb-1">Buscar</span>
          <input
            type="search"
            value={value.query}
            onChange={(e) => set({ query: e.target.value })}
            placeholder="Atlética, curso, modalidade ou local"
            className={selectClass}
          />
        </label>
        <label className="block">
          <span className="block text-xs font-bold text-slate-300 uppercase mb-1">Modalidade</span>
          <select value={value.sport} onChange={(e) => set({ sport: e.target.value })} className={selectClass}>
            <option value="">Todas as modalidades</option>
            {sports.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="block text-xs font-bold text-slate-300 uppercase mb-1">Atlética</span>
          <select value={value.athletics} onChange={(e) => set({ athletics: e.target.value })} className={selectClass}>
            <option value="">Todas as atléticas</option>
            {athletics.map((a) => (
              <option key={a.acronym} value={a.acronym}>
                {a.acronym}
                {a.acronym === myAthletics ? ' (minha atlética)' : ''}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="block text-xs font-bold text-slate-300 uppercase mb-1">Data</span>
          <select value={value.period} onChange={(e) => set({ period: e.target.value as MatchPeriod })} className={selectClass}>
            {PERIODS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-sm text-slate-300">
        <span aria-live="polite">
          {resultCount} {resultCount === 1 ? 'jogo encontrado' : 'jogos encontrados'}
        </span>
        {myAthletics && value.athletics !== myAthletics && (
          <button onClick={() => set({ athletics: myAthletics })} className="font-bold text-unirv-green hover:underline">
            Só a minha atlética ({myAthletics})
          </button>
        )}
        {active && (
          <button onClick={() => onChange({ ...EMPTY_FILTERS, view: value.view })} className="font-bold text-slate-400 hover:text-white underline">
            Limpar filtros
          </button>
        )}
      </div>
    </div>
  );
}
