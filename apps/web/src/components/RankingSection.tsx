'use client';

import { useEffect, useRef, useState } from 'react';
import { getRanking, RankingFromApi } from '@/lib/api';
import { AthleticLogo } from './AthleticLogo';

// Ranking olímpico: recarrega sozinho quando o ADMIN lança medalhas ou uma partida termina
// (pesquisa: "ranking demorou para atualizar depois do resultado do vôlei")
export function RankingSection({ version }: { version: number }) {
  const [ranking, setRanking] = useState<RankingFromApi[]>([]);
  const [failed, setFailed] = useState(false);
  const [flash, setFlash] = useState(false);
  const firstLoad = useRef(true);

  useEffect(() => {
    getRanking()
      .then((data) => {
        setRanking(data);
        setFailed(false);
        if (!firstLoad.current) {
          setFlash(true);
          setTimeout(() => setFlash(false), 2500);
        }
        firstLoad.current = false;
      })
      .catch(() => setFailed(true));
  }, [version]);

  const updatedAt = ranking.reduce<string | null>((latest, r) => (!latest || r.updatedAt > latest ? r.updatedAt : latest), null);

  return (
    <section id="ranking" className="py-16 px-4 bg-slate-900 border-b border-slate-800 scroll-mt-28">
      <div className="max-w-4xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
          <div>
            <h2 className="text-3xl font-black text-white tracking-tight">Ranking Olímpico</h2>
            <p className="text-slate-300 mt-1">Classificação geral das atléticas nos Jogos Universitários.</p>
          </div>
          {updatedAt && (
            <span className={`text-xs font-semibold transition-colors ${flash ? 'text-unirv-green' : 'text-slate-400'}`} aria-live="polite">
              {flash ? '● Ranking atualizado agora' : `Atualizado em ${new Date(updatedAt).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}`}
            </span>
          )}
        </div>

        {ranking.length === 0 ? (
          <p className="text-base text-slate-300 text-center py-10 border border-dashed border-slate-700 rounded-2xl">
            {failed ? 'Não foi possível carregar o ranking agora.' : 'O ranking aparece aqui assim que as primeiras medalhas forem lançadas.'}
          </p>
        ) : (
          <div className={`overflow-x-auto rounded-2xl border transition-colors ${flash ? 'border-unirv-green' : 'border-slate-800'}`}>
            <table className="w-full text-sm sm:text-base">
              <thead className="bg-slate-950 text-slate-300 text-xs uppercase tracking-wider">
                <tr>
                  <th scope="col" className="py-3 px-3 text-left">#</th>
                  <th scope="col" className="py-3 px-3 text-left">Atlética</th>
                  <th scope="col" className="py-3 px-2 text-center" title="Ouro">🥇</th>
                  <th scope="col" className="py-3 px-2 text-center" title="Prata">🥈</th>
                  <th scope="col" className="py-3 px-2 text-center" title="Bronze">🥉</th>
                  <th scope="col" className="py-3 px-3 text-right">Pontos</th>
                </tr>
              </thead>
              <tbody>
                {ranking.map((r, index) => (
                  <tr key={r.id} className="border-t border-slate-800 bg-slate-900/60">
                    <td className="py-3 px-3 font-black text-white">{index + 1}º</td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-3">
                        <AthleticLogo athletics={r.athletics} size="w-9 h-9" />
                        <div>
                          <span className="block font-black text-white">{r.athletics.acronym}</span>
                          <span className="block text-sm text-slate-300">{r.athletics.degreeProgram}</span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-2 text-center tabular-nums text-white">{r.goldCount}</td>
                    <td className="py-3 px-2 text-center tabular-nums text-white">{r.silverCount}</td>
                    <td className="py-3 px-2 text-center tabular-nums text-white">{r.bronzeCount}</td>
                    <td className="py-3 px-3 text-right font-black text-unirv-green tabular-nums">{r.totalPoints}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
