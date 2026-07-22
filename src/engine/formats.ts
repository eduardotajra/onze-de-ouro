import type { Rng } from './rng'
import type { Pack, Unit, MatchResult, RunOutcome, TableRow, Theme } from './types'
import { makeRng, deriveSimSeed, deriveScoreSeed, mix2 } from './rng'
import { samplePoisson } from './poisson'
import {
  BASE_GOALS, SLOPE,
  simulateMatchDetailed, penaltyShootoutDetailed,
} from './simulation'

/** Forca de um pack = media das notas dos 11 melhores. */
export function packStrength(pack: Pack): number {
  const top = [...pack.units].sort((a, b) => b.rating - a.rating).slice(0, 11)
  if (top.length === 0) return 70
  return Math.round(top.reduce((s, u) => s + u.rating, 0) / top.length)
}

/** Placar simplificado entre dois terceiros (para preencher tabelas). */
export function simulateSimple(strA: number, strB: number, rng: Rng): [number, number] {
  const a = samplePoisson(rng, Math.max(0, BASE_GOALS + (strA - strB) * SLOPE))
  const b = samplePoisson(rng, Math.max(0, BASE_GOALS + (strB - strA) * SLOPE))
  return [a, b]
}

export function emptyRow(name: string, icon: string | undefined, mine: boolean): TableRow {
  return { name, icon, mine, pts: 0, j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0 }
}

export function applyResult(row: TableRow, gp: number, gc: number) {
  row.j++
  row.gp += gp
  row.gc += gc
  if (gp > gc) { row.v++; row.pts += 3 }
  else if (gp === gc) { row.e++; row.pts += 1 }
  else row.d++
}

export function sortTable(rows: TableRow[]): TableRow[] {
  return [...rows].sort(
    (a, b) => b.pts - a.pts || (b.gp - b.gc) - (a.gp - a.gc) || b.gp - a.gp,
  )
}

function summarize(results: MatchResult[], champion: boolean, elim: { id: string; name: string } | null, teamAttack: number, teamDefense: number): RunOutcome {
  let biggestWin: MatchResult | null = null
  let hadSevenToZero = false
  for (const r of results) {
    if (r.won && r.golsPro >= 7 && r.golsSofr === 0) hadSevenToZero = true
    if (r.won) {
      const margin = r.golsPro - r.golsSofr
      if (!biggestWin || margin > biggestWin.golsPro - biggestWin.golsSofr) biggestWin = r
    }
  }
  const lostInRegulation = results.some((r) => r.golsSofr > r.golsPro)
  return {
    champion,
    eliminatedAtStageId: elim?.id ?? null,
    eliminatedAtStageName: elim?.name ?? null,
    invicto: champion && !lostInRegulation,
    hadSevenToZero,
    biggestWin,
    teamAttack,
    teamDefense,
  }
}

export interface FormatResult {
  results: MatchResult[]
  outcome: RunOutcome
  table: TableRow[] | null
}

function detailedVsPack(
  stageId: string, stageName: string, matchIndex: number,
  pack: Pack, strength: number,
  myUnits: Unit[], atk: number, def: number, myStrength: number,
  scoreRng: Rng, knockout: boolean,
): MatchResult {
  const d = simulateMatchDetailed(myUnits, atk, def, strength, pack.units, scoreRng)
  let won = d.golsPro > d.golsSofr
  const draw = d.golsPro === d.golsSofr
  let pens
  if (draw && knockout) {
    pens = penaltyShootoutDetailed(scoreRng, myStrength, strength)
    won = pens.won
  }
  return {
    stageId, stageName, matchIndex,
    opponentName: pack.name,
    opponentIcon: pack.icon,
    opponentStrength: strength,
    golsPro: d.golsPro, golsSofr: d.golsSofr,
    goals: d.goals, stoppage1: d.stoppage1, stoppage2: d.stoppage2,
    won, draw,
    decidedOnPenalties: draw && knockout,
    pens,
  }
}

/**
 * LIGA (pontos corridos): meu time + packs escolhidos, todos contra todos em
 * turno unico. Meus jogos tem narrativa completa; os demais sao simplificados
 * para preencher a tabela. Campeao = 1o lugar.
 */
export function runLeague(
  theme: Theme, seed: number, myUnits: Unit[], atk: number, def: number,
  packIds: string[], boost: number,
): FormatResult {
  const packs = theme.packs.filter((p) => packIds.includes(p.id))
  const oppRng = makeRng(deriveSimSeed(seed))
  const scoreRng = makeRng(deriveScoreSeed(seed))
  const myStrength = (atk + def) / 2

  const order = [...packs].sort(() => 0)
  // embaralha a ordem das rodadas de forma deterministica
  for (let i = order.length - 1; i > 0; i--) {
    const j = oppRng.nextInt(i + 1)
    ;[order[i], order[j]] = [order[j], order[i]]
  }

  const myRow = emptyRow('Meu Time', '⭐', true)
  const rows = new Map<string, TableRow>([['me', myRow]])
  for (const p of packs) rows.set(p.id, emptyRow(p.name, p.icon, false))

  const results: MatchResult[] = []
  order.forEach((pack, i) => {
    const strength = packStrength(pack) + boost
    const r = detailedVsPack('liga', `Rodada ${i + 1}`, i, pack, strength, myUnits, atk, def, myStrength, scoreRng, false)
    results.push(r)
    applyResult(myRow, r.golsPro, r.golsSofr)
    applyResult(rows.get(pack.id)!, r.golsSofr, r.golsPro)
  })

  // demais confrontos (todos contra todos entre os packs)
  for (let i = 0; i < packs.length; i++) {
    for (let j = i + 1; j < packs.length; j++) {
      const [ga, gb] = simulateSimple(packStrength(packs[i]), packStrength(packs[j]), scoreRng)
      applyResult(rows.get(packs[i].id)!, ga, gb)
      applyResult(rows.get(packs[j].id)!, gb, ga)
    }
  }

  const table = sortTable([...rows.values()])
  const myRank = table.findIndex((r) => r.mine) + 1
  const champion = myRank === 1
  const elim = champion ? null : { id: 'liga', name: `${myRank}º lugar` }
  return { results, outcome: summarize(results, champion, elim, atk, def), table }
}

const BRACKET_STAGE: Record<number, string> = {
  16: 'Oitavas de Final',
  8: 'Quartas de Final',
  4: 'Semifinal',
  2: 'Final',
}

/**
 * COPA RELAMPAGO (mata-mata direto): N times (8 ou 16, eu incluso). Perdeu,
 * acabou. Os confrontos dos outros sao resolvidos de forma simplificada para
 * decidir quem avanca e cruza comigo.
 */
export function runKnockout(
  theme: Theme, seed: number, myUnits: Unit[], atk: number, def: number,
  packIds: string[], boost: number,
): FormatResult {
  const oppRng = makeRng(deriveSimSeed(seed))
  const scoreRng = makeRng(deriveScoreSeed(seed))
  const myStrength = (atk + def) / 2

  let alive = theme.packs.filter((p) => packIds.includes(p.id))
  for (let i = alive.length - 1; i > 0; i--) {
    const j = oppRng.nextInt(i + 1)
    ;[alive[i], alive[j]] = [alive[j], alive[i]]
  }

  const results: MatchResult[] = []
  let champion = false
  let elim: { id: string; name: string } | null = null

  while (alive.length >= 1) {
    const stageSize = alive.length + 1 // eu + vivos
    const stageName = BRACKET_STAGE[stageSize] ?? `Fase de ${stageSize}`
    const opp = alive[0]
    const rest = alive.slice(1)
    const strength = packStrength(opp) + boost
    const r = detailedVsPack('mata', stageName, 0, opp, strength, myUnits, atk, def, myStrength, scoreRng, true)
    results.push(r)
    if (!r.won) { elim = { id: 'mata', name: stageName }; break }
    if (stageSize === 2) { champion = true; break }
    // demais confrontos da rodada: metade dos vivos avanca
    const winners: Pack[] = []
    for (let i = 0; i + 1 < rest.length; i += 2) {
      const [ga, gb] = simulateSimple(packStrength(rest[i]), packStrength(rest[i + 1]), scoreRng)
      if (ga > gb) winners.push(rest[i])
      else if (gb > ga) winners.push(rest[i + 1])
      else winners.push(scoreRng.nextFloat() < 0.5 ? rest[i] : rest[i + 1])
    }
    if (rest.length % 2 === 1) winners.push(rest[rest.length - 1])
    alive = winners
  }

  return { results, outcome: summarize(results, champion, elim, atk, def), table: null }
}

/**
 * DUELO DE ERAS: enfrenta todas as edicoes escolhidas em sequencia (ex.: todas
 * as edicoes de um pais). Empate vai para os penaltis. Vence quem sobreviver
 * a dinastia inteira.
 */
export function runDynasty(
  theme: Theme, seed: number, myUnits: Unit[], atk: number, def: number,
  packIds: string[], boost: number,
): FormatResult {
  const scoreRng = makeRng(deriveScoreSeed(mix2(seed, 0x0e7a5)))
  const myStrength = (atk + def) / 2
  const packs = packIds
    .map((id) => theme.packs.find((p) => p.id === id))
    .filter((p): p is Pack => !!p)

  const results: MatchResult[] = []
  let champion = true
  let elim: { id: string; name: string } | null = null
  for (let i = 0; i < packs.length; i++) {
    const pack = packs[i]
    const strength = packStrength(pack) + boost + i // a dinastia aperta a cada duelo
    const r = detailedVsPack('eras', `Duelo ${i + 1} de ${packs.length}`, i, pack, strength, myUnits, atk, def, myStrength, scoreRng, true)
    results.push(r)
    if (!r.won) {
      champion = false
      elim = { id: 'eras', name: `Duelo ${i + 1} (${pack.name})` }
      break
    }
  }
  return { results, outcome: summarize(results, champion, elim, atk, def), table: null }
}
