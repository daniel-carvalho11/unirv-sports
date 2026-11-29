import { MatchFromApi } from './api';

export type MatchPeriod = 'all' | 'today' | 'tomorrow' | 'week';
export type MatchView = 'upcoming' | 'results';

export interface MatchFilterState {
  query: string;
  sport: string; // nome da modalidade ('' = todas)
  athletics: string; // sigla da atlética ('' = todas)
  period: MatchPeriod;
  view: MatchView;
}

export const EMPTY_FILTERS: MatchFilterState = { query: '', sport: '', athletics: '', period: 'all', view: 'upcoming' };

// Busca sem diferenciar acentos/maiúsculas: "vibora" encontra "Víbora"
export function normalize(text: string) {
  return text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

function startOfDay(date: Date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function inPeriod(iso: string, period: MatchPeriod) {
  if (period === 'all') return true;
  const day = startOfDay(new Date(iso)).getTime();
  const today = startOfDay(new Date()).getTime();
  const oneDay = 86_400_000;
  if (period === 'today') return day === today;
  if (period === 'tomorrow') return day === today + oneDay;
  return day >= today && day < today + 7 * oneDay;
}

export function involves(match: MatchFromApi, acronym: string) {
  return match.homeTeam?.athletics.acronym === acronym || match.awayTeam?.athletics.acronym === acronym;
}

export function filterMatches(matches: MatchFromApi[], f: MatchFilterState) {
  const q = normalize(f.query.trim());

  return matches
    .filter((m) => m.status !== 'CANCELED')
    .filter((m) => (f.view === 'results' ? m.status === 'FINISHED' : m.status !== 'FINISHED'))
    .filter((m) => !f.sport || m.tournamentSport.sport.name === f.sport)
    .filter((m) => !f.athletics || involves(m, f.athletics))
    .filter((m) => inPeriod(m.scheduledAt, f.period))
    .filter((m) => {
      if (!q) return true;
      const haystack = [
        m.homeTeam?.athletics.acronym,
        m.homeTeam?.athletics.name,
        m.homeTeam?.athletics.degreeProgram,
        m.awayTeam?.athletics.acronym,
        m.awayTeam?.athletics.name,
        m.awayTeam?.athletics.degreeProgram,
        m.tournamentSport.sport.name,
        m.locationCourt,
        m.stage,
      ]
        .filter(Boolean)
        .join(' ');
      return normalize(haystack).includes(q);
    })
    .sort((a, b) => {
      if (f.view === 'results') return b.scheduledAt.localeCompare(a.scheduledAt);
      // Ao vivo primeiro, depois por horário
      const live = Number(b.status === 'IN_PROGRESS') - Number(a.status === 'IN_PROGRESS');
      return live || a.scheduledAt.localeCompare(b.scheduledAt);
    });
}

// Mudança de horário/local recente (padrão: últimas 72h) em jogo que ainda não aconteceu
export function hasRecentScheduleChange(match: MatchFromApi, withinHours = 72) {
  if (!match.scheduleChangedAt || match.status !== 'SCHEDULED') return false;
  return Date.now() - new Date(match.scheduleChangedAt).getTime() < withinHours * 3_600_000;
}

export function formatMatchDate(iso: string) {
  const date = new Date(iso);
  return {
    date: date.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' }),
    time: date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
  };
}
