import type {
  Theme, RunState, RunConfig, Mode, Tactic, DraftSlot, Formation, Pack, PositionKey, Unit,
} from './types'
import { packForRoll } from './draft'
import { runTournament } from './tournament'
import { runLeague, runKnockout, runDynasty } from './formats'

/** Modificadores de cada tatica sobre ataque/defesa do time (troca um pelo outro). */
export const TACTICS: Record<Tactic, { attack: number; defense: number }> = {
  defensivo: { attack: -4, defense: +4 },
  equilibrado: { attack: 0, defense: 0 },
  ofensivo: { attack: +4, defense: -4 },
}

export const defaultConfig: RunConfig = {
  kind: 'copa',
  ranked: true,
  freeDraft: false,
  packIds: [],
  boost: 0,
  career: false,
  careerEdition: 1,
  swapsLeft: 0,
}

/**
 * Composicao do meio-campo por estilo (visto nas capturas do site real):
 * defensivo rebaixa o meia central mais ofensivo em um grau (MEI vira MC,
 * senao MC vira VOL); ofensivo eleva o mais defensivo (VOL vira MC, senao
 * MC vira MEI). Equilibrado usa a formacao como foi desenhada.
 */
export function styledSlots(formation: Formation, tactic: Tactic): PositionKey[] {
  const slots = [...formation.slots]
  if (tactic === 'defensivo') {
    const mei = slots.indexOf('MEI')
    if (mei >= 0) { slots[mei] = 'MC'; return slots }
    const mc = slots.indexOf('MC')
    if (mc >= 0) slots[mc] = 'VOL'
    return slots
  }
  if (tactic === 'ofensivo') {
    const vol = slots.indexOf('VOL')
    if (vol >= 0) { slots[vol] = 'MC'; return slots }
    const mc = slots.indexOf('MC')
    if (mc >= 0) slots[mc] = 'MEI'
    return slots
  }
  return slots
}

/** Remapeia titulares para uma lista nova de posicoes; null se alguem nao couber. */
function remapSlots(current: DraftSlot[], positions: PositionKey[]): DraftSlot[] | null {
  const slots: DraftSlot[] = positions.map((position, index) => ({
    index,
    position,
    unit: null,
  }))
  for (const old of current) {
    if (!old.unit) continue
    const unit = old.unit
    const target =
      slots.find((s) => s.unit === null && s.position === old.position && unit.positions.includes(s.position)) ??
      slots.find((s) => s.unit === null && unit.positions.includes(s.position))
    if (!target) return null
    slots[target.index] = { ...target, unit }
  }
  return slots
}

/** Cria o estado inicial de uma partida (fase de draft, slots vazios). */
export function initRun(
  theme: Theme,
  seed: number,
  mode: Mode,
  tactic: Tactic,
  formationId: string,
  config: Partial<RunConfig> = {},
): RunState {
  const formation = theme.formations.find((f) => f.id === formationId) ?? theme.formations[0]
  const slots: DraftSlot[] = styledSlots(formation, tactic).map((position, index) => ({
    index,
    position,
    unit: null,
  }))
  return {
    seed,
    themeId: theme.id,
    mode,
    tactic,
    formationId: formation.id,
    config: { ...defaultConfig, ...config },
    phase: 'draft',
    slots,
    rollIndex: 0,
    rerollsLeft: 3,
    rollBias: null,
    currentPack: null,
    results: [],
    outcome: null,
    table: null,
  }
}

/** Nome-base do pais (remove o ano do fim do nome do pack). */
export function packCountry(pack: Pack): string {
  return pack.name.replace(/\s+\d{4}$/, '')
}

/** Pool do sorteio: copa tematica (desafio do dia) restringe o dado. */
function rollPool(state: RunState): string[] | undefined {
  const cfg = state.config
  return cfg.kind === 'copa' && cfg.packIds.length > 0 ? cfg.packIds : undefined
}

/** Aplica o vies do re-sorteio (outra selecao / outra copa) sobre o pool base. */
function biasedPool(state: RunState, theme: Theme): string[] | undefined {
  const base = rollPool(state)
  const bias = state.rollBias
  if (!bias) return base
  const basePacks = base ? theme.packs.filter((p) => base.includes(p.id)) : theme.packs
  const current = theme.packs.find((p) => p.id === bias.packId)
  if (!current) return base
  const country = packCountry(current)
  const filtered =
    bias.kind === 'cup'
      ? basePacks.filter((p) => p.id !== current.id && packCountry(p) === country)
      : basePacks.filter((p) => packCountry(p) !== country)
  // sem opcao no filtro (ex.: pais de edicao unica), cai no pool base
  return filtered.length > 0 ? filtered.map((p) => p.id) : base
}

/** Rola o dado: revela o pack correspondente ao rollIndex atual. */
export function roll(state: RunState, theme: Theme): RunState {
  if (state.phase !== 'draft' || state.currentPack || state.config.freeDraft) return state
  return {
    ...state,
    rollBias: null,
    currentPack: packForRoll(theme, state.seed, state.rollIndex, biasedPool(state, theme)),
  }
}

/**
 * Troca a formacao durante o draft, remapeando os titulares para vagas
 * compativeis na formacao nova (ja com o estilo aplicado). Se algum titular
 * nao couber, nao troca.
 */
export function changeFormation(state: RunState, theme: Theme, formationId: string): RunState {
  if (state.phase !== 'draft' || formationId === state.formationId) return state
  const formation = theme.formations.find((f) => f.id === formationId)
  if (!formation) return state
  const slots = remapSlots(state.slots, styledSlots(formation, state.tactic))
  if (!slots) return state
  return { ...state, formationId: formation.id, slots }
}

/**
 * Troca o estilo durante o draft. Alem do ajuste de ataque/defesa, o estilo
 * muda a composicao do meio-campo, entao os titulares sao remapeados; se
 * algum nao couber na composicao nova, nao troca.
 */
export function changeTactic(state: RunState, theme: Theme, tactic: Tactic): RunState {
  if (tactic === state.tactic) return state
  if (state.phase !== 'draft') return { ...state, tactic }
  const formation = theme.formations.find((f) => f.id === state.formationId)
  if (!formation) return state
  const slots = remapSlots(state.slots, styledSlots(formation, tactic))
  if (!slots) return state
  return { ...state, tactic, slots }
}

/** A unidade ja esta escalada no time? (mesma seed pode sortear o pack de novo). */
export function isUnitTaken(state: RunState, unitId: string): boolean {
  return state.slots.some((s) => s.unit?.id === unitId)
}

/** Slots abertos compativeis com alguma das funcoes da unidade. */
export function eligibleSlotsFor(state: RunState, unit: Unit): number[] {
  if (isUnitTaken(state, unit.id)) return []
  return state.slots
    .filter((s) => s.unit === null && unit.positions.includes(s.position))
    .map((s) => s.index)
}

/** Slots compativeis para TROCA (carreira): inclui os ja ocupados. */
export function swapSlotsFor(state: RunState, unit: Unit): number[] {
  if (isUnitTaken(state, unit.id)) return []
  return state.slots
    .filter((s) => unit.positions.includes(s.position))
    .map((s) => s.index)
}

/** Ha alguma unidade do pack atual aproveitavel em algum slot aberto? */
export function packHasEligibleUnit(state: RunState): boolean {
  if (!state.currentPack) return false
  return state.currentPack.units.some((u) => eligibleSlotsFor(state, u).length > 0)
}

/**
 * Escala uma unidade do pack atual. Se `slotIndex` for omitido, usa o primeiro
 * slot elegivel; se informado, precisa ser valido (multi-posicao escolhe a vaga).
 */
export function pickUnit(state: RunState, unitId: string, slotIndex?: number): RunState {
  if (!state.currentPack) return state
  const unit = state.currentPack.units.find((u) => u.id === unitId)
  if (!unit) return state
  const eligible = eligibleSlotsFor(state, unit)
  if (eligible.length === 0) return state
  const target = slotIndex ?? eligible[0]
  if (!eligible.includes(target)) return state
  const slots = state.slots.map((s, i) => (i === target ? { ...s, unit } : s))
  return { ...state, slots, currentPack: null, rollIndex: state.rollIndex + 1 }
}

/**
 * Escalacao livre (modo livre) ou troca de carreira: coloca qualquer unidade
 * do tema num slot compativel. Em trocas (swapsLeft > 0) pode substituir um
 * titular; no modo livre so preenche vaga aberta.
 */
export function freePick(state: RunState, theme: Theme, unitId: string, slotIndex: number): RunState {
  const unit = theme.packs.flatMap((p) => p.units).find((u) => u.id === unitId)
  if (!unit || isUnitTaken(state, unit.id)) return state
  const slot = state.slots[slotIndex]
  if (!slot || !unit.positions.includes(slot.position)) return state

  const isSwap = slot.unit !== null
  if (isSwap && state.config.swapsLeft <= 0) return state
  if (!isSwap && !state.config.freeDraft && state.config.swapsLeft <= 0) return state

  const slots = state.slots.map((s, i) => (i === slotIndex ? { ...s, unit } : s))
  const config = isSwap
    ? { ...state.config, swapsLeft: state.config.swapsLeft - 1 }
    : state.config
  return { ...state, slots, config }
}

/**
 * Slots para onde o titular do slot `from` pode ir: vagas vazias compativeis
 * ou vagas ocupadas cujo titular tambem caiba no slot de origem (troca).
 */
export function moveTargets(state: RunState, from: number): number[] {
  const unit = state.slots[from]?.unit
  if (!unit) return []
  return state.slots
    .filter((s) => {
      if (s.index === from) return false
      if (!unit.positions.includes(s.position)) return false
      if (s.unit === null) return true
      return s.unit.positions.includes(state.slots[from].position)
    })
    .map((s) => s.index)
}

/** Move (ou troca) um titular de posicao depois de escalado, como no 7a0. */
export function moveUnit(state: RunState, from: number, to: number): RunState {
  if (!moveTargets(state, from).includes(to)) return state
  const a = state.slots[from].unit
  const b = state.slots[to].unit
  const slots = state.slots.map((s, i) => {
    if (i === from) return { ...s, unit: b }
    if (i === to) return { ...s, unit: a }
    return s
  })
  return { ...state, slots }
}

/**
 * Re-sorteia o pack atual. Consome 1 dos re-sorteios (limite como no 7a0),
 * exceto quando NADA do pack serve (descarte gratuito). `kind` escolhe o vies:
 * 'team' = outra selecao (pais diferente); 'cup' = outra copa (mesmo pais).
 */
export function skipRoll(state: RunState, kind: 'team' | 'cup' = 'team'): RunState {
  if (!state.currentPack) return state
  const free = !packHasEligibleUnit(state)
  if (!free && state.rerollsLeft <= 0) return state
  return {
    ...state,
    currentPack: null,
    rollIndex: state.rollIndex + 1,
    rerollsLeft: free ? state.rerollsLeft : state.rerollsLeft - 1,
    rollBias: { kind, packId: state.currentPack.id },
  }
}

export function isComplete(state: RunState): boolean {
  return state.slots.every((s) => s.unit !== null)
}

/** Unidades escaladas (na ordem dos slots). */
export function lineup(state: RunState): Unit[] {
  return state.slots.map((s) => s.unit).filter((u): u is Unit => u !== null)
}

/** ATAQUE/DEFESA do time = media das unidades escaladas. */
export function teamRatings(state: RunState): { attack: number; defense: number } {
  const units = lineup(state)
  if (units.length === 0) return { attack: 0, defense: 0 }
  const attack = units.reduce((sum, u) => sum + u.attack, 0) / units.length
  const defense = units.reduce((sum, u) => sum + u.defense, 0) / units.length
  return { attack, defense }
}

/** Notas do time JA com o efeito da tatica escolhida (>= 0). */
export function effectiveRatings(state: RunState): { attack: number; defense: number } {
  const base = teamRatings(state)
  const mod = TACTICS[state.tactic]
  return {
    attack: Math.max(0, base.attack + mod.attack),
    defense: Math.max(0, base.defense + mod.defense),
  }
}

/** Roda a competicao do modo configurado e devolve o estado simulado. */
export function simulate(state: RunState, theme: Theme): RunState {
  if (!isComplete(state)) return state
  const { attack, defense } = effectiveRatings(state)
  const units = lineup(state)
  const cfg = state.config

  let out
  if (cfg.kind === 'liga') {
    out = runLeague(theme, state.seed, units, attack, defense, cfg.packIds, cfg.boost)
  } else if (cfg.kind === 'relampago') {
    out = runKnockout(theme, state.seed, units, attack, defense, cfg.packIds, cfg.boost)
  } else if (cfg.kind === 'eras') {
    out = runDynasty(theme, state.seed, units, attack, defense, cfg.packIds, cfg.boost)
  } else {
    out = runTournament(theme, state.seed, units, attack, defense, {
      // copa tematica (desafio do dia) restringe adversarios mantendo a curva
      // classica de forca; copa personalizada usa a forca real dos packs.
      allowedPackIds:
        cfg.kind === 'copaCustom' || cfg.packIds.length > 0 ? cfg.packIds : undefined,
      strengthFromPack: cfg.kind === 'copaCustom',
      boost: cfg.boost,
    })
  }

  return {
    ...state,
    phase: 'simulated',
    currentPack: null,
    results: out.results,
    outcome: out.outcome,
    table: out.table,
  }
}
