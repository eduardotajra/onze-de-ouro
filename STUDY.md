# Estudo: como funciona um jogo de draft com simulação

Notas de aprendizado do projeto. O objetivo aqui não é documentar o jogo de
ninguém, e sim registrar **as decisões técnicas que tomamos** ao construir o
Onze de Ouro, e por quê.

## O gênero

Jogos de "monte o time dos sonhos" combinam duas mecânicas simples:

1. **Draft com sorteio**: o jogo oferece um conjunto aleatório e você escolhe
   uma peça dele. Repete até completar o elenco.
2. **Simulação**: o time montado enfrenta uma sequência de adversários cada vez
   mais fortes, e o resultado sai de um modelo probabilístico.

A graça vem da tensão entre sorte (o que o dado ofereceu) e habilidade (o que
você fez com isso). Partidas curtas e o "quase consegui" alimentam o replay.

## Decisões da nossa engine

### Determinismo por seed

Usamos um PRNG **mulberry32** semeado com um inteiro de 32 bits. A mesma seed
produz a mesma sequência de números, então a partida inteira é reproduzível.
Isso permite o "repetir esta seed", o desafio diário (todo mundo joga a mesma
partida) e o modo Com Amigos (mesma sorte para todos, só as escolhas mudam).

Detalhe importante que descobrimos na prática: usar **um único fluxo** de RNG
para tudo quebra a reprodutibilidade dos adversários, porque eventos de consumo
variável (uma disputa de pênaltis, por exemplo) deslocam a sequência. A solução
foi derivar **dois fluxos independentes** da mesma seed:

- `deriveSimSeed` sorteia os adversários (fixos por seed, independem do time);
- `deriveScoreSeed` sorteia placares, minutos, autores e pênaltis.

### Placar por distribuição de Poisson

Gols em uma partida de futebol são bem modelados por uma distribuição de
Poisson, e é o que a literatura de estatística esportiva costuma usar. Fazemos
dois sorteios independentes por jogo (gols marcados e gols sofridos), com médias
que dependem da diferença de força entre ataque/defesa e o adversário. Uma
diferença de força vira um deslocamento linear da média, com piso em zero.

A ideia de modelar assim é conhecida e foi descrita publicamente em um artigo da
comunidade brasileira sobre jogos do gênero, que serviu de ponto de partida para
os nossos experimentos. Os parâmetros exatos que usamos foram ajustados por
simulação até o jogo ficar "quase ganhável", que é o ponto de equilíbrio
divertido.

### Narrativa da partida

O placar sozinho é frio. Expandimos cada jogo em uma linha do tempo: sorteamos
os acréscimos de cada tempo, distribuímos os gols pelos minutos e escolhemos o
autor com peso por função (centroavante marca muito mais que zagueiro) e por
força de ataque. Tudo determinístico, o que permite revelar minuto a minuto sem
"recalcular" nada.

### Dificuldade crescente

A força do adversário sobe a cada fase. É o que cria a curva de frustração
característica do gênero: a fase de grupos é tranquila, e a chance de título cai
bastante em cada mata-mata. O jogo é desenhado para ser difícil de ganhar, e é
justamente isso que faz clicar em "jogar de novo".

### Arquitetura theme-agnostica

A engine não sabe o que é futebol. Ela conhece `Pack` (um conjunto sorteável),
`Unit` (uma peça com funções e forças), `Formation` (vagas a preencher com
coordenadas) e `StageDef` (fases com curva de dificuldade). Um tema preenche
esses contratos. Trocar futebol por qualquer outro universo é trocar o dataset.

## Acervo fictício

Todos os elencos e jogadores são gerados por algoritmo próprio: nomes montados
por composição de sílabas e forças derivadas de uma força-base por elenco. Isso
mantém o projeto livre de dados de terceiros e de nomes de pessoas reais, e tem
um efeito colateral bom: dá para gerar quantos elencos quisermos, balanceados.

## Aprendizados

- Separar a engine pura da UI foi o que permitiu escrever 46 testes sem montar
  nenhum componente React.
- Testar em "clone limpo" (sem os arquivos locais) revelou dois testes que
  dependiam silenciosamente de dados específicos.
- Jogar cada modo de ponta a ponta no navegador achou bugs que os testes
  unitários não pegam: rótulos errados por modo e uma heurística ruim no
  preenchimento automático.
