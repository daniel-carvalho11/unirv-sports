import { useCallback, useEffect, useRef, useState } from 'react';
import { API_URL, apiFetch, getMatches, MatchFromApi } from './api';

export type MatchSide = 'HOME' | 'AWAY';
export type ClockAction = 'START' | 'PAUSE' | 'FINISH';
export type LiveEventType = 'FOUL' | 'YELLOW_CARD' | 'RED_CARD';

export interface MatchEventFromApi {
  id: number;
  type: 'GOAL_POINT' | 'FOUL' | 'YELLOW_CARD' | 'RED_CARD' | 'SET_PARTIAL' | 'TIME_NOTE_RECORD';
  teamId: number | null;
  recordedValue: string | null;
  matchTimeSec: number | null;
  createdAt: string;
  team: { id: number; athletics: { acronym: string } } | null;
}

export interface LiveMatch extends MatchFromApi {
  events: MatchEventFromApi[];
}

export function getMatch(id: number) {
  return apiFetch<LiveMatch>(`/matches/${id}`, {}, 'Partida não encontrada.');
}

export function getOfficiatingMatches() {
  return apiFetch<LiveMatch[]>('/matches/officiating', {}, 'Falha ao carregar suas partidas.');
}

function post(id: number, path: string, body?: unknown) {
  return apiFetch<LiveMatch>(
    `/matches/${id}/${path}`,
    { method: 'POST', body: body ? JSON.stringify(body) : undefined },
    'Falha ao atualizar a partida.',
  );
}

export const controlClock = (id: number, action: ClockAction) => post(id, 'clock', { action });
export const addScore = (id: number, side: MatchSide, points: number) => post(id, 'score', { side, points });
export const addEvent = (id: number, side: MatchSide, type: LiveEventType) => post(id, 'events', { side, type });
export const closeSet = (id: number) => post(id, 'sets/close');

export type LiveStatus = 'connecting' | 'live' | 'reconnecting';

interface LiveHandlers {
  onMatch?: (match: LiveMatch) => void;
  onRanking?: () => void;
  // Chamado ao reconectar, ao voltar para a aba e enquanto estiver sem conexão: recarrega o estado completo
  // para não perder lances que aconteceram enquanto o SSE estava caído
  onResync?: () => void;
  onStatus?: (status: LiveStatus) => void;
}

// A API manda um "ping" a cada 15s. Sem nenhuma mensagem por mais que isso, a conexão morreu em silêncio.
const STALE_AFTER_MS = 40_000;
const FALLBACK_POLL_MS = 10_000;

// Conexão de tempo real (Server-Sent Events) resistente a quedas. Retorna a função para encerrar.
// Antes: um EventSource simples, que travava sem aviso quando a rede/proxy derrubava a conexão
// (queixa nº 1 da pesquisa: "o placar ao vivo travou várias vezes, tive que recarregar a página").
export function connectLive(handlers: LiveHandlers) {
  let source: EventSource | null = null;
  let lastMessageAt = Date.now();
  let hadError = false;
  let retryDelay = 1_000;
  let retryTimer: ReturnType<typeof setTimeout> | undefined;
  let lastPollAt = 0;
  let closed = false;
  let paused = false; // aba em segundo plano: conexão fechada para liberar o limite de conexões do navegador

  const setStatus = (status: LiveStatus) => handlers.onStatus?.(status);
  const touch = () => {
    lastMessageAt = Date.now();
  };

  const open = () => {
    if (closed) return;
    source?.close();
    touch();
    source = new EventSource(`${API_URL}/matches/live/stream`);

    source.onopen = () => {
      touch();
      retryDelay = 1_000;
      setStatus('live');
      if (hadError) handlers.onResync?.();
      hadError = false;
    };

    source.onerror = () => {
      hadError = true;
      setStatus('reconnecting');
      // CLOSED: o navegador desistiu de reconectar sozinho, então reabrimos com espera crescente (até 15s)
      if (source?.readyState === EventSource.CLOSED) scheduleReopen();
    };

    source.addEventListener('ping', touch);
    source.addEventListener('match-update', (event) => {
      touch();
      handlers.onMatch?.(JSON.parse((event as MessageEvent).data));
    });
    source.addEventListener('ranking-update', () => {
      touch();
      handlers.onRanking?.();
    });
  };

  const scheduleReopen = () => {
    clearTimeout(retryTimer);
    retryTimer = setTimeout(open, retryDelay);
    retryDelay = Math.min(retryDelay * 2, 15_000);
  };

  // Vigia: conexão parada (sem ping) é reaberta; enquanto estiver caída, busca o estado por polling
  const watchdog = setInterval(() => {
    if (paused) return;
    const stale = Date.now() - lastMessageAt > STALE_AFTER_MS;
    if (stale && !hadError) {
      hadError = true;
      setStatus('reconnecting');
      open();
    }
    if (hadError && Date.now() - lastPollAt > FALLBACK_POLL_MS) {
      lastPollAt = Date.now();
      handlers.onResync?.();
    }
  }, 5_000);

  // O navegador só mantém ~6 conexões abertas por servidor (HTTP/1.1). Com várias abas do sistema abertas, cada SSE
  // ocupa uma e a 7ª aba trava. Por isso a aba que vai para segundo plano solta a conexão e, ao voltar,
  // reconecta e recarrega o estado (também cobre celular bloqueado).
  const onVisible = () => {
    if (document.visibilityState === 'hidden') {
      paused = true;
      clearTimeout(retryTimer);
      source?.close();
      source = null;
      return;
    }
    handlers.onResync?.();
    if (paused || !source || Date.now() - lastMessageAt > STALE_AFTER_MS) {
      paused = false;
      open();
    }
  };
  document.addEventListener('visibilitychange', onVisible);
  window.addEventListener('online', onVisible);

  setStatus('connecting');
  if (document.visibilityState === 'hidden') paused = true;
  else open();

  return () => {
    closed = true;
    clearInterval(watchdog);
    clearTimeout(retryTimer);
    document.removeEventListener('visibilitychange', onVisible);
    window.removeEventListener('online', onVisible);
    source?.close();
  };
}

// Atalho para quem só precisa das partidas (mesa de controle)
export function subscribeLiveMatches(onUpdate: (match: LiveMatch) => void, onResync?: () => void) {
  return connectLive({ onMatch: onUpdate, onResync });
}

// Substitui a partida atualizada dentro de uma lista (ou acrescenta, se for nova)
export function mergeMatch<T extends MatchFromApi>(list: T[], updated: T) {
  if (!list.some((m) => m.id === updated.id)) return [...list, updated];
  return list.map((m) => (m.id === updated.id ? { ...m, ...updated } : m));
}

// Lista de partidas sempre atualizada: carga inicial + SSE + ressincronização automática.
// `rankingVersion` muda quando o ranking é alterado ou uma partida termina (para a tabela recarregar).
export function useLiveMatches(enabled = true) {
  const [matches, setMatches] = useState<MatchFromApi[]>([]);
  const [status, setStatus] = useState<LiveStatus>('connecting');
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [lastUpdateAt, setLastUpdateAt] = useState<number | null>(null);
  const [rankingVersion, setRankingVersion] = useState(0);
  const statusById = useRef(new Map<number, MatchFromApi['status']>());

  const reload = useCallback(() => {
    getMatches()
      .then((data) => {
        data.forEach((m) => statusById.current.set(m.id, m.status));
        setMatches(data);
        setFailed(false);
        setLoaded(true);
        setLastUpdateAt(Date.now());
      })
      .catch(() => {
        setFailed(true);
        setLoaded(true);
      });
  }, []);

  useEffect(() => {
    if (!enabled) return;
    reload();
    return connectLive({
      onStatus: setStatus,
      onResync: () => {
        reload();
        setRankingVersion((v) => v + 1);
      },
      onRanking: () => setRankingVersion((v) => v + 1),
      onMatch: (updated) => {
        const previous = statusById.current.get(updated.id);
        statusById.current.set(updated.id, updated.status);
        if (updated.status === 'FINISHED' && previous !== 'FINISHED') setRankingVersion((v) => v + 1);
        setMatches((prev) => mergeMatch(prev, updated));
        setLastUpdateAt(Date.now());
      },
    });
  }, [enabled, reload]);

  return { matches, setMatches, status, failed, loaded, lastUpdateAt, rankingVersion, reload };
}

export function formatClock(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

// Cronômetro exibido: parte do tempo calculado pela API e soma os segundos passados desde que essa versão chegou.
// Cada atualização do servidor (SSE ou resposta de ação) reancora o valor, então não acumula desvio.
export function useMatchClock(match: Pick<MatchFromApi, 'elapsedSeconds' | 'clockRunning'> | null) {
  const [ticks, setTicks] = useState(0);
  const [lastMatch, setLastMatch] = useState(match);

  if (match !== lastMatch) {
    setLastMatch(match);
    setTicks(0);
  }

  const running = !!match?.clockRunning;
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setTicks((t) => t + 1), 1000);
    return () => clearInterval(timer);
  }, [running, match]);

  if (!match) return 0;
  return match.elapsedSeconds + (running ? ticks : 0);
}
