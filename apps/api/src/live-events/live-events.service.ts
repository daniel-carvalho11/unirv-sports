import { Injectable, MessageEvent } from '@nestjs/common';
import { Observable, Subject, interval, map, merge } from 'rxjs';

// Intervalo do "ping" enviado a quem está conectado no SSE. Sem tráfego, proxies e o navegador derrubam
// a conexão ociosa em silêncio e o placar "congela" (problema relatado na pesquisa de usabilidade).
export const HEARTBEAT_MS = 15_000;

export type LiveEventType = 'match-update' | 'ranking-update';

// Canal único em memória: partidas (mesa/admin) e ranking publicam aqui, e o SSE repassa para o front
@Injectable()
export class LiveEventsService {
  private readonly events$ = new Subject<MessageEvent>();

  emit(type: LiveEventType, data: object) {
    this.events$.next({ type, data });
  }

  stream(): Observable<MessageEvent> {
    const heartbeat$ = interval(HEARTBEAT_MS).pipe(
      map(() => ({
        type: 'ping',
        data: { serverTime: new Date().toISOString() },
      })),
    );
    return merge(this.events$, heartbeat$);
  }
}
