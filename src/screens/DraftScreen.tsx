import { useEffect, useMemo, useRef, useState, type Dispatch } from 'react'
import type { Action } from '../state/gameReducer'
import type { Mode, RunState, Tactic, Theme, Unit } from '../engine/types'
import * as engine from '../engine/engine'
import { packForRoll } from '../engine/draft'
import { dailyTheme } from '../daily'
import { unitNumbers } from '../numbers'
import Pitch from '../components/Pitch'
import BoxScore from '../components/BoxScore'
import UnitCard from '../components/UnitCard'
import Flag from '../components/Flag'

interface Props {
  run: RunState
  theme: Theme
  dispatch: Dispatch<Action>
  isDaily?: boolean
}

const TACTIC_LABELS: { id: Tactic; label: string }[] = [
  { id: 'defensivo', label: 'Defensivo' },
  { id: 'equilibrado', label: 'Equilibrado' },
  { id: 'ofensivo', label: 'Ofensivo' },
]

/** Rotulo do botao de simular por modo (o tema so conhece a copa). */
const SIM_VERB: Record<string, string> = {
  liga: 'Disputar a Liga',
  relampago: 'Entrar no mata-mata',
  eras: 'Enfrentar a dinastia',
}

/**
 * Draft em 3 colunas, como o 7a0: config + sorteio | campo | box score.
 * Interacao: escolher jogador confirma clicando na vaga destacada; clicar num
 * titular no campo permite mover/trocar de posicao.
 */
export default function DraftScreen({ run, theme, dispatch, isDaily }: Props) {
  const hideRating = run.mode === 'almanaque'
  const complete = engine.isComplete(run)
  const filled = run.slots.filter((s) => s.unit).length
  const hasEligible = engine.packHasEligibleUnit(run)
  const formation = theme.formations.find((f) => f.id === run.formationId) ?? theme.formations[0]
  const isFree = run.config.freeDraft
  const swapping = run.config.swapsLeft > 0 && complete
  const browsing = isFree || swapping

  // roleta: enquanto anima, mostra nomes ciclando; ao parar, dispara ROLL
  const [rolling, setRolling] = useState(false)
  const [reelName, setReelName] = useState('')
  const reelTimer = useRef<number | null>(null)

  // navegador do modo livre / trocas
  const [browsePackId, setBrowsePackId] = useState(theme.packs[0].id)
  const browsePack = theme.packs.find((p) => p.id === browsePackId) ?? theme.packs[0]

  // jogador do cartao aguardando confirmacao de vaga no campo
  const [pending, setPending] = useState<Unit | null>(null)
  // titular "levantado" do campo para mover/trocar
  const [moving, setMoving] = useState<number | null>(null)

  const pendingSlots = useMemo(() => {
    if (pending) {
      return swapping
        ? engine.swapSlotsFor(run, pending)
        : engine.eligibleSlotsFor(run, pending)
    }
    if (moving !== null) return engine.moveTargets(run, moving)
    return []
  }, [pending, moving, run, swapping])

  useEffect(() => () => { if (reelTimer.current) window.clearInterval(reelTimer.current) }, [])

  function startRoll() {
    if (rolling || run.currentPack || complete || isFree) return
    setRolling(true)
    const target = packForRoll(
      theme, run.seed, run.rollIndex,
      run.config.kind === 'copa' && run.config.packIds.length > 0 ? run.config.packIds : undefined,
    )
    let tick = 0
    const names = theme.packs.map((p) => p.name)
    reelTimer.current = window.setInterval(() => {
      tick++
      if (tick < 16) {
        setReelName(names[tick % names.length])
      } else {
        if (reelTimer.current) window.clearInterval(reelTimer.current)
        setReelName(target.name)
        window.setTimeout(() => {
          setRolling(false)
          dispatch({ type: 'ROLL' })
        }, 420)
      }
    }, 90)
  }

  /** Clique num cartao: seleciona (ou desmarca) e espera a confirmacao no campo. */
  function handleCardPick(unit: Unit) {
    setMoving(null)
    setPending((p) => (p?.id === unit.id ? null : unit))
  }

  function handleSlotClick(index: number) {
    if (pending) {
      if (pendingSlots.includes(index)) {
        dispatch(
          browsing
            ? { type: 'FREE_PICK', unitId: pending.id, slotIndex: index }
            : { type: 'PICK', unitId: pending.id, slotIndex: index },
        )
        setPending(null)
      }
      return
    }
    if (moving !== null) {
      if (pendingSlots.includes(index)) dispatch({ type: 'MOVE', from: moving, to: index })
      setMoving(null)
      return
    }
    if (run.slots[index]?.unit) setMoving(index)
  }

  /** A formacao pode ser trocada sem "derrubar" nenhum titular? */
  function formationFits(id: string): boolean {
    if (id === run.formationId) return true
    return engine.changeFormation(run, theme, id) !== run
  }

  const readyToSim = complete && !pending && moving === null

  const unitGrid = (units: Unit[], withNumbers = false) => {
    const numbers = withNumbers ? unitNumbers(units) : null
    return (
      <div className="unit-grid unit-grid--slim">
        {units.map((u) => {
          const slots = swapping ? engine.swapSlotsFor(run, u) : engine.eligibleSlotsFor(run, u)
          const eligible = slots.length > 0
          return (
            <UnitCard
              key={u.id}
              unit={u}
              number={numbers?.get(u.id)}
              hideRating={hideRating}
              disabled={!eligible}
              selected={pending?.id === u.id}
              onPick={eligible ? () => handleCardPick(u) : undefined}
            />
          )
        })}
      </div>
    )
  }

  /** separa "Pais" e "Copa AAAA" do nome do pack (cartao SAIU). */
  const packParts = (name: string) => {
    const m = name.match(/^(.*?)\s+(\d{4})$/)
    return m ? { country: m[1], cup: `Copa ${m[2]}` } : { country: name, cup: 'Edição especial' }
  }

  return (
    <section className="draft-page">
      {isDaily && (
        <div className="daily-banner">
          <i className="daily-chip__dot" /> Desafio do dia · {dailyTheme().name.toUpperCase()}
        </div>
      )}

      <div className="draft draft--three">
        <div className="col-roll">
          {/* config some quando ha selecao revelada, como no site real */}
          {!run.currentPack && !rolling && (
          <div className="card setup-mini">
            <span className="field__label">Formação</span>
            <div className="chip-grid">
              {theme.formations.map((f) => {
                const fits = formationFits(f.id)
                return (
                  <button
                    key={f.id}
                    className={`chip${run.formationId === f.id ? ' chip--on' : ''}`}
                    disabled={!fits}
                    title={fits ? undefined : 'Algum titular não caberia nesta formação'}
                    onClick={() => dispatch({ type: 'SET_FORMATION', formationId: f.id })}
                  >
                    {f.name}
                  </button>
                )
              })}
            </div>
            <span className="field__label">Estilo</span>
            <div className="chip-grid">
              {TACTIC_LABELS.map((t) => {
                const fits =
                  t.id === run.tactic || engine.changeTactic(run, theme, t.id) !== run
                return (
                  <button
                    key={t.id}
                    className={`chip${run.tactic === t.id ? ' chip--on' : ''}`}
                    disabled={!fits}
                    title={fits ? 'Muda a composição do meio-campo' : 'Algum titular não caberia neste estilo'}
                    onClick={() => dispatch({ type: 'SET_TACTIC', tactic: t.id })}
                  >
                    {t.label}
                  </button>
                )
              })}
            </div>
            {!isFree && (
              <>
                <span className="field__label">Modo · dificuldade</span>
                <div className="chip-grid">
                  {(['classic', 'almanaque'] as Mode[]).map((m) => (
                    <button
                      key={m}
                      className={`chip${run.mode === m ? ' chip--on' : ''}`}
                      onClick={() => dispatch({ type: 'SET_MODE', mode: m })}
                    >
                      {m === 'classic' ? 'Clássico' : 'De almanaque'}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
          )}

          <div className="card">
            {swapping && (
              <div className="draft__career">
                <span className="badge badge--gold">Carreira · Edição {run.config.careerEdition}</span>
                <p>Troque até <b>{run.config.swapsLeft}</b> jogador(es): escolha o substituto e clique na vaga dele no campo.</p>
              </div>
            )}

            {browsing ? (
              <div className="draft__pack">
                <div className="draft__pack-head">
                  <h2>{isFree ? 'Escalação livre' : 'Trocas'}</h2>
                  {isFree && <span className="badge">fora do ranking</span>}
                </div>
                <select
                  aria-label="Ver seleção"
                  className="input"
                  value={browsePackId}
                  onChange={(e) => { setBrowsePackId(e.target.value); setPending(null) }}
                >
                  {theme.packs.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
                {unitGrid(browsePack.units)}
                {readyToSim && (
                  <button className="btn btn--primary btn--big" onClick={() => dispatch({ type: 'SIMULATE' })}>
                    {SIM_VERB[run.config.kind] ?? theme.labels.simulateVerb}
                  </button>
                )}
              </div>
            ) : complete ? (
              <div className="draft__done">
                <h2>Time completo!</h2>
                <p>Ajuste posições clicando nos jogadores do campo, ou simule.</p>
                <button className="btn btn--primary btn--big" onClick={() => dispatch({ type: 'SIMULATE' })}>
                  {SIM_VERB[run.config.kind] ?? theme.labels.simulateVerb}
                </button>
              </div>
            ) : rolling ? (
              <div className="roll-reel" aria-live="polite">
                <span className="eyebrow">Sorteando…</span>
                <div className="roll-reel__name">{reelName || '···'}</div>
              </div>
            ) : !run.currentPack ? (
              <div className="draft__roll">
                <div className="roll-hint">
                  Role para sortear uma {theme.labels.packSingular} e uma Copa do Mundo
                </div>
                <button className="btn btn--primary btn--big btn--roll" onClick={startRoll}>
                  ROLAR 🎲
                </button>
              </div>
            ) : (
              <div className="draft__pack">
                <div className="saiu">
                  <span className="eyebrow">Saiu</span>
                  <div className="saiu__team">
                    <Flag icon={run.currentPack.icon} />
                    <b>{packParts(run.currentPack.name).country}</b>
                  </div>
                  <span className="saiu__cup">{packParts(run.currentPack.name).cup}</span>
                </div>

                {hasEligible ? (
                  <div className="reroll">
                    <span className="eyebrow">
                      Não curtiu? Re-sorteie · {run.rerollsLeft} restante{run.rerollsLeft === 1 ? '' : 's'}
                    </span>
                    <div className="chip-grid">
                      <button
                        className="chip"
                        disabled={run.rerollsLeft <= 0}
                        onClick={() => { setPending(null); dispatch({ type: 'SKIP', kind: 'team' }) }}
                      >
                        ↺ Outra seleção
                      </button>
                      <button
                        className="chip"
                        disabled={run.rerollsLeft <= 0}
                        onClick={() => { setPending(null); dispatch({ type: 'SKIP', kind: 'cup' }) }}
                      >
                        ↺ Outra Copa
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="reroll">
                    <span className="badge badge--warn">nada serve, descarte grátis</span>
                    <div className="chip-grid">
                      <button className="chip" onClick={() => { setPending(null); dispatch({ type: 'SKIP', kind: 'team' }) }}>
                        ↺ Rolar de novo
                      </button>
                    </div>
                  </div>
                )}

                <span className="field__label">Escolha um jogador</span>
                {unitGrid(run.currentPack.units, true)}
              </div>
            )}

            {pending && (
              <p className="draft__hint draft__hint--action">
                <strong>{pending.name}</strong> ({pending.positions.join(' / ')}):
                clique na vaga <em>piscando</em> no campo para confirmar.
                {' '}<button className="btn btn--ghost btn--sm" onClick={() => setPending(null)}>cancelar</button>
              </p>
            )}
            {moving !== null && (
              <p className="draft__hint draft__hint--action">
                Movendo <strong>{run.slots[moving].unit?.name}</strong>: clique na nova vaga
                (troca de lugar se estiver ocupada).
                {' '}<button className="btn btn--ghost btn--sm" onClick={() => setMoving(null)}>cancelar</button>
              </p>
            )}
            {!pending && moving === null && filled > 0 && !complete && (
              <p className="draft__hint">Dica: clique num jogador escalado para mudar a posição dele.</p>
            )}

            <div className="draft__meta">
              <span>Seed: <code>{run.seed}</code></span>
              {!complete && !isFree && (
                <button className="btn btn--ghost btn--sm" onClick={() => dispatch({ type: 'AUTO_FILL' })}>
                  Auto-preencher
                </button>
              )}
              <button className="btn btn--ghost btn--sm" onClick={() => dispatch({ type: 'RESET' })}>
                Recomeçar
              </button>
            </div>
          </div>
        </div>

        <div className="col-pitch">
          <Pitch
            slots={run.slots}
            formation={formation}
            theme={theme}
            highlight={pendingSlots}
            selected={moving}
            onSlotClick={handleSlotClick}
          />
        </div>

        <BoxScore slots={run.slots} theme={theme} hideRating={hideRating} />
      </div>

      <div className="about">
        <h3>O torneio dos sonhos</h3>
        <p>
          O dado sorteia elencos de eras diferentes e você monta um time
          cruzando gerações que nunca se enfrentaram. Complete os 11, ajuste
          formação e estilo, e simule um torneio inteiro atrás do título
          invicto e sem sofrer gol.
        </p>
        <p>
          O acervo tem {theme.packs.length} elencos fictícios, cada jogador com
          posição e força próprias. Explore tudo na aba Acervo do topo.
        </p>
      </div>
    </section>
  )
}
