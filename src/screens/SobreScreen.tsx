interface Props {
  onBack: () => void
}

/** Pagina Sobre + FAQ do clone (todo o texto e nosso, escrito para o estudo). */
export default function SobreScreen({ onBack }: Props) {
  return (
    <section className="sobre card">
      <div className="profile__head">
        <h2>Sobre este projeto</h2>
        <button className="btn btn--ghost btn--sm" onClick={onBack}>Voltar</button>
      </div>

      <p>
        <b>Onze de Ouro</b> é um projeto de estudo, sem fins comerciais e sem
        qualquer vínculo com outros jogos ou empresas. Ele foi escrito do zero
        para aprender como um jogo de draft e simulação funciona por dentro:
        gerador pseudoaleatório com seed, sorteio determinístico, distribuição
        de Poisson para os placares, simulação minuto a minuto e a camada de
        apresentação.
      </p>
      <p>
        A inspiração declarada é o <a href="https://7a0.com.br" target="_blank" rel="noreferrer">7a0
        (Sete a Zero)</a>, jogo brasileiro que popularizou esse formato. Nenhum
        código, arte, texto ou base de dados dele foi utilizado aqui: as
        mecânicas foram reimplementadas de forma independente. Se você gostou do
        gênero, jogue e apoie o original.
      </p>
      <p>
        Todos os jogadores e elencos deste projeto são <b>fictícios</b>, gerados
        por um algoritmo próprio. Qualquer semelhança com pessoas reais é
        coincidência.
      </p>

      <h3 className="profile__subtitle">Perguntas frequentes</h3>
      <dl className="faq">
        <dt>O que é a seed?</dt>
        <dd>
          Um número que define a partida inteira: quais seleções o dado sorteia,
          quem você enfrenta em cada fase e até os placares. Jogar a mesma seed
          duas vezes com as mesmas escolhas dá exatamente o mesmo resultado. Por
          isso o Desafio do dia é justo: todo mundo joga a mesma seed.
        </dd>
        <dt>De onde vêm os jogadores e as notas?</dt>
        <dd>
          Tudo é gerado por um algoritmo próprio e determinístico: nomes montados
          por composição de sílabas, e ataque/defesa derivados de uma força-base
          sorteada por elenco. Nada vem de bases de dados externas nem
          representa pessoas reais.
        </dd>
        <dt>Por que não consigo escalar certo jogador?</dt>
        <dd>
          Cada jogador só entra em vagas da função dele (um lateral direito não
          joga na esquerda). Jogadores com mais de uma função deixam você
          escolher a vaga. Depois de escalado, clique nele no campo para mover
          ou trocar de posição.
        </dd>
        <dt>O que fica salvo?</dt>
        <dd>
          Só o seu perfil local (campanhas, títulos e artilharia), no
          armazenamento do navegador. Nada sai da sua máquina.
        </dd>
        <dt>Por que o modo livre fica fora do ranking?</dt>
        <dd>
          Porque montar o time sem o dado elimina a sorte, que é metade da
          graça. Vale para testar ideias de escalação sem sujar suas
          estatísticas.
        </dd>
      </dl>
    </section>
  )
}
