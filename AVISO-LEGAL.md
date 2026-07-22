# Aviso legal e de originalidade

Este documento registra de forma explícita a origem de tudo que compõe o
projeto **Onze de Ouro**, para deixar claro o que é autoral e o que não é.

## O que este projeto é

Um projeto **pessoal, educativo e sem fins comerciais**, escrito do zero para
estudar como funciona um jogo de draft com simulação determinística.

## Independência

Este projeto **não tem qualquer vínculo, patrocínio ou afiliação** com o jogo
7a0 (Sete a Zero), com a EA / EA Sports, com a FIFA, com a FIFPro ou com
qualquer clube, seleção, liga ou entidade esportiva.

O 7a0 é citado nominalmente apenas para **creditar a inspiração** do gênero. Essa
menção é descritiva e não sugere endosso nem origem comum.

## Conteúdo próprio

Todo o material distribuído neste repositório é autoral:

- **Código**: escrito para este projeto (React + TypeScript). Nenhuma linha foi
  copiada de outro jogo.
- **Estilos**: CSS escrito para este projeto.
- **Textos**: redigidos para este projeto.
- **Elencos e jogadores**: **100% fictícios**, gerados por algoritmo próprio
  (`src/themes/football/data.fictional.ts`). Os nomes são montados por
  composição de sílabas e as forças vêm de um gerador determinístico. Nenhum
  jogador, clube ou seleção real é representado. Qualquer semelhança com
  pessoas reais é coincidência.

## O que NÃO está neste repositório (e por quê)

Durante o desenvolvimento, bases externas foram usadas **localmente** para
testar a engine. Elas **não** fazem parte deste repositório e estão bloqueadas
pelo `.gitignore`:

- Conjuntos de dados derivados de jogos da EA (FIFA / EA FC). Os direitos sobre
  esses dados são da EA; a licença de quem publicou os arquivos cobre apenas o
  trabalho de coleta, não a base por baixo.
- Qualquer arquivo com nomes de jogadores, clubes ou seleções reais.
- Material de referência de terceiros (páginas ou folhas de estilo salvas).

Quem clonar este repositório recebe apenas o acervo fictício, e o jogo funciona
integralmente com ele.

## Dependências de terceiros (com licença compatível)

- **React**, **Vite**, **Vitest**: licença MIT.
- **Fontes Anton, Archivo e Hanken Grotesk**: SIL Open Font License, carregadas
  via Google Fonts.
- **Twemoji** (bandeiras/ícones em SVG, via CDN): gráficos sob CC-BY 4.0 da
  Twitter, Inc. e colaboradores. Nenhum arquivo é redistribuído aqui.

## Licença

O código deste projeto está sob **licença MIT** (ver `LICENSE`).

## Contato

Se você é titular de algum direito e entende que algo aqui o afeta, abra uma
issue no repositório: a intenção é corrigir rapidamente.
