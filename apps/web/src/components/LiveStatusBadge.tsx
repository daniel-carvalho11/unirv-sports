'use client';

import { useEffect, useState } from 'react';
import { LiveStatus } from '@/lib/matches';

function secondsAgo(timestamp: number | null) {
  if (!timestamp) return null;
  return Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
}

// Mostra ao usuário se o placar está mesmo ao vivo (antes ele não tinha como saber que a conexão caiu)
export function LiveStatusBadge({ status, lastUpdateAt }: { status: LiveStatus; lastUpdateAt?: number | null }) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setTick((t) => t + 1), 10_000);
    return () => clearInterval(timer);
  }, []);

  const ago = secondsAgo(lastUpdateAt ?? null);
  const agoLabel = ago === null ? '' : ago < 15 ? ' • atualizado agora' : ` • atualizado há ${ago < 60 ? `${ago}s` : `${Math.floor(ago / 60)} min`}`;

  if (status === 'live') {
    return (
      <span role="status" className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-300">
        <span className="w-2 h-2 rounded-full bg-emerald-400" />
        Conectado ao vivo{agoLabel}
      </span>
    );
  }

  return (
    <span role="status" className="inline-flex items-center gap-2 text-xs font-semibold text-amber-300">
      <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
      {status === 'connecting' ? 'Conectando ao placar ao vivo…' : 'Conexão instável, reconectando… (o placar segue sendo atualizado)'}
    </span>
  );
}
