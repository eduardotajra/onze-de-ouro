import type { DraftSlot, Unit } from './engine/types'

// Numeros de camisa "classicos" por funcao (apresentacao, como no 7a0 o campo
// mostra o numero e o nome). Quando a funcao repete, usa as variantes.
const CLASSIC: Record<string, number[]> = {
  GOL: [1, 12],
  LD: [2, 13],
  LE: [6, 16],
  LAT: [2, 6, 13, 16],
  ZAG: [3, 4, 14, 15],
  VOL: [5, 15, 25],
  MC: [8, 18, 28],
  MEI: [10, 20, 30],
  MD: [7, 17],
  ME: [11, 21],
  PD: [7, 17, 27],
  PE: [11, 21, 31],
  CA: [9, 19, 29],
}

/** Numero de camisa por slot, na ordem da formacao. */
export function slotNumbers(slots: DraftSlot[]): number[] {
  const used: Record<string, number> = {}
  return slots.map((s) => {
    const variants = CLASSIC[s.position] ?? [99]
    const i = used[s.position] ?? 0
    used[s.position] = i + 1
    return variants[Math.min(i, variants.length - 1)]
  })
}

/** Numero de camisa por unidade de um elenco (funcao principal define a base). */
export function unitNumbers(units: Unit[]): Map<string, number> {
  const used: Record<string, number> = {}
  const map = new Map<string, number>()
  for (const u of units) {
    const pos = u.positions[0]
    const variants = CLASSIC[pos] ?? [99]
    const i = used[pos] ?? 0
    used[pos] = i + 1
    map.set(u.id, variants[Math.min(i, variants.length - 1)])
  }
  return map
}
