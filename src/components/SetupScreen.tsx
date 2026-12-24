import { PIECES } from '../data/pieces';
import { PieceIcon } from './PieceIcon';

export function Title() {
  return <h1 className="title" aria-label="山河之旅 Plus">山河之旅 <i>Plus</i></h1>;
}

function Cloud() {
  return (
    <svg viewBox="0 0 92 22" width="92" fill="none" stroke="currentColor" aria-hidden="true">
      <path d="M0 13h21q-4-3 0-6q4-3 8 1C33-3 51 0 51 9q10-3 10 4h31M12 16h58m-45 3h15c7 0 9-9 2-11-5-2-8 3-4 5h5"/>
    </svg>
  );
}

export function SetupScreen({ onStart }: { onStart: () => void }) {
  return (
    <main className="setup-screen">
      <div className="cover-copy">
        <Title />
        <p><Cloud />六人同游 · 北京出发<Cloud /></p>
      </div>
      <div className="lineup">
        {PIECES.map((piece) => (
          <figure key={piece.id}>
            <PieceIcon pieceId={piece.id} size="100%" />
            <figcaption>{piece.name}</figcaption>
          </figure>
        ))}
      </div>
      <button type="button" className="primary start" onClick={onStart}>
        <span>开始旅程</span>
      </button>
    </main>
  );
}
