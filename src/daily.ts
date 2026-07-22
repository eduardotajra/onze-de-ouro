import { mix2 } from './engine/rng'
import type { Pack, Theme } from './engine/types'

/** Data local no formato YYYY-MM-DD. */
export function todayKey(): string {
  const d = new Date()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mm}-${dd}`
}

/**
 * Seed do Desafio do Dia: derivada da data. Todo mundo que jogar o desafio
 * no mesmo dia recebe a MESMA seed (mesmos sorteios, mesmos adversarios).
 */
export function dailySeed(key: string = todayKey()): number {
  let h = 0x7a0
  for (let i = 0; i < key.length; i++) h = mix2(h, key.charCodeAt(i))
  return h >>> 0
}

// ---- desafios tematicos (como no 7a0: "Classico Sul-Americano" etc.) ----

export interface DailyTheme {
  name: string
  /** filtra os packs que participam do desafio (sorteio E adversarios). */
  filter: (pack: Pack) => boolean
}

const SOUTH_AMERICA = ['Brasil', 'Argentina', 'Uruguai', 'Colômbia', 'Chile', 'Equador']
const EUROPE_GIANTS = [
  'Alemanha', 'França', 'Espanha', 'Itália', 'Inglaterra', 'Portugal',
  'Holanda', 'Bélgica', 'Croácia',
]

function country(pack: Pack): string {
  return pack.name.replace(/\s+\d{4}$/, '')
}

function year(pack: Pack): number {
  const m = pack.name.match(/(\d{4})$/)
  return m ? Number(m[1]) : 0
}

export const DAILY_THEMES: DailyTheme[] = [
  { name: 'Mundo Aberto', filter: () => true },
  { name: 'Clássico Sul-Americano', filter: (p) => SOUTH_AMERICA.includes(country(p)) },
  { name: 'Gigantes da Europa', filter: (p) => EUROPE_GIANTS.includes(country(p)) },
  { name: 'Máquina do Tempo', filter: (p) => year(p) < 2018 },
  { name: 'Nova Geração', filter: (p) => year(p) >= 2018 },
]

/** Tema do dia (deriva da mesma seed do dia). */
export function dailyTheme(key: string = todayKey()): DailyTheme {
  return DAILY_THEMES[dailySeed(key) % DAILY_THEMES.length]
}

/** Packs participantes do desafio de hoje (com folga minima de variedade). */
export function dailyPackIds(theme: Theme, key: string = todayKey()): string[] {
  const t = dailyTheme(key)
  const ids = theme.packs.filter(t.filter).map((p) => p.id)
  return ids.length >= 6 ? ids : theme.packs.map((p) => p.id)
}
