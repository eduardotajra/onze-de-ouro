import type { Pack, Theme } from '../../engine/types'
import { fictionalPacks } from './data.fictional'

/**
 * Bases LOCAIS opcionais (`*.local.ts`), que ficam fora do repositorio.
 * Se existirem na maquina de quem roda, sao somadas as ficticias; se nao
 * existirem, o jogo funciona normalmente so com a base ficticia propria.
 * Ver README, secao "Base de dados".
 */
const localModules: Record<string, unknown> = import.meta.glob('./*.local.ts', { eager: true })
const localPacks: Pack[] = Object.values(localModules).flatMap((mod) =>
  Object.values((mod ?? {}) as Record<string, unknown>)
    .filter((v): v is Pack[] => Array.isArray(v))
    .flat(),
)

// Tema "futebol" = a reproducao de estudo do 7a0, agora com posicoes ricas
// (mesmo vocabulario visto no site real: GOL ZAG PD PE VOL MC MEI CA + LAT).
// Curva de forca por fase igual a do 7a0: grupos 68-76, oitavas 79,
// quartas 83, semi 87, final 91.
// coords: posicao de cada slot no campo (x/y em %, y=0 ataque, y=100 gol).
export const footballTheme: Theme = {
  id: 'football',
  name: 'Futebol: Copa dos Sonhos',
  labels: {
    unitSingular: 'jogador',
    unitPlural: 'jogadores',
    packSingular: 'seleção',
    rollVerb: 'Rolar o dado',
    simulateVerb: 'Simular a Copa',
    championTitle: 'Campeão do Mundo!',
  },
  // posicoes com lado, como no site real (LD/LE laterais, ME/MD meias abertos)
  positions: [
    { key: 'GOL', name: 'Goleiro', short: 'GOL' },
    { key: 'LD', name: 'Lateral direito', short: 'LD' },
    { key: 'LE', name: 'Lateral esquerdo', short: 'LE' },
    { key: 'ZAG', name: 'Zagueiro', short: 'ZAG' },
    { key: 'VOL', name: 'Volante', short: 'VOL' },
    { key: 'MC', name: 'Meia central', short: 'MC' },
    { key: 'MEI', name: 'Meia ofensivo', short: 'MEI' },
    { key: 'ME', name: 'Meia esquerda', short: 'ME' },
    { key: 'MD', name: 'Meia direita', short: 'MD' },
    { key: 'PD', name: 'Ponta direita', short: 'PD' },
    { key: 'PE', name: 'Ponta esquerda', short: 'PE' },
    { key: 'CA', name: 'Centroavante', short: 'CA' },
  ],
  // 8 formacoes, como no 7a0. 3-5-2 usa alas PE/PD (visto na captura do site).
  formations: [
    {
      id: '433',
      name: '4-3-3',
      slots: ['GOL', 'LE', 'ZAG', 'ZAG', 'LD', 'VOL', 'MC', 'MEI', 'PE', 'CA', 'PD'],
      coords: [
        { x: 50, y: 90 },
        { x: 14, y: 68 }, { x: 38, y: 73 }, { x: 62, y: 73 }, { x: 86, y: 68 },
        { x: 50, y: 58 }, { x: 31, y: 46 }, { x: 69, y: 44 },
        { x: 16, y: 22 }, { x: 50, y: 15 }, { x: 84, y: 22 },
      ],
    },
    {
      id: '442',
      name: '4-4-2',
      slots: ['GOL', 'LE', 'ZAG', 'ZAG', 'LD', 'ME', 'MC', 'MC', 'MD', 'CA', 'CA'],
      coords: [
        { x: 50, y: 90 },
        { x: 14, y: 68 }, { x: 38, y: 73 }, { x: 62, y: 73 }, { x: 86, y: 68 },
        { x: 12, y: 42 }, { x: 38, y: 50 }, { x: 62, y: 50 }, { x: 88, y: 42 },
        { x: 36, y: 16 }, { x: 64, y: 16 },
      ],
    },
    {
      id: '4231',
      name: '4-2-3-1',
      slots: ['GOL', 'LE', 'ZAG', 'ZAG', 'LD', 'VOL', 'VOL', 'PE', 'MEI', 'PD', 'CA'],
      coords: [
        { x: 50, y: 90 },
        { x: 14, y: 68 }, { x: 38, y: 73 }, { x: 62, y: 73 }, { x: 86, y: 68 },
        { x: 38, y: 56 }, { x: 62, y: 56 },
        { x: 15, y: 33 }, { x: 50, y: 36 }, { x: 85, y: 33 },
        { x: 50, y: 14 },
      ],
    },
    {
      id: '424',
      name: '4-2-4',
      slots: ['GOL', 'LE', 'ZAG', 'ZAG', 'LD', 'MC', 'MC', 'PE', 'CA', 'CA', 'PD'],
      coords: [
        { x: 50, y: 90 },
        { x: 14, y: 68 }, { x: 38, y: 73 }, { x: 62, y: 73 }, { x: 86, y: 68 },
        { x: 38, y: 50 }, { x: 62, y: 50 },
        { x: 14, y: 25 }, { x: 38, y: 15 }, { x: 62, y: 15 }, { x: 86, y: 25 },
      ],
    },
    {
      id: '352',
      name: '3-5-2',
      slots: ['GOL', 'ZAG', 'ZAG', 'ZAG', 'ME', 'MC', 'MEI', 'MC', 'MD', 'CA', 'CA'],
      coords: [
        { x: 50, y: 90 },
        { x: 26, y: 72 }, { x: 50, y: 75 }, { x: 74, y: 72 },
        { x: 10, y: 40 }, { x: 35, y: 52 }, { x: 50, y: 38 }, { x: 65, y: 52 }, { x: 90, y: 40 },
        { x: 38, y: 15 }, { x: 62, y: 15 },
      ],
    },
    {
      id: '532',
      name: '5-3-2',
      slots: ['GOL', 'LE', 'ZAG', 'ZAG', 'ZAG', 'LD', 'VOL', 'MC', 'MEI', 'CA', 'CA'],
      coords: [
        { x: 50, y: 90 },
        { x: 10, y: 62 }, { x: 30, y: 72 }, { x: 50, y: 75 }, { x: 70, y: 72 }, { x: 90, y: 62 },
        { x: 50, y: 52 }, { x: 32, y: 42 }, { x: 68, y: 40 },
        { x: 38, y: 15 }, { x: 62, y: 15 },
      ],
    },
    {
      id: '451',
      name: '4-5-1',
      slots: ['GOL', 'LE', 'ZAG', 'ZAG', 'LD', 'ME', 'VOL', 'MC', 'MEI', 'MD', 'CA'],
      coords: [
        { x: 50, y: 90 },
        { x: 14, y: 68 }, { x: 38, y: 73 }, { x: 62, y: 73 }, { x: 86, y: 68 },
        { x: 12, y: 38 }, { x: 50, y: 54 }, { x: 33, y: 44 }, { x: 67, y: 42 }, { x: 88, y: 38 },
        { x: 50, y: 14 },
      ],
    },
    {
      id: '343',
      name: '3-4-3',
      slots: ['GOL', 'ZAG', 'ZAG', 'ZAG', 'ME', 'MC', 'MC', 'MD', 'PE', 'CA', 'PD'],
      coords: [
        { x: 50, y: 90 },
        { x: 26, y: 72 }, { x: 50, y: 75 }, { x: 74, y: 72 },
        { x: 12, y: 48 }, { x: 38, y: 52 }, { x: 62, y: 52 }, { x: 88, y: 48 },
        { x: 16, y: 20 }, { x: 50, y: 14 }, { x: 84, y: 20 },
      ],
    },
  ],
  stages: [
    { id: 'grupos', name: 'Fase de Grupos', kind: 'group', strengthMin: 68, strengthMax: 76, matches: 3, advanceThreshold: 4 },
    { id: 'oitavas', name: 'Oitavas de Final', kind: 'knockout', strengthMin: 79, strengthMax: 79, matches: 1 },
    { id: 'quartas', name: 'Quartas de Final', kind: 'knockout', strengthMin: 83, strengthMax: 83, matches: 1 },
    { id: 'semi', name: 'Semifinal', kind: 'knockout', strengthMin: 87, strengthMax: 87, matches: 1 },
    { id: 'final', name: 'Final', kind: 'knockout', strengthMin: 91, strengthMax: 91, matches: 1, isFinal: true },
  ],
  packs: [...fictionalPacks, ...localPacks],
}
