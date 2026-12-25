import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../src/App';

describe('scripted app turn', () => {
  it('lets the player pick a GO color and stay', async () => {
    const user = userEvent.setup();
    render(<App rng={() => .99} />);
    await user.click(screen.getByRole('button', { name: '开始旅程' }));
    await user.click(screen.getByRole('button', { name: '跳过讲解' }));
    await user.click(screen.getAllByRole('button', { name: '掷骰' })[0]!);
    await user.click(screen.getByRole('button', { name: '绿票' }));
    await user.click(screen.getByRole('button', { name: '红票' }));
    expect(screen.getByLabelText('绿票，1张')).toBeInTheDocument();
    expect(screen.getByLabelText('红票，1张')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '留票停留' }));
    expect(screen.getByRole('dialog',{name:'传递手机'})).toHaveTextContent('旅人二');
    expect(screen.getByLabelText('玩家状态')).toBeInTheDocument();
  });
});
