// Tipos centrais da engine. Tudo aqui e theme-agnostico: "futebol" e apenas um
// Theme que preenche estes contratos. Trocar de tema = trocar o objeto Theme.

export type PositionKey = string

export type Mode = 'classic' | 'almanaque'

/** Postura tatica: troca ataque por defesa (ou vice-versa). */
export type Tactic = 'defensivo' | 'equilibrado' | 'ofensivo'

/** Uma unidade selecionavel (no tema futebol = um jogador).
 *  `positions` pode ter mais de uma funcao: o jogador escolhe a vaga. */
export interface Unit {
  id: string
  name: string
  packId: string
  positions: PositionKey[]
  attack: number
  defense: number
  rating: number
}

/** Um conjunto sorteavel pelo "dado" (no tema futebol = uma selecao/elenco). */
export interface Pack {
  id: string
  name: string
  /** emoji exibido junto ao nome (ex.: bandeira do pais). */
  icon?: string
  units: Unit[]
}

/** Uma posicao do tema (ex.: Goleiro). */
export interface PositionDef {
  key: PositionKey
  name: string
  short: string
}

/** Coordenada de um slot no campo (percentuais; y=0 topo/ataque, y=100 gol). */
export interface SlotCoord {
  x: number
  y: number
}

/** Uma formacao = a lista de posicoes a preencher + onde ficam no campo. */
export interface Formation {
  id: string
  name: string
  slots: PositionKey[]
  coords: SlotCoord[]
}

/** Uma fase do torneio. Grupos pode ter varios jogos; mata-mata tem 1. */
export interface StageDef {
  id: string
  name: string
  kind: 'group' | 'knockout'
  /** forca do adversario sorteada por jogo em [min, max] (use min==max para fixo). */
  strengthMin: number
  strengthMax: number
  matches: number
  /** so para fase de grupos: pontos minimos para avancar. */
  advanceThreshold?: number
  isFinal?: boolean
}

/** Textos do tema, para a UI nao ter nada "chumbado" de futebol. */
export interface ThemeLabels {
  unitSingular: string
  unitPlural: string
  packSingular: string
  rollVerb: string
  simulateVerb: string
  championTitle: string
}

/** O contrato que todo tema implementa. */
export interface Theme {
  id: string
  name: string
  labels: ThemeLabels
  positions: PositionDef[]
  formations: Formation[]
  stages: StageDef[]
  packs: Pack[]
}

/** Um gol, com tempo, minuto (e acrescimo) e autor. */
export interface GoalEvent {
  half: 1 | 2
  /** minuto de jogo (1-45 no 1T, 46-90 no 2T). */
  minute: number
  /** minuto de acrescimo (ex.: 45+2 => minute=45, plus=2). */
  plus?: number
  /** true = gol do adversario. */
  opp: boolean
  scorer: string
}

/** Uma cobranca de penalti na disputa. */
export interface PenaltyKick {
  opp: boolean
  scored: boolean
  /** true se ja em morte subita. */
  suddenDeath: boolean
}

/** Disputa de penaltis completa. */
export interface PenaltyShootout {
  kicks: PenaltyKick[]
  pro: number
  sofr: number
  won: boolean
  wentToSuddenDeath: boolean
}

/** Resultado de um jogo individual, com narrativa completa. */
export interface MatchResult {
  stageId: string
  stageName: string
  matchIndex: number
  opponentName: string
  opponentIcon?: string
  opponentStrength: number
  golsPro: number
  golsSofr: number
  goals: GoalEvent[]
  /** acrescimos do 1T e do 2T (minutos). */
  stoppage1: number
  stoppage2: number
  won: boolean
  draw: boolean
  decidedOnPenalties: boolean
  pens?: PenaltyShootout
}

/** Resumo final da campanha. */
export interface RunOutcome {
  champion: boolean
  eliminatedAtStageId: string | null
  eliminatedAtStageName: string | null
  invicto: boolean
  hadSevenToZero: boolean
  biggestWin: MatchResult | null
  teamAttack: number
  teamDefense: number
}

/** Um slot do time a ser preenchido no draft. */
export interface DraftSlot {
  index: number
  position: PositionKey
  unit: Unit | null
}

/** Formato da competicao. */
export type ModeKind = 'copa' | 'copaCustom' | 'liga' | 'relampago' | 'eras'

/** Configuracao da partida (modo de jogo + variantes). */
export interface RunConfig {
  kind: ModeKind
  /** conta para perfil/artilharia? (modo livre fica fora do ranking) */
  ranked: boolean
  /** escalacao livre, sem dado (modo livre do 7a0). */
  freeDraft: boolean
  /** packs participantes nos modos personalizados (adversarios). */
  packIds: string[]
  /** aumento de dificuldade (carreira). */
  boost: number
  /** modo carreira: encadeia copas seguidas. */
  career: boolean
  /** edicao atual da carreira (1 = primeira copa). */
  careerEdition: number
  /** trocas de elenco restantes antes de simular (carreira). */
  swapsLeft: number
}

/** Linha de tabela de classificacao (grupos da copa ou liga). */
export interface TableRow {
  name: string
  icon?: string
  mine: boolean
  pts: number
  j: number
  v: number
  e: number
  d: number
  gp: number
  gc: number
}

/** Estado completo de uma partida. Plano/serializavel (sem instancias de RNG). */
export interface RunState {
  seed: number
  themeId: string
  mode: Mode
  tactic: Tactic
  formationId: string
  config: RunConfig
  phase: 'draft' | 'simulated'
  slots: DraftSlot[]
  /** quantas vezes o dado foi rolado (define qual pack aparece, via seed). */
  rollIndex: number
  /** re-sorteios restantes no draft (como no 7a0: comeca com 3). */
  rerollsLeft: number
  /** filtro do proximo sorteio apos um re-sorteio (outra selecao / outra copa). */
  rollBias: { kind: 'team' | 'cup'; packId: string } | null
  currentPack: Pack | null
  results: MatchResult[]
  outcome: RunOutcome | null
  /** classificacao (fase de grupos da copa ou liga), quando existir. */
  table: TableRow[] | null
}
