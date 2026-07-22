import { useMemo, useState, type Dispatch } from 'react'
import type { Action } from '../state/gameReducer'
import type { Mode, ModeKind, Tactic, Theme } from '../engine/types'
import { randomSeed } from '../engine/rng'
import Flag from '../components/Flag'

interface Props {
  theme: Theme
  dispatch: Dispatch<Action>
  onDaily?: () => void
}

type SetupKind = ModeKind | 'carreira'

const KIND_OPTIONS: { id: SetupKind; label: string; hint: string }[] = [
  { id: 'copa', label: 'Copa Clássica', hint: 'grupos + mata-mata, sorteio total' },
  { id: 'copaCustom', label: 'Copa Personalizada', hint: 'você escolhe os adversários' },
  { id: 'liga', label: 'Liga', hint: 'pontos corridos com tabela' },
  { id: 'relampago', label: 'Copa Relâmpago', hint: 'mata-mata direto, 8 ou 16' },
  { id: 'eras', label: 'Duelo de Eras', hint: 'todas as edições de um país' },
  { id: 'carreira', label: 'Carreira', hint: 'copas seguidas, dificuldade sobe' },
]

const TACTIC_OPTIONS: { id: Tactic; label: string; hint: string }[] = [
  { id: 'defensivo', label: 'Defensivo', hint: '+defesa / -ataque' },
  { id: 'equilibrado', label: 'Equilibrado', hint: 'sem ajuste' },
  { id: 'ofensivo', label: 'Ofensivo', hint: '+ataque / -defesa' },
]

/** Nome-base do pais (remove o ano do fim do nome do pack). */
function countryOf(name: string): string {
  return name.replace(/\s+\d{4}$/, '')
}

export default function SetupScreen({ theme, dispatch, onDaily }: Props) {
  const [kind, setKind] = useState<SetupKind>('copa')
  const [mode, setMode] = useState<Mode>('classic')
  const [freeDraft, setFreeDraft] = useState(false)
  const [tactic, setTactic] = useState<Tactic>('equilibrado')
  const [formationId, setFormationId] = useState(theme.formations[0].id)
  const [seedText, setSeedText] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const [country, setCountry] = useState('')

  const needsPicker = kind === 'copaCustom' || kind === 'liga' || kind === 'relampago'
  const countries = useMemo(() => {
    const set = new Map<string, number>()
    for (const p of theme.packs) set.set(countryOf(p.name), (set.get(countryOf(p.name)) ?? 0) + 1)
    return [...set.entries()].filter(([, n]) => n >= 2).map(([c]) => c).sort()
  }, [theme])

  const minSel = kind === 'relampago' ? 7 : kind === 'liga' ? 3 : 4
  const maxSel = kind === 'relampago' ? 15 : kind === 'liga' ? 15 : theme.packs.length
  const relampagoOk = kind !== 'relampago' || selected.length === 7 || selected.length === 15
  const pickerOk = !needsPicker || (selected.length >= minSel && selected.length <= maxSel && relampagoOk)
  const erasOk = kind !== 'eras' || country !== ''

  function toggle(id: string) {
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  }

  function start() {
    const parsed = Number.parseInt(seedText.trim(), 10)
    const seed = Number.isFinite(parsed) && seedText.trim() !== '' ? parsed >>> 0 : randomSeed()
    const packIds =
      kind === 'eras'
        ? theme.packs.filter((p) => countryOf(p.name) === country).map((p) => p.id)
        : selected
    dispatch({
      type: 'START',
      seed,
      mode,
      tactic,
      formationId,
      config: {
        kind: kind === 'carreira' ? 'copa' : kind,
        career: kind === 'carreira',
        freeDraft,
        ranked: !freeDraft,
        packIds,
      },
    })
  }

  const canStart = pickerOk && erasOk

  return (
    <section className="setup card">
      <h2>Montar partida</h2>

      <div className="field">
        <span className="field__label">Modo de jogo</span>
        <div className="seg--modes">
          {KIND_OPTIONS.map((k) => (
            <button
              key={k.id}
              className={`seg__btn${kind === k.id ? ' seg__btn--on' : ''}`}
              onClick={() => { setKind(k.id); setSelected([]) }}
            >
              {k.label} <small>{k.hint}</small>
            </button>
          ))}
        </div>
      </div>

      {needsPicker && (
        <div className="field">
          <span className="field__label">
            Seleções participantes
            {' '}
            <span className={`badge${pickerOk ? '' : ' badge--warn'}`}>
              {selected.length} escolhidas
              {kind === 'relampago' ? ' (precisa de 7 ou 15 + você)' : ` (mín. ${minSel})`}
            </span>
          </span>
          <div className="team-picker">
            {theme.packs.map((p) => (
              <button
                key={p.id}
                className={`team-pick${selected.includes(p.id) ? ' team-pick--on' : ''}`}
                onClick={() => toggle(p.id)}
              >
                <Flag icon={p.icon} /> {p.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {kind === 'eras' && (
        <div className="field">
          <span className="field__label">País da dinastia</span>
          <div className="seg seg--wrap">
            {countries.map((c) => (
              <button
                key={c}
                className={`seg__btn${country === c ? ' seg__btn--on' : ''}`}
                onClick={() => setCountry(c)}
              >
                {c} <small>{theme.packs.filter((p) => countryOf(p.name) === c).length} edições</small>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="field">
        <span className="field__label">Dificuldade</span>
        <div className="seg">
          <button
            className={`seg__btn${mode === 'classic' && !freeDraft ? ' seg__btn--on' : ''}`}
            onClick={() => { setMode('classic'); setFreeDraft(false) }}
          >
            Clássico <small>(mostra notas)</small>
          </button>
          <button
            className={`seg__btn${mode === 'almanaque' && !freeDraft ? ' seg__btn--on' : ''}`}
            onClick={() => { setMode('almanaque'); setFreeDraft(false) }}
          >
            Almanaque <small>(notas ocultas)</small>
          </button>
          <button
            className={`seg__btn${freeDraft ? ' seg__btn--on' : ''}`}
            onClick={() => { setMode('classic'); setFreeDraft(true) }}
          >
            Livre <small>(monta sem dado, fora do ranking)</small>
          </button>
        </div>
      </div>

      <div className="field">
        <span className="field__label">Tática</span>
        <div className="seg">
          {TACTIC_OPTIONS.map((t) => (
            <button
              key={t.id}
              className={`seg__btn${tactic === t.id ? ' seg__btn--on' : ''}`}
              onClick={() => setTactic(t.id)}
            >
              {t.label} <small>{t.hint}</small>
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <span className="field__label">Formação</span>
        <div className="seg">
          {theme.formations.map((f) => (
            <button
              key={f.id}
              className={`seg__btn${formationId === f.id ? ' seg__btn--on' : ''}`}
              onClick={() => setFormationId(f.id)}
            >
              {f.name}
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <span className="field__label">Seed (opcional)</span>
        <input
          className="input"
          inputMode="numeric"
          placeholder="vazio = aleatória"
          value={seedText}
          onChange={(e) => setSeedText(e.target.value)}
        />
        <small className="field__hint">A mesma seed sempre gera a mesma partida (adversários e placares).</small>
      </div>

      <button className="btn btn--primary btn--big" onClick={start} disabled={!canStart}>
        Começar {freeDraft ? 'escalação livre' : 'draft'}
      </button>
      {onDaily && (
        <button className="btn btn--ghost btn--big setup__daily" onClick={onDaily}>
          ⚽ Jogar o Desafio do dia (seed única, igual para todos)
        </button>
      )}
    </section>
  )
}
