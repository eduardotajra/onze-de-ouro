import { describe, it, expect } from 'vitest'
import { runLeague, runKnockout, runDynasty, packStrength } from '../formats'
import * as engine from '../engine'
import { footballTheme } from '../../themes/football'

const myUnits = footballTheme.packs[0].units
const ids = (n: number) => footballTheme.packs.slice(0, n).map((p) => p.id)

describe('packStrength', () => {
  it('fica na faixa das notas e e deterministico', () => {
    for (const p of footballTheme.packs.slice(0, 5)) {
      const s = packStrength(p)
      expect(s).toBeGreaterThan(60)
      expect(s).toBeLessThanOrEqual(99)
      expect(packStrength(p)).toBe(s)
    }
  })
})

describe('runLeague', () => {
  it('tabela consistente: todos jogam o mesmo numero de jogos', () => {
    const n = 6
    const out = runLeague(footballTheme, 42, myUnits, 88, 84, ids(n), 0)
    expect(out.table).not.toBeNull()
    // n adversarios + eu => cada um joga n jogos (turno unico, todos contra todos)
    expect(out.table!.length).toBe(n + 1)
    for (const row of out.table!) expect(row.j).toBe(n)
    // meus jogos tem narrativa
    expect(out.results.length).toBe(n)
    for (const r of out.results) {
      expect(r.goals.filter((g) => !g.opp).length).toBe(r.golsPro)
    }
  })

  it('deterministico por seed', () => {
    const a = runLeague(footballTheme, 7, myUnits, 85, 85, ids(5), 0)
    const b = runLeague(footballTheme, 7, myUnits, 85, 85, ids(5), 0)
    expect(a).toEqual(b)
  })

  it('campeao implica 1o lugar da tabela', () => {
    for (let seed = 0; seed < 30; seed++) {
      const out = runLeague(footballTheme, seed, myUnits, 95, 93, ids(5), 0)
      const first = out.table![0]
      expect(out.outcome.champion).toBe(first.mine)
    }
  })
})

describe('runKnockout', () => {
  it('com 8 times ha no maximo 3 rodadas e a final decide o titulo', () => {
    let sawChampion = false
    for (let seed = 0; seed < 60 && !sawChampion; seed++) {
      const out = runKnockout(footballTheme, seed, myUnits, 96, 94, ids(7), 0)
      expect(out.results.length).toBeLessThanOrEqual(3)
      expect(out.results[0].stageName).toBe('Quartas de Final')
      if (out.outcome.champion) {
        sawChampion = true
        expect(out.results.length).toBe(3)
        expect(out.results[2].stageName).toBe('Final')
      }
    }
    expect(sawChampion).toBe(true)
  })

  it('empate no mata-mata vai para penaltis', () => {
    let sawPens = false
    for (let seed = 0; seed < 200 && !sawPens; seed++) {
      const out = runKnockout(footballTheme, seed, myUnits, 82, 82, ids(7), 0)
      const p = out.results.find((r) => r.decidedOnPenalties)
      if (p) {
        sawPens = true
        expect(p.pens).toBeDefined()
      }
    }
    expect(sawPens).toBe(true)
  })
})

describe('runDynasty', () => {
  it('joga as edicoes em sequencia e para na derrota', () => {
    const out = runDynasty(footballTheme, 11, myUnits, 80, 80, ids(4), 0)
    expect(out.results.length).toBeGreaterThanOrEqual(1)
    expect(out.results.length).toBeLessThanOrEqual(4)
    const last = out.results[out.results.length - 1]
    if (out.outcome.champion) expect(out.results.length).toBe(4)
    else expect(last.won).toBe(false)
  })
})

describe('modo livre e trocas', () => {
  it('freePick escala qualquer jogador do tema em vaga compativel', () => {
    let run = engine.initRun(footballTheme, 1, 'classic', 'equilibrado', '433', {
      freeDraft: true, ranked: false,
    })
    // qualquer jogador do acervo que caiba em alguma vaga desta formacao
    const slotPositions = new Set(run.slots.map((s) => s.position))
    const star = footballTheme.packs
      .flatMap((p) => p.units)
      .find((u) => u.positions.some((p) => slotPositions.has(p)))!
    const slot = run.slots.find((s) => star.positions.includes(s.position))!
    run = engine.freePick(run, footballTheme, star.id, slot.index)
    expect(run.slots[slot.index].unit?.id).toBe(star.id)
    // nao pode escalar o mesmo jogador duas vezes
    const other = run.slots.find((s) => s.unit === null && star.positions.includes(s.position))
    if (other) {
      const after = engine.freePick(run, footballTheme, star.id, other.index)
      expect(after.slots[other.index].unit).toBeNull()
    }
  })

  it('troca de carreira substitui titular e consome swapsLeft', () => {
    let run = engine.initRun(footballTheme, 5, 'classic', 'equilibrado', '433', {
      career: true,
    })
    // preenche via auto (mesma logica dos testes de engine)
    let guard = 0
    while (!engine.isComplete(run) && guard++ < 500) {
      run = engine.roll(run, footballTheme)
      const pick = run.currentPack!.units.find((u) => engine.eligibleSlotsFor(run, u).length > 0)
      run = pick ? engine.pickUnit(run, pick.id) : engine.skipRoll(run)
    }
    run = { ...run, config: { ...run.config, swapsLeft: 2 } }
    const replacement = footballTheme.packs
      .flatMap((p) => p.units)
      .find((u) => !engine.isUnitTaken(run, u.id) && engine.swapSlotsFor(run, u).length > 0)!
    const slotIndex = engine.swapSlotsFor(run, replacement)[0]
    const before = run.slots[slotIndex].unit
    const after = engine.freePick(run, footballTheme, replacement.id, slotIndex)
    expect(after.slots[slotIndex].unit?.id).toBe(replacement.id)
    expect(after.slots[slotIndex].unit?.id).not.toBe(before?.id)
    expect(after.config.swapsLeft).toBe(1)
  })
})
