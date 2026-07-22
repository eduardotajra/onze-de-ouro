import { describe, it, expect } from 'vitest'
import { makeRng, deriveSimSeed, deriveScoreSeed, mix2 } from '../rng'

describe('rng (mulberry32)', () => {
  it('mesma seed produz a mesma sequencia', () => {
    const a = makeRng(123456)
    const b = makeRng(123456)
    const seqA = Array.from({ length: 50 }, () => a.nextU32())
    const seqB = Array.from({ length: 50 }, () => b.nextU32())
    expect(seqA).toEqual(seqB)
  })

  it('seeds diferentes produzem sequencias diferentes', () => {
    const a = makeRng(1)
    const b = makeRng(2)
    const seqA = Array.from({ length: 20 }, () => a.nextU32())
    const seqB = Array.from({ length: 20 }, () => b.nextU32())
    expect(seqA).not.toEqual(seqB)
  })

  it('nextFloat fica em [0, 1)', () => {
    const r = makeRng(42)
    for (let i = 0; i < 1000; i++) {
      const v = r.nextFloat()
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThan(1)
    }
  })

  it('nextRange respeita os limites inclusivos', () => {
    const r = makeRng(7)
    for (let i = 0; i < 1000; i++) {
      const v = r.nextRange(68, 76)
      expect(v).toBeGreaterThanOrEqual(68)
      expect(v).toBeLessThanOrEqual(76)
    }
  })

  it('seeds derivadas sao deterministicas e distintas entre fluxos', () => {
    expect(deriveSimSeed(999)).toBe(deriveSimSeed(999))
    expect(deriveScoreSeed(999)).toBe(deriveScoreSeed(999))
    expect(deriveSimSeed(999)).not.toBe(deriveScoreSeed(999))
    expect(mix2(10, 3)).toBe(mix2(10, 3))
  })
})
