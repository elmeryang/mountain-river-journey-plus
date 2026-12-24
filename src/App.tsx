import { useCallback, useEffect, useMemo, useState } from 'react';
import { AudioControls } from './components/AudioControls';
import { DPad } from './components/DPad';
import { DiceRoller } from './components/DiceRoller';
import { EventModals } from './components/EventModals';
import { InfoPopup } from './components/InfoPopup';
import { MapBoard } from './components/MapBoard';
import { PlayerHud } from './components/PlayerHud';
import { ScoringOverlay } from './components/ScoringOverlay';
import { SetupScreen } from './components/SetupScreen';
import { SettlementScreen } from './components/SettlementScreen';
import { TicketTray } from './components/TicketTray';
import { sharedAudio } from './audio/AudioManager';
import { cityById } from './data/cities';
import { createInitialState, reduceGame } from './game/reducer';
import { defaultRng } from './game/rng';
import type { CityId, GameAction, GameState, Rng, TicketColor } from './game/types';

const fallbackRng = defaultRng();

export default function App({ rng = fallbackRng }: { rng?: Rng }) {
  const [state, setState] = useState<GameState>(() => createInitialState());
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.7);

  const dispatch = useCallback((action: GameAction) => {
    setState((current) => reduceGame(current, action, rng));
  }, []);

  const unlockAudio = useCallback(async () => {
    await sharedAudio.unlock();
  }, []);

  const startGame = useCallback(async () => {
    await unlockAudio();
    dispatch({ type: 'START_GAME' });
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

  const confirmLabel = useMemo(() => {
    if (state.phase === 'awaitRoll') return '掷骰';
    if (state.phase === 'awaitMove') return '确认前行';
    if (state.phase === 'guangzhouFreeMove') return '确认免费一步';
    return '确认';
  }, [state.phase]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (state.phase === 'setup' || state.phase === 'settlement') {
        return;
      }
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
        event.preventDefault();
        dispatch({ type: 'CYCLE_OPTION', direction: 1 });
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        event.preventDefault();
        dispatch({ type: 'CYCLE_OPTION', direction: -1 });
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        dispatch({ type: 'CONFIRM' });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dispatch, state.phase]);

  const onSelectCity = (cityId: CityId) => {
    dispatch({ type: 'SELECT_CITY', cityId });
  };

  return (
    <div className="app-shell">
      <header className="top-bar panel">
        <span className="seal">山河</span>
        <div className="brand">
          <h1>山河之旅 Plus</h1>
          <small>iPad 传机 · AirPlay 投屏友好</small>
        </div>
        <AudioControls
          muted={muted}
          volume={volume}
          onToggleMute={() => {
            void unlockAudio();
            setMuted((value) => !value);
          }}
          onVolume={(value) => {
            void unlockAudio();
            setVolume(value);
          }}
        />
      </header>

      {state.phase === 'setup' ? <SetupScreen onStart={() => void startGame()} /> : null}

      {state.phase === 'settlement' ? (
        <SettlementScreen state={state} onRestart={() => dispatch({ type: 'RESTART' })} />
      ) : null}

      {state.phase !== 'setup' && state.phase !== 'settlement' ? (
        <>
          <PlayerHud state={state} />
          <div className="layout">
            <section className="panel map-panel">
              <MapBoard state={state} onSelectCity={onSelectCity} />
            </section>
            <aside className="side-panel">
              <DiceRoller
                dice={state.dice}
                canRoll={state.phase === 'awaitRoll'}
                onRoll={() => dispatch({ type: 'ROLL_DICE' })}
              />
              <TicketTray
                hand={state.players[state.currentPlayerIndex]?.hand}
                title="当前手牌原色"
                onPick={
                  state.phase === 'chooseGo'
                    ? (color: TicketColor) => dispatch({ type: 'CHOOSE_GO_COLOR', color })
                    : undefined
                }
              />
              <section className="panel">
                <strong>公示得分城</strong>
                <p>
                  {state.scoringFaceUp.map((cityId) => cityById(cityId).name).join(' · ') ||
                    '已收齐'}
                </p>
                {state.players[state.currentPlayerIndex]?.frozenThisTurn ? (
                  <p>冰冻中：每走一格需 2 张同色票，本回合结束后解冻。</p>
                ) : null}
                {state.selectedPath ? (
                  <p>
                    已选路线：
                    {state.selectedPath.map((cityId) => cityById(cityId).name).join(' → ')}
                  </p>
                ) : (
                  <p>点选高亮城市，或用方向键切换可达路线。</p>
                )}
              </section>
              <DPad
                onCycle={(direction) => dispatch({ type: 'CYCLE_OPTION', direction })}
                onConfirm={() => dispatch({ type: 'CONFIRM' })}
                onStay={
                  state.phase === 'awaitMove'
                    ? () => dispatch({ type: 'STAY' })
                    : undefined
                }
                confirmLabel={confirmLabel}
              />
              <section className="panel" aria-label="旅途记录">
                <strong>旅途记录</strong>
                <ul>
                  {state.log.slice(-6).map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
                {state.notices.map((notice) => (
                  <p key={notice.id}>
                    {notice.text}{' '}
                    <button
                      type="button"
                      onClick={() => dispatch({ type: 'DISMISS_NOTICE', id: notice.id })}
                    >
                      知道了
                    </button>
                  </p>
                ))}
              </section>
            </aside>
          </div>
        </>
      ) : null}

      <EventModals
        state={state}
        onGoColor={(color) => dispatch({ type: 'CHOOSE_GO_COLOR', color })}
        onBonusColor={(color) => dispatch({ type: 'CHOOSE_BONUS_COLOR', color })}
        onFreeMove={(cityId) => dispatch({ type: 'FREE_MOVE', cityId })}
        onSkipFreeMove={() => dispatch({ type: 'SKIP_FREE_MOVE' })}
        onSteal={(opponentId, mostExpensive) =>
          dispatch({ type: 'STEAL', opponentId, mostExpensive })
        }
      />
      {state.scoringOverlay ? (
        <ScoringOverlay
          overlay={state.scoringOverlay}
          onClose={() => dispatch({ type: 'DISMISS_SCORING' })}
        />
      ) : null}
      {state.infoPopup ? (
        <InfoPopup popup={state.infoPopup} onClose={() => dispatch({ type: 'DISMISS_INFO' })} />
      ) : null}
    </div>
  );
}
