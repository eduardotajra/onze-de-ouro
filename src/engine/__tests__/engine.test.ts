import { describe, it, expect } from 'vitest'
import * as engine from '../engine'
import { packForRoll } from '../draft'
import { footballTheme } from '../../themes/football'
import type { RunState } from '../types'

// Estrategia de teste: preenche o time SEMPRE escolhendo a 1a unidade elegivel
// de cada pack, de forma deterministica, e simula.
function autoPlay(seed: number): RunState {
  let run = engine.initRun(footballTheme, seed, 'classic', 'equilibrado', '433')
  let guard = 0
  while (!engine.isComplete(run) && guard++ < 500) {
    run = engine.roll(run, footballTheme)
    const pack = run.currentPack!
    const pick = pack.units.find((u) => engine.eligibleSlotsFor(run, u).length > 0)
    run = pick ? engine.pickUnit(run, pick.id) : engine.skipRoll(run)
  }
  return engine.simulate(run, footballTheme)
}

describe('engine ponta a ponta', () => {
  it('packForRoll e deterministico por (seed, rollIndex)', () => {
    expect(packForRoll(footballTheme, 123, 0).id).toBe(packForRoll(footballTheme, 123, 0).id)
    expect(packForRoll(footballTheme, 123, 5).id).toBe(packForRoll(footballTheme, 123, 5).id)
  })

  it('mesma seed + mesmas escolhas => partida identica (reprodutibilidade total)', () => {
    const a = autoPlay(31415)
    const b = autoPlay(31415)
    expect(a.results).toEqual(b.results)
    expect(a.outcome).toEqual(b.outcome)
  })

  it('preenche todas as 11 posicoes e simula', () => {
    const run = autoPlay(2718)
    expect(run.slots.every((s) => s.unit !== null)).toBe(true)
    expect(run.phase).toBe('simulated')
    expect(run.results.length).toBeGreaterThan(0)
    expect(run.outcome).not.toBeNull()
  })

  it('nao escolhe a mesma unidade para duas posicoes', () => {
    const run = autoPlay(99)
    const ids = run.slots.map((s) => s.unit!.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('multi-posicao: unidade com 2 funcoes pode ir para qualquer vaga compativel', () => {
    const run = engine.initRun(footballTheme, 1, 'classic', 'equilibrado', '433')
    const dual = footballTheme.packs
      .flatMap((p) => p.units)
      .find((u) => u.positions.length > 1)!
    const state: RunState = {
      ...run,
      currentPack: footballTheme.packs.find((p) => p.id === dual.packId)!,
    }
    const eligible = engine.eligibleSlotsFor(state, dual)
    // no 4-3-3 vazio, uma unidade com 2 funcoes tem mais de uma vaga possivel
    expect(eligible.length).toBeGreaterThan(1)
    const target = eligible[eligible.length - 1]
    const after = engine.pickUnit(state, dual.id, target)
    expect(after.slots[target].unit?.id).toBe(dual.id)
  })

  it('multi-posicao: slot invalido e rejeitado', () => {
    const run = engine.initRun(footballTheme, 1, 'classic', 'equilibrado', '433')
    const gk = footballTheme.packs[0].units.find((u) => u.positions[0] === 'GOL')!
    const state: RunState = { ...run, currentPack: footballTheme.packs[0] }
    // slot 10 e PD no 4-3-3; goleiro nao pode ir la
    const after = engine.pickUnit(state, gk.id, 10)
    expect(after).toBe(state)
  })

  it('moveUnit: reposiciona titular em vaga vazia compativel', () => {
    const base = engine.initRun(footballTheme, 1, 'classic', 'equilibrado', '433')
    // qualquer multi-posicao cujas DUAS funcoes existam nesta formacao
    const slotPositions = new Set(base.slots.map((s) => s.position))
    const dual = footballTheme.packs
      .flatMap((p) => p.units)
      .find(
        (u) =>
          u.positions.length > 1 &&
          u.positions.filter((p) => slotPositions.has(p)).length > 1,
      )
    expect(dual).toBeDefined()
    const [posA, posB] = dual!.positions.filter((p) => slotPositions.has(p))
    const state = { ...base, currentPack: footballTheme.packs.find((p) => p.id === dual!.packId)! }
    const slotA = base.slots.find((s) => s.position === posA)!.index
    const run = engine.pickUnit(state, dual!.id, slotA)
    // move para a outra vaga compativel (vazia)
    const slotB = run.slots.find((s) => s.position === posB && s.unit === null)!.index
    expect(engine.moveTargets(run, slotA)).toContain(slotB)
    const moved = engine.moveUnit(run, slotA, slotB)
    expect(moved.slots[slotB].unit?.id).toBe(dual!.id)
    expect(moved.slots[slotA].unit).toBeNull()
  })

  it('moveUnit: troca dois titulares compativeis e rejeita vaga invalida', () => {
    const run = autoPlay(2024)
    // acha um par de titulares que podem trocar entre si
    let from = -1
    let to = -1
    outer: for (const a of run.slots) {
      for (const b of engine.moveTargets(run, a.index)) {
        if (run.slots[b].unit) { from = a.index; to = b; break outer }
      }
    }
    if (from >= 0) {
      const ua = run.slots[from].unit!.id
      const ub = run.slots[to].unit!.id
      const swapped = engine.moveUnit(run, from, to)
      expect(swapped.slots[to].unit?.id).toBe(ua)
      expect(swapped.slots[from].unit?.id).toBe(ub)
    }
    // goleiro nunca pode ir para o ataque
    const golSlot = run.slots.find((s) => s.position === 'GOL')!.index
    const caSlot = run.slots.find((s) => s.position === 'CA')!.index
    expect(engine.moveUnit(run, golSlot, caSlot)).toBe(run)
  })

  it('changeFormation remapeia titulares para a formacao nova', () => {
    const run = autoPlay(777)
    const draft: RunState = { ...run, phase: 'draft' }
    const other = footballTheme.formations.find((f) => f.id !== draft.formationId)
    // tenta achar alguma formacao viavel para o time montado
    const viable = footballTheme.formations.find(
      (f) => f.id !== draft.formationId && engine.changeFormation(draft, footballTheme, f.id) !== draft,
    )
    if (viable) {
      const changed = engine.changeFormation(draft, footballTheme, viable.id)
      expect(changed.formationId).toBe(viable.id)
      // ninguem foi perdido na mudanca
      const before = draft.slots.filter((s) => s.unit).length
      const after = changed.slots.filter((s) => s.unit).length
      expect(after).toBe(before)
      // todo titular esta numa vaga compativel
      for (const s of changed.slots) {
        if (s.unit) expect(s.unit.positions).toContain(s.position)
      }
    } else {
      // se nenhuma for viavel, a troca precisa ser rejeitada sem efeito
      expect(engine.changeFormation(draft, footballTheme, other!.id)).toBe(draft)
    }
  })

  it('packForRoll respeita o pool restrito (desafio tematico)', () => {
    const pool = footballTheme.packs.slice(0, 3).map((p) => p.id)
    for (let roll = 0; roll < 30; roll++) {
      const pack = packForRoll(footballTheme, 999, roll, pool)
      expect(pool).toContain(pack.id)
    }
  })

  it('estilo muda a composicao do meio-campo (styledSlots)', () => {
    const f433 = footballTheme.formations.find((f) => f.id === '433')!
    // 4-3-3 desenhado: VOL MC MEI no miolo
    expect(engine.styledSlots(f433, 'equilibrado').filter((p) => ['VOL', 'MC', 'MEI'].includes(p)))
      .toEqual(['VOL', 'MC', 'MEI'])
    // defensivo rebaixa o MEI para MC
    expect(engine.styledSlots(f433, 'defensivo').filter((p) => ['VOL', 'MC', 'MEI'].includes(p)))
      .toEqual(['VOL', 'MC', 'MC'])
    // ofensivo eleva o VOL para MC
    expect(engine.styledSlots(f433, 'ofensivo').filter((p) => ['VOL', 'MC', 'MEI'].includes(p)))
      .toEqual(['MC', 'MC', 'MEI'])
    // sempre 11 posicoes
    expect(engine.styledSlots(f433, 'defensivo').length).toBe(11)
  })

  it('changeTactic remapeia titulares e rejeita quando alguem nao cabe', () => {
    // initRun ja aplica o estilo: ofensivo comeca sem VOL no 4-3-3
    const ofe = engine.initRun(footballTheme, 3, 'classic', 'ofensivo', '433')
    expect(ofe.slots.map((s) => s.position)).not.toContain('VOL')
    // com o time vazio, trocar de estilo e sempre possivel
    const eq = engine.changeTactic(ofe, footballTheme, 'equilibrado')
    expect(eq.tactic).toBe('equilibrado')
    expect(eq.slots.map((s) => s.position)).toContain('VOL')
  })

  it('re-sorteio: consome o orcamento e aplica o vies de pais/copa', () => {
    let run = engine.initRun(footballTheme, 42, 'classic', 'equilibrado', '433')
    expect(run.rerollsLeft).toBe(3)
    run = engine.roll(run, footballTheme)
    const first = run.currentPack!
    const firstCountry = engine.packCountry(first)

    // outra copa: mesmo pais, edicao diferente (nosso acervo tem multiplas)
    run = engine.skipRoll(run, 'cup')
    expect(run.rerollsLeft).toBe(2)
    run = engine.roll(run, footballTheme)
    const second = run.currentPack!
    if (footballTheme.packs.some((p) => p.id !== first.id && engine.packCountry(p) === firstCountry)) {
      expect(engine.packCountry(second)).toBe(firstCountry)
      expect(second.id).not.toBe(first.id)
    }

    // outra selecao: pais diferente
    run = engine.skipRoll(run, 'team')
    expect(run.rerollsLeft).toBe(1)
    run = engine.roll(run, footballTheme)
    expect(engine.packCountry(run.currentPack!)).not.toBe(engine.packCountry(second))

    // esgota e bloqueia
    run = engine.skipRoll(run, 'team')
    expect(run.rerollsLeft).toBe(0)
    run = engine.roll(run, footballTheme)
    const blocked = engine.skipRoll(run, 'team')
    expect(blocked).toBe(run)
  })

  it('re-sorteio gratuito quando nada do pack serve', () => {
    let run = engine.initRun(footballTheme, 7, 'classic', 'equilibrado', '433')
    run = engine.roll(run, footballTheme)
    // simula um pack sem unidade elegivel: ocupa todas as vagas compativeis? mais
    // simples: cria estado com pack vazio artificial
    const emptyPack = { ...run.currentPack!, units: [] }
    const state = { ...run, currentPack: emptyPack, rerollsLeft: 0 }
    const after = engine.skipRoll(state, 'team')
    expect(after.currentPack).toBeNull()
    expect(after.rerollsLeft).toBe(0)
  })

  it('tatica troca ataque por defesa nas notas efetivas', () => {
    const run = autoPlay(555)
    const eq = engine.effectiveRatings({ ...run, tactic: 'equilibrado' })
    const ofe = engine.effectiveRatings({ ...run, tactic: 'ofensivo' })
    const def = engine.effectiveRatings({ ...run, tactic: 'defensivo' })
    expect(ofe.attack).toBeGreaterThan(eq.attack)
    expect(ofe.defense).toBeLessThan(eq.defense)
    expect(def.defense).toBeGreaterThan(eq.defense)
    expect(def.attack).toBeLessThan(eq.attack)
  })
})
