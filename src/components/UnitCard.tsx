import type { Unit } from '../engine/types'

interface Props {
  unit: Unit
  /** numero de camisa exibido antes do nome (estilo lista do 7a0). */
  number?: number
  /** esconde a nota (modo almanaque). */
  hideRating?: boolean
  disabled?: boolean
  selected?: boolean
  onPick?: () => void
}

export default function UnitCard({ unit, number, hideRating, disabled, selected, onPick }: Props) {
  const clickable = !!onPick && !disabled
  return (
    <button
      type="button"
      className={
        'unit-card' +
        (disabled ? ' unit-card--disabled' : '') +
        (selected ? ' unit-card--selected' : '')
      }
      disabled={!clickable}
      onClick={clickable ? onPick : undefined}
    >
      {number !== undefined && <span className="unit-card__num num">#{number}</span>}
      <span className="unit-card__name">{unit.name}</span>
      <span className="unit-card__pos">{unit.positions.join('/')}</span>
      <span className="unit-card__rating">{hideRating ? '??' : unit.rating}</span>
    </button>
  )
}
