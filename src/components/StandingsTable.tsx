import type { TableRow } from '../engine/types'
import Flag from './Flag'

export default function StandingsTable({ rows, title }: { rows: TableRow[]; title: string }) {
  return (
    <div className="standings">
      <h3 className="standings__title">{title}</h3>
      <table className="standings__table">
        <thead>
          <tr>
            <th>#</th><th className="standings__team">Time</th>
            <th>P</th><th>J</th><th>V</th><th>E</th><th>D</th><th>SG</th><th>GP</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.name + i} className={r.mine ? 'is-mine' : ''}>
              <td className="num">{i + 1}</td>
              <td className="standings__team">{r.mine ? '⭐' : <Flag icon={r.icon} />} {r.name}</td>
              <td className="num standings__pts">{r.pts}</td>
              <td className="num">{r.j}</td>
              <td className="num">{r.v}</td>
              <td className="num">{r.e}</td>
              <td className="num">{r.d}</td>
              <td className="num">{r.gp - r.gc}</td>
              <td className="num">{r.gp}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
