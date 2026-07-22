import { useMemo, useState } from 'react'
import type { DraftSlot, Theme, Unit } from '../engine/types'
import { dailySeed, dailyTheme } from '../daily'
import Pitch from '../components/Pitch'

interface Props {
  theme: Theme
  onPlay: () => void
  onDaily: () => void
  onFree: () => void
  onFriends: (players: number) => void
}

/**
 * XI vitrine da home: o melhor jogador do acervo para cada vaga do 4-3-3.
 * Deriva do acervo carregado, entao funciona com qualquer base.
 */
function showcaseSlots(theme: Theme): DraftSlot[] {
  const formation = theme.formations[0] // 4-3-3
  const pool = [...theme.packs.flatMap((p) => p.units)].sort((a, b) => b.rating - a.rating)
  const taken = new Set<string>()
  return formation.slots.map((position, index) => {
    const unit: Unit | null =
      pool.find((u) => !taken.has(u.id) && u.positions.includes(position)) ?? null
    if (unit) taken.add(unit.id)
    return { index, position, unit }
  })
}

/** Contador lúdico de "seleções montadas hoje" (simulado, cresce ao longo do dia). */
function playfulDailyCount(): number {
  const now = new Date()
  const minutes = now.getHours() * 60 + now.getMinutes()
  return 180000 + (dailySeed() % 90000) + minutes * 41
}

export default function HomeScreen({ theme, onPlay, onDaily, onFree, onFriends }: Props) {
  const slots = useMemo(() => showcaseSlots(theme), [theme])
  const formation = theme.formations[0]
  const [choosingFriends, setChoosingFriends] = useState(false)
  const totalPlayers = useMemo(
    () => theme.packs.reduce((s, p) => s + p.units.length, 0),
    [theme],
  )
  const count = playfulDailyCount()

  return (
    <section className="home">
      <div className="home__grid">
        <div className="home__copy">
          <span className="eyebrow">Torneio dos sonhos · várias eras</span>
          <div className="home__mark num" aria-label="Onze de Ouro">
            <i>X</i><em /><i>I</i>
          </div>
          <h2 className="home__headline">
            Role o dado.<br />Monte o onze<br />dos seus sonhos
          </h2>
          <p className="home__desc">
            O dado sorteia um elenco de uma era. Você escala um craque que
            jogou nele, completa os 11 cruzando gerações e simula um torneio
            inteiro. Até onde o seu time chega?
          </p>

          <div className="home__ctas">
            <button className="btn btn--primary home__cta" onClick={onPlay}>
              Jogar agora →
            </button>
            <button className="btn" onClick={onDaily} title={dailyTheme().name}>
              Desafio do dia
            </button>
            <button className="btn" onClick={() => setChoosingFriends(!choosingFriends)}>
              Com amigos
            </button>
            <button className="btn home__cta-new" onClick={onFree}>
              <span className="badge badge--gold">novo</span> Modo livre
            </button>
          </div>

          {choosingFriends && (
            <div className="home__friends card">
              <span className="eyebrow">Passa e joga: todos com a mesma seed. Quantos jogadores?</span>
              <div className="chip-grid">
                {[2, 3, 4].map((n) => (
                  <button key={n} className="chip" onClick={() => onFriends(n)}>
                    {n} jogadores
                  </button>
                ))}
              </div>
            </div>
          )}

          <p className="home__count" title="Contador simulado (clone de estudo)">
            <b className="num">{count.toLocaleString('pt-BR')}</b> seleções montadas hoje
          </p>
        </div>

        <div className="home__pitch">
          <Pitch slots={slots} formation={formation} theme={theme} />
        </div>
      </div>

      <div className="steps card">
        <div className="steps__item">
          <span className="steps__num num">01</span>
          <div><b>Role</b><small>sorteia uma seleção e uma era</small></div>
        </div>
        <div className="steps__item">
          <span className="steps__num num">02</span>
          <div><b>Monte</b><small>escale um craque que jogou ali</small></div>
        </div>
        <div className="steps__item">
          <span className="steps__num num">03</span>
          <div><b>Simule</b><small>veja até onde seu time chega</small></div>
        </div>
      </div>

      <p className="home__stats">
        <b className="num">{theme.packs.length}</b> elencos ·{' '}
        <b className="num">{totalPlayers.toLocaleString('pt-BR')}</b> jogadores ·{' '}
        acervo próprio, gerado para este estudo
      </p>
    </section>
  )
}
