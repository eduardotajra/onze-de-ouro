import type { DraftSlot, Formation, Theme } from '../engine/types'
import { slotNumbers } from '../numbers'

interface Props {
  slots: DraftSlot[]
  formation: Formation
  theme: Theme
  /** slots destacados como alvo (confirmar escolha / mover). */
  highlight?: number[]
  /** slot "levantado" no modo mover. */
  selected?: number | null
  onSlotClick?: (index: number) => void
}

/** Campo verde com marcações e um "spot" por slot da formação.
 *  Titular aparece com NÚMERO de camisa + nome (a força fica no Box Score). */
export default function Pitch({ slots, formation, theme, highlight, selected, onSlotClick }: Props) {
  const posShort = (key: string) => theme.positions.find((p) => p.key === key)?.short ?? key
  const hl = highlight ?? []
  const numbers = slotNumbers(slots)

  return (
    <div className="pitch-wrap">
      <div className="pitch">
        <div className="pitch__markings">
          <div className="pitch__circle" />
          <div className="pitch__half" />
          <div className="pitch__box pitch__box--top" />
          <div className="pitch__box pitch__box--bottom" />
        </div>
        {slots.map((slot) => {
          const c = formation.coords[slot.index]
          const isHl = hl.includes(slot.index)
          const isSel = selected === slot.index
          const filled = !!slot.unit
          const clickable = !!onSlotClick && (isHl || filled)
          return (
            <button
              key={slot.index}
              type="button"
              className={
                'spot' +
                (filled ? ' spot--filled' : '') +
                (isHl ? ' spot--target' : '') +
                (isSel ? ' spot--selected' : '') +
                (clickable ? ' spot--clickable' : '')
              }
              style={{ left: `${c.x}%`, top: `${c.y}%` }}
              disabled={!clickable}
              onClick={clickable ? () => onSlotClick!(slot.index) : undefined}
            >
              {filled ? (
                <>
                  <span className="spot__rating num">{numbers[slot.index]}</span>
                  <span className="spot__name">{slot.unit!.name}</span>
                </>
              ) : (
                <span className="spot__pos">{posShort(slot.position)}</span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
