import { useEffect, useMemo, useRef, useState, type Dispatch } from 'react'
import type { Action } from '../state/gameReducer'
import type { GoalEvent, MatchResult, RunState, Theme } from '../engine/types'
import Flag from '../components/Flag'
import { ensureAudio, goalSound, isMuted, penSound, setMuted, whistle } from '../sound'

interface Props {
  run: RunState
  theme: Theme
  dispatch: Dispatch<Action>
}

type PlayMode = 'step' | 'auto'
type SpeedKey = 'lento' | 'normal' | 'rapida' | 'ultra'
type Phase = 'intro' | 'live1' | 'ht' | 'live2' | 'ft' | 'pens' | 'post'

const SPEED_MS: Record<SpeedKey, number> = { lento: 340, normal: 160, rapida: 60, ultra: 16 }
const SPEED_LABEL: Record<SpeedKey, string> = {
  lento: 'Lento', normal: 'Normal', rapida: 'Rápida', ultra: 'Ultra',
}

/** tick (1-based) dentro do tempo em que o gol acontece. */
function goalTick(g: GoalEvent): number {
  return g.plus ? 45 + g.plus : g.half === 1 ? g.minute : g.minute - 45
}

function clockLabel(phase: Phase, t: number): string {
  if (phase === 'live1') return t <= 45 ? `${t}'` : `45+${t - 45}'`
  if (phase === 'live2') return t <= 45 ? `${45 + t}'` : `90+${t - 45}'`
  if (phase === 'ht') return 'INT'
  if (phase === 'intro') return '-'
  return 'FIM'
}

function phaseTag(phase: Phase, t: number): string {
  if (phase === 'live1') return t > 45 ? '1T · acréscimos' : '1T'
  if (phase === 'live2') return t > 45 ? '2T · acréscimos' : '2T'
  if (phase === 'ht') return 'Intervalo'
  if (phase === 'pens') return 'Pênaltis'
  if (phase === 'ft' || phase === 'post') return 'Fim de jogo'
  return 'Escalação'
}

/**
 * Transmissão: revela os jogos um a um, minuto a minuto, com placar ao vivo.
 * Toda a narrativa já foi calculada pela engine (determinística por seed);
 * esta tela apenas controla o RITMO da revelação.
 */
export default function SimScreen({ run, dispatch }: Props) {
  const [mode, setMode] = useState<PlayMode>('step')
  const [speed, setSpeed] = useState<SpeedKey>('normal')
  const [fx, setFx] = useState(0)          // índice do jogo atual
  const [phase, setPhase] = useState<Phase>('intro')
  const [t, setT] = useState(0)            // tick dentro da fase
  const [pk, setPk] = useState(0)          // cobranças reveladas
  const [started, setStarted] = useState(false)
  const [muted, setMutedState] = useState(isMuted())

  const results = run.results
  const match: MatchResult | undefined = results[fx]
  const isLast = fx >= results.length - 1

  // refs para o loop não "ver" estado velho
  const st = useRef({ mode, speed, phase, t, pk, fx, started })
  st.current = { mode, speed, phase, t, pk, fx, started }

  const goalsShown = useMemo(() => {
    if (!match) return []
    return match.goals.filter((g) => {
      if (phase === 'intro') return false
      if (phase === 'live1') return g.half === 1 && goalTick(g) <= t
      if (phase === 'ht') return g.half === 1
      if (phase === 'live2') return g.half === 1 || goalTick(g) <= t
      return true // ft, pens, post
    })
  }, [match, phase, t])

  const placarPro = goalsShown.filter((g) => !g.opp).length
  const placarSofr = goalsShown.filter((g) => g.opp).length
  const kicksShown = match?.pens ? match.pens.kicks.slice(0, pk) : []
  const pensPro = kicksShown.filter((k) => !k.opp && k.scored).length
  const pensSofr = kicksShown.filter((k) => k.opp && k.scored).length

  useEffect(() => {
    if (!match || !started || phase === 'post') return
    const id = window.setInterval(() => {
      const s = st.current
      const m = results[s.fx]
      if (!m) return
      if (s.phase === 'intro') {
        if (s.t >= 6) { setPhase('live1'); setT(0) } else setT(s.t + 1)
      } else if (s.phase === 'live1') {
        const end = 45 + m.stoppage1
        if (s.t >= end) { setPhase('ht'); setT(0) } else setT(s.t + 1)
      } else if (s.phase === 'ht') {
        if (s.t >= 6) { setPhase('live2'); setT(0) } else setT(s.t + 1)
      } else if (s.phase === 'live2') {
        const end = 45 + m.stoppage2
        if (s.t >= end) { setPhase('ft'); setT(0) } else setT(s.t + 1)
      } else if (s.phase === 'ft') {
        if (s.t >= 5) {
          if (m.pens) { setPhase('pens'); setPk(0); setT(0) } else { setPhase('post'); setT(0) }
        } else setT(s.t + 1)
      } else if (s.phase === 'pens') {
        // uma cobrança a cada ~5 ticks
        if (s.t >= 4) {
          if (s.pk >= (m.pens?.kicks.length ?? 0)) { setPhase('post'); setT(0) }
          else { setPk(s.pk + 1); setT(0) }
        } else setT(s.t + 1)
      }
    }, SPEED_MS[speed])
    return () => window.clearInterval(id)
  }, [match, started, phase, speed, results])

  // sons: gol quando o placar muda, apito nas viradas de tempo, pênaltis
  const prevGoals = useRef(0)
  useEffect(() => {
    if (goalsShown.length > prevGoals.current) {
      goalSound(goalsShown[goalsShown.length - 1].opp)
    }
    prevGoals.current = goalsShown.length
  }, [goalsShown])

  const prevPhase = useRef<Phase>('intro')
  useEffect(() => {
    if (phase !== prevPhase.current) {
      if (phase === 'live1' || phase === 'live2') whistle(false)
      if (phase === 'ht' || phase === 'ft') whistle(true)
      prevPhase.current = phase
    }
  }, [phase])

  const prevPk = useRef(0)
  useEffect(() => {
    if (pk > prevPk.current && match?.pens) {
      const kick = match.pens.kicks[pk - 1]
      if (kick) penSound(kick.scored)
    }
    prevPk.current = pk
  }, [pk, match])

  // modo automático: avança sozinho para o próximo jogo
  useEffect(() => {
    if (phase !== 'post' || mode !== 'auto') return
    const id = window.setTimeout(() => advance(), 900)
    return () => window.clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, mode])

  function advance() {
    if (isLast) { dispatch({ type: 'BROADCAST_DONE' }); return }
    setFx(fx + 1); setPhase('intro'); setT(0); setPk(0)
  }

  if (!match) return null

  const resultKnown = phase === 'post'
  const wonLabel = match.decidedOnPenalties
    ? match.won ? 'Classificado nos pênaltis' : 'Eliminado nos pênaltis'
    : match.won ? 'Vitória' : match.draw ? 'Empate' : 'Derrota'

  return (
    <section className="simulate card">
      <div className="sim-head">
        <div>
          <span className="eyebrow">{match.stageName} · jogo {fx + 1} de {results.length}</span>
          <h2 className="sim-title">Meu Time <em>vs</em> <Flag icon={match.opponentIcon} /> {match.opponentName} <small>({match.opponentStrength})</small></h2>
        </div>
        <div className="rv-controls">
          <div className="rv-mode" role="group" aria-label="Modo de exibição">
            <button className={`chip${mode === 'step' ? ' chip--on' : ''}`} onClick={() => setMode('step')}>Jogo a jogo</button>
            <button className={`chip${mode === 'auto' ? ' chip--on' : ''}`} onClick={() => setMode('auto')}>Automático</button>
          </div>
          <label className="rv-speed">
            Velocidade{' '}
            <select value={speed} onChange={(e) => setSpeed(e.target.value as SpeedKey)}>
              {(Object.keys(SPEED_LABEL) as SpeedKey[]).map((k) => (
                <option key={k} value={k}>{SPEED_LABEL[k]}</option>
              ))}
            </select>
          </label>
          <button
            className="btn btn--ghost btn--sm"
            title={muted ? 'Ativar som' : 'Silenciar'}
            onClick={() => { setMuted(!muted); setMutedState(!muted) }}
          >
            {muted ? '🔇' : '🔊'}
          </button>
        </div>
      </div>

      {!started ? (
        <div className="sim-kickoff">
          <p>Transmissão pronta. Os resultados já estão selados pela seed, só falta revelar.</p>
          <button className="btn btn--primary btn--big" onClick={() => { ensureAudio(); setStarted(true) }}>
            🎙️ Iniciar transmissão
          </button>
        </div>
      ) : (
        <div className="broadcast">
          <div className="scoreboard">
            <span className="scoreboard__team scoreboard__team--mine">MEU TIME</span>
            <span key={`p${placarPro}`} className="scoreboard__score scoreboard__score--mine num">{placarPro}</span>
            <span className="scoreboard__clock">
              <b>{clockLabel(phase, t)}</b>
              <small>{phaseTag(phase, t)}</small>
            </span>
            <span key={`s${placarSofr}`} className="scoreboard__score scoreboard__score--opp num">{placarSofr}</span>
            <span className="scoreboard__team scoreboard__team--opp"><Flag icon={match.opponentIcon} /> {match.opponentName.toUpperCase()}</span>
          </div>

          {phase === 'intro' ? (
            <div className="matchup">
              <div className="matchup__side">
                <span className="matchup__badge">⭐</span>
                <b>MEU TIME</b>
              </div>
              <span className="matchup__vs num">VS</span>
              <div className="matchup__side">
                <span className="matchup__badge"><Flag icon={match.opponentIcon} /></span>
                <b>{match.opponentName}</b>
                <small>força {match.opponentStrength}</small>
              </div>
            </div>
          ) : (
          <ul className="goal-feed">
            {goalsShown.map((g, i) => (
              <li key={i} className={`goal-feed__item ${g.opp ? 'is-opp' : 'is-mine'}`}>
                <span className="goal-feed__min num">
                  {g.plus ? `${g.half === 1 ? 45 : 90}+${g.plus}'` : `${g.minute}'`}
                </span>
                <span className="goal-feed__ico">⚽</span>
                <span className="goal-feed__scorer">{g.scorer}</span>
                <span className={`goal-feed__team ${g.opp ? 'is-opp' : 'is-mine'}`}>
                  {g.opp ? match.opponentName : 'MEU TIME'}
                </span>
              </li>
            ))}
            {goalsShown.length === 0 && (
              <li className="goal-feed__empty">Sem gols até aqui…</li>
            )}
          </ul>
          )}

          {(phase === 'pens' || (phase === 'post' && match.pens)) && match.pens && (
            <div className="pens">
              <div className="pens__title eyebrow">
                Disputa de pênaltis {kicksShown.some((k) => k.suddenDeath) && '· morte súbita'}
              </div>
              <div className="pens__score num">{pensPro} : {pensSofr}</div>
              <div className="pens__rows">
                <div className="pens__row">
                  <span>Meu time</span>
                  {kicksShown.filter((k) => !k.opp).map((k, i) => (
                    <i key={i} className={k.scored ? 'pen pen--goal' : 'pen pen--miss'}>{k.scored ? '●' : '×'}</i>
                  ))}
                </div>
                <div className="pens__row">
                  <span>{match.opponentName}</span>
                  {kicksShown.filter((k) => k.opp).map((k, i) => (
                    <i key={i} className={k.scored ? 'pen pen--goal' : 'pen pen--miss'}>{k.scored ? '●' : '×'}</i>
                  ))}
                </div>
              </div>
            </div>
          )}

          {resultKnown && (
            <div className={`sim-verdict${match.won ? ' is-win' : match.draw && !match.decidedOnPenalties ? ' is-draw' : ' is-loss'}`}>
              <strong>{wonLabel}</strong>: {match.golsPro} : {match.golsSofr}
              {match.pens && <> ({match.pens.pro}-{match.pens.sofr} nos pênaltis)</>}
            </div>
          )}

          <div className="sim-foot">
            {phase === 'post' && mode === 'step' && (
              <button className="btn btn--primary sim-cta" onClick={advance}>
                {isLast ? 'Ver resumo da campanha' : 'Próximo jogo →'}
              </button>
            )}
            {phase === 'post' && mode === 'auto' && isLast && (
              <button className="btn btn--primary sim-cta" onClick={advance}>
                Ver resumo da campanha
              </button>
            )}
            <button className="btn btn--ghost btn--sm" onClick={() => dispatch({ type: 'BROADCAST_DONE' })}>
              Pular transmissão
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
