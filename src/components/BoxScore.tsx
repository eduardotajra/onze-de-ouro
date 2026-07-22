import type { DraftSlot, Theme } from '../engine/types'

interface Props {
  slots: DraftSlot[]
  theme: Theme
  /** almanaque esconde as barras de forca. */
  hideRating?: boolean
}

/** Painel lateral estilo 7a0: cada vaga com nome e barras de ataque/defesa. */
export default function BoxScore({ slots, theme, hideRating }: Props) {
  const filled = slots.filter((s) => s.unit).length
  const posShort = (key: string) => theme.positions.find((p) => p.key === key)?.short ?? key

  return (
    <aside className="boxscore card">
      <div className="boxscore__head">
        <span className="eyebrow">Box score · {filled}/{slots.length}</span>
      </div>
      {!hideRating && (
        <div className="boxscore__legend">
          <i className="boxscore__swatch boxscore__swatch--atk" /> ataque
          <i className="boxscore__swatch boxscore__swatch--def" /> defesa
        </div>
      )}
      <ul className="boxscore__list">
        {slots.map((s) => (
          <li key={s.index} className="boxscore__row">
            <span className="boxscore__pos">{posShort(s.position)}</span>
            {s.unit ? (
              <span className="boxscore__player">
                <span className="boxscore__name">{s.unit.name}</span>
                {hideRating ? (
                  <span className="boxscore__hidden num">??</span>
                ) : (
                  <span className="boxscore__bars" aria-label={`ataque ${s.unit.attack}, defesa ${s.unit.defense}`}>
                    <i className="boxscore__bar boxscore__bar--atk" style={{ width: `${s.unit.attack}%` }} />
                    <i className="boxscore__bar boxscore__bar--def" style={{ width: `${s.unit.defense}%` }} />
                  </span>
                )}
              </span>
            ) : (
              <span className="boxscore__empty">···</span>
            )}
          </li>
        ))}
      </ul>
    </aside>
  )
}
