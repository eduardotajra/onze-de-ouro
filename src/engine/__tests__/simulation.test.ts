import { describe, it, expect } from 'vitest'
import { makeRng } from '../rng'
import {
  meanGoalsFor,
  meanGoalsAgainst,
  simulateMatchDetailed,
  penaltyShootoutDetailed,
  goalSortKey,
  BASE_GOALS,
  SLOPE,
} from '../simulation'
import { footballTheme } from '../../themes/football'

const myUnits = footballTheme.packs[0].units
const oppUnits = footballTheme.packs[1].units

describe('formulas de media de gols', () => {
  it('ataque igual a forca do adversario => media base (1.4)', () => {
    expect(meanGoalsFor(80, 80)).toBeCloseTo(BASE_GOALS)
    expect(meanGoalsAgainst(80, 80)).toBeCloseTo(BASE_GOALS)
  })

  it('cada ponto de vantagem soma SLOPE (0.08)', () => {
    expect(meanGoalsFor(90, 80)).toBeCloseTo(BASE_GOALS + 10 * SLOPE)
    expect(meanGoalsAgainst(70, 91)).toBeCloseTo(BASE_GOALS + 21 * SLOPE)
  })

  it('media nunca fica negativa (clamp em 0)', () => {
    expect(meanGoalsFor(50, 99)).toBe(0)
    expect(meanGoalsAgainst(99, 50)).toBe(0)
  })
})

describe('simulateMatchDetailed', () => {
  it('numero de eventos de gol bate com o placar', () => {
    for (let seed = 0; seed < 60; seed++) {
      const d = simulateMatchDetailed(myUnits, 88, 84, 80, oppUnits, makeRng(seed))
      expect(d.goals.filter((g) => !g.opp).length).toBe(d.golsPro)
      expect(d.goals.filter((g) => g.opp).length).toBe(d.golsSofr)
    }
  })

  it('gols vem ordenados na linha do tempo e com minutos validos', () => {
    for (let seed = 100; seed < 140; seed++) {
      const d = simulateMatchDetailed(myUnits, 92, 88, 76, oppUnits, makeRng(seed))
      for (let i = 1; i < d.goals.length; i++) {
        expect(goalSortKey(d.goals[i])).toBeGreaterThanOrEqual(goalSortKey(d.goals[i - 1]))
      }
      for (const g of d.goals) {
        expect(g.scorer.length).toBeGreaterThan(0)
        if (g.half === 1) {
          expect(g.minute).toBeGreaterThanOrEqual(1)
          expect(g.minute).toBeLessThanOrEqual(45)
          if (g.plus) expect(g.plus).toBeLessThanOrEqual(d.stoppage1)
        } else {
          expect(g.minute).toBeGreaterThanOrEqual(46)
          expect(g.minute).toBeLessThanOrEqual(90)
          if (g.plus) expect(g.plus).toBeLessThanOrEqual(d.stoppage2)
        }
      }
    }
  })

  it('deterministico: mesma seed => mesma narrativa', () => {
    const a = simulateMatchDetailed(myUnits, 85, 85, 83, oppUnits, makeRng(77))
    const b = simulateMatchDetailed(myUnits, 85, 85, 83, oppUnits, makeRng(77))
    expect(a).toEqual(b)
  })
})

describe('penaltyShootoutDetailed', () => {
  it('sempre tem vencedor e placar consistente com as cobrancas', () => {
    for (let seed = 0; seed < 200; seed++) {
      const p = penaltyShootoutDetailed(makeRng(seed), 85, 85)
      expect(p.pro).not.toBe(p.sofr)
      expect(p.won).toBe(p.pro > p.sofr)
      const pro = p.kicks.filter((k) => !k.opp && k.scored).length
      const sofr = p.kicks.filter((k) => k.opp && k.scored).length
      expect(pro).toBe(p.pro)
      expect(sofr).toBe(p.sofr)
    }
  })

  it('marca morte subita quando passa das 5 cobrancas', () => {
    let sawSuddenDeath = false
    for (let seed = 0; seed < 300 && !sawSuddenDeath; seed++) {
      const p = penaltyShootoutDetailed(makeRng(seed), 85, 85)
      if (p.wentToSuddenDeath) {
        sawSuddenDeath = true
        expect(p.kicks.some((k) => k.suddenDeath)).toBe(true)
      }
    }
    expect(sawSuddenDeath).toBe(true)
  })
})
