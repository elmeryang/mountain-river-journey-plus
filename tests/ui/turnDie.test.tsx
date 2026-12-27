import { fireEvent,render } from '@testing-library/react';
import { TurnDie } from '../../src/components/TurnDie';
import { rollSound } from '../../src/audio/RollSound';

afterEach(()=>{vi.useRealTimers();vi.restoreAllMocks();vi.unstubAllGlobals();});

it('plays one impact on landing and suppresses repeat roll requests while waiting for the host',()=>{
  vi.useFakeTimers();
  vi.stubGlobal('matchMedia',()=>({matches:false}));
  const start=vi.fn(),onRoll=vi.fn();
  const param={setValueAtTime:vi.fn(),linearRampToValueAtTime:vi.fn(),exponentialRampToValueAtTime:vi.fn()};
  const ctx={state:'running',currentTime:1,createOscillator:()=>({frequency:param,start,stop:vi.fn(),connect:vi.fn()}),createGain:()=>({gain:param,connect:vi.fn()})};
  vi.spyOn(rollSound,'output','get').mockReturnValue(ctx as unknown as AudioContext);
  const view=render(<TurnDie volume={.7} onRoll={onRoll}/>);
  vi.advanceTimersByTime(370);
  expect(start).not.toHaveBeenCalled();
  vi.advanceTimersByTime(30);
  expect(start).toHaveBeenCalledTimes(2);
  const die=view.getByRole('button',{name:'掷骰'});
  const pair=die.querySelectorAll('.turn-die-body');
  expect(pair).toHaveLength(2);
  expect(pair[0]).toHaveTextContent('红');
  expect(pair[1]).toHaveTextContent('蓝');
  expect(die).toHaveTextContent('GO');
  expect(die).not.toHaveTextContent(/[0-9]/);
  expect(die.querySelector('circle')).toBeNull();
  fireEvent.click(pair[1]!);fireEvent.click(pair[0]!);
  expect(onRoll).toHaveBeenCalledTimes(1);
  view.rerender(<TurnDie key="next" single volume={.7} onRoll={onRoll}/>);
  const one=view.getByRole('button',{name:'掷骰'}).querySelectorAll('.turn-die-body');
  expect(one).toHaveLength(1);
  fireEvent.click(one[0]!);
  expect(onRoll).toHaveBeenCalledTimes(2);
  view.unmount();
  vi.advanceTimersByTime(1000);
  expect(start).toHaveBeenCalledTimes(2);
});
