import { useState, type Dispatch } from 'react'
import type { Action } from '../state/gameReducer'
import type { RunState, Theme } from '../engine/types'
import StageRow from '../components/StageRow'
import StandingsTable from '../components/StandingsTable'
import { downloadShareCard } from '../shareCard'

interface Props {
  run: RunState
  theme: Theme
  dispatch: Dispatch<Action>
}

const MODE_NAMES: Record<string, string> = {
  copa: 'Copa Clássica',
  copaCustom: 'Copa Personalizada',
  liga: 'Liga',
  relampago: 'Copa Relâmpago',
  eras: 'Duelo de Eras',
}

export default function ResultScreen({ run, theme, dispatch }: Props) {
  const [copied, setCopied] = useState(false)
  const o = run.outcome
  if (!o) return null

  // na Liga nao se "elimina": termina-se em N lugar
  const headline = o.champion
    ? run.config.kind === 'liga' ? 'Campeão da Liga!' : theme.labels.championTitle
    : run.config.kind === 'liga'
      ? `${o.eliminatedAtStageName} na Liga`
      : `Eliminado: ${o.eliminatedAtStageName}`
  const modeName = MODE_NAMES[run.config.kind] ?? run.config.kind

  function replaySameSeed() {
    dispatch({
      type: 'START',
      seed: run.seed,
      mode: run.mode,
      tactic: run.tactic,
      formationId: run.formationId,
      config: run.config,
    })
  }

  function share() {
    const lines = [
      `Onze de Ouro (${modeName}): ${o!.champion ? '🏆 ' + headline : headline}`,
      `Seed ${run.seed} · ATA ${o!.teamAttack.toFixed(0)} / DEF ${o!.teamDefense.toFixed(0)} · ${run.tactic}`,
      ...run.results.map((r) => {
        const pens = r.pens ? ` (pên ${r.pens.pro}-${r.pens.sofr})` : ''
        return `${r.stageName}: ${r.golsPro}-${r.golsSofr}${pens} vs ${r.opponentName}`
      }),
    ]
    navigator.clipboard?.writeText(lines.join('\n')).then(
      () => {
        setCopied(true)
        setTimeout(() => setCopied(false), 1500)
      },
      () => undefined,
    )
  }

  return (
    <section className="result">
      <div className={`result__card card${o.champion ? ' result__card--champ' : ''}`}>
        <h2 className="result__headline">{o.champion ? '🏆 ' : ''}{headline}</h2>
        <div className="result__badges">
          <span className="badge">{modeName}</span>
          {run.config.career && <span className="badge badge--gold">Carreira · Edição {run.config.careerEdition}</span>}
          {!run.config.ranked && <span className="badge">fora do ranking</span>}
          {o.invicto && <span className="badge badge--gold">Invicto</span>}
          {o.hadSevenToZero && <span className="badge badge--gold">Goleada histórica!</span>}
          <span className="badge">ATA {o.teamAttack.toFixed(0)}</span>
          <span className="badge">DEF {o.teamDefense.toFixed(0)}</span>
          <span className="badge">{run.tactic}</span>
        </div>

        <ul className="stage-list">
          {run.results.map((r, i) => (
            <StageRow key={`${r.stageId}-${i}`} match={r} />
          ))}
        </ul>

        {run.table && (
          <StandingsTable
            rows={run.table}
            title={run.config.kind === 'liga' ? 'Classificação da Liga' : 'Tabela do Grupo'}
          />
        )}

        <div className="result__seed">
          Seed desta partida: <code>{run.seed}</code>
        </div>

        <div className="result__actions">
          {run.config.career && (
            <button className="btn btn--primary" onClick={() => dispatch({ type: 'CAREER_NEXT' })}>
              Próxima Copa (Edição {run.config.careerEdition + 1}) →
            </button>
          )}
          <button className={`btn${run.config.career ? '' : ' btn--primary'}`} onClick={() => dispatch({ type: 'RESET' })}>
            Jogar de novo
          </button>
          <button className="btn btn--ghost" onClick={replaySameSeed}>
            Repetir esta seed
          </button>
          <button className="btn btn--ghost" onClick={() => downloadShareCard(run, theme)}>
            🖼️ Baixar card
          </button>
          <button className="btn btn--ghost" onClick={share}>
            {copied ? 'Copiado!' : 'Copiar texto'}
          </button>
        </div>
      </div>
    </section>
  )
}
