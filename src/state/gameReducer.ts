import * as engine from '../engine/engine'
import { mix2 } from '../engine/rng'
import type { Mode, Tactic, RunState, RunConfig } from '../engine/types'
import { footballTheme } from '../themes/football'

// Tema ativo. Para a fase 3 (tema novo), basta trocar este import/objeto.
export const theme = footballTheme

export type Action =
  | {
      type: 'START'
      seed: number
      mode: Mode
      tactic: Tactic
      formationId: string
      config?: Partial<RunConfig>
    }
  | { type: 'ROLL' }
  | { type: 'PICK'; unitId: string; slotIndex?: number }
  | { type: 'FREE_PICK'; unitId: string; slotIndex: number }
  | { type: 'MOVE'; from: number; to: number }
  | { type: 'SET_FORMATION'; formationId: string }
  | { type: 'SET_TACTIC'; tactic: Tactic }
  | { type: 'SET_MODE'; mode: Mode }
  | { type: 'SKIP'; kind?: 'team' | 'cup' }
  | { type: 'SIMULATE' }
  | { type: 'AUTO_FILL' }
  | { type: 'CAREER_NEXT' }
  | { type: 'BROADCAST_DONE' }
  | { type: 'RESET' }

export interface GameState {
  run: RunState | null
  /** true depois que a transmissao dos jogos terminou (vai para o resumo). */
  watched: boolean
}

export const initialState: GameState = { run: null, watched: false }

export function gameReducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'START':
      return {
        run: engine.initRun(
          theme, action.seed, action.mode, action.tactic, action.formationId, action.config,
        ),
        watched: false,
      }
    case 'ROLL':
      return state.run ? { ...state, run: engine.roll(state.run, theme) } : state
    case 'PICK':
      return state.run
        ? { ...state, run: engine.pickUnit(state.run, action.unitId, action.slotIndex) }
        : state
    case 'FREE_PICK':
      return state.run
        ? { ...state, run: engine.freePick(state.run, theme, action.unitId, action.slotIndex) }
        : state
    case 'MOVE':
      return state.run
        ? { ...state, run: engine.moveUnit(state.run, action.from, action.to) }
        : state
    case 'SET_FORMATION':
      return state.run
        ? { ...state, run: engine.changeFormation(state.run, theme, action.formationId) }
        : state
    case 'SET_TACTIC':
      return state.run
        ? { ...state, run: engine.changeTactic(state.run, theme, action.tactic) }
        : state
    case 'SET_MODE':
      return state.run ? { ...state, run: { ...state.run, mode: action.mode } } : state
    case 'SKIP':
      return state.run ? { ...state, run: engine.skipRoll(state.run, action.kind) } : state
    case 'SIMULATE':
      return state.run ? { ...state, run: engine.simulate(state.run, theme) } : state
    case 'AUTO_FILL': {
      // Ferramenta de conveniencia: completa o time escolhendo, a cada rolagem,
      // o MELHOR jogador elegivel do pack (nao o primeiro da lista).
      // Deterministico pela seed, entao o resultado e sempre o mesmo.
      if (!state.run || state.run.config.freeDraft) return state
      let run = state.run
      let guard = 0
      while (!engine.isComplete(run) && guard++ < 500) {
        run = engine.roll(run, theme)
        const eligible = (run.currentPack?.units ?? []).filter(
          (u) => engine.eligibleSlotsFor(run, u).length > 0,
        )
        const best = eligible.reduce<typeof eligible[number] | null>(
          (acc, u) => (!acc || u.rating > acc.rating ? u : acc),
          null,
        )
        run = best ? engine.pickUnit(run, best.id) : engine.skipRoll(run)
      }
      return { ...state, run }
    }
    case 'CAREER_NEXT': {
      // Carreira: proxima copa com o MESMO elenco, ate 2 trocas e mais dificil.
      const prev = state.run
      if (!prev || !prev.config.career || prev.phase !== 'simulated') return state
      const edition = prev.config.careerEdition + 1
      const run: RunState = {
        ...prev,
        seed: mix2(prev.seed, edition) >>> 0,
        phase: 'draft',
        rollIndex: 0,
        currentPack: null,
        results: [],
        outcome: null,
        table: null,
        config: {
          ...prev.config,
          careerEdition: edition,
          boost: prev.config.boost + 2,
          swapsLeft: 2,
        },
      }
      return { run, watched: false }
    }
    case 'BROADCAST_DONE':
      return { ...state, watched: true }
    case 'RESET':
      return { run: null, watched: false }
    default:
      return state
  }
}
