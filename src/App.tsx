import { useEffect, useReducer, useRef, useState } from 'react'
import { gameReducer, initialState, theme } from './state/gameReducer'
import { dailySeed, dailyPackIds, dailyTheme, todayKey } from './daily'
import { randomSeed } from './engine/rng'
import { recordCampaign } from './profile'
import HomeScreen from './screens/HomeScreen'
import SetupScreen from './screens/SetupScreen'
import DraftScreen from './screens/DraftScreen'
import SimScreen from './screens/SimScreen'
import ResultScreen from './screens/ResultScreen'
import ProfileScreen from './screens/ProfileScreen'
import AcervoScreen from './screens/AcervoScreen'
import SobreScreen from './screens/SobreScreen'
import {
  FriendsCompare,
  FriendsInterlude,
  summarizeRun,
  type FriendSummary,
} from './screens/FriendsScreens'
import Onboarding from './components/Onboarding'
import SettingsMenu from './components/SettingsMenu'

type Skin = 'terrace' | 'panini'
type View = 'home' | 'game' | 'profile' | 'acervo' | 'sobre'
const SKIN_KEY = 'onzedeouro.skin'

interface FriendsState {
  total: number
  current: number
  seed: number
  summaries: FriendSummary[]
  /** aguardando o proximo jogador assumir. */
  waitingNext: boolean
}

export default function App() {
  const [state, dispatch] = useReducer(gameReducer, initialState)
  const [view, setView] = useState<View>('home')
  const [friends, setFriends] = useState<FriendsState | null>(null)
  const [skin, setSkin] = useState<Skin>(() => {
    const s = localStorage.getItem(SKIN_KEY)
    return s === 'panini' ? 'panini' : 'terrace'
  })
  const [onboarded, setOnboarded] = useState(
    () => localStorage.getItem('onzedeouro.onboarded') === '1',
  )

  function closeOnboarding() {
    localStorage.setItem('onzedeouro.onboarded', '1')
    setOnboarded(true)
  }

  useEffect(() => {
    document.documentElement.dataset.skin = skin
    localStorage.setItem(SKIN_KEY, skin)
  }, [skin])

  // registra a campanha no perfil uma unica vez, quando a simulacao termina
  // (modo livre e rodada entre amigos ficam fora do ranking pessoal)
  const recorded = useRef<number | null>(null)
  useEffect(() => {
    if (
      state.run?.phase === 'simulated' &&
      state.run.config.ranked &&
      !friends &&
      recorded.current !== state.run.seed
    ) {
      recorded.current = state.run.seed
      recordCampaign(state.run)
    }
  }, [state.run, friends])

  function startDaily() {
    setFriends(null)
    setView('game')
    dispatch({
      type: 'START',
      seed: dailySeed(),
      mode: 'classic',
      tactic: 'equilibrado',
      formationId: theme.formations[0].id,
      config: { kind: 'copa', packIds: dailyPackIds(theme) },
    })
  }

  function startFree() {
    setFriends(null)
    setView('game')
    dispatch({
      type: 'START',
      seed: randomSeed(),
      mode: 'classic',
      tactic: 'equilibrado',
      formationId: theme.formations[0].id,
      config: { freeDraft: true, ranked: false },
    })
  }

  function startFriends(total: number) {
    const seed = randomSeed()
    setFriends({ total, current: 1, seed, summaries: [], waitingNext: false })
    setView('game')
    dispatch({
      type: 'START',
      seed,
      mode: 'classic',
      tactic: 'equilibrado',
      formationId: theme.formations[0].id,
      config: { ranked: false },
    })
  }

  // fim de transmissao no modo amigos: guarda o resumo e chama o proximo
  useEffect(() => {
    if (!friends || friends.waitingNext) return
    if (state.run?.phase === 'simulated' && state.watched) {
      const summary = summarizeRun(state.run, `Jogador ${friends.current}`)
      setFriends({ ...friends, summaries: [...friends.summaries, summary], waitingNext: true })
    }
  }, [state.run, state.watched, friends])

  function friendsNext() {
    if (!friends) return
    const next = friends.current + 1
    setFriends({ ...friends, current: next, waitingNext: false })
    dispatch({
      type: 'START',
      seed: friends.seed,
      mode: 'classic',
      tactic: 'equilibrado',
      formationId: theme.formations[0].id,
      config: { ranked: false },
    })
  }

  function friendsFinish() {
    setFriends(null)
    setView('home')
    dispatch({ type: 'RESET' })
  }

  const isDaily = state.run?.seed === dailySeed()

  let screen
  if (view === 'profile') {
    screen = <ProfileScreen onBack={() => setView(state.run ? 'game' : 'home')} />
  } else if (view === 'acervo') {
    screen = <AcervoScreen theme={theme} onBack={() => setView(state.run ? 'game' : 'home')} />
  } else if (view === 'sobre') {
    screen = <SobreScreen onBack={() => setView(state.run ? 'game' : 'home')} />
  } else if (view === 'home') {
    screen = (
      <HomeScreen
        theme={theme}
        onPlay={() => { setFriends(null); dispatch({ type: 'RESET' }); setView('game') }}
        onDaily={startDaily}
        onFree={startFree}
        onFriends={startFriends}
      />
    )
  } else if (friends?.waitingNext) {
    const last = friends.summaries[friends.summaries.length - 1]
    screen =
      friends.summaries.length >= friends.total ? (
        <FriendsCompare summaries={friends.summaries} onFinish={friendsFinish} />
      ) : (
        <FriendsInterlude
          finished={last}
          nextLabel={`Jogador ${friends.current + 1}`}
          onNext={friendsNext}
        />
      )
  } else if (!state.run) {
    screen = <SetupScreen dispatch={dispatch} theme={theme} onDaily={startDaily} />
  } else if (state.run.phase === 'simulated' && !state.watched) {
    screen = <SimScreen run={state.run} theme={theme} dispatch={dispatch} />
  } else if (state.run.phase === 'simulated') {
    screen = <ResultScreen run={state.run} theme={theme} dispatch={dispatch} />
  } else {
    screen = <DraftScreen run={state.run} theme={theme} dispatch={dispatch} isDaily={isDaily} />
  }

  return (
    <div className="app">
      <header className="topbar">
        <button className="lockup" onClick={() => { setFriends(null); setView('home'); dispatch({ type: 'RESET' }) }}>
          <span className="lockup__mark num">XI</span>
          <span className="lockup__words">
            <b>Onze de Ouro</b>
            <small>projeto de estudo</small>
          </span>
        </button>
        <nav className="topbar__nav">
          {friends && view === 'game' && (
            <span className="badge badge--gold">Com amigos · Jogador {friends.current}/{friends.total}</span>
          )}
          {state.run && view === 'game' && (
            <span className="topbar__summary">
              {theme.formations.find((f) => f.id === state.run!.formationId)?.name} ·{' '}
              {state.run.tactic} · {state.run.mode === 'classic' ? 'clássico' : 'almanaque'}
            </span>
          )}
          <button
            className={`daily-chip${isDaily && view === 'game' ? ' daily-chip--on' : ''}`}
            onClick={startDaily}
            title={`Seed do dia ${todayKey()} · ${dailyTheme().name}`}
          >
            <i className="daily-chip__dot" /> Desafio do dia
          </button>
          <button className="btn btn--ghost btn--sm" onClick={() => setView('acervo')}>
            🗂️ Acervo
          </button>
          <button className="btn btn--ghost btn--sm" onClick={() => setView(view === 'profile' ? 'home' : 'profile')}>
            👤 Perfil
          </button>
          <SettingsMenu
            skin={skin}
            onSkinChange={setSkin}
            onHowToPlay={() => setOnboarded(false)}
          />
        </nav>
      </header>
      <main className="app__main">{screen}</main>
      <footer className="app__footer">
        <nav className="app__footer-links">
          <button onClick={() => setView('acervo')}>Copas</button>
          <button onClick={() => setView('acervo')}>Seleções</button>
          <button onClick={() => setOnboarded(false)}>Como jogar</button>
          <button onClick={() => setView('sobre')}>Sobre · FAQ</button>
          <a href="https://7a0.com.br" target="_blank" rel="noreferrer">Jogue o 7a0 original</a>
        </nav>
        <span>Clone de estudo · engine determinística por seed · {theme.packs.length} seleções</span>
      </footer>
      {!onboarded && view !== 'profile' && view !== 'acervo' && <Onboarding onClose={closeOnboarding} />}
    </div>
  )
}
