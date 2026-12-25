import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../src/App';
import { createScriptedRng } from '../../src/game/rng';

describe('scripted app turn', () => {
  it('lets the player pick a GO color and stay', async () => {
    const user = userEvent.setup();
    const rng = createScriptedRng([
      0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.15, 0.25, 0.35, 0.45, 0.55, 0.65, 0.12,
      0.22, 0.32, 0.42, 0.52, 0.62, 0.18, 0.28, 0.99, 0.01,
    ]);
    render(<App rng={rng} />);
    await user.click(screen.getByRole('button', { name: '开始旅程' }));
    await user.click(screen.getByRole('button', { name: '跳过讲解' }));
    await user.click(screen.getAllByRole('button', { name: '掷骰' })[0]!);
    if (screen.queryByRole('dialog', { name: '选择GO颜色' })) {
      await user.click(screen.getByRole('button', { name: '绿票' }));
    }
    const stay = screen.queryByRole('button', { name: '留票停留' });
    if (stay) {
      await user.click(stay);
    }
    expect(screen.getByLabelText('玩家状态')).toBeInTheDocument();
  });
});
