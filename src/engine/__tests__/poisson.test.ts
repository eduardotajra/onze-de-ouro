import { describe, it, expect } from 'vitest'
import { makeRng } from '../rng'
import { samplePoisson } from '../poisson'

describe('samplePoisson', () => {
  it('lambda <= 0 retorna 0', () => {
    const r = makeRng(1)
    expect(samplePoisson(r, 0)).toBe(0)
    expect(samplePoisson(r, -5)).toBe(0)
  })

  it('media amostral fica proxima de lambda', () => {
    const r = makeRng(20260603)
    const N = 20000
    const lambda = 1.4
    let sum = 0
    for (let i = 0; i < N; i++) sum += samplePoisson(r, lambda)
    const mean = sum / N
    expect(Math.abs(mean - lambda)).toBeLessThan(0.05)
  })

  it('sempre retorna inteiro nao-negativo', () => {
    const r = makeRng(5)
    for (let i = 0; i < 500; i++) {
      const v = samplePoisson(r, 2.3)
      expect(Number.isInteger(v)).toBe(true)
      expect(v).toBeGreaterThanOrEqual(0)
    }
  })
})
