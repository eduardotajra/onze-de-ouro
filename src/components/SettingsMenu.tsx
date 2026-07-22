import { useEffect, useRef, useState } from 'react'
import { isMuted, setMuted } from '../sound'

interface Props {
  skin: 'terrace' | 'panini'
  onSkinChange: (s: 'terrace' | 'panini') => void
  onHowToPlay: () => void
}

/** Menu AJUSTES do header (como no 7a0): tema, som e tutorial. */
export default function SettingsMenu({ skin, onSkinChange, onHowToPlay }: Props) {
  const [open, setOpen] = useState(false)
  const [muted, setMutedState] = useState(isMuted())
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    function onDocClick(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [open])

  return (
    <div className="settings" ref={rootRef}>
      <button className="btn btn--ghost btn--sm" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        Ajustes ▾
      </button>
      {open && (
        <div className="settings__menu card">
          <span className="eyebrow">Tema visual</span>
          <div className="chip-grid">
            <button
              className={`chip${skin === 'terrace' ? ' chip--on' : ''}`}
              onClick={() => onSkinChange('terrace')}
            >
              Terrace
            </button>
            <button
              className={`chip${skin === 'panini' ? ' chip--on' : ''}`}
              onClick={() => onSkinChange('panini')}
            >
              Panini
            </button>
          </div>
          <span className="eyebrow">Som da transmissão</span>
          <div className="chip-grid">
            <button
              className={`chip${!muted ? ' chip--on' : ''}`}
              onClick={() => { setMuted(false); setMutedState(false) }}
            >
              🔊 Ligado
            </button>
            <button
              className={`chip${muted ? ' chip--on' : ''}`}
              onClick={() => { setMuted(true); setMutedState(true) }}
            >
              🔇 Mudo
            </button>
          </div>
          <button className="btn btn--ghost btn--sm settings__how" onClick={() => { setOpen(false); onHowToPlay() }}>
            📖 Como jogar
          </button>
        </div>
      )}
    </div>
  )
}
