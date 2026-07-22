import type { RunState } from '../engine/types'

/** Resumo de um jogador no modo Com Amigos (passa e joga). */
export interface FriendSummary {
  label: string
  champion: boolean
  invicto: boolean
  hadSevenToZero: boolean
  stageLabel: string
  /** quantos jogos venceu (para desempate no ranking). */
  wins: number
  gp: number
  gc: number
}

export function summarizeRun(run: RunState, label: string): FriendSummary {
  const o = run.outcome
  return {
    label,
    champion: o?.champion ?? false,
    invicto: o?.invicto ?? false,
    hadSevenToZero: o?.hadSevenToZero ?? false,
    stageLabel: o?.champion ? 'Campeão' : `Caiu: ${o?.eliminatedAtStageName ?? '?'}`,
    wins: run.results.filter((r) => r.won).length,
    gp: run.results.reduce((s, r) => s + r.golsPro, 0),
    gc: run.results.reduce((s, r) => s + r.golsSofr, 0),
  }
}

/** Ordena do melhor para o pior: título > vitórias > saldo > gols pró. */
export function rankFriends(list: FriendSummary[]): FriendSummary[] {
  return [...list].sort(
    (a, b) =>
      Number(b.champion) - Number(a.champion) ||
      b.wins - a.wins ||
      (b.gp - b.gc) - (a.gp - a.gc) ||
      b.gp - a.gp,
  )
}

export function FriendsInterlude({
  finished,
  nextLabel,
  onNext,
}: {
  finished: FriendSummary
  nextLabel: string
  onNext: () => void
}) {
  return (
    <section className="friends card">
      <h2>Vez de passar o teclado!</h2>
      <p className="friends__done">
        <b>{finished.label}</b> terminou: {finished.champion ? '🏆 ' : ''}{finished.stageLabel} ·{' '}
        {finished.gp}:{finished.gc} em gols.
      </p>
      <p className="friends__hint">
        Todos jogam com a MESMA seed: mesmos sorteios, mesmos adversários. Só as
        escolhas mudam o destino.
      </p>
      <button className="btn btn--primary btn--big" onClick={onNext}>
        {nextLabel}, sua vez →
      </button>
    </section>
  )
}

export function FriendsCompare({
  summaries,
  onFinish,
}: {
  summaries: FriendSummary[]
  onFinish: () => void
}) {
  const ranked = rankFriends(summaries)
  const medals = ['🥇', '🥈', '🥉', '4º']
  return (
    <section className="friends card">
      <h2>Resultado da rodada entre amigos</h2>
      <ul className="friends__rank">
        {ranked.map((s, i) => (
          <li key={s.label} className={i === 0 ? 'is-winner' : ''}>
            <span className="friends__medal">{medals[i] ?? `${i + 1}º`}</span>
            <span className="friends__name">{s.label}</span>
            <span className="friends__stage">
              {s.champion ? '🏆 Campeão' : s.stageLabel}
              {s.invicto && ' · invicto'}
              {s.hadSevenToZero && ' · goleada histórica!'}
            </span>
            <span className="num">{s.wins}V · {s.gp}:{s.gc}</span>
          </li>
        ))}
      </ul>
      <button className="btn btn--primary btn--big" onClick={onFinish}>
        Encerrar rodada
      </button>
    </section>
  )
}
