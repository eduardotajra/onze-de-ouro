import type { GoalEvent, MatchResult } from '../engine/types'
import Flag from './Flag'

function goalClock(g: GoalEvent): string {
  return g.plus ? `${g.half === 1 ? 45 : 90}+${g.plus}'` : `${g.minute}'`
}

export default function StageRow({ match }: { match: MatchResult }) {
  const status = match.won ? 'win' : match.draw && !match.decidedOnPenalties ? 'draw' : 'loss'
  const result = match.won ? 'V' : match.draw && !match.decidedOnPenalties ? 'E' : 'D'
  return (
    <li className={`stage-row stage-row--${status}`}>
      <span className="stage-row__stage">{match.stageName}</span>
      <span className="stage-row__opp">vs <Flag icon={match.opponentIcon} /> {match.opponentName} ({match.opponentStrength})</span>
      <span className="stage-row__score">
        {match.golsPro} : {match.golsSofr}
        {match.pens && (
          <em className="stage-row__pens"> (pên {match.pens.pro}-{match.pens.sofr})</em>
        )}
      </span>
      <span className="stage-row__flag">{result}</span>
      {match.goals.length > 0 && (
        <span className="stage-row__scorers">
          {match.goals.map((g, i) => (
            <span key={i} className={g.opp ? 'is-opp' : 'is-mine'}>
              ⚽ {goalClock(g)} {g.scorer}
              {i < match.goals.length - 1 ? '  ·  ' : ''}
            </span>
          ))}
        </span>
      )}
    </li>
  )
}
