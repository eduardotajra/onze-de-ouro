import { useMemo, useState } from 'react'
import type { Pack, Theme } from '../engine/types'
import { packStrength } from '../engine/formats'
import Flag from '../components/Flag'

interface Props {
  theme: Theme
  onBack: () => void
}

type Tab = 'selecoes' | 'copas'

function year(pack: Pack): string {
  const m = pack.name.match(/(\d{4})$/)
  return m ? m[1] : 'curadas'
}

/** Acervo: explore todas as selecoes e elencos (como as paginas COPAS/SELECOES do 7a0). */
export default function AcervoScreen({ theme, onBack }: Props) {
  const [tab, setTab] = useState<Tab>('selecoes')
  const [query, setQuery] = useState('')
  const [openPack, setOpenPack] = useState<string | null>(null)

  const q = query.trim().toLowerCase()
  const filtered = useMemo(() => {
    if (!q) return theme.packs
    return theme.packs.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.units.some((u) => u.name.toLowerCase().includes(q)),
    )
  }, [theme, q])

  const byYear = useMemo(() => {
    const groups = new Map<string, Pack[]>()
    for (const p of filtered) {
      const y = year(p)
      groups.set(y, [...(groups.get(y) ?? []), p])
    }
    return [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0]))
  }, [filtered])

  const packCard = (p: Pack) => {
    const open = openPack === p.id
    return (
      <div key={p.id} className={`acervo-pack${open ? ' acervo-pack--open' : ''}`}>
        <button className="acervo-pack__head" onClick={() => setOpenPack(open ? null : p.id)}>
          <Flag icon={p.icon} />
          <span className="acervo-pack__name">{p.name}</span>
          <span className="badge">força {packStrength(p)}</span>
          <span className="acervo-pack__caret">{open ? '▴' : '▾'}</span>
        </button>
        {open && (
          <ul className="acervo-pack__squad">
            {[...p.units].sort((a, b) => b.rating - a.rating).map((u) => (
              <li key={u.id}>
                <span className="acervo-pack__pos">{u.positions.join('/')}</span>
                <span>{u.name}</span>
                <b className="num">{u.rating}</b>
              </li>
            ))}
          </ul>
        )}
      </div>
    )
  }

  return (
    <section className="acervo card">
      <div className="acervo__head">
        <h2>Acervo</h2>
        <div className="rv-mode">
          <button className={`chip${tab === 'selecoes' ? ' chip--on' : ''}`} onClick={() => setTab('selecoes')}>
            Seleções
          </button>
          <button className={`chip${tab === 'copas' ? ' chip--on' : ''}`} onClick={() => setTab('copas')}>
            Copas
          </button>
        </div>
        <button className="btn btn--ghost btn--sm" onClick={onBack}>Voltar</button>
      </div>

      <input
        className="input"
        placeholder="Buscar seleção ou jogador…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      {tab === 'selecoes' ? (
        <div className="acervo__list">
          {[...filtered]
            .sort((a, b) => packStrength(b) - packStrength(a))
            .map(packCard)}
          {filtered.length === 0 && <p className="profile__empty">Nada encontrado.</p>}
        </div>
      ) : (
        <div className="acervo__list">
          {byYear.map(([y, packs]) => (
            <div key={y}>
              <h3 className="acervo__year">{y === 'curadas' ? 'Edições curadas' : `Era ${y}`}</h3>
              {packs.map(packCard)}
            </div>
          ))}
          {filtered.length === 0 && <p className="profile__empty">Nada encontrado.</p>}
        </div>
      )}
    </section>
  )
}
