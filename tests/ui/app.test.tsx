import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../src/App';

async function startAndRoll(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: '开始旅程' }));
  await user.click(screen.getByRole('button', { name: '跳过讲解' }));
  const rollButtons = screen.getAllByRole('button', { name: '掷骰' });
  await user.click(rollButtons[0]!);
  if (screen.queryByRole('region', { name: '选择GO颜色' })) {
    await user.click(screen.getAllByRole('button', { name: /红票/ })[0]!);
    if (screen.queryByRole('region', { name: '选择GO颜色' })) {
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

  it('offers direct selection without a manual route panel', async () => {
    const user = userEvent.setup();
    render(<App rng={() => 0} />);
    await startAndRoll(user);
    expect(document.querySelector('.city.reachable')).toBeTruthy();
    expect(screen.queryByRole('button', {name:'线路提示'})).toBeNull();
    expect(screen.queryByText('自选')).toBeNull();
    expect(screen.queryByText('撤回')).toBeNull();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByLabelText('路线选择')).toHaveTextContent('北京 →');
    expect(screen.getByRole('button',{name:'确认前行'})).toBeEnabled();
    await user.keyboard('{Enter}');
    expect(screen.queryByLabelText('路线选择')).toBeNull();
    expect(screen.queryByRole('button',{name:'掷骰'})).toBeNull();
  });

  it('restores hints for the next player and lets one tap select a multi-stop destination', async () => {
    const user = userEvent.setup();
    let roll = 0;
    render(<App rng={() => roll} />);
    const click = (name: string) => user.click(screen.getByRole('button', { name }));
    await startAndRoll(user);
    await click('留票停留');
    await click('接过手机');
    roll = .99;
    await click('掷骰');
    await click('绿票');
    await click('紫票');
    expect(screen.getByRole('button',{name:'南京'})).toHaveClass('reachable');
    await click('天津');
    expect(screen.getByRole('button',{name:'天津'})).toHaveAttribute('aria-pressed','true');
    await click('南京');
    expect(screen.getByLabelText('路线选择')).toHaveTextContent('北京 → 天津 → 南京');
    expect(screen.getByLabelText('路线选择')).toHaveTextContent('2 站');
    await click('确认前行');
    expect(screen.getByRole('dialog',{name:'传递手机'})).toHaveTextContent('南京');
  });
});
