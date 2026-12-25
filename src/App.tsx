import { useCallback, useEffect, useMemo, useState } from 'react';
import { AudioControls } from './components/AudioControls';
import { DPad } from './components/DPad';
import { DiceRoller } from './components/DiceRoller';
import { EventModals } from './components/EventModals';
import { InfoPopup } from './components/InfoPopup';
import { MapBoard } from './components/MapBoard';
import { PlayerHud } from './components/PlayerHud';
import { ScoringOverlay } from './components/ScoringOverlay';
import { Dialog, Guide } from './components/Guide';
import { PrivateCards } from './components/PrivateCards';
import { PublicCards } from './components/PublicCards';
import { useProjection } from './components/Projection';
import { publicBoard } from './game/publicBoard';
import { PieceIcon } from './components/PieceIcon';
import { pieceById } from './data/pieces';
import { SetupScreen, Title } from './components/SetupScreen';
import { SettlementScreen } from './components/SettlementScreen';
import { sharedAudio } from './audio/AudioManager';
import { cityById } from './data/cities';
import { createInitialState, reduceGame } from './game/reducer';
import { defaultRng } from './game/rng';
import { useJourney, useSettled } from './components/useJourney';
import type { GameAction, GameState, PieceId, Rng } from './game/types';

const fallbackRng = defaultRng();

export default function App({ rng = fallbackRng }: { rng?: Rng }) {
  const [state, setState] = useState<GameState>(() => createInitialState());
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.7);

  const [panel, setPanel] = useState<'guide' | 'log' | 'cards' | 'display' | null>(null);
  const closePanel = useCallback(() => setPanel(null), []);
  const projection = useProjection(useMemo(() => publicBoard(state), [state]));
  const moving = useJourney(state.journey);
  const hud = useSettled(state, moving);
  const current = hud.players[hud.currentPlayerIndex];
  const [accepted, accept] = useState(0);
  const passing = !moving && state.phase === 'awaitRoll' && accepted !== state.turnSerial && !state.scoringOverlay;
  const eventOpen = moving || passing || Boolean(state.scoringOverlay) ||
    ['chooseGo', 'shanghaiBonus', 'guangzhouFreeMove', 'xianSteal'].includes(state.phase);
  const playing = state.phase !== 'setup' && (moving || state.phase !== 'settlement');
  const blocked = eventOpen || panel || state.scoringOverlay ||
    (state.phase !== 'awaitRoll' && state.phase !== 'awaitMove');

  const dispatch = useCallback((action: GameAction) => {
    setState((current) => reduceGame(current, action, rng));
  }, [rng]);

  const closeFact = useCallback(() => dispatch({ type: 'DISMISS_INFO' }), [dispatch]);

  const unlockAudio = useCallback(async () => {
    await sharedAudio.unlock();
  }, []);

  const startGame = useCallback(async (pieces?: PieceId[]) => {
    accept(0);
    await unlockAudio();
    dispatch({ type: 'START_GAME', pieces });
  }, [dispatch, unlockAudio]);

  useEffect(() => {
    sharedAudio.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    sharedAudio.setVolume(volume);
  }, [volume]);

  useEffect(() => {
    if (state.dice) {
      sharedAudio.playDice();
    }
  }, [state.turnSerial, state.dice]);

  useEffect(() => {
    if (state.scoringOverlay) {
      sharedAudio.playScore();
    }
  }, [state.scoringOverlay]);

  useEffect(() => {
    if (state.notices.length > 0) {
      sharedAudio.playEvent();
    }
  }, [state.notices]);

  useEffect(() => {
    if (state.selectedPath && state.selectedPath.length > 1) {
      sharedAudio.playFootstep();
    }
  }, [state.selectedPath]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (blocked || event.repeat) return;
      if (event.key.startsWith('Arrow') && event.target instanceof HTMLButtonElement) {
        event.target.blur();
      }
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
        event.preventDefault();
        dispatch({ type: 'CYCLE_OPTION', direction: 1 });
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        event.preventDefault();
        dispatch({ type: 'CYCLE_OPTION', direction: -1 });
      } else if (event.key === 'Enter' || event.key === ' ') {
        if (event.target instanceof HTMLButtonElement &&
            !event.target.matches('.city[aria-pressed=true], .route-picker button')) return;
        event.preventDefault();
        dispatch({ type: 'CONFIRM' });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [blocked, dispatch]);

  return (
    <div className={state.phase === 'setup' ? 'cover' : 'app-shell'}>
      <header className="top-bar" inert={eventOpen}>
        {state.phase !== 'setup' && <Title />}
        {playing && <span className="turn">第 {hud.turnSerial + 1} 回合</span>}
        <nav aria-label="游戏菜单">
          <button className="tool" aria-label="大屏" data-link={projection.label} onClick={() => setPanel('display')}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M8 17H3V4h18v13h-5M7 21l5-6 5 6z" />
            </svg>
            {projection.label}
          </button>
          {playing && (
            <button className="tool" aria-label="旅途记录" onClick={() => setPanel('log')}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 3h14v18H5zM9 3v18m3-13h4m-4 4h4M3 8h3m-3 8h3" />
              </svg>
              记录{state.notices.length > 0 && <b>{state.notices.length}</b>}
            </button>
          )}
          <button className="tool" aria-label="玩法指南" onClick={() => setPanel('guide')}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14" />
            </svg>
            玩法
          </button>
          <AudioControls muted={muted} onToggleMute={() => {
            void unlockAudio();
            setMuted(value => !value);
          }} />
        </nav>
      </header>

      {panel === 'display' && <Dialog title="大屏" close={closePanel}>{projection.panel}</Dialog>}
      {panel === 'cards' && current && <PrivateCards player={current} close={closePanel} />}
      {panel === 'guide' && (
        <Dialog title="玩法指南" close={() => setPanel(null)}>
          <Guide volume={volume} onVolume={setVolume} />
        </Dialog>
      )}
      {panel === 'log' && (
        <Dialog title="旅途记录" close={() => setPanel(null)}>
          {state.notices.map(notice => (
            <p className="notice" key={notice.id}>
              {notice.text}
              <button onClick={() => dispatch({ type: 'DISMISS_NOTICE', id: notice.id })}>知道了</button>
            </p>
          ))}
          <ul>{state.log.filter(line => !line.includes('掷骰获得')).reverse().map((line, i) => <li key={i}>{line}</li>)}</ul>
        </Dialog>
      )}
      {state.phase === 'setup' && <SetupScreen onStart={startGame} />}
      {!moving && state.phase === 'settlement' && (
        <SettlementScreen state={state} onRestart={() => dispatch({ type: 'RESTART' })} />
      )}
      {playing && current && (
        <main className="layout" inert={eventOpen}>
          <div className="board-frame">
            <MapBoard state={state} moving={moving} onSelectCity={cityId => dispatch({ type: 'SELECT_CITY', cityId })} />
          </div>
          <PlayerHud state={hud} />
          <aside className="tray">
            <div className="turn-area">
              <section className="current" aria-label="当前旅人">
                <PieceIcon pieceId={current.pieceId} size={62} />
                <div>
                  <strong>{pieceById(current.pieceId).name}</strong> <small>{current.name}</small>
                  <div>当前在{cityById(current.cityId).name}</div>
                </div>
              </section>
              {current.frozenThisTurn && <p>本回合冰冻，每段需两张同色票。</p>}
              <DiceRoller dice={hud.dice} canRoll={!moving && state.phase === 'awaitRoll'}
                onRoll={() => dispatch({ type: 'ROLL_DICE' })} />
              {moving && state.journey
                ? <p className="en-route">{state.journey.path.map(id => cityById(id).name).join(' → ')}</p>
                : <DPad state={state} dispatch={dispatch} />}
            </div>
            <button className="hand-button" onClick={() => setPanel('cards')}>
              <svg viewBox="0 0 28 28" aria-hidden="true">
                <path d="M3 8l6-2m-6 2 5 17 5-1M12 3l13 3-4 19-13-3zM17 10l2 4-4 3-2-4z" />
              </svg>
              查看我的卡牌
            </button>
            <PublicCards cities={hud.scoringFaceUp} />
          </aside>
        </main>
      )}

      {passing && current && (
        <div className="overlay handoff" role="dialog" aria-label="传递手机">
          <div className="modal">
            <PieceIcon pieceId={current.pieceId} size={108} />
            <h2>请把手机交给{current.name}</h2>
            <p>{pieceById(current.pieceId).name} · {cityById(current.cityId).name}</p>
            <button className="primary" onClick={() => accept(state.turnSerial)}>接过手机</button>
          </div>
        </div>
      )}
      {!moving && !state.scoringOverlay && <EventModals
        state={state}
        onGoColor={(color) => dispatch({ type: 'CHOOSE_GO_COLOR', color })}
        onBonusColor={(color) => dispatch({ type: 'CHOOSE_BONUS_COLOR', color })}
        onFreeMove={(cityId) => dispatch({ type: 'FREE_MOVE', cityId })}
        onSkipFreeMove={() => dispatch({ type: 'SKIP_FREE_MOVE' })}
        onSteal={(opponentId, mostExpensive) =>
          dispatch({ type: 'STEAL', opponentId, mostExpensive })
        }
      />}
      {!moving && state.scoringOverlay ? (
        <ScoringOverlay
          overlay={state.scoringOverlay}
          onClose={() => dispatch({ type: 'DISMISS_SCORING' })}
        />
      ) : null}
      {state.infoPopup && !blocked ? (
        <InfoPopup popup={state.infoPopup} onClose={closeFact} />
      ) : null}
    </div>
  );
}
