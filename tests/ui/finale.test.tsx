import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { Finale } from '../../src/components/Finale';
import { startGame } from '../../src/game/setup';
import { publicBoard } from '../../src/game/publicBoard';
import { settleGame, WIN_SCORE } from '../../src/game/settlement';
import * as audio from '../../src/audio/celebration';

function arrived() {
  const state = startGame(() => .1, ['panda', 'lion']);
  Object.assign(state.players[0]!, { cityId:'shanghai', destinationId:'shanghai', eventPoints:WIN_SCORE-1 });
  state.players[1]!.eventPoints = WIN_SCORE+2;
  const scores = settleGame(state.players);
  return { board: publicBoard({...state, phase:'settlement', ...scores}), breakdown:scores.settlement };
}

it('celebrates arrival before showing all scores, even when another player has more points', () => {
  vi.useFakeTimers();
  const stop = vi.fn();
  const cheer = vi.spyOn(audio, 'playCelebration').mockReturnValue(stop);
  try {
    const { board } = arrived();
    const { container } = render(<Finale board={board} volume={.8} />);
    expect(screen.getByRole('status')).toHaveTextContent('熊猫 获胜');
    expect(cheer).toHaveBeenCalledWith('win',.8);
    expect(container.querySelectorAll('.shower-win i').length).toBeGreaterThan(40);
    expect(screen.queryByRole('list')).toBeNull();
    act(() => vi.advanceTimersByTime(4600));
    const rows = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent(new RegExp(`熊猫.*胜者.*${WIN_SCORE} 分`));
    expect(rows[1]).toHaveTextContent(new RegExp(`醒狮.*${WIN_SCORE+2} 分`));
    expect(screen.queryByText(/目的地/)).toBeNull();
    expect(stop).toHaveBeenCalled();
  } finally { cheer.mockRestore(); vi.useRealTimers(); }
});

it('lets the phone skip to the breakdown and start a new game', () => {
  const restart = vi.fn();
  render(<Finale {...arrived()} volume={0} onRestart={restart}/>);
  fireEvent.click(screen.getByText(/查看积分/));
  expect(screen.getByText(/目的地 1/)).toBeVisible();
  fireEvent.click(screen.getByText('再来一局'));
  expect(restart).toHaveBeenCalledOnce();
});
