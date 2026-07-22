import type { RunState } from './engine/types'

// Perfil local do jogador (localStorage): estatisticas de campanhas,
// artilharia acumulada e historico recente. Nada sai do navegador.

export interface CampaignRecord {
  date: string
  seed: number
  label: string
  champion: boolean
}

export interface Profile {
  games: number
  titles: number
  invictos: number
  sevens: number
  goalsFor: number
  goalsAgainst: number
  scorers: Record<string, number>
  /** jogadores ja escalados na carreira (para o contador do museu). */
  used: Record<string, number>
  history: CampaignRecord[]
}

const KEY = 'onzedeouro.profile.v1'

export const emptyProfile: Profile = {
  games: 0,
  titles: 0,
  invictos: 0,
  sevens: 0,
  goalsFor: 0,
  goalsAgainst: 0,
  scorers: {},
  used: {},
  history: [],
}

export function loadProfile(): Profile {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { ...emptyProfile }
    return { ...emptyProfile, ...JSON.parse(raw) }
  } catch {
    return { ...emptyProfile }
  }
}

function save(p: Profile) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p))
  } catch {
    // armazenamento indisponivel: segue sem persistir
  }
}

/** Registra uma campanha simulada no perfil (chamar uma vez por partida). */
export function recordCampaign(run: RunState): Profile {
  const p = loadProfile()
  const o = run.outcome
  if (!o) return p
  p.games += 1
  if (o.champion) p.titles += 1
  if (o.invicto) p.invictos += 1
  if (o.hadSevenToZero) p.sevens += 1
  for (const r of run.results) {
    p.goalsFor += r.golsPro
    p.goalsAgainst += r.golsSofr
    for (const g of r.goals) {
      if (!g.opp) p.scorers[g.scorer] = (p.scorers[g.scorer] ?? 0) + 1
    }
  }
  for (const s of run.slots) {
    if (s.unit) p.used[s.unit.name] = (p.used[s.unit.name] ?? 0) + 1
  }
  const label = o.champion ? 'Campeão' : `Caiu: ${o.eliminatedAtStageName}`
  p.history.unshift({
    date: new Date().toISOString().slice(0, 10),
    seed: run.seed,
    label,
    champion: o.champion,
  })
  p.history = p.history.slice(0, 10)
  save(p)
  return p
}

/** Top artilheiros do perfil, ordenados por gols. */
export function topScorers(p: Profile, n = 10): [string, number][] {
  return Object.entries(p.scorers).sort((a, b) => b[1] - a[1]).slice(0, n)
}

export function resetProfile(): Profile {
  save({ ...emptyProfile })
  return { ...emptyProfile }
}
