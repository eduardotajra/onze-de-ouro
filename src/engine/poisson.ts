import type { Rng } from './rng'

// Amostrador de Poisson (algoritmo de Knuth). Adequado para os lambdas pequenos
// deste jogo (~0 a 5 gols). Mesma matematica usada para modelar gols no futebol real.
export function samplePoisson(rng: Rng, lambda: number): number {
  if (lambda <= 0) return 0
  const L = Math.exp(-lambda)
  let k = 0
  let p = 1
  do {
    k++
    p *= rng.nextFloat()
  } while (p > L)
  return k - 1
}
