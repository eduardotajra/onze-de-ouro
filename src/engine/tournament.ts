import type { Theme, Pack, Unit, MatchResult, RunOutcome, TableRow } from './types'
import { makeRng, deriveSimSeed, deriveScoreSeed } from './rng'
import { simulateMatchDetailed, penaltyShootoutDetailed } from './simulation'
import { packStrength, simulateSimple, emptyRow, applyResult, sortTable } from './formats'

export interface TournamentOptions {
  /** restringe os adversarios a estes packs (copa personalizada). */
  allowedPackIds?: string[]
  /** forca vinda do pack (true nos modos custom) ou da faixa da fase (copa classica). */
  strengthFromPack?: boolean
  /** aumento de dificuldade (carreira). */
  boost?: number
}

export interface TournamentResult {
  results: MatchResult[]
  outcome: RunOutcome
  table: TableRow[] | null
}

/**
 * Simula a campanha inteira de forma deterministica a partir da seed.
 *
 * DOIS fluxos de RNG derivados da seed:
 *  - oppRng   -> sorteia adversarios (pack + forca). Independe do time e dos
 *               resultados: a mesma seed sempre da os mesmos adversarios.
 *  - scoreRng -> sorteia a narrativa (gols, minutos, autores, penaltis).
 */
export function runTournament(
  theme: Theme,
  seed: number,
  myUnits: Unit[],
  teamAttack: number,
  teamDefense: number,
  options: TournamentOptions = {},
): TournamentResult {
  const boost = options.boost ?? 0
  const pool: Pack[] = options.allowedPackIds?.length
    ? theme.packs.filter((p) => options.allowedPackIds!.includes(p.id))
    : theme.packs
  const oppRng = makeRng(deriveSimSeed(seed))
  const scoreRng = makeRng(deriveScoreSeed(seed))
  const results: MatchResult[] = []
  const myStrength = (teamAttack + teamDefense) / 2

  let eliminatedAtStageId: string | null = null
  let eliminatedAtStageName: string | null = null
  let champion = false
  let table: TableRow[] | null = null

  for (const stage of theme.stages) {
    if (stage.kind === 'group') {
      let points = 0
      const groupOpps: { pack: Pack; strength: number }[] = []
      for (let m = 0; m < stage.matches; m++) {
        const oppPack = pool[oppRng.nextInt(pool.length)]
        const opponentStrength = options.strengthFromPack
          ? packStrength(oppPack) + boost
          : oppRng.nextRange(stage.strengthMin, stage.strengthMax) + boost
        groupOpps.push({ pack: oppPack, strength: opponentStrength })
        const d = simulateMatchDetailed(
          myUnits, teamAttack, teamDefense, opponentStrength, oppPack.units, scoreRng,
        )
        const won = d.golsPro > d.golsSofr
        const draw = d.golsPro === d.golsSofr
        points += won ? 3 : draw ? 1 : 0
        results.push({
          stageId: stage.id,
          stageName: stage.name,
          matchIndex: m,
          opponentName: oppPack.name,
          opponentIcon: oppPack.icon,
          opponentStrength,
          golsPro: d.golsPro,
          golsSofr: d.golsSofr,
          goals: d.goals,
          stoppage1: d.stoppage1,
          stoppage2: d.stoppage2,
          won,
          draw,
          decidedOnPenalties: false,
        })
      }
      // tabela do grupo: eu + meus 3 adversarios; os jogos entre eles sao
      // simulados de forma simplificada so para classificar
      const myRow = emptyRow('Meu Time', '⭐', true)
      const rows: TableRow[] = [myRow]
      const oppRows = groupOpps.map((o) => {
        const row = emptyRow(o.pack.name, o.pack.icon, false)
        rows.push(row)
        return { ...o, row }
      })
      for (const r of results.filter((r) => r.stageId === stage.id)) {
        applyResult(myRow, r.golsPro, r.golsSofr)
      }
      oppRows.forEach((o, i) => {
        const mine = results.find((r) => r.stageId === stage.id && r.matchIndex === i)!
        applyResult(o.row, mine.golsSofr, mine.golsPro)
      })
      for (let i = 0; i < oppRows.length; i++) {
        for (let j = i + 1; j < oppRows.length; j++) {
          const [ga, gb] = simulateSimple(oppRows[i].strength, oppRows[j].strength, scoreRng)
          applyResult(oppRows[i].row, ga, gb)
          applyResult(oppRows[j].row, gb, ga)
        }
      }
      table = sortTable(rows)

      if (points < (stage.advanceThreshold ?? 0)) {
        eliminatedAtStageId = stage.id
        eliminatedAtStageName = stage.name
        break
      }
    } else {
      const oppPack = pool[oppRng.nextInt(pool.length)]
      const opponentStrength = options.strengthFromPack
        ? packStrength(oppPack) + boost
        : oppRng.nextRange(stage.strengthMin, stage.strengthMax) + boost
      const d = simulateMatchDetailed(
        myUnits, teamAttack, teamDefense, opponentStrength, oppPack.units, scoreRng,
      )
      let won = d.golsPro > d.golsSofr
      const draw = d.golsPro === d.golsSofr
      let pens
      if (draw) {
        pens = penaltyShootoutDetailed(scoreRng, myStrength, opponentStrength)
        won = pens.won
      }
      results.push({
        stageId: stage.id,
        stageName: stage.name,
        matchIndex: 0,
        opponentName: oppPack.name,
        opponentIcon: oppPack.icon,
        opponentStrength,
        golsPro: d.golsPro,
        golsSofr: d.golsSofr,
        goals: d.goals,
        stoppage1: d.stoppage1,
        stoppage2: d.stoppage2,
        won,
        draw,
        decidedOnPenalties: draw,
        pens,
      })
      if (!won) {
        eliminatedAtStageId = stage.id
        eliminatedAtStageName = stage.name
        break
      }
      if (stage.isFinal) champion = true
    }
  }

  // Maior vitoria (por saldo) e flag de 7 a 0.
  let biggestWin: MatchResult | null = null
  let hadSevenToZero = false
  for (const r of results) {
    if (r.won && r.golsPro >= 7 && r.golsSofr === 0) hadSevenToZero = true
    if (r.won) {
      const margin = r.golsPro - r.golsSofr
      if (!biggestWin || margin > biggestWin.golsPro - biggestWin.golsSofr) biggestWin = r
    }
  }
  // Invicto = chegou ao titulo sem nenhuma derrota no tempo normal.
  const lostInRegulation = results.some((r) => r.golsSofr > r.golsPro)
  const invicto = champion && !lostInRegulation

  return {
    results,
    outcome: {
      champion,
      eliminatedAtStageId,
      eliminatedAtStageName,
      invicto,
      hadSevenToZero,
      biggestWin,
      teamAttack,
      teamDefense,
    },
    table,
  }
}
