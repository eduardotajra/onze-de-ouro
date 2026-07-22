import type { Theme, Pack } from './types'
import { makeRng, mix2 } from './rng'

/**
 * Qual pack o "dado" revela na rolagem de indice `rollIndex`.
 * Funcao PURA de (seed, rollIndex): nao depende de estado mutavel, entao a UI
 * pode guardar so o rollIndex no estado e re-derivar o pack quando quiser
 * (inclusive para "parar" a animacao da roleta no resultado certo).
 * `poolIds` restringe o sorteio (ex.: desafio do dia tematico).
 */
export function packForRoll(
  theme: Theme,
  seed: number,
  rollIndex: number,
  poolIds?: string[],
): Pack {
  const pool = poolIds?.length
    ? theme.packs.filter((p) => poolIds.includes(p.id))
    : theme.packs
  const rng = makeRng(mix2(seed, rollIndex))
  return pool[rng.nextInt(pool.length)]
}
