// Sons da transmissao sintetizados com WebAudio (sem arquivos externos).
// Tudo curto e discreto: apito, vinheta de gol, cobranca de penalti.

let ctx: AudioContext | null = null
let muted = localStorage.getItem('onzedeouro.mute') === '1'

export function isMuted(): boolean {
  return muted
}

export function setMuted(m: boolean) {
  muted = m
  localStorage.setItem('onzedeouro.mute', m ? '1' : '0')
}

/** Chamar num clique do usuario (autoplay policy). */
export function ensureAudio() {
  if (!ctx) {
    try {
      ctx = new AudioContext()
    } catch {
      ctx = null
    }
  }
  if (ctx?.state === 'suspended') void ctx.resume()
}

function tone(freq: number, start: number, dur: number, type: OscillatorType, gain: number) {
  if (!ctx) return
  const osc = ctx.createOscillator()
  const g = ctx.createGain()
  osc.type = type
  osc.frequency.value = freq
  const t0 = ctx.currentTime + start
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.02)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  osc.connect(g).connect(ctx.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.05)
}

/** Apito (inicio de tempo, intervalo e fim de jogo). */
export function whistle(long = false) {
  if (muted || !ctx) return
  tone(2400, 0, long ? 0.5 : 0.18, 'square', 0.05)
  if (long) {
    tone(2400, 0.6, 0.18, 'square', 0.05)
    tone(2400, 0.85, 0.5, 'square', 0.05)
  }
}

/** Vinheta de gol: sobe se for nosso, desce se for do adversario. */
export function goalSound(opp: boolean) {
  if (muted || !ctx) return
  if (opp) {
    tone(392, 0, 0.16, 'triangle', 0.09)
    tone(311, 0.14, 0.3, 'triangle', 0.09)
  } else {
    tone(523, 0, 0.12, 'triangle', 0.1)
    tone(659, 0.1, 0.12, 'triangle', 0.1)
    tone(784, 0.2, 0.3, 'triangle', 0.12)
  }
}

/** Penalti: convertido (nota firme) ou perdido (nota caida). */
export function penSound(scored: boolean) {
  if (muted || !ctx) return
  if (scored) tone(660, 0, 0.22, 'triangle', 0.1)
  else tone(196, 0, 0.35, 'sawtooth', 0.07)
}
