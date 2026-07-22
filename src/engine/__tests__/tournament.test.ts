import { describe, it, expect } from 'vitest'
import { runTournament } from '../tournament'
import { footballTheme } from '../../themes/football'

const myUnits = footballTheme.packs[0].units

describe('runTournament', () => {
  it('mesma seed + mesmo time => resultado identico', () => {
    const a = runTournament(footballTheme, 777, myUnits, 90, 85)
    const b = runTournament(footballTheme, 777, myUnits, 90, 85)
    expect(a).toEqual(b)
  })

  it('mesma seed => mesmos adversarios e forcas, mesmo mudando o time', () => {
    const fraco = runTournament(footballTheme, 2024, myUnits, 70, 70)
    const forte = runTournament(footballTheme, 2024, myUnits, 95, 95)
    // adversarios sao decididos pela seed, nao pelo time: a interseccao inicial
    // de fases jogadas deve ter os mesmos adversarios e forcas.
    const n = Math.min(fraco.results.length, forte.results.length)
    for (let i = 0; i < n; i++) {
      expect(forte.results[i].opponentName).toBe(fraco.results[i].opponentName)
      expect(forte.results[i].opponentStrength).toBe(fraco.results[i].opponentStrength)
    }
  })

  it('time muito forte vence com mais frequencia que time fraco (em N seeds)', () => {
    let titulosFortes = 0
    let titulosFracos = 0
    for (let seed = 0; seed < 400; seed++) {
      if (runTournament(footballTheme, seed, myUnits, 96, 94).outcome.champion) titulosFortes++
      if (runTournament(footballTheme, seed, myUnits, 70, 68).outcome.champion) titulosFracos++
    }
    expect(titulosFortes).toBeGreaterThan(titulosFracos)
  })

  it('a forca do adversario sobe a cada fase de mata-mata', () => {
    const stages = footballTheme.stages.filter((s) => s.kind === 'knockout')
    for (let i = 1; i < stages.length; i++) {
      expect(stages[i].strengthMin).toBeGreaterThan(stages[i - 1].strengthMin)
    }
  })

  it('empate no mata-mata gera disputa de penaltis com narrativa', () => {
    let sawPens = false
    for (let seed = 0; seed < 400 && !sawPens; seed++) {
      const t = runTournament(footballTheme, seed, myUnits, 82, 82)
      const pensMatch = t.results.find((r) => r.decidedOnPenalties)
      if (pensMatch) {
        sawPens = true
        expect(pensMatch.pens).toBeDefined()
        expect(pensMatch.pens!.kicks.length).toBeGreaterThanOrEqual(3)
        expect(pensMatch.golsPro).toBe(pensMatch.golsSofr)
      }
    }
    expect(sawPens).toBe(true)
  })

  it('todo jogo tem narrativa completa (gols=eventos, acrescimos validos)', () => {
    const t = runTournament(footballTheme, 31415, myUnits, 90, 88)
    for (const r of t.results) {
      expect(r.goals.filter((g) => !g.opp).length).toBe(r.golsPro)
      expect(r.goals.filter((g) => g.opp).length).toBe(r.golsSofr)
      expect(r.stoppage1).toBeGreaterThanOrEqual(1)
      expect(r.stoppage2).toBeGreaterThanOrEqual(1)
    }
  })
})
