import { useState } from 'react'
import { loadProfile, topScorers, resetProfile, type Profile } from '../profile'

interface Props {
  onBack: () => void
}

export default function ProfileScreen({ onBack }: Props) {
  const [profile, setProfile] = useState<Profile>(() => loadProfile())
  const scorers = topScorers(profile)
  const titleRate = profile.games > 0 ? Math.round((profile.titles / profile.games) * 100) : 0

  return (
    <section className="profile card">
      <div className="profile__head">
        <h2>Meu perfil</h2>
        <button className="btn btn--ghost btn--sm" onClick={onBack}>Voltar</button>
      </div>

      <div className="stat-grid">
        <div className="stat"><b className="num">{profile.games}</b><span>campanhas</span></div>
        <div className="stat"><b className="num">{profile.titles}</b><span>títulos</span></div>
        <div className="stat"><b className="num">{titleRate}%</b><span>aproveitamento</span></div>
        <div className="stat"><b className="num">{profile.invictos}</b><span>invictos</span></div>
        <div className="stat"><b className="num">{profile.sevens}</b><span>goleadas</span></div>
        <div className="stat"><b className="num">{profile.goalsFor}:{profile.goalsAgainst}</b><span>gols</span></div>
      </div>

      <h3 className="profile__subtitle">🥇 Minha artilharia</h3>
      {scorers.length === 0 ? (
        <p className="profile__empty">Jogue uma campanha para começar sua artilharia.</p>
      ) : (
        <>
          <div className="golden-boot">
            <span className="golden-boot__icon">👟</span>
            <div>
              <span className="eyebrow">Chuteira de Ouro da carreira</span>
              <b className="golden-boot__name">{scorers[0][0]}</b>
              <span className="golden-boot__goals num"> · {scorers[0][1]} gols</span>
            </div>
          </div>
          <ol className="scorer-list">
            {scorers.map(([name, goals]) => (
              <li key={name}>
                <span className="scorer-list__name">{name}</span>
                <span className="scorer-list__goals num">{goals} gol{goals > 1 ? 's' : ''}</span>
              </li>
            ))}
          </ol>
          <p className="profile__empty">{Object.keys(profile.used).length} jogadores usados na carreira.</p>
        </>
      )}

      <h3 className="profile__subtitle">Últimas campanhas</h3>
      {profile.history.length === 0 ? (
        <p className="profile__empty">Nenhuma campanha registrada ainda.</p>
      ) : (
        <ul className="history-list">
          {profile.history.map((h, i) => (
            <li key={i} className={h.champion ? 'is-title' : ''}>
              <span>{h.date}</span>
              <span>{h.champion ? '🏆 ' : ''}{h.label}</span>
              <code>{h.seed}</code>
            </li>
          ))}
        </ul>
      )}

      <div className="profile__foot">
        <button
          className="btn btn--ghost btn--sm"
          onClick={() => { if (window.confirm('Apagar todas as estatísticas do perfil?')) setProfile(resetProfile()) }}
        >
          Zerar perfil
        </button>
      </div>
    </section>
  )
}
