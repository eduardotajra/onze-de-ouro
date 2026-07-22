// PRNG deterministico com seed de 32 bits (~4,29 bilhoes de possibilidades),
// igual em espirito ao truque do 7a0: mesma seed => mesma sequencia, digito a digito.
// Algoritmo: mulberry32.

export interface Rng {
  /** inteiro 32 bits sem sinal. */
  nextU32(): number
  /** ponto flutuante em [0, 1). */
  nextFloat(): number
  /** inteiro em [0, maxExclusive). */
  nextInt(maxExclusive: number): number
  /** inteiro em [minInclusive, maxInclusive]. */
  nextRange(minInclusive: number, maxInclusive: number): number
}

export function makeRng(seed: number): Rng {
  let a = seed >>> 0
  function nextU32(): number {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return (t ^ (t >>> 14)) >>> 0
  }
  function nextFloat(): number {
    return nextU32() / 4294967296
  }
  function nextInt(maxExclusive: number): number {
    if (maxExclusive <= 0) return 0
    return Math.floor(nextFloat() * maxExclusive)
  }
  function nextRange(minInclusive: number, maxInclusive: number): number {
    if (maxInclusive <= minInclusive) return minInclusive
    return minInclusive + nextInt(maxInclusive - minInclusive + 1)
  }
  return { nextU32, nextFloat, nextInt, nextRange }
}

/** Gera uma seed aleatoria de 32 bits (use no inicio de cada partida nova). */
export function randomSeed(): number {
  return Math.floor(Math.random() * 4294967296) >>> 0
}

/**
 * Deriva a seed do fluxo de ADVERSARIOS a partir da seed da partida.
 * Separar fluxos garante que adversarios dependam SO da seed.
 */
export function deriveSimSeed(seed: number): number {
  let s = (seed ^ 0x9e3779b9) >>> 0
  s = Math.imul(s ^ (s >>> 16), 0x45d9f3b) >>> 0
  s = Math.imul(s ^ (s >>> 16), 0x45d9f3b) >>> 0
  return (s ^ (s >>> 16)) >>> 0
}

/** Mistura dois valores em um de 32 bits (dado por rolagem, seeds derivadas). */
export function mix2(a: number, b: number): number {
  let h = (a ^ Math.imul(b + 1, 0x9e3779b9)) >>> 0
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b) >>> 0
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0
  return (h ^ (h >>> 16)) >>> 0
}

/**
 * Deriva a seed do fluxo de PLACARES/NARRATIVA, separado do de adversarios.
 * Assim, penaltis (consumo variavel de RNG) nao mudam QUAIS adversarios
 * aparecem nas fases seguintes.
 */
export function deriveScoreSeed(seed: number): number {
  return mix2(deriveSimSeed(seed), 0x5bd1e995)
}
