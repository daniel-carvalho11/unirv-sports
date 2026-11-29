// Simulador de partida para a demonstração: entra como oficial de mesa e vai lançando gols/faltas
// na partida em andamento, pela API real (mesmo caminho da mesa de controle). Assim o placar ao vivo
// se move na home/painel enquanto você apresenta, sem precisar clicar na mesa.
//
// Uso (dentro de apps/):  npm run demo:simular            -> primeira partida ao vivo do mesário
//                         npm run demo:simular -- 12      -> partida de id 12
// Variáveis opcionais: API_URL (padrão http://localhost:3001), INTERVALO_SEG (padrão 8)

const API_URL = process.env.API_URL ?? 'http://localhost:3001';
const INTERVAL_MS = Number(process.env.INTERVALO_SEG ?? 8) * 1000;
const EMAIL = 'mesario@unirvsports.dev';
const PASSWORD = 'Unirv@2026';

async function call(path, { token, method = 'GET', body } = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status}: ${JSON.stringify(data.message ?? data)}`);
  return data;
}

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const label = (m) => `${m.homeTeam?.athletics.acronym} ${m.homeScore} x ${m.awayScore} ${m.awayTeam?.athletics.acronym}`;

async function main() {
  const { accessToken: token } = await call('/auth/login', { method: 'POST', body: { email: EMAIL, password: PASSWORD } });
  const matches = await call('/matches/officiating', { token });

  const wantedId = Number(process.argv[2]);
  let match = wantedId ? matches.find((m) => m.id === wantedId) : matches.find((m) => m.status === 'IN_PROGRESS');
  if (!match) {
    console.error('Nenhuma partida ao vivo encontrada para o mesário. Rode "npm run db:seed" ou passe o id da partida.');
    console.error('Partidas do mesário:', matches.map((m) => `${m.id}: ${label(m)} [${m.status}]`).join(' | '));
    process.exit(1);
  }

  if (match.status === 'SCHEDULED') {
    match = await call(`/matches/${match.id}/clock`, { token, method: 'POST', body: { action: 'START' } });
    console.log(`▶ Partida iniciada: ${label(match)}`);
  }

  const isSets = match.tournamentSport.sport.type === 'SETS_PARTIALS';
  console.log(`🎮 Simulando ${match.tournamentSport.sport.name} (id ${match.id}): ${label(match)}`);
  console.log(`   Um lance a cada ~${INTERVAL_MS / 1000}s. Ctrl+C para parar.\n`);

  let running = true;
  process.on('SIGINT', () => {
    running = false;
    console.log('\n⏹ Simulação encerrada (a partida continua em andamento).');
    process.exit(0);
  });

  while (running) {
    await new Promise((r) => setTimeout(r, INTERVAL_MS * (0.6 + Math.random() * 0.8)));
    const side = pick(['HOME', 'AWAY']);
    const roll = Math.random();
    try {
      if (isSets || roll < 0.55) {
        match = await call(`/matches/${match.id}/score`, { token, method: 'POST', body: { side, points: 1 } });
        console.log(`${new Date().toLocaleTimeString('pt-BR')}  ⚽ Ponto ${side === 'HOME' ? 'mandante' : 'visitante'} -> ${label(match)}`);
      } else {
        const type = roll < 0.9 ? 'FOUL' : 'YELLOW_CARD';
        match = await call(`/matches/${match.id}/events`, { token, method: 'POST', body: { side, type } });
        console.log(`${new Date().toLocaleTimeString('pt-BR')}  ${type === 'FOUL' ? '🟠 Falta' : '🟨 Cartão amarelo'} (${side === 'HOME' ? 'mandante' : 'visitante'})`);
      }
      if (match.status !== 'IN_PROGRESS') {
        console.log('🏁 A partida foi encerrada na mesa. Fim da simulação.');
        break;
      }
    } catch (err) {
      console.error('Falha ao lançar:', err.message);
    }
  }
}

main().catch((err) => {
  console.error('Erro:', err.message);
  console.error('A API está rodando? Suba com "npm run demo" (ou "npm run dev") em outro terminal.');
  process.exit(1);
});
