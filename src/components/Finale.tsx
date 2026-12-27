import { useEffect, useRef, useState } from 'react';
import { DirectionalLight, HemisphereLight, OrthographicCamera, Scene, WebGLRenderer } from 'three';
import type { PublicBoardState } from '../game/publicBoard';
import type { PieceId, ScoreBreakdown } from '../game/types';
import { cityById } from '../data/cities';
import { pieceById } from '../data/pieces';
import { playCelebration } from '../audio/celebration';
import { sculptures, traveler } from './figurines';
import { release } from './models';
import { PieceIcon } from './PieceIcon';
import { Showers } from './Showers';
import './finale.css';

// Render the actual board figurine after the board has unmounted. A short
// series of parabolic hops settles into a bow over the stationary podium.
function cheer(surface: HTMLCanvasElement, pieceId: PieceId, art: HTMLImageElement) {
  const sheet = sculptures(art);
  const piece = traveler(pieceId, sheet);
  const camera = new OrthographicCamera(-39,39,39,-39,1,400);
  camera.position.set(0,96,123);
  camera.lookAt(0,32,0);
  const stage = new Scene();
  const sun = new DirectionalLight(0xffecbe,2.4);
  sun.position.set(-55,130,65);
  stage.add(piece.root, sun, new HemisphereLight(0xfffbef,0xffd5a5,1.7));
  const renderer = new WebGLRenderer({ canvas: surface, alpha: true, antialias: true });
  const size = Math.min(1000, Math.round(surface.clientWidth * Math.min(2, devicePixelRatio)));
  renderer.setSize(size, size, false);
  const start = performance.now();
  let frame = 0;
  const tick = (now: number) => {
    const elapsed = (now-start)/1000;
    const jumping = elapsed < 2.52;
    const phase = elapsed / .84;
    const arc = phase % 1;
    const stride = jumping ? Math.sin(phase * Math.PI) : 0;
    const bow = jumping ? 0 : Math.sin(Math.min(1,(elapsed - 2.52)/1.05) * Math.PI);
    piece.root.position.set(stride*3.8,0,0);
    piece.root.rotation.x = .36 * bow;
    piece.root.rotation.y = .38 * stride;
    piece.pose(stride * 1.6, jumping ? arc*(1-arc)*66 : 0, stride, Math.sin(elapsed*4));
    renderer.render(stage, camera);
    frame = requestAnimationFrame(tick);
  };
  tick(start);
  return () => {
    cancelAnimationFrame(frame);
    sheet.map.dispose();
    release(stage);
    renderer.dispose();
  };
}

function Champion({ id }: { id: PieceId }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready,setReady] = useState(false);
  useEffect(() => {
    const surface = canvas.current!;
    if (!window.WebGL2RenderingContext || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const image = new Image();
    let dispose: (() => void) | undefined;
    image.onload = () => {
      try { dispose = cheer(surface, id, image); setReady(true); }
      catch { setReady(false); }
    };
    image.src = import.meta.env.BASE_URL + 'art/travelers.webp';
    return () => { image.onload = null; dispose?.(); };
  }, [id]);
  return <div className="champion">
    <canvas ref={canvas} aria-hidden="true" />
    {!ready && <PieceIcon pieceId={id} size="76%" />}
  </div>;
}

type Props = {
  board: PublicBoardState;
  volume: number;
  breakdown?: ScoreBreakdown[];
  onRestart?: () => void;
};

export function Finale({ board, volume, breakdown, onRestart }: Props) {
  const winner = board.players.find(p=>board.winnerIds.includes(p.id));
  const [showScores, finish] = useState(!winner);
  useEffect(() => {
    if (showScores) return;
    const timer = window.setTimeout(() => finish(true), 4600);
    return () => clearTimeout(timer);
  }, [showScores]);
  useEffect(() => {
    if (!showScores) return playCelebration('win', volume);
  }, [showScores,volume]);

  const seats = [...board.players].sort((a,b) =>
    Number(b.id === winner?.id) - Number(a.id === winner?.id) || board.scores[b.id] - board.scores[a.id]);
  return <main className="finale" aria-label="山河结算">
    {!showScores && winner ? <>
      <Showers kind="win" />
      <section className="triumph" role="status">
        <h2>山河夺魁</h2>
        <Champion id={winner.pieceId} />
        <h3>{pieceById(winner.pieceId).name} 获胜</h3>
        <p>抵达{cityById(winner.cityId).name} · {board.scores[winner.id]} 分</p>
      </section>
      {onRestart && <button className="tool skip-win" onClick={() => finish(true)}>查看积分 ›</button>}
    </> : <section className="standings" aria-label="全员积分">
      <h2>山河之旅 · 最终积分</h2>
      <ol>
        {seats.map(player => {
          const detail = breakdown?.find(row => row.playerId === player.id);
          const won = winner?.id === player.id;
          return <li key={player.id} className={won ? 'gold-seat' : ''}>
            <PieceIcon pieceId={player.pieceId} size="100%" />
            <div><b>{pieceById(player.pieceId).name}</b> {won && <em>胜者</em>}
              <small>{detail ? '城市卡 ' + detail.scoringPoints + ' · 抢答 ' + (detail.quizPoints ?? 0) + ' · 奇遇 ' + detail.eventPoints +
                ' · 目的地 ' + detail.destinationPoints : cityById(player.cityId).name}</small>
            </div>
            <strong>{board.scores[player.id]} 分</strong>
          </li>;
        })}
      </ol>
      {onRestart && <button className="primary" onClick={onRestart}>再来一局</button>}
    </section>}
  </main>;
}
