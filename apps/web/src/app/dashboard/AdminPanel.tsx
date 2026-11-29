'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AthleticFromApi,
  getAthletics,
  getRanking,
  getTournaments,
  MatchFromApi,
  RankingFromApi,
  updateMatch,
  upsertRanking,
} from '@/lib/api';
import { formatMatchDate } from '@/lib/matchFilters';
import { AthleticLogo } from '@/components/AthleticLogo';

// Pontuação do ranking olímpico por medalha (ajuste aqui se o regulamento mudar)
const POINTS = { gold: 5, silver: 3, bronze: 1 };

// ISO -> valor de <input type="datetime-local"> no fuso do navegador
function toLocalInput(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const inputClass =
  'w-full rounded-xl border border-slate-700 bg-slate-800 text-white text-base sm:text-sm py-2 px-3 outline-none focus:border-unirv-green';

function RescheduleRow({ match, onError }: { match: MatchFromApi; onError: (err: unknown) => void }) {
  const [when, setWhen] = useState(toLocalInput(match.scheduledAt));
  const [court, setCourt] = useState(match.locationCourt ?? '');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const dirty = when !== toLocalInput(match.scheduledAt) || court !== (match.locationCourt ?? '');
  const { date, time } = formatMatchDate(match.scheduledAt);

  const save = async () => {
    setSaving(true);
    setSaved(false);
    try {
      await updateMatch(match.id, { scheduledAt: new Date(when).toISOString(), locationCourt: court });
      setSaved(true);
    } catch (err) {
      onError(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 grid grid-cols-1 lg:grid-cols-[1.4fr_1fr_1fr_auto] gap-3 items-end">
      <div>
        <p className="font-black text-white">
          {match.homeTeam?.athletics.acronym ?? 'A definir'} x {match.awayTeam?.athletics.acronym ?? 'A definir'}
        </p>
        <p className="text-sm text-slate-300">
          {match.tournamentSport.sport.name} • atual: {date} às {time}
        </p>
      </div>
      <label className="block">
        <span className="block text-xs font-bold text-slate-300 uppercase mb-1">Nova data e hora</span>
        <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} className={inputClass} />
      </label>
      <label className="block">
        <span className="block text-xs font-bold text-slate-300 uppercase mb-1">Local</span>
        <input value={court} onChange={(e) => setCourt(e.target.value)} maxLength={100} className={inputClass} />
      </label>
      <div className="flex flex-col gap-1">
        <button
          onClick={save}
          disabled={!dirty || saving}
          className="px-4 py-2.5 rounded-xl bg-unirv-green text-slate-950 font-bold text-sm disabled:opacity-40"
        >
          {saving ? 'Salvando…' : 'Salvar e avisar'}
        </button>
        {saved && <span className="text-xs text-emerald-300 font-semibold">✓ Todos com o site aberto foram avisados</span>}
      </div>
    </div>
  );
}

type Medal = 'gold' | 'silver' | 'bronze';

function Stepper({ row, field, icon, onChange }: { row: MedalRow; field: Medal; icon: string; onChange: (row: MedalRow, field: Medal, delta: number) => void }) {
  return (
    <div className="flex items-center gap-1 justify-center">
      <button aria-label={`Remover ${icon}`} onClick={() => onChange(row, field, -1)} className="w-8 h-8 rounded-lg bg-slate-800 text-white font-black">
        −
      </button>
      <span className="w-12 text-center tabular-nums text-white font-bold">
        {icon} {row[field]}
      </span>
      <button aria-label={`Adicionar ${icon}`} onClick={() => onChange(row, field, 1)} className="w-8 h-8 rounded-lg bg-slate-800 text-white font-black">
        +
      </button>
    </div>
  );
}

interface MedalRow {
  athleticsId: number;
  gold: number;
  silver: number;
  bronze: number;
}

function RankingEditor({ onError }: { onError: (err: unknown) => void }) {
  const [athletics, setAthletics] = useState<AthleticFromApi[]>([]);
  const [ranking, setRanking] = useState<RankingFromApi[]>([]);
  const [tournamentId, setTournamentId] = useState<number | null>(null);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [edits, setEdits] = useState<Record<number, MedalRow>>({});
  const onErrorRef = useRef(onError);
  useEffect(() => {
    onErrorRef.current = onError;
  });

  useEffect(() => {
    Promise.all([getAthletics(), getRanking(), getTournaments()])
      .then(([ath, rank, tournaments]) => {
        setAthletics(ath);
        setRanking(rank);
        const current = rank[0]?.tournamentId ?? tournaments.find((t) => t.status === 'IN_PROGRESS')?.id ?? tournaments[0]?.id ?? null;
        setTournamentId(current);
      })
      .catch((err) => onErrorRef.current(err));
  }, []);

  const rows = useMemo(
    () =>
      athletics.map((a) => {
        const r = ranking.find((x) => x.athleticsId === a.id);
        return edits[a.id] ?? { athleticsId: a.id, gold: r?.goldCount ?? 0, silver: r?.silverCount ?? 0, bronze: r?.bronzeCount ?? 0 };
      }),
    [athletics, ranking, edits],
  );

  const change = (row: MedalRow, field: Medal, delta: number) =>
    setEdits((prev) => ({ ...prev, [row.athleticsId]: { ...row, [field]: Math.max(0, row[field] + delta) } }));

  const save = async (row: MedalRow) => {
    if (!tournamentId) return;
    setSavingId(row.athleticsId);
    try {
      const saved = await upsertRanking({
        tournamentId,
        athleticsId: row.athleticsId,
        goldCount: row.gold,
        silverCount: row.silver,
        bronzeCount: row.bronze,
        totalPoints: row.gold * POINTS.gold + row.silver * POINTS.silver + row.bronze * POINTS.bronze,
      });
      setRanking((prev) => [...prev.filter((r) => r.athleticsId !== row.athleticsId), saved]);
      setEdits((prev) => {
        const next = { ...prev };
        delete next[row.athleticsId];
        return next;
      });
    } catch (err) {
      onError(err);
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-slate-300 uppercase text-xs tracking-wider border-b border-slate-800">
            <th className="py-3 pr-4">Atlética</th>
            <th className="py-3 text-center">Ouro</th>
            <th className="py-3 text-center">Prata</th>
            <th className="py-3 text-center">Bronze</th>
            <th className="py-3 text-center">Pontos</th>
            <th className="py-3" />
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const ath = athletics.find((a) => a.id === row.athleticsId)!;
            const dirty = !!edits[row.athleticsId];
            return (
              <tr key={row.athleticsId} className="border-b border-slate-800/60">
                <td className="py-2 pr-4">
                  <div className="flex items-center gap-2">
                    <AthleticLogo athletics={ath} size="w-8 h-8" />
                    <span className="font-bold text-white">{ath.acronym}</span>
                  </div>
                </td>
                <td className="py-2">
                  <Stepper row={row} field="gold" icon="🥇" onChange={change} />
                </td>
                <td className="py-2">
                  <Stepper row={row} field="silver" icon="🥈" onChange={change} />
                </td>
                <td className="py-2">
                  <Stepper row={row} field="bronze" icon="🥉" onChange={change} />
                </td>
                <td className="py-2 text-center font-black text-unirv-green tabular-nums">
                  {row.gold * POINTS.gold + row.silver * POINTS.silver + row.bronze * POINTS.bronze}
                </td>
                <td className="py-2 text-right">
                  <button
                    onClick={() => save(row)}
                    disabled={!dirty || savingId === row.athleticsId}
                    className="px-3 py-2 rounded-xl bg-unirv-green text-slate-950 font-bold text-sm disabled:opacity-30"
                  >
                    {savingId === row.athleticsId ? 'Salvando…' : 'Salvar'}
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function AdminPanel({ matches, onError }: { matches: MatchFromApi[]; onError: (err: unknown) => void }) {
  const scheduled = useMemo(
    () => matches.filter((m) => m.status === 'SCHEDULED').sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt)),
    [matches],
  );

  return (
    <div className="space-y-8">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
        <div>
          <h2 className="text-xl font-black text-white">Reagendar jogos</h2>
          <p className="text-sm text-slate-300 mt-1">
            Ao salvar, a home e o painel de todo mundo mostram o aviso &quot;Horário alterado&quot; na hora, sem recarregar.
          </p>
        </div>
        {scheduled.length === 0 ? (
          <p className="text-sm text-slate-400">Nenhum jogo agendado.</p>
        ) : (
          scheduled.map((m) => <RescheduleRow key={`${m.id}-${m.scheduledAt}-${m.locationCourt}`} match={m} onError={onError} />)
        )}
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
        <div>
          <h2 className="text-xl font-black text-white">Ranking olímpico</h2>
          <p className="text-sm text-slate-300 mt-1">
            Lance as medalhas de cada atlética. Pontos: ouro {POINTS.gold}, prata {POINTS.silver}, bronze {POINTS.bronze}. O
            ranking da home atualiza assim que você salva.
          </p>
        </div>
        <RankingEditor onError={onError} />
      </div>
    </div>
  );
}
