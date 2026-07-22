// Boas-vindas de primeira visita: 3 passos rapidos. So aparece uma vez
// (flag em localStorage), e da para rever pelo Perfil futuramente se preciso.
interface Props {
  onClose: () => void
}

export default function Onboarding({ onClose }: Props) {
  return (
    <div className="onboarding" role="dialog" aria-modal="true" aria-label="Como jogar">
      <div className="onboarding__card card">
        <h2>Como jogar</h2>
        <ol className="onboarding__steps">
          <li>
            <span className="onboarding__ico">🎲</span>
            <div><b>Role o dado.</b> Sai uma seleção e você leva 1 jogador dela para o seu time.</div>
          </li>
          <li>
            <span className="onboarding__ico">🏟️</span>
            <div><b>Confirme no campo.</b> Clique no jogador e depois na vaga piscando. Para mudar alguém de posição, clique no titular no campo.</div>
          </li>
          <li>
            <span className="onboarding__ico">📺</span>
            <div><b>Simule a Copa.</b> Os jogos passam minuto a minuto: gol <em className="is-mine">verde</em> é seu, <em className="is-opp">vermelho</em> é do rival. Controle o ritmo e a velocidade.</div>
          </li>
        </ol>
        <button className="btn btn--primary btn--big" onClick={onClose}>
          Entendi, bora jogar
        </button>
      </div>
    </div>
  )
}
