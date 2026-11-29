'use client';

import React from 'react';
import { LOGIN_ENABLED } from '@/lib/launch';

const LINKS = [
  { href: '#jogos', label: 'Jogos' },
  { href: '#ao-vivo', label: 'Ao Vivo', live: true },
  { href: '#ranking', label: 'Ranking' },
  { href: '#modalidades', label: 'Modalidades' },
  { href: '#atleticas', label: 'Atléticas' },
];

function NavLinks({ className }: { className: string }) {
  return (
    <nav aria-label="Seções da página" className={className}>
      {LINKS.map((link) => (
        <a key={link.href} href={link.href} className="hover:text-white transition-colors flex items-center gap-1.5 whitespace-nowrap">
          {link.live && <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />}
          {link.label}
        </a>
      ))}
    </nav>
  );
}

interface NavbarProps {
  onOpenAuth: (type: 'login' | 'register') => void;
}

export function Navbar({ onOpenAuth }: NavbarProps) {
  return (
    <header className="fixed top-0 left-0 right-0 z-40 bg-unirv-dark-navy/90 backdrop-blur-md border-b border-white/10">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-lg sm:text-xl font-black tracking-wider text-white whitespace-nowrap">
            UniRV <span className="text-unirv-green">Esportes</span>
          </span>
        </div>
        <NavLinks className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300" />
        <div className="flex items-center gap-3">
          {LOGIN_ENABLED && (
            <button
              onClick={() => onOpenAuth('login')}
              className="text-sm font-semibold text-white hover:text-unirv-green transition-colors px-3 py-1.5"
            >
              Entrar
            </button>
          )}
          <button
            onClick={() => onOpenAuth('register')}
            className="text-sm font-bold bg-unirv-green hover:bg-unirv-mid-green text-slate-900 px-3 sm:px-4 py-2 rounded-lg whitespace-nowrap transition-all"
          >
            Cadastrar
          </button>
        </div>
      </div>
      {/* No celular os links ficam numa faixa rolável abaixo do topo (antes não havia navegação no mobile) */}
      <NavLinks className="md:hidden flex items-center gap-5 overflow-x-auto px-4 h-11 text-sm font-semibold text-slate-200 border-t border-white/10" />
    </header>
  );
}