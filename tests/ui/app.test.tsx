import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../src/App';

async function startAndRoll(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: '开始旅程' }));
  await user.click(screen.getByRole('button', { name: '跳过讲解' }));
  const rollButtons = screen.getAllByRole('button', { name: '掷骰' });
  await user.click(rollButtons[0]!);
  if (screen.queryByRole('dialog', { name: '选择GO颜色' })) {
    await user.click(screen.getAllByRole('button', { name: /红票/ })[0]!);
    if (screen.queryByRole('dialog', { name: '选择GO颜色' })) {
      await user.click(screen.getAllByRole('button', { name: /蓝票/ })[0]!);
    }
  }
}

describe('app UI flows', () => {
  it('starts a match, rolls, and supports stay plus audio toggle', async () => {
    const user = userEvent.setup();
    render(<App rng={() => 0} />);
    expect(screen.getAllByRole('heading', { name: '山河之旅 Plus' }).length).toBeGreaterThan(0);
    await startAndRoll(user);
    expect(screen.getByLabelText('山河地图')).toBeInTheDocument();
    const stay = screen.queryByRole('button', { name: '留票停留' });
    if (stay) {
      await user.click(stay);
    }
    await user.click(screen.getByRole('button', { name: '静音' }));
    expect(screen.getByRole('button', { name: '取消静音' })).toBeInTheDocument();
  });

  it('offers route assistance on demand and cycles options with the keyboard', async () => {
    const user = userEvent.setup();
    render(<App rng={() => 0} />);
    await startAndRoll(user);
    expect(document.querySelector('.city.reachable')).toBeNull();
    await user.click(screen.getByRole('button', { name: '线路提示' }));
    expect(document.querySelector('.city.reachable')).toBeTruthy();
    await user.keyboard('{ArrowRight}{Enter}');
    expect(screen.getByLabelText('方向键控制')).toBeInTheDocument();
  });
});
