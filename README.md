# Onze de Ouro

Projeto de **estudo**: um jogo de **draft e simulação determinística** feito do
zero. Você rola um dado, recebe um elenco de uma era, escala um craque por vaga
e simula um torneio inteiro. A mesma seed sempre gera a mesma partida.

A engine é **theme-agnostica**: futebol é só o primeiro tema, e criar outro é
questão de trocar o dataset.

> Projeto pessoal, educativo, sem fins comerciais e sem vínculo com nenhum outro
> jogo ou empresa. Inspirado no gênero popularizado pelo
> [7a0](https://7a0.com.br), sem usar nada dele. Todos os elencos e jogadores
> aqui são **fictícios**. Ver [AVISO-LEGAL.md](AVISO-LEGAL.md).

## Rodar

```bash
npm install
npm run dev        # abre o jogo (Vite, localhost:5173)
npm run test       # testes da engine (Vitest)
npm run typecheck  # checagem de tipos
npm run build      # build de produção
```

## O que o jogo tem

- **Modos**: Copa Clássica, Copa Personalizada, Liga (pontos corridos com
  tabela), Copa Relâmpago (mata-mata direto), Duelo de Eras, Carreira (torneios
  encadeados) e Com Amigos (passa e joga, todos com a mesma seed).
- **Draft**: sorteio com roleta, cartão do elenco sorteado, até 3 re-sorteios
  (outro elenco / outra era), campo central com escalação, jogadores com mais de
  uma função escolhem a vaga, e reposicionamento depois de escalado.
- **Configuração**: 8 formações, estilo (defensivo/equilibrado/ofensivo, que muda
  a composição do meio-campo) e dificuldade (clássico, almanaque e livre).
- **Transmissão**: jogos revelados minuto a minuto, com placar ao vivo,
  1º/2º tempo, acréscimos, gol com minuto e autor, pênaltis chute a chute com
  morte súbita, modos jogo a jogo/automático e 4 velocidades.
- **Extras**: desafio do dia com tema, perfil com artilharia, acervo navegável,
  card PNG para compartilhar e dois temas visuais.

## Arquitetura

```
src/
  engine/       # TS puro, sem React, 100% testável
    rng.ts          PRNG mulberry32 (seed 32 bits) + fluxos derivados
    poisson.ts      amostrador de Poisson (Knuth)
    simulation.ts   fórmulas de gols, narrativa da partida, pênaltis
    draft.ts        sorteio determinístico: f(seed, rollIndex)
    tournament.ts   campanha por fases, com força crescente
    formats.ts      liga, mata-mata e dinastia
    engine.ts       API da partida (initRun, roll, pickUnit, simulate)
  themes/football/  tema plugável: posições, formações, fases e acervo
  state/            reducer (setup → draft → transmissão → resumo)
  screens/          Home, Setup, Draft, Sim, Result, Perfil, Acervo, Sobre
  components/       Pitch, BoxScore, UnitCard, StageRow, Flag
```

### Determinismo

A **seed** define a partida inteira. Dois fluxos de RNG derivam dela:
`deriveSimSeed` sorteia os adversários (fixos por seed, independem do seu time)
e `deriveScoreSeed` sorteia placares e narrativa. Por isso "Repetir esta seed"
reproduz a partida, e trocar o time muda os placares mas **não** os adversários.

## Base de dados

O jogo vem com um **acervo fictício** gerado por algoritmo
(`src/themes/football/data.fictional.ts`): 32 elencos de nações inventadas, com
nomes montados por composição de sílabas e forças determinísticas. Não depende
de nenhuma fonte externa.

Se quiser experimentar a engine com outra base **na sua própria máquina**, o
carregador aceita arquivos opcionais `src/themes/football/*.local.ts` que
exportem um array de `Pack`. Esses arquivos são ignorados pelo git de propósito:
dados de terceiros e nomes de pessoas reais não devem ir para um repositório
público. Ver [AVISO-LEGAL.md](AVISO-LEGAL.md).

## Criar um tema novo

1. Crie `src/themes/<tema>/` com o dataset e a config (posições, formações com
   coordenadas, fases e textos), implementando o tipo `Theme`.
2. Troque o tema ativo em `src/state/gameReducer.ts`.
3. Engine e UI não mudam.

## Licença

MIT (ver [LICENSE](LICENSE)).
