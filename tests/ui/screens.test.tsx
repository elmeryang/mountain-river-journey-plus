import { WIN_SCORE } from '../../src/game/settlement';
import { fireEvent, render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../src/App';
import { PublicScreen } from '../../src/components/Projection';

describe('pass and play and projection', () => {
  it('keeps private cards closed when passing and on loss of focus', async () => {
    const user = userEvent.setup();
    render(<App rng={() => 0} />);
    const click = (name: string) => user.click(screen.getByRole('button', { name }));
    await click('玩法指南');
    expect(screen.getByRole('dialog')).toHaveTextContent('秘密目的地');
    await click('关闭');
    await click('开始旅程');
    await click('跳过讲解');
    expect(screen.queryByText('秘密目的地')).not.toBeInTheDocument();
    await click('查看我的卡牌');
    expect(screen.getByRole('dialog')).toHaveTextContent('旅人一');
    expect(screen.queryByText('秘密目的地')).not.toBeInTheDocument();
    await click('翻开目的地');
    expect(screen.getByRole('dialog')).toHaveTextContent('秘密目的地');
    expect(screen.getByRole('dialog')).toHaveTextContent('还需收集');
    expect(screen.getByRole('dialog')).toHaveTextContent('到站 ＋');
    fireEvent.blur(window);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await click('掷骰');
    await click('沈阳');
    expect(screen.getByLabelText('路线选择')).toHaveTextContent('北京 → 沈阳');
    await click('留票停留');
    expect(screen.getByRole('dialog', { name: '传递手机' })).toHaveTextContent('旅人二');
    await click('接过手机');
    expect(screen.queryByText('秘密目的地')).not.toBeInTheDocument();
    await click('查看我的卡牌');
    expect(screen.getByRole('dialog')).toHaveTextContent('旅人二');
    await click('收起卡牌');
    await click('旅途记录');
    expect(screen.getByRole('dialog')).toHaveTextContent('保留车票');
    expect(screen.getByRole('dialog')).not.toHaveTextContent('掷骰获得');
  });

  it('selects the travelers in order and hands over between them', async () => {
    const user = userEvent.setup();
    render(<App rng={() => 0} />);
    const click = (name: string) => user.click(screen.getByRole('button', { name }));
    await click('醒狮');
    expect(screen.getByRole('button', { name: '开始旅程' })).toBeDisabled();
    await click('仙鹤');
    await click('仙鹤');
    await click('熊猫');
    await click('开始旅程');
    await click('跳过讲解');
    expect(screen.getByLabelText('当前旅人')).toHaveTextContent('醒狮');
    expect(screen.getByLabelText('当前旅人')).toHaveTextContent('0 分');
    await click('当前旅人');
    expect(screen.getByRole('dialog')).toHaveTextContent(`合计至少 ${WIN_SCORE} 分`);
    expect(screen.getByRole('dialog')).toHaveTextContent('熊猫');
    await click('关闭');
    await click('掷骰');
    await click('留票停留');
    expect(screen.getByRole('dialog')).toHaveTextContent('熊猫');
    await click('接过手机');
    await click('掷骰');
    await click('留票停留');
    expect(screen.getByRole('dialog')).toHaveTextContent('醒狮');
  });

  it('updates the spectator board without private cards or move options', async () => {
    const user = userEvent.setup();
    // Node's worker BroadcastChannel cannot dispatch jsdom MessageEvents.
    const rooms = new Set<LocalChannel>();
    class LocalChannel {
      name: string;
      onmessage?: (event: { data: unknown }) => void;
      constructor(name: string) { this.name = name; rooms.add(this); }
      postMessage(data: unknown) {
        for (const other of rooms) {
          if (this !== other && this.name === other.name) other.onmessage?.({ data: structuredClone(data) });
        }
      }
      close() { rooms.delete(this); }
    }
    vi.stubGlobal('BroadcastChannel', LocalChannel);
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    let roll = 0;
    const host = render(<App rng={() => roll} />);
    const controls = within(host.container);
    const click = (name: string) => user.click(controls.getByRole('button', { name }));
    try {
      await click('开始旅程');
      await click('跳过讲解');
      await click('大屏');
      await click('在本机新窗口打开');
      window.location.hash = new URL(String(open.mock.calls[0]?.[0])).hash;
      await click('关闭');
      const display = render(<PublicScreen />);
      const audience = within(display.container);
      await waitFor(() => expect(audience.getByText('第 1 回合')).toBeInTheDocument());
      await click('查看我的卡牌');
      expect(audience.queryByText('秘密目的地')).not.toBeInTheDocument();
      expect(audience.queryByText('查看我的卡牌')).not.toBeInTheDocument();
      await click('收起卡牌');
      await click('掷骰');
      expect(controls.getByRole('button', { name: '沈阳' })).toBeEnabled();
      expect(audience.getByRole('button', { name: '沈阳' })).toBeDisabled();
      await click('沈阳');
      expect(audience.getByRole('button', { name: '沈阳' })).toHaveAttribute('aria-pressed', 'true');
      expect(audience.getByLabelText('车票')).toHaveTextContent('兵马俑的车票');
      expect(audience.getByLabelText('车票')).not.toHaveTextContent('分');
      expect(audience.getByLabelText('玩家状态')).toHaveTextContent('0 分');
      expect(audience.getByLabelText('骰子')).toBeInTheDocument();
      expect(audience.queryByRole('button', { name: '掷骰' })).toBeNull();
      await click('留票停留');
      await waitFor(() => expect(audience.getByText('第 2 回合')).toBeInTheDocument());
      const map = audience.getByLabelText('山河地图');
      Object.defineProperties(map, {clientWidth:{value:1440},clientHeight:{value:900}});
      roll = .99;
      await click('接过手机');
      await click('掷骰');
      expect(map).toHaveAttribute('data-zoom','1');
      expect(controls.getByLabelText('山河地图')).toHaveAttribute('data-zoom','1');
      await click('绿票');
      expect(map).toHaveAttribute('data-zoom','1');
      await click('紫票');
      expect(map).not.toHaveAttribute('data-zoom');
      await click('留票停留');
      await click('接过手机');
      await user.click(audience.getByRole('button', {name:'全图'}));
      await user.click(audience.getByRole('button', {name:'放大地图'}));
      expect(map).toHaveAttribute('data-zoom','1.4');
      await click('掷骰');
      expect(map).toHaveAttribute('data-zoom','1');
      await click('红票');
      await click('蓝票');
      expect(map).toHaveAttribute('data-zoom','1.4');
    } finally {
      window.location.hash = '';
      open.mockRestore();
      vi.unstubAllGlobals();
    }
  });
});
