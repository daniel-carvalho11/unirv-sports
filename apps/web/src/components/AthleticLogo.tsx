'use client';

import { useState } from 'react';

interface LogoInfo {
  name?: string;
  acronym?: string;
  logoUrl?: string | null;
}

// Escudo da atlética, com a sigla como reserva quando não há imagem
export function AthleticLogo({ athletics, size = 'w-8 h-8' }: { athletics?: LogoInfo | null; size?: string }) {
  const [failed, setFailed] = useState(false);

  if (!athletics?.logoUrl || failed) {
    return (
      <span
        className={`${size} rounded-lg bg-slate-800 text-[11px] font-black text-slate-300 flex items-center justify-center shrink-0`}
        aria-hidden
      >
        {athletics?.acronym?.slice(0, 3) ?? '?'}
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={athletics.logoUrl}
      alt={`Escudo ${athletics.name ?? athletics.acronym ?? ''}`}
      className={`${size} object-contain shrink-0`}
      onError={() => setFailed(true)}
    />
  );
}
