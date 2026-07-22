import type { Pack, PositionKey, Unit } from '../../engine/types'
import { makeRng, mix2 } from '../../engine/rng'

/**
 * BASE FICTICIA. Nenhum jogador, selecao ou nota aqui corresponde a pessoas,
 * times ou bases de dados reais: os nomes sao montados por composicao de
 * silabas e as notas vem de um gerador deterministico proprio.
 *
 * Esta e a base que acompanha o projeto, para que ele rode sem depender de
 * nenhum dado de terceiros. Quem quiser jogar com dados reais na propria
 * maquina pode gerar uma base local (veja README, secao "Base de dados").
 */

// Nacoes inventadas (nome + bandeira generica por cor/simbolo)
const NATIONS: [name: string, icon: string][] = [
  ['Aldoria', '🔴'], ['Brescana', '🟢'], ['Caldeva', '🔵'], ['Drakmar', '⚫'],
  ['Estravia', '🟡'], ['Fenoria', '🟠'], ['Grisalva', '🟣'], ['Halvern', '🟤'],
  ['Iscaria', '🔶'], ['Jurenda', '🔷'], ['Korvatia', '🟩'], ['Lumbria', '🟥'],
  ['Meridia', '🟦'], ['Norvask', '⬛'], ['Ostravia', '🟨'], ['Pelantia', '🟪'],
]

const FIRST = [
  'Ade', 'Bru', 'Cal', 'Dan', 'Eri', 'Fal', 'Gor', 'Hel', 'Ivo', 'Jor',
  'Kel', 'Lom', 'Mir', 'Nes', 'Olv', 'Pra', 'Qui', 'Rud', 'Sev', 'Tor',
  'Ulf', 'Ver', 'Wal', 'Xan', 'Yur', 'Zel',
]
const MID = ['a', 'e', 'i', 'o', 'u', 'ar', 'en', 'in', 'or', 'us']
const LAST = [
  'ovic', 'sson', 'mann', 'eira', 'aldi', 'enko', 'ovski', 'ades', 'ilho',
  'ntar', 'estu', 'orin', 'vall', 'berg', 'anes', 'itch',
]

/** Distribuicao de funcoes de um elenco de 16. */
const SQUAD_SHAPE: PositionKey[] = [
  'GOL', 'GOL',
  'LD', 'LE', 'ZAG', 'ZAG', 'ZAG',
  'VOL', 'VOL', 'MC', 'MC', 'MEI',
  'MD', 'ME', 'CA', 'CA',
]

/** Segunda funcao plausivel, para termos multi-posicao como no jogo real. */
const SECOND: Record<string, string[]> = {
  LD: ['MD', 'ZAG'], LE: ['ME', 'ZAG'], ZAG: ['VOL'],
  VOL: ['MC', 'ZAG'], MC: ['MEI', 'VOL'], MEI: ['MC', 'CA'],
  MD: ['PD', 'MC'], ME: ['PE', 'MC'], CA: ['MEI'], GOL: [],
}

const RATING_MIX: Record<PositionKey, [atk: number, def: number]> = {
  GOL: [0.0, 1.0], ZAG: [0.25, 0.75], LD: [0.4, 0.6], LE: [0.4, 0.6],
  VOL: [0.35, 0.65], MC: [0.5, 0.5], MEI: [0.6, 0.4],
  MD: [0.65, 0.35], ME: [0.65, 0.35], PD: [0.7, 0.3], PE: [0.7, 0.3],
  CA: [0.75, 0.25],
}

function name(rng: ReturnType<typeof makeRng>): string {
  const a = FIRST[rng.nextInt(FIRST.length)]
  const b = MID[rng.nextInt(MID.length)]
  const c = LAST[rng.nextInt(LAST.length)]
  return `${a}${b}${c}`
}

function buildNation(nationIndex: number, era: number): Pack {
  const [nation, icon] = NATIONS[nationIndex]
  const id = `f${nation.toLowerCase()}${era}`
  const rng = makeRng(mix2(nationIndex * 7919, era))
  // forca-base da nacao nesta era (60 a 88), para termos elencos variados
  const base = 60 + rng.nextInt(29)

  const units: Unit[] = SQUAD_SHAPE.map((pos, i) => {
    const seconds = SECOND[pos] ?? []
    const positions = [pos]
    if (seconds.length > 0 && rng.nextInt(100) < 35) {
      positions.push(seconds[rng.nextInt(seconds.length)])
    }
    // variacao individual em torno da forca da nacao
    const spread = rng.nextInt(15) - 6
    const overall = Math.max(62, Math.min(94, base + spread))
    const isGk = pos === 'GOL'
    const attack = isGk
      ? Math.max(25, Math.round(overall * 0.45))
      : Math.max(40, Math.min(96, overall + rng.nextInt(11) - 5))
    const defense = isGk
      ? overall
      : Math.max(35, Math.min(94, overall + rng.nextInt(11) - 5))
    const [wa, wd] = RATING_MIX[positions[0]] ?? [0.5, 0.5]
    return {
      id: `${id}-${i}`,
      name: name(rng),
      packId: id,
      positions,
      attack,
      defense,
      rating: Math.round(attack * wa + defense * wd),
    }
  })

  return { id, name: `${nation} ${era}`, icon, units }
}

/** 16 nacoes ficticias x 2 eras = 32 elencos jogaveis. */
export const fictionalPacks: Pack[] = [
  ...NATIONS.map((_, i) => buildNation(i, 1998)),
  ...NATIONS.map((_, i) => buildNation(i, 2024)),
]
