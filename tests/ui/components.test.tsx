import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EventModals } from '../../src/components/EventModals';
import { ScoringOverlay } from '../../src/components/ScoringOverlay';
import { SettlementScreen } from '../../src/components/SettlementScreen';
import { TicketCard } from '../../src/components/TicketCard';
import { startGame } from '../../src/game/setup';
import { mulberry32 } from '../../src/game/rng';
import { settleGame } from '../../src/game/settlement';
import '../../src/game/index';
import '../../src/audio/index';

describe('presentational game panels', () => {
  it('renders ticket cards with and without click handlers', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const { rerender } = render(<TicketCard color="red" />);
    expect(screen.getByLabelText('红票 1分')).toBeInTheDocument();
    rerender(<TicketCard color="black" count={2} onClick={onClick} />);
    await user.click(screen.getByRole('button', { name: '黑票 5分' }));
    expect(onClick).toHaveBeenCalled();
  });

  it('handles GO, Shanghai, Guangzhou, and steal dialogs', async () => {
    const user = userEvent.setup();
    const state = startGame(mulberry32(2));
    const handlers = {
      onGoColor: vi.fn(),
      onBonusColor: vi.fn(),
      onFreeMove: vi.fn(),
      onSkipFreeMove: vi.fn(),
      onSteal: vi.fn(),
    };
    const { rerender } = render(
      <EventModals state={{ ...state, phase: 'chooseGo' }} {...handlers} />,
    );
    await user.click(screen.getByRole('button', { name: '紫票 4分' }));
    expect(handlers.onGoColor).toHaveBeenCalledWith('purple');

    rerender(<EventModals state={{ ...state, phase: 'shanghaiBonus' }} {...handlers} />);
    await user.click(screen.getByRole('button', { name: '黄票 3分' }));
    expect(handlers.onBonusColor).toHaveBeenCalledWith('yellow');

    rerender(
      <EventModals
        state={{
          ...state,
          phase: 'guangzhouFreeMove',
          reachableCityIds: ['haikou'],
        }}
        {...handlers}
      />,
    );
    await user.click(screen.getByRole('button', { name: '海口' }));
    expect(handlers.onFreeMove).toHaveBeenCalledWith('haikou');

    rerender(<EventModals state={{ ...state, phase: 'xianSteal' }} {...handlers} />);
    await user.click(screen.getAllByRole('button', { name: '偷最贵的票' })[0]!);
    expect(handlers.onSteal).toHaveBeenCalled();
  });

  it('shows scoring overlay and settlement restart', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onRestart = vi.fn();
    render(
      <ScoringOverlay
        overlay={{
          cityId: 'hangzhou',
          playerId: 0,
          points: 4,
          title: '杭州风物',
          blurb: '西湖烟雨与龙井',
        }}
        onClose={onClose}
      />,
    );
    await user.click(screen.getByRole('button', { name: '收下风物卡' }));
    expect(onClose).toHaveBeenCalled();

    const started = startGame(mulberry32(4));
    const settled = settleGame(started.players);
    render(
      <SettlementScreen
        state={{
          ...started,
          phase: 'settlement',
          settlement: settled.settlement,
          winnerIds: settled.winnerIds,
        }}
        onRestart={onRestart}
      />,
    );
    await user.click(screen.getByRole('button', { name: '再来一局' }));
    expect(onRestart).toHaveBeenCalled();
  });
});
