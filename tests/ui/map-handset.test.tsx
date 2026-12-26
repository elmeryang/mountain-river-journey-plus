import { WIN_SCORE } from '../../src/game/settlement';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../src/App';

it('shows a running score and no ticket stubs until a roll, even when no move is possible', async () => {
  const user = userEvent.setup();
  render(<App rng={() => .6} />);
  const click = (name:string) => user.click(screen.getByRole('button',{name}));
  await click('开始旅程');
  await click('跳过讲解');
  expect(screen.getByLabelText('当前旅人')).toHaveTextContent(`积分0 分 / ${WIN_SCORE}`);
  expect(screen.getByLabelText('车票')).toHaveTextContent('暂无车票');
  await click('掷骰');
  expect(screen.getByLabelText('紫票，2张')).toBeInTheDocument();
  expect(screen.getByText('没有可走的路线')).toBeInTheDocument();
  expect(screen.getByRole('button',{name:'确认前行'})).toBeDisabled();
  await click('留票停留');
  expect(within(screen.getByRole('dialog')).getAllByText('0 分')).toHaveLength(6);
  await click('接过手机');
  expect(screen.getByLabelText('车票')).toHaveTextContent('暂无车票');
});

it('zooms independently of the route and resets on leaving the overview', async () => {
  const user = userEvent.setup();
  render(<App rng={() => 0} />);
  const click = (name:string) => user.click(screen.getByRole('button',{name}));
  await click('开始旅程');
  await click('跳过讲解');
  await click('掷骰');
  await click('全图');
  const map = screen.getByLabelText('山河地图');
  Object.defineProperties(map,{clientWidth:{value:390},clientHeight:{value:600}});
  await click('放大地图');
  expect(map).toHaveAttribute('data-zoom','1.4');
  await click('沈阳');
  expect(screen.getByRole('button',{name:'确认前行'})).toBeEnabled();
  await click('复位地图');
  expect(map).toHaveAttribute('data-zoom','1');
  await click('放大地图');
  await click('跟随');
  expect(screen.queryByRole('button',{name:'放大地图'})).toBeNull();
  await click('全图');
  expect(map).toHaveAttribute('data-zoom','1');
  expect(screen.getByLabelText('路线选择')).toHaveTextContent('北京 → 沈阳');
});
