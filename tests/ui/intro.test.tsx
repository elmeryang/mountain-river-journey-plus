import { act, fireEvent, render, screen } from '@testing-library/react';
import { JourneyIntro } from '../../src/components/JourneyIntro';
import { WIN_SCORE } from '../../src/game/settlement';

it('guides the phone through collection and the winning score and lets it skip', () => {
  vi.useFakeTimers();
  try {
    const close = vi.fn();
    const onStep = vi.fn();
    const host = (step: number) => <JourneyIntro step={step} close={close} onStep={onStep} />;
    const view = render(host(0));
    expect(screen.getByRole('dialog')).toHaveTextContent('车票不计分');
    act(() => { vi.advanceTimersByTime(4500); });
    expect(onStep).toHaveBeenCalledWith(1);
    view.rerender(host(1));
    expect(screen.getByRole('dialog')).toHaveTextContent('1–4 分');
    fireEvent.click(screen.getByRole('button',{name:'下一步'}));
    expect(onStep).toHaveBeenLastCalledWith(2);
    view.rerender(host(2));
    expect(screen.getByRole('dialog')).toHaveTextContent('满 ' + WIN_SCORE + ' 分');
    act(() => { vi.advanceTimersByTime(6000); });
    expect(close).toHaveBeenCalledTimes(1);
    view.rerender(<JourneyIntro step={2} />);
    expect(screen.getByRole('region')).toHaveTextContent('先达成者获胜');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  } finally { vi.useRealTimers(); }
});
