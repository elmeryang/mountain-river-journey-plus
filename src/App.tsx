import { QuizPanel, useQuizClock } from './components/QuizPanel';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AudioControls } from './components/AudioControls';
import { TurnDie } from './components/TurnDie';
import { RouteControls } from './components/RouteControls';
import { rollSound } from './audio/RollSound';
import { useGameScreen } from './components/useGameScreen';
import { CameraToggle } from './components/CameraToggle';
import { TicketTray } from './components/TicketTray';
import { DiceRoller, useRoll } from './components/DiceRoller';
import { EncounterCard } from './components/EncounterCard';
import { EventModals } from './components/EventModals';
import { InfoPopup } from './components/InfoPopup';
import { MapBoard } from './components/MapBoard';
import { PlayerHud } from './components/PlayerHud';
import { ScoringOverlay } from './components/ScoringOverlay';
import { scoringCard } from './data/scoringCards';
import { WIN_SCORE } from './game/settlement';
import { JourneyIntro } from './components/JourneyIntro';
import { Dialog, Guide, VictoryRule } from './components/Guide';
import { PrivateCards } from './components/PrivateCards';
import { PublicCards } from './components/PublicCards';
import { useProjection } from './components/Projection';
import { publicBoard } from './game/publicBoard';
import { PieceIcon } from './components/PieceIcon';
import { pieceById } from './data/pieces';
import { SetupScreen } from './components/SetupScreen';
import { Finale } from './components/Finale';
import { sharedAudio } from './audio/AudioManager';
import { cityById } from './data/cities';
import { createInitialState, reduceGame } from './game/reducer';
import { defaultRng } from './game/rng';
import { useFootsteps, useJourney, useSettled } from './components/useJourney';
import type { CityId, GameAction, GameState, PieceId, Rng } from './game/types';

const fallbackRng = defaultRng();

export default function App({ rng = fallbackRng }: { rng?: Rng }) {
  const [state, setState] = useState<GameState>(() => createInitialState());
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.7);

  const [panel, setPanel] = useState<'guide' | 'log' | 'cards' | 'scores' | 'display' | null>(null);
  const [inspect, setInspect] = useState<CityId | null>(null);
  const closeInspect = useCallback(() => setInspect(null), []);
  const closePanel = useCallback(() => setPanel(null), []);
  const [wideTurn, setWideTurn] = useState<number | null>(null);
  const wide = wideTurn === state.turnSerial;
  const [introStep, setIntroStep] = useState<number | null>(null);
  const closeIntro = useCallback(() => setIntroStep(null), []);
  const snapshot = useMemo(() => publicBoard(state, wide || state.phase === 'shanghaiBonus', introStep), [state,wide,introStep]);
  const projection = useProjection(snapshot);
  const rolling = useRoll(state.dice, state.turnSerial);
  const moving = useJourney(state.journey);
  useFootsteps(state, muted ? 0 : volume, moving);
  const hud = useSettled(state, moving || rolling);
  const roster = useMemo(() => hud === state ? snapshot : publicBoard(hud), [hud, state, snapshot]);
  const current = hud.players[roster.currentPlayerIndex];
  const [accepted, accept] = useState(0);
  const passing = !moving && state.phase === 'awaitRoll' && accepted !== state.turnSerial && !state.scoringOverlay;
  const aiming = !rolling && (state.phase === 'awaitMove' || state.phase === 'freeMove');
  const picking = !rolling && !moving && !state.scoringOverlay &&
    (state.phase === 'chooseGo' || state.phase === 'shanghaiBonus');
  const eventOpen = !!inspect || introStep !== null || rolling || moving || passing || Boolean(state.scoringOverlay) ||
    state.phase === 'encounter';
  const playing = state.phase !== 'setup' && (moving || snapshot.stage !== 'settlement');
  const blocked = !playing || eventOpen || panel || state.scoringOverlay ||
    (state.phase !== 'awaitRoll' && !aiming);

  const dispatch = useCallback((action: GameAction) => {
    if (['ROLL_DICE','CONFIRM','FREE_MOVE'].includes(action.type)) void rollSound.arm();
    if (action.type === 'CONFIRM' || action.type === 'FREE_MOVE') setWideTurn(null);
    setState((current) => reduceGame(current, action, rng));
  }, [rng]);

  const finishStory = useCallback((serial: number) => dispatch({ type: 'FINISH_ENCOUNTER', serial }), [dispatch]);
  useQuizClock(state.quiz,dispatch);
  const finishReading = useCallback((id:string) => dispatch({type:'END_READING',id,now:Date.now()}), [dispatch]);
  const closeScore = useCallback(() => dispatch({type:'BEGIN_QUIZ',now:Date.now()}), [dispatch]);
  const closeFact = useCallback(() => dispatch({ type: 'DISMISS_INFO' }), [dispatch]);

  const unlockAudio = useCallback(async () => {
    void rollSound.arm();
    await sharedAudio.unlock().catch(() => {});
  }, []);

  const gameScreen = useGameScreen();
  const startGame = (pieces?: PieceId[]) => {
    void gameScreen.enter(true);
    accept(0);
    setIntroStep(0);
    setWideTurn(null);
    void unlockAudio();
    dispatch({ type: 'START_GAME', pieces });
  };

  useEffect(() => {
    sharedAudio.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    sharedAudio.setVolume(volume);
  }, [volume]);

  useEffect(() => {
    if (state.notices.length > 0) {
      sharedAudio.playEvent();
    }
  }, [state.notices]);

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
            !event.target.matches('.city[aria-pressed=true]')) return;
        event.preventDefault();
        dispatch({ type: 'CONFIRM' });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [blocked, dispatch]);

  return (
    <div className={state.phase === 'setup' ? 'cover' : playing ? 'app-shell handset' + (gameScreen.compact ? ' compact' : '') : 'app-shell'}>
      <header className="top-bar" inert={eventOpen || snapshot.stage === 'settlement'}>
        {playing && current && <button className="badge" aria-label="当前旅人" aria-haspopup="dialog"
          title="查看积分与胜负规则" onClick={() => setPanel('scores')}>
          <PieceIcon pieceId={current.pieceId} size={56} />
          <span className="badge-name"><strong>{pieceById(current.pieceId).name}</strong>
            <small>{cityById(current.cityId).name} · 第 {roster.turnSerial+1} 回合</small></span>
          <span className="score-medal" aria-live="polite">
            <span>积分</span><b>{roster.scores[current.id]} 分</b><span> / {WIN_SCORE}</span>
          </span>
        </button>}
        <nav aria-label="游戏菜单">
          {state.phase==='setup' && <a className="tool open-party" href="?screen=public">多人投屏</a>}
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

      {introStep !== null && <JourneyIntro step={introStep} onStep={setIntroStep} close={closeIntro} />}
      {panel === 'scores' && <Dialog title="当前积分" close={closePanel}>
        <div className="score-sheet"><PlayerHud state={roster} /></div>
        <VictoryRule />
      </Dialog>}
      {panel === 'display' && <Dialog title="大屏" close={closePanel}>{projection.panel}</Dialog>}
      {panel === 'cards' && current && <PrivateCards player={current} close={closePanel} />}
      {panel === 'guide' && (
        <Dialog title="玩法指南" close={() => setPanel(null)}>
          <Guide muted={muted} volume={volume} onVolume={setVolume} />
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
      {!moving && snapshot.stage === 'settlement' && (
        <Finale board={snapshot} breakdown={state.settlement ?? undefined} volume={muted ? 0 : volume} onRestart={() => dispatch({ type: 'RESTART' })} />
      )}
      {playing && current && (
        <main className={'tabletop' + (picking ? ' picking' : '') + (aiming ? ' aiming' : '')} inert={eventOpen}>
          <div className="board-surface" data-moving={moving}>
            <MapBoard state={snapshot} overview={wide || picking} choosingGo={!!picking} moving={moving}
              aim={rolling || moving ? [] : snapshot.aim} preview={moving ? [] : snapshot.preview}
              onSelectCity={cityId => dispatch({type:'SELECT_CITY',cityId})} />
            {state.phase==='awaitRoll' && introStep===null && !moving && !passing && !state.scoringOverlay && <TurnDie key={state.turnSerial}
              volume={muted ? 0 : volume} onRoll={()=>dispatch({type:'ROLL_DICE'})}/>}
            <DiceRoller dice={state.dice} turn={state.turnSerial} moving={moving} volume={muted ? 0 : volume} />
            {state.infoPopup && state.journey && !blocked && !wide && !state.dice &&
              <InfoPopup popup={state.infoPopup} onClose={closeFact}
                traveler={pieceById(state.players[state.journey.playerId]!.pieceId).name} />}
          </div>
          {!passing && panel !== 'scores' && <PlayerHud state={roster} />}
          <PublicCards cities={hud.scoringFaceUp} onInspect={moving || state.encounter || state.scoringOverlay ? undefined : id => {
            void rollSound.arm();
            setInspect(id);
          }} />
          {!picking && <TicketTray hand={current.hand} title="手中车票" />}
          <aside className="control-deck">
            {!moving && gameScreen.button}
            {!picking && <>
              {current.restriction && <p className="turn-limit">{current.restriction === 'single'
                ? '本轮单骰' : '本轮限走一站'}</p>}
              <CameraToggle wide={wide} toggle={() => {
                if (state.infoPopup) closeFact();
                setWideTurn(wide ? null : state.turnSerial);
              }} />
              {moving && state.journey
                ? <p className="en-route">{state.journey.path.map(id => cityById(id).name).join(' → ')}</p>
                : <RouteControls player={current} state={state} dispatch={dispatch} rolling={rolling} />}
              <button className="my-card tool" aria-label="查看我的卡牌" onClick={() => setPanel('cards')}>
                <svg viewBox="0 0 28 28" aria-hidden="true">
                  <path d="M3 8l6-2m-6 2 5 17 5-1M12 3l13 3-4 19-13-3zM17 10l2 4-4 3-2-4z" />
                </svg>
                手牌
              </button>
            </>}
          </aside>
          {gameScreen.hint}
        </main>
      )}

      {passing && current && (
        <div className="overlay handoff" role="dialog" aria-label="传递手机">
          <div className="modal">
            <PieceIcon pieceId={current.pieceId} size={108} />
            <h2>请把手机交给{current.name}</h2>
            <p>{pieceById(current.pieceId).name} · {cityById(current.cityId).name}</p>
            <div className="score-sheet"><PlayerHud state={roster} /></div>
            <button className="primary" onClick={() => accept(state.turnSerial)}>接过手机</button>
          </div>
        </div>
      )}
      {!rolling && !moving && !state.scoringOverlay && <EventModals
        state={state}
        onGoColor={(color) => dispatch({ type: 'CHOOSE_GO_COLOR', color })}
        onBonusColor={(color) => dispatch({ type: 'CHOOSE_BONUS_COLOR', color })}
      />}
      {!state.scoringOverlay && state.encounter && state.journey && <EncounterCard event={state.encounter}
        serial={state.journey.serial} moving={moving} volume={muted ? 0 : volume} finish={finishStory} />}
      {state.quiz && <QuizPanel board={snapshot} onRead={finishReading} volume={muted ? 0 : volume}
        answer={(playerId,choice) => dispatch({type:'ANSWER',playerId,choice,id:state.quiz!.id,now:Date.now()})} />}
      {state.scoringOverlay && !state.quiz && <ScoringOverlay board={snapshot} key={state.scoringOverlay.cityId}
        overlay={state.scoringOverlay} moving={moving} volume={muted ? 0 : volume}
        traveler={pieceById(state.players[state.scoringOverlay.playerId]!.pieceId).name}
        score={snapshot.scores[state.scoringOverlay.playerId]} onClose={closeScore} />}
      {inspect && <ScoringOverlay inspect overlay={scoringCard(inspect)!}
        volume={muted ? 0 : volume} onClose={closeInspect} />}
    </div>
  );
}
