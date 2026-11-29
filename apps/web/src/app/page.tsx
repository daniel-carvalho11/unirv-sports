'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Navbar } from '@/components/Navbar';
import { HeroSection } from '@/components/HeroSection';
import { ModalitiesSection } from '@/components/ModalitiesSection';
import { NextMatchesSection } from '@/components/NextMatchesSection';
import { LiveFeedSection } from '@/components/LiveFeedSection';
import { RankingSection } from '@/components/RankingSection';
import { AthleticsGridSection } from '@/components/AthleticsGridSection';
import { ScheduleChangesBanner } from '@/components/ScheduleChangesBanner';
import { Footer } from '@/components/Footer';
import { AuthModal } from '@/components/AuthModal';
import { CountdownTimer } from '@/components/CountDownTimer';
import { LAUNCH_DATE, LOGIN_ENABLED } from '@/lib/launch';
import { AthleticFromApi, getAthletics, getSports, SportFromApi } from '@/lib/api';
import { useLiveMatches } from '@/lib/matches';
import { EMPTY_FILTERS, MatchFilterState } from '@/lib/matchFilters';

const FAVORITE_KEY = 'favoriteAthletics';

// Atlética "minha": a do usuário logado ou a última escolhida no filtro (lembrada no navegador)
function readFavoriteAthletics(): string | null {
  try {
    const user = JSON.parse(localStorage.getItem('user') ?? 'null');
    return user?.athletics?.acronym ?? localStorage.getItem(FAVORITE_KEY);
  } catch {
    return null;
  }
}

export default function Home() {
  const [authModal, setAuthModal] = useState<{ isOpen: boolean; type: 'login' | 'register' }>({
    isOpen: false,
    type: 'login',
  });

  const { matches, status, failed, loaded, lastUpdateAt, rankingVersion } = useLiveMatches();
  const [sports, setSports] = useState<SportFromApi[]>([]);
  const [athletics, setAthletics] = useState<AthleticFromApi[]>([]);
  const [filters, setFilters] = useState<MatchFilterState>(EMPTY_FILTERS);
  const [myAthletics, setMyAthletics] = useState<string | null>(null);

  useEffect(() => {
    getSports().then(setSports).catch(() => undefined);
    getAthletics()
      .then((data) => setAthletics(data))
      .catch(() => undefined)
      .finally(() => setMyAthletics(readFavoriteAthletics()));
  }, []);

  const handleFiltersChange = useCallback((next: MatchFilterState) => {
    setFilters(next);
    if (next.athletics) {
      setMyAthletics((current) => current ?? next.athletics);
      try {
        if (!localStorage.getItem(FAVORITE_KEY)) localStorage.setItem(FAVORITE_KEY, next.athletics);
      } catch {
        /* ignora navegador sem localStorage */
      }
    }
  }, []);

  const goToMatches = (patch: Partial<MatchFilterState>) => {
    handleFiltersChange({ ...EMPTY_FILTERS, ...patch });
    document.getElementById('jogos')?.scrollIntoView({ behavior: 'smooth' });
  };

  const sportNames = useMemo(() => sports.map((s) => s.name), [sports]);
  const athleticsOptions = useMemo(() => athletics.map((a) => ({ acronym: a.acronym, name: a.name })), [athletics]);

  // Com o login bloqueado o modal só abre em modo cadastro
  const handleOpenAuth = (type: 'login' | 'register') => {
    setAuthModal({ isOpen: true, type: LOGIN_ENABLED ? type : 'register' });
  };

  const handleCloseAuth = () => {
    setAuthModal((prev) => ({ ...prev, isOpen: false }));
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 overflow-x-hidden">
      <Navbar onOpenAuth={handleOpenAuth} />
      <ScheduleChangesBanner matches={matches} />
      <HeroSection onOpenAuth={handleOpenAuth} />

      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        <CountdownTimer targetDate={LAUNCH_DATE} title="Abertura Oficial dos Jogos Universitários UniRV" />
      </section>

      <LiveFeedSection matches={matches} status={status} lastUpdateAt={lastUpdateAt} failed={failed} />
      <NextMatchesSection
        matches={matches}
        loaded={loaded}
        failed={failed}
        filters={filters}
        onFiltersChange={handleFiltersChange}
        sports={sportNames}
        athletics={athleticsOptions}
        myAthletics={myAthletics}
      />
      <RankingSection version={rankingVersion} />
      <ModalitiesSection sports={sports} matches={matches} onSelect={(sport) => goToMatches({ sport })} />
      <AthleticsGridSection athletics={athletics} onSelect={(acronym) => goToMatches({ athletics: acronym })} />
      <Footer />

      <AuthModal
        isOpen={authModal.isOpen}
        type={authModal.type}
        onClose={handleCloseAuth}
        onSwitchType={handleOpenAuth}
      />
    </main>
  );
}
