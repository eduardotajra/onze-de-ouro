import type { RunState, Theme } from './engine/types'
import { slotNumbers } from './numbers'

// Gera um card PNG da campanha (canvas), no espirito dos cards virais do 7a0,
// com desenho proprio. Baixa como arquivo para compartilhar onde quiser.

const W = 1080
const H = 1350

function css(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || '#000'
}

export function downloadShareCard(run: RunState, theme: Theme) {
  const o = run.outcome
  if (!o) return
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const g = canvas.getContext('2d')
  if (!g) return

  const paper = css('--paper')
  const ink = css('--ink')
  const accent = css('--accent')
  const gold = css('--gold')
  const line = css('--line')
  const surface = css('--surface-2')

  // fundo
  g.fillStyle = paper
  g.fillRect(0, 0, W, H)
  g.fillStyle = ink
  g.fillRect(0, 0, W, 150)

  // topo: marca + resultado
  g.fillStyle = paper
  g.font = '900 64px Archivo, Impact, sans-serif'
  g.fillText('X', 48, 100)
  g.fillStyle = accent
  g.fillText('I', 96, 100)
  g.font = '400 42px Anton, Impact, sans-serif'
  g.fillStyle = paper
  g.fillText('ONZE DE OURO · PROJETO DE ESTUDO', 150, 96)

  g.fillStyle = o.champion ? gold : accent
  g.font = '400 84px Anton, Impact, sans-serif'
  const headline = o.champion
    ? theme.labels.championTitle.toUpperCase()
    : `ELIMINADO: ${(o.eliminatedAtStageName ?? '').toUpperCase()}`
  g.fillText(headline, 48, 260, W - 96)

  g.fillStyle = ink
  g.font = '700 34px "Hanken Grotesk", Arial, sans-serif'
  const modeNames: Record<string, string> = {
    copa: 'Copa Clássica', copaCustom: 'Copa Personalizada', liga: 'Liga',
    relampago: 'Copa Relâmpago', eras: 'Duelo de Eras',
  }
  const extras = [
    modeNames[run.config.kind] ?? run.config.kind,
    run.config.career ? `Carreira · Edição ${run.config.careerEdition}` : '',
    `ATA ${o.teamAttack.toFixed(0)} · DEF ${o.teamDefense.toFixed(0)} · ${run.tactic}`,
  ].filter(Boolean)
  g.fillText(extras.join('   |   '), 48, 320, W - 96)

  // escalacao: campo desenhado com os titulares (numero + nome)
  g.font = '400 40px Anton, Impact, sans-serif'
  g.fillText('ESCALAÇÃO', 48, 410)
  const formation = theme.formations.find((f) => f.id === run.formationId)
  const px = 48
  const py = 440
  const pw = 470
  const ph = 620
  // gramado listrado
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 === 0 ? '#2F7D4F' : '#276A42'
    g.fillRect(px, py + (ph / 8) * i, pw, ph / 8)
  }
  g.strokeStyle = '#ffffffaa'
  g.lineWidth = 3
  g.strokeRect(px, py, pw, ph)
  g.beginPath()
  g.moveTo(px, py + ph / 2)
  g.lineTo(px + pw, py + ph / 2)
  g.stroke()
  g.beginPath()
  g.arc(px + pw / 2, py + ph / 2, pw * 0.13, 0, Math.PI * 2)
  g.stroke()
  g.strokeRect(px + pw * 0.28, py, pw * 0.44, ph * 0.12)
  g.strokeRect(px + pw * 0.28, py + ph * 0.88, pw * 0.44, ph * 0.12)
  // titulares
  const numbers = slotNumbers(run.slots)
  run.slots.forEach((s) => {
    const c = formation?.coords[s.index] ?? { x: 50, y: 50 }
    const cx = px + (c.x / 100) * pw
    const cy = py + (c.y / 100) * ph
    g.fillStyle = paper
    g.beginPath()
    g.arc(cx, cy, 20, 0, Math.PI * 2)
    g.fill()
    g.strokeStyle = ink
    g.lineWidth = 2.5
    g.stroke()
    g.fillStyle = ink
    g.font = '900 20px Archivo, Impact, sans-serif'
    g.textAlign = 'center'
    g.fillText(String(numbers[s.index]), cx, cy + 7)
    g.font = '800 14px "Hanken Grotesk", Arial, sans-serif'
    g.fillStyle = '#ffffff'
    g.fillText(s.unit?.name ?? '?', cx, cy + 40, 110)
    g.textAlign = 'left'
  })

  // resultados
  g.fillStyle = ink
  g.font = '400 40px Anton, Impact, sans-serif'
  g.fillText('CAMPANHA', 600, 410)
  run.results.forEach((r, i) => {
    const y = 460 + i * 66
    g.fillStyle = surface
    g.fillRect(600, y - 36, 432, 52)
    g.fillStyle = r.won ? '#2F7D4F' : r.draw && !r.decidedOnPenalties ? gold : accent
    g.fillRect(600, y - 36, 8, 52)
    g.fillStyle = ink
    g.font = '700 24px "Hanken Grotesk", Arial, sans-serif'
    g.fillText(`${r.stageName}`, 622, y - 12, 240)
    g.font = '600 22px "Hanken Grotesk", Arial, sans-serif'
    g.fillText(`vs ${r.opponentName}`, 622, y + 10, 250)
    g.font = '900 40px Archivo, Impact, sans-serif'
    const pens = r.pens ? ` (${r.pens.pro}-${r.pens.sofr})` : ''
    g.fillText(`${r.golsPro}:${r.golsSofr}${pens}`, 900, y + 6)
  })

  // rodape
  g.strokeStyle = line
  g.lineWidth = 3
  g.beginPath()
  g.moveTo(48, H - 110)
  g.lineTo(W - 48, H - 110)
  g.stroke()
  g.fillStyle = ink
  g.font = '700 28px "Hanken Grotesk", Arial, sans-serif'
  g.fillText(`Seed ${run.seed}`, 48, H - 60)
  g.fillStyle = accent
  g.fillText('jogue esta mesma seed e compare!', 300, H - 60)

  const a = document.createElement('a')
  a.download = `onze-de-ouro-${run.seed}.png`
  a.href = canvas.toDataURL('image/png')
  a.click()
}
