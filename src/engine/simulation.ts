import type { Rng } from './rng'
import type { Unit, GoalEvent, PenaltyShootout, PenaltyKick } from './types'
import { samplePoisson } from './poisson'

// Constantes da formula de placar (mesma matematica do 7a0):
// media_gols_pro  = 1.4 + (meu_ATAQUE  - forca_adv) * 0.08
// media_gols_sofr = 1.4 + (forca_adv - minha_DEFESA) * 0.08
export const BASE_GOALS = 1.4
export const SLOPE = 0.08

export function meanGoalsFor(teamAttack: number, oppStrength: number): number {
  return Math.max(0, BASE_GOALS + (teamAttack - oppStrength) * SLOPE)
}

export function meanGoalsAgainst(teamDefense: number, oppStrength: number): number {
  return Math.max(0, BASE_GOALS + (oppStrength - teamDefense) * SLOPE)
}

/** Peso de cada funcao na chance de marcar (autor do gol). */
const SCORER_POS_WEIGHT: Record<string, number> = {
  CA: 3.2,
  PD: 2.4,
  PE: 2.4,
  ATA: 3.0,
  ME: 1.8,
  MD: 1.8,
  MEI: 1.6,
  MC: 1.0,
  VOL: 0.55,
  LD: 0.45,
  LE: 0.45,
  LAT: 0.45,
  ZAG: 0.3,
  DEF: 0.35,
  GOL: 0.02,
}

function scorerWeight(u: Unit): number {
  const best = Math.max(...u.positions.map((p) => SCORER_POS_WEIGHT[p] ?? 1))
  return Math.max(1, u.attack) * best
}

/** Sorteia o autor de um gol, ponderado por ataque e funcao. */
export function pickScorer(units: Unit[], rng: Rng): string {
  if (units.length === 0) return '???'
  const weights = units.map(scorerWeight)
  const total = weights.reduce((a, b) => a + b, 0)
  let r = rng.nextFloat() * total
  for (let i = 0; i < units.length; i++) {
    r -= weights[i]
    if (r <= 0) return units[i].name
  }
  return units[units.length - 1].name
}

interface RawClock {
  half: 1 | 2
  minute: number
  plus?: number
}

/**
 * Sorteia o "relogio" de um gol dentro de 90' + acrescimos.
 * tick 0..44 => 1T (min 1-45); depois acrescimo do 1T (45+k);
 * depois 2T (46-90); depois acrescimo do 2T (90+k).
 */
function sampleGoalClock(rng: Rng, st1: number, st2: number): RawClock {
  const total = 45 + st1 + 45 + st2
  const t = rng.nextInt(total)
  if (t < 45) return { half: 1, minute: t + 1 }
  if (t < 45 + st1) return { half: 1, minute: 45, plus: t - 45 + 1 }
  if (t < 45 + st1 + 45) return { half: 2, minute: t - st1 + 1 }
  return { half: 2, minute: 90, plus: t - (45 + st1 + 45) + 1 }
}

/** Ordena eventos pela linha do tempo real do jogo. */
export function goalSortKey(g: GoalEvent): number {
  const base = g.half === 1 ? 0 : 1000
  return base + g.minute * 10 + (g.plus ?? 0)
}

export interface MatchDetail {
  golsPro: number
  golsSofr: number
  goals: GoalEvent[]
  stoppage1: number
  stoppage2: number
}

/**
 * Um jogo completo: placar por Poisson (2 sorteios independentes, como o 7a0)
 * + narrativa deterministica (acrescimos, minuto e autor de cada gol).
 * Ordem fixa de consumo do RNG: golsPro, golsSofr, st1, st2, depois
 * (relogio, autor) de cada gol: meus primeiro, depois do adversario.
 */
export function simulateMatchDetailed(
  myUnits: Unit[],
  teamAttack: number,
  teamDefense: number,
  oppStrength: number,
  oppUnits: Unit[],
  rng: Rng,
): MatchDetail {
  const golsPro = samplePoisson(rng, meanGoalsFor(teamAttack, oppStrength))
  const golsSofr = samplePoisson(rng, meanGoalsAgainst(teamDefense, oppStrength))
  const stoppage1 = rng.nextRange(1, 4)
  const stoppage2 = rng.nextRange(2, 6)

  const goals: GoalEvent[] = []
  for (let i = 0; i < golsPro; i++) {
    const clock = sampleGoalClock(rng, stoppage1, stoppage2)
    goals.push({ ...clock, opp: false, scorer: pickScorer(myUnits, rng) })
  }
  for (let i = 0; i < golsSofr; i++) {
    const clock = sampleGoalClock(rng, stoppage1, stoppage2)
    goals.push({ ...clock, opp: true, scorer: pickScorer(oppUnits, rng) })
  }
  goals.sort((a, b) => goalSortKey(a) - goalSortKey(b))

  return { golsPro, golsSofr, goals, stoppage1, stoppage2 }
}

/**
 * Disputa de penaltis chute a chute: 5 cobrancas alternadas (nos comecamos),
 * com encerramento antecipado quando matematicamente decidido; se seguir
 * empatado, morte subita em pares ate desempatar.
 */
export function penaltyShootoutDetailed(
  rng: Rng,
  myStrength: number,
  oppStrength: number,
): PenaltyShootout {
  const clamp = (v: number) => Math.min(0.92, Math.max(0.55, v))
  const myProb = clamp(0.76 + (myStrength - oppStrength) * 0.008)
  const oppProb = clamp(0.76 + (oppStrength - myStrength) * 0.008)

  const kicks: PenaltyKick[] = []
  let pro = 0
  let sofr = 0
  let mineTaken = 0
  let oppTaken = 0

  const decided = () =>
    pro > sofr + (5 - oppTaken) || sofr > pro + (5 - mineTaken)

  // 5 cobrancas alternadas com parada antecipada
  for (let round = 0; round < 5 && !decided(); round++) {
    const mineScored = rng.nextFloat() < myProb
    mineTaken++
    if (mineScored) pro++
    kicks.push({ opp: false, scored: mineScored, suddenDeath: false })
    if (decided()) break
    const oppScored = rng.nextFloat() < oppProb
    oppTaken++
    if (oppScored) sofr++
    kicks.push({ opp: true, scored: oppScored, suddenDeath: false })
  }

  // morte subita: pares ate desempatar
  let wentToSuddenDeath = false
  while (pro === sofr) {
    wentToSuddenDeath = true
    const mineScored = rng.nextFloat() < myProb
    if (mineScored) pro++
    kicks.push({ opp: false, scored: mineScored, suddenDeath: true })
    const oppScored = rng.nextFloat() < oppProb
    if (oppScored) sofr++
    kicks.push({ opp: true, scored: oppScored, suddenDeath: true })
  }

  return { kicks, pro, sofr, won: pro > sofr, wentToSuddenDeath }
}
