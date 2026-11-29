# 🎤 Roteiro de Demonstração — UniRV Sports

Cenário local para apresentar e avaliar o sistema no notebook, com base na **pesquisa de usabilidade (15 respostas, 28/11/2026)**.

## 1. Preparar (10 min antes)

```bash
cd apps
npm run demo          # aplica migrations, recria o cenário (seed) e sobe API (3001) + Web (3000)
```

Em um **segundo terminal** (quando quiser o placar se mexendo sozinho):

```bash
cd apps
npm run demo:simular  # o "mesário robô" lança gols/faltas no jogo ao vivo a cada ~8s (Ctrl+C para parar)
```

> O seed usa horários **relativos ao momento em que roda**: rode `npm run demo` pouco antes da apresentação
> (o jogo FAMERV x GRIFO fica marcado para começar 10 minutos depois).

### Janelas (cada perfil em um navegador/janela separada)

O login fica salvo no navegador, então **dois perfis não podem dividir a mesma janela**. Sugestão:

| Janela | Perfil | Onde |
|---|---|---|
| A | Visitante (sem login), home | Chrome normal |
| B | `admin@unirvsports.dev` | Chrome anônimo |
| C | `atleta.famerv@unirvsports.dev` | Firefox |
| D | `mesario@unirvsports.dev` | Firefox privativo |

Senha de todos: `Unirv@2026`. Abas em segundo plano liberam a conexão ao vivo sozinhas e, ao voltar, atualizam na hora.

## 2. Roteiro (problema da pesquisa → o que mostrar)

| # | O que a pesquisa apontou | O que demonstrar |
|---|---|---|
| 1 | **Placar ao vivo trava** (Q20, média 4,27/5: o pior item). "Tive que recarregar a página" | Home (A) na seção *Placar ao Vivo* com o simulador rodando: o placar muda sozinho. Selo **"Conectado ao vivo • atualizado agora"**. Para mostrar que não se perde nada, troque para outra aba por alguns lances e volte: a conexão é refeita e o placar já aparece certo, sem F5. Se a conexão cair, o selo avisa *"Conexão instável, reconectando…"* e o placar continua atualizando por consulta automática até reconectar. |
| 2 | **Busca e filtros não ajudam** (Q10, 4,00). "Queria filtrar os jogos só da minha atlética" | Seção *Jogos e Resultados*: digite "medicina" ou "vibora" na busca, filtre por modalidade e data, alterne *Resultados*. Clique num escudo em *Atléticas* ou numa modalidade: a lista já vem filtrada. Botão "Só a minha atlética". |
| 3 | **Mensagens de erro vagas** (Q21: ninguém concordou que fossem claras). "Não dizia qual campo estava errado" | *Cadastrar* com e-mail `joao@gmail` e senha `12345`: cada campo mostra o próprio erro ("faltam 3 caracteres"). Tente `torcedor@unirvsports.dev`: "Este e-mail já está cadastrado", apontando o campo. |
| 4 | **Mudança de horário passa despercebida** (Q16). "Só fiquei sabendo pelo WhatsApp" | A home já mostra a faixa amarela *Mudança na programação* (GRIFO x ENTORSE). No admin (B), em *Gerenciar Jogos e Ranking*, mude o horário de FAMERV x NEUROTICA e clique *Salvar e avisar*: a faixa e o selo **"⚠ Horário alterado"** aparecem na hora na home (A) e viram aviso no painel do atleta (C). |
| 5 | **Ranking desatualizado** (Q24). "Demorou para atualizar depois do vôlei" | No admin (B), dê +1 ouro para a FAMERV e salve: o *Ranking Olímpico* da home (A) reordena na hora, com o aviso "Ranking atualizado agora". |
| 6 | **Notificação quando o jogo começa** (sugestão aberta) | No atleta (C), clique *Ativar notificações*. No mesário (D), *Minhas Partidas* → FAMERV x GRIFO → *Abrir Mesa* → *Iniciar*: o atleta recebe "🔴 Começou agora: FAMERV x GRIFO". |
| 7 | **Texto pequeno no celular** (Q14) e **elementos que parecem clicáveis mas não fazem nada** (Q18) | DevTools (F12) → modo celular: menu rolável no topo, fontes mínimas de 12px, campos com 16px (sem zoom automático no iPhone). Modalidades e atléticas agora são botões que levam aos jogos. |
| 8 | **Páginas lentas** (Q19) | Escudos reduzidos de 7,4 MB para 0,8 MB. Os dados da home vêm todos do banco (antes "Próximos Confrontos" eram dados fixos, e por isso inconsistentes). |

## 3. Pontos fortes confirmados pela pesquisa (mantidos)

- Escudos e cores das atléticas ajudam a identificar as equipes (**Q17: 15/15 concordaram**, média 4,47)
- Visual moderno (Q13, 4,07) e botões principais fáceis de achar (Q15, 4,07)

## 4. Próximos passos (sugestões ainda não implementadas)

- Inscrição de vários atletas de uma vez (pedido da diretoria)
- Busca por nome de atleta (exige definir o que é público por causa da LGPD)
- Notificação push com o site fechado (hoje o aviso funciona com o site aberto)

## Se algo der errado

| Sintoma | Solução |
|---|---|
| Porta 3000/3001 ocupada | Feche o outro terminal com `npm run dev` ou rode `fuser -k 3000/tcp 3001/tcp` |
| Placar parado no jogo ao vivo | Rode `npm run db:seed` (zera o cenário) e de novo `npm run demo:simular` |
| Jogo FAMERV x GRIFO já começou ou passou do horário | Rode `npm run db:seed` de novo: as datas são recalculadas a partir de agora |
