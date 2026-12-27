import { act, fireEvent, render, screen } from '@testing-library/react';
import { EncounterCard } from '../../src/components/EncounterCard';
import { ENCOUNTERS, type Encounter } from '../../src/data/encounters';
import { Guide } from '../../src/components/Guide';
import { DiceRoller } from '../../src/components/DiceRoller';

it('defers the card until arrival, auto-advances on mute, and cancels when skipped', () => {
  vi.useFakeTimers();
  try {
    const finish = vi.fn();
    const props = { serial:5, event:{cityId:'tianjin',outcome:'good'} as const, volume:0, finish };
    const {rerender, unmount} = render(<EncounterCard {...props} moving />);
    expect(screen.queryByRole('status')).toBeNull();
    rerender(<EncounterCard {...props} moving={false} />);
    expect(screen.getByRole('status')).toHaveTextContent('天津之眼夜游');
    act(() => {vi.advanceTimersByTime(7250);});
    expect(finish).toHaveBeenCalledWith(5);
    rerender(<EncounterCard {...props} serial={6} moving={false} />);
    fireEvent.click(screen.getByRole('button'));
    unmount();
    act(() => {vi.advanceTimersByTime(6000);});
    expect(finish).toHaveBeenCalledTimes(2);
  } finally { vi.useRealTimers(); }
});

it('shows every illustrated story with a subtitle and no controls on TV', () => {
  for (const cityId of Object.keys(ENCOUNTERS) as Encounter['cityId'][]) {
    for (const outcome of ['good','bad'] as const) {
      const {unmount} = render(<EncounterCard event={{cityId,outcome}} serial={4} volume={0} moving={false} />);
      expect(screen.getByRole('status').querySelectorAll('.particles i')).toHaveLength(40);
      expect(document.querySelector('.story-seal')).toHaveTextContent(outcome === 'good' ? '喜遇' : '波折');
      expect(document.querySelector('.shower-' + outcome)).toBeInTheDocument();
      expect(screen.getByRole('status')).toHaveTextContent(ENCOUNTERS[cityId][outcome].line);
      expect(screen.queryByRole('button')).toBeNull();
      unmount();
    }
  }
});

it('shows one chip for a one-die roll', () => {
  render(<DiceRoller dice={{faces:['go'],chosen:['purple',null]}} turn={2} moving={false} volume={0} />);
  expect(screen.getByLabelText('骰子')).toHaveTextContent(/^紫票$/);
});

it('auditions generated voice tracks from the guide without entering a match', async () => {
  const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  try {
    const { container } = render(<Guide volume={.7} onVolume={vi.fn()} />);
    fireEvent.click(screen.getByText('53 城奇遇 · 试听配音'));
    const button = await screen.findByRole('button',{name:'天津之眼夜游'});
    fireEvent.click(button);
    expect(play).toHaveBeenCalledOnce();
    expect(container.querySelector('audio')?.src).toContain('voice/tianjin-good.mp3');
    expect(button).toHaveAttribute('aria-pressed','true');
    fireEvent.click(button);
    expect(pause).toHaveBeenCalled();
    expect(button).toHaveAttribute('aria-pressed','false');
    fireEvent.click(screen.getByRole('button',{name:'其他站点'}));
    expect(screen.queryByRole('button',{name:'天津之眼夜游'})).toBeNull();
    fireEvent.change(screen.getByRole('searchbox'),{target:{value:'长春'}});
    const tram=screen.getByRole('button',{name:'老电车来了'});
    expect(tram).toHaveAccessibleDescription('喜遇 · 自选 1 张车票');
    fireEvent.click(tram);
    expect(container.querySelector('audio')?.src).toContain('voice/changchun-good.mp3');
  } finally { vi.restoreAllMocks(); }
});
