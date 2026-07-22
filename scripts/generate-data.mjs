// Gera src/themes/football/data.generated.ts a partir de duas fontes publicas:
//  - data-src/fifa18_complete.csv  (kevinheavey/fifa18-even-more-player-data) -> selecoes "2018"
//  - data-src/fc25/male_players.csv (Kaggle nyagami, Apache 2.0)              -> selecoes "2025"
// Uso: node scripts/generate-data.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
// Sai como *.local.ts: arquivo IGNORADO pelo git, para que dados de terceiros
// (bases da EA e nomes de jogadores reais) nunca entrem no repositorio publico.
const outPath = join(root, 'src', 'themes', 'football', 'data.generated.local.ts')

// ---- parser CSV minimo com suporte a aspas ----
function parseCsv(text) {
  const rows = []
  let row = []
  let field = ''
  let inQuotes = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++ } else inQuotes = false
      } else field += c
    } else if (c === '"') {
      inQuotes = true
    } else if (c === ',') {
      row.push(field); field = ''
    } else if (c === '\n') {
      row.push(field); field = ''
      rows.push(row); row = []
    } else if (c !== '\r') {
      field += c
    }
  }
  if (field.length || row.length) { row.push(field); rows.push(row) }
  return rows
}

// nacionalidades escolhidas (nome PT + bandeira emoji)
const COUNTRIES = {
  Brazil: ['Brasil', '🇧🇷'], Argentina: ['Argentina', '🇦🇷'], Germany: ['Alemanha', '🇩🇪'],
  France: ['França', '🇫🇷'], Spain: ['Espanha', '🇪🇸'], Italy: ['Itália', '🇮🇹'],
  England: ['Inglaterra', '🏴󠁧󠁢󠁥󠁮󠁧󠁿'], Portugal: ['Portugal', '🇵🇹'], Netherlands: ['Holanda', '🇳🇱'],
  Belgium: ['Bélgica', '🇧🇪'], Croatia: ['Croácia', '🇭🇷'], Uruguay: ['Uruguai', '🇺🇾'],
  Colombia: ['Colômbia', '🇨🇴'], Chile: ['Chile', '🇨🇱'], Mexico: ['México', '🇲🇽'],
  Poland: ['Polônia', '🇵🇱'], Sweden: ['Suécia', '🇸🇪'], Denmark: ['Dinamarca', '🇩🇰'],
  Switzerland: ['Suíça', '🇨🇭'], Austria: ['Áustria', '🇦🇹'], Turkey: ['Turquia', '🇹🇷'],
  Russia: ['Rússia', '🇷🇺'], Serbia: ['Sérvia', '🇷🇸'], Wales: ['Gales', '🏴󠁧󠁢󠁷󠁬󠁳󠁿'],
  Senegal: ['Senegal', '🇸🇳'], Egypt: ['Egito', '🇪🇬'], Nigeria: ['Nigéria', '🇳🇬'],
  Japan: ['Japão', '🇯🇵'], 'Korea Republic': ['Coreia do Sul', '🇰🇷'],
  'United States': ['Estados Unidos', '🇺🇸'], 'Costa Rica': ['Costa Rica', '🇨🇷'],
  Morocco: ['Marrocos', '🇲🇦'], Norway: ['Noruega', '🇳🇴'], Ghana: ['Gana', '🇬🇭'],
  Ecuador: ['Equador', '🇪🇨'], Australia: ['Austrália', '🇦🇺'], Canada: ['Canadá', '🇨🇦'],
  Scotland: ['Escócia', '🏴󠁧󠁢󠁳󠁣󠁴󠁿'], Ukraine: ['Ucrânia', '🇺🇦'], Algeria: ['Argélia', '🇩🇿'],
}

const PACK_SIZE = 16
const MAX_PACKS_PER_ERA = 20

const NEED = [
  ['GOL', 1], ['LD', 1], ['LE', 1], ['ZAG', 2], ['VOL', 1], ['MC', 1],
  ['MEI', 1], ['PD', 1], ['PE', 1], ['CA', 1],
]

/** monta os packs de uma era a partir de {nat -> unidades} */
function buildPacks(byCountry, era) {
  const packs = []
  for (const [nat, [ptName, flag]] of Object.entries(COUNTRIES)) {
    const pool = (byCountry.get(nat) ?? []).sort((a, b) => b.rating - a.rating)
    const picked = []
    const has = (u) => picked.includes(u)
    let ok = true
    for (const [pos, count] of NEED) {
      const found = pool.filter((u) => !has(u) && u.positions.includes(pos)).slice(0, count)
      if (found.length < count) { ok = false; break }
      picked.push(...found)
    }
    if (!ok) continue
    for (const u of pool) {
      if (picked.length >= PACK_SIZE) break
      if (!has(u)) picked.push(u)
    }
    const strength = picked.slice(0, 11).reduce((s, u) => s + u.rating, 0)
    packs.push({ nat, ptName, flag, era, picked, strength })
  }
  packs.sort((a, b) => b.strength - a.strength)
  return packs.slice(0, MAX_PACKS_PER_ERA)
}

// ------- fonte 1: FIFA 18 -------
function loadFifa18() {
  const csvPath = join(root, 'data-src', 'fifa18_complete.csv')
  if (!existsSync(csvPath)) return new Map()
  const POS_MAP = {
    gk: 'GOL',
    cb: 'ZAG', rcb: 'ZAG', lcb: 'ZAG',
    rb: 'LD', rwb: 'LD', lb: 'LE', lwb: 'LE',
    cdm: 'VOL', rdm: 'VOL', ldm: 'VOL',
    cm: 'MC', rcm: 'MC', lcm: 'MC',
    cam: 'MEI', ram: 'MEI', lam: 'MEI', cf: 'MEI', rf: 'MEI', lf: 'MEI',
    rw: 'PD', rm: 'MD',
    lw: 'PE', lm: 'ME',
    st: 'CA', rs: 'CA', ls: 'CA',
  }
  const rows = parseCsv(readFileSync(csvPath, 'utf8'))
  const header = rows[0]
  const col = (n) => header.indexOf(n)
  const iName = col('name'); const iNat = col('nationality'); const iOverall = col('overall')
  const iSho = col('sho'); const iPas = col('pas'); const iDri = col('dri')
  const iDef = col('def'); const iPhy = col('phy')
  const prefCols = header
    .map((h, i) => [h, i])
    .filter(([h]) => h.startsWith('prefers_'))
    .map(([h, i]) => [POS_MAP[h.slice('prefers_'.length)], i])
    .filter(([p]) => p)

  const byCountry = new Map()
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r]
    if (row.length < header.length) continue
    const nat = row[iNat]
    if (!(nat in COUNTRIES)) continue
    const overall = Number(row[iOverall])
    if (!Number.isFinite(overall) || overall < 60) continue
    const positions = [...new Set(prefCols.filter(([, i]) => row[i] === 'True').map(([p]) => p))]
    if (positions.length === 0) continue
    const isGk = positions.includes('GOL')
    const sho = Number(row[iSho]) || 0
    const pas = Number(row[iPas]) || 0
    const dri = Number(row[iDri]) || 0
    const def = Number(row[iDef]) || 0
    const phy = Number(row[iPhy]) || 0
    const attack = isGk ? Math.max(25, Math.round(overall * 0.45)) : Math.round(sho * 0.5 + dri * 0.3 + pas * 0.2)
    const defense = isGk ? overall : Math.round(def * 0.7 + phy * 0.3)
    const list = byCountry.get(nat) ?? []
    list.push({ name: row[iName], positions: positions.slice(0, 3), attack, defense, rating: overall })
    byCountry.set(nat, list)
  }
  return byCountry
}

// ------- fonte 2: EA FC 25 (Kaggle, Apache 2.0) -------
function loadFc25() {
  const csvPath = join(root, 'data-src', 'fc25', 'male_players.csv')
  if (!existsSync(csvPath)) return new Map()
  const POS_MAP = {
    GK: 'GOL', CB: 'ZAG', RB: 'LD', RWB: 'LD', LB: 'LE', LWB: 'LE',
    CDM: 'VOL', CM: 'MC', CAM: 'MEI', CF: 'MEI',
    RM: 'MD', RW: 'PD', LM: 'ME', LW: 'PE', ST: 'CA',
  }
  const rows = parseCsv(readFileSync(csvPath, 'utf8'))
  const header = rows[0]
  const col = (n) => header.indexOf(n)
  const iName = col('Name'); const iNat = col('Nation'); const iOvr = col('OVR')
  const iSho = col('SHO'); const iPas = col('PAS'); const iDri = col('DRI')
  const iDef = col('DEF'); const iPhy = col('PHY')
  const iPos = col('Position'); const iAlt = col('Alternative positions')

  const byCountry = new Map()
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r]
    if (row.length < header.length) continue
    const nat = row[iNat]
    if (!(nat in COUNTRIES)) continue
    const overall = Number(row[iOvr])
    if (!Number.isFinite(overall) || overall < 60) continue
    const rawPos = [row[iPos], ...(row[iAlt] ?? '').split(',')]
      .map((p) => p.trim())
      .filter(Boolean)
    const positions = [...new Set(rawPos.map((p) => POS_MAP[p]).filter(Boolean))]
    if (positions.length === 0) continue
    const isGk = positions.includes('GOL')
    const sho = Number(row[iSho]) || 0
    const pas = Number(row[iPas]) || 0
    const dri = Number(row[iDri]) || 0
    const def = Number(row[iDef]) || 0
    const phy = Number(row[iPhy]) || 0
    const attack = isGk ? Math.max(25, Math.round(overall * 0.45)) : Math.round(sho * 0.5 + dri * 0.3 + pas * 0.2)
    const defense = isGk ? overall : Math.round(def * 0.7 + phy * 0.3)
    const list = byCountry.get(nat) ?? []
    list.push({ name: row[iName], positions: positions.slice(0, 3), attack, defense, rating: overall })
    byCountry.set(nat, list)
  }
  return byCountry
}

const allPacks = [
  ...buildPacks(loadFifa18(), 2018),
  ...buildPacks(loadFc25(), 2025),
]

const esc = (s) => s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")
const lines = []
lines.push('// ARQUIVO GERADO por scripts/generate-data.mjs. Nao editar a mao.')
lines.push('// Fontes publicas: FIFA 18 (kevinheavey/fifa18-even-more-player-data) e')
lines.push('// EA FC 25 (Kaggle nyagami, Apache 2.0). Overalls reais; ataque/defesa')
lines.push('// derivados dos agregados SHO/DRI/PAS e DEF/PHY.')
lines.push("import type { Pack } from '../../engine/types'")
lines.push('')
lines.push('export const generatedPacks: Pack[] = [')
for (const p of allPacks) {
  const id = `g${p.nat.toLowerCase().replace(/[^a-z]/g, '')}${p.era}`
  lines.push(`  {`)
  lines.push(`    id: '${id}',`)
  lines.push(`    name: '${esc(p.ptName)} ${p.era}',`)
  lines.push(`    icon: '${p.flag}',`)
  lines.push(`    units: [`)
  p.picked.forEach((u, i) => {
    const pos = u.positions.map((x) => `'${x}'`).join(', ')
    lines.push(
      `      { id: '${id}-${i}', name: '${esc(u.name)}', packId: '${id}', positions: [${pos}], attack: ${u.attack}, defense: ${u.defense}, rating: ${u.rating} },`,
    )
  })
  lines.push(`    ],`)
  lines.push(`  },`)
}
lines.push(']')
lines.push('')
writeFileSync(outPath, lines.join('\n'), 'utf8')

console.log(`packs gerados: ${allPacks.length}`)
for (const p of allPacks) console.log(`  ${p.ptName} ${p.era}: ${p.picked.length} jogadores, top11 ${Math.round(p.strength / 11)}`)
console.log(`saida: ${outPath}`)
