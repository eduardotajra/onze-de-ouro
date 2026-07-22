// Bandeira como imagem SVG (Twemoji via CDN), porque o Windows nao renderiza
// emoji de bandeira (mostra so as letras do pais). Cai para o texto se a
// imagem falhar (ex.: sem internet).
import { useState } from 'react'

function emojiToCodepoints(emoji: string): string {
  const points: string[] = []
  for (const ch of emoji) {
    const cp = ch.codePointAt(0)
    if (cp !== undefined && cp !== 0xfe0f) points.push(cp.toString(16))
  }
  return points.join('-')
}

export default function Flag({ icon }: { icon?: string }) {
  const [failed, setFailed] = useState(false)
  if (!icon) return null
  if (failed) return <span className="flag flag--text">{icon}</span>
  const code = emojiToCodepoints(icon)
  return (
    <img
      className="flag"
      src={`https://cdn.jsdelivr.net/gh/jdecked/twemoji@15.1.0/assets/svg/${code}.svg`}
      alt=""
      loading="lazy"
      onError={() => setFailed(true)}
    />
  )
}
